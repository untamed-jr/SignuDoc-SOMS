import type { DbExecutor } from "./db/connection.ts";
import { recordTextDelivery } from "./services/audit.ts";

// Signing links by text message, as well as by email, through Textbelt
// (https://textbelt.com). Off until TEXTBELT_API_KEY is set: without it no
// text is sent and nothing else changes. A text never stops an email or a
// send: a failure is logged, without the number or the link, and the
// email still carries the invitation.

const TEXTBELT_URL = "https://textbelt.com/text";

/** A phone number as E.164 (+15551234567), or null if it is not one. */
export function normalizePhone(input: string): string | null {
  const trimmed = input.trim();
  const digits = trimmed.replace(/\D/g, "");

  if (trimmed.startsWith("+")) {
    return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
  }

  // Without a country code, a US or Canadian number.
  if (digits.length === 10) {
    return `+1${digits}`;
  }

  if (digits.length === 11 && digits.startsWith("1")) {
    return `+${digits}`;
  }

  return null;
}

/** The last 4 digits, for logs and the audit trail. */
export function maskPhone(phone: string): string {
  return `•••${phone.slice(-4)}`;
}

export function isSmsConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.TEXTBELT_API_KEY?.trim());
}

/**
 * Saves the numbers of a draft's signers. A string sets the number, null
 * removes it, and undefined keeps the one already saved.
 */
export async function saveSignerPhones(
  database: DbExecutor,
  signers: readonly { id: string; phone?: string | null }[],
): Promise<void> {
  for (const signer of signers) {
    if (signer.phone === undefined) {
      continue;
    }

    if (signer.phone === null) {
      await database.query(`DELETE FROM signer_phones WHERE signer_id = $1`, [
        signer.id,
      ]);
      continue;
    }

    await database.query(
      `
        INSERT INTO signer_phones (signer_id, phone) VALUES ($1, $2)
        ON CONFLICT (signer_id) DO UPDATE SET phone = EXCLUDED.phone
      `,
      [signer.id, signer.phone],
    );
  }
}

export async function listSignerPhones(
  envelopeId: string,
  database: DbExecutor,
): Promise<Map<string, string>> {
  const result = await database.query<{ signer_id: string; phone: string }>(
    `
      SELECT p.signer_id, p.phone
      FROM signer_phones p
      JOIN signers s ON s.id = p.signer_id
      WHERE s.envelope_id = $1
    `,
    [envelopeId],
  );

  return new Map(result.rows.map((row) => [row.signer_id, row.phone]));
}

/** Copies numbers to the signers of a copied envelope, by old signer ID. */
export async function copySignerPhones(
  database: DbExecutor,
  newIdByOldId: ReadonlyMap<string, string | undefined>,
): Promise<void> {
  for (const [oldId, newId] of newIdByOldId) {
    if (!newId) {
      continue;
    }

    await database.query(
      `
        INSERT INTO signer_phones (signer_id, phone)
        SELECT $2, phone FROM signer_phones WHERE signer_id = $1
        ON CONFLICT (signer_id) DO NOTHING
      `,
      [oldId, newId],
    );
  }
}

export function buildSigningText(input: {
  envelopeTitle: string;
  kind: "invitation" | "reminder";
  productName: string;
  signingUrl: string;
}): string {
  const lead =
    input.kind === "reminder" ? "Reminder: please sign" : "Please sign";

  return `${input.productName}: ${lead} "${input.envelopeTitle}": ${input.signingUrl}`;
}

type Fetch = typeof fetch;

export type SmsResult = {
  accepted: boolean;
  /** Why it was not accepted, with the key removed. Null when accepted. */
  error: string | null;
  /** Textbelt's id for the text, when it gave one. */
  textId: string | null;
};

/** Sends one text. Reports Textbelt's answer; never throws. */
export async function sendSms(
  phone: string,
  message: string,
  {
    env = process.env,
    fetchImpl = fetch,
  }: { env?: NodeJS.ProcessEnv; fetchImpl?: Fetch } = {},
): Promise<SmsResult> {
  const key = env.TEXTBELT_API_KEY?.trim();

  if (!key) {
    return { accepted: false, error: "Texting is not set up", textId: null };
  }

  let reason: string;

  try {
    const response = await fetchImpl(TEXTBELT_URL, {
      body: new URLSearchParams({ key, message, phone }),
      method: "POST",
      signal: AbortSignal.timeout(10_000),
    });
    const payload = (await response.json().catch(() => null)) as {
      error?: string;
      success?: boolean;
      textId?: string;
    } | null;

    if (payload?.success === true) {
      console.info(`[sms] Texted ${maskPhone(phone)}.`);
      return {
        accepted: true,
        error: null,
        textId: payload.textId ? String(payload.textId) : null,
      };
    }

    // Textbelt's error can quote the key (in a link to its whitelist page),
    // and logs are read by more people than the key should be.
    reason = (payload?.error ?? `HTTP ${String(response.status)}`)
      .split(key)
      .join("[key]");

    console.warn(
      `[sms] Textbelt refused a text to ${maskPhone(phone)}: ${reason}`,
    );
  } catch (error) {
    reason = `Could not reach Textbelt: ${error instanceof Error ? error.message : "unknown error"}`;
    console.warn(`[sms] ${reason} (${maskPhone(phone)})`);
  }

  return { accepted: false, error: reason, textId: null };
}

/**
 * Texts a signer their signing link, if they have a number and texts are
 * configured. Call it next to the email that carries the same link.
 */
export async function textSigningLink(
  input: {
    envelopeId: string;
    envelopeTitle: string;
    kind: "invitation" | "reminder";
    productName: string;
    signerId: string;
    signingUrl: string;
  },
  database: DbExecutor,
  options: { env?: NodeJS.ProcessEnv; fetchImpl?: Fetch } = {},
): Promise<boolean> {
  if (!isSmsConfigured(options.env)) {
    return false;
  }

  try {
    const found = await database.query<{ phone: string }>(
      `SELECT phone FROM signer_phones WHERE signer_id = $1`,
      [input.signerId],
    );
    const phone = found.rows[0]?.phone;

    if (!phone) {
      return false;
    }

    const result = await sendSms(phone, buildSigningText(input), options);

    await recordTextDelivery(
      {
        envelopeId: input.envelopeId,
        error: result.accepted ? null : (result.error ?? "Not accepted"),
        messageId: result.textId,
        recipient: phone,
        signerId: input.signerId,
        template:
          input.kind === "reminder" ? "signing_reminder" : "signing_invitation",
      },
      database,
    );

    return result.accepted;
  } catch (error) {
    console.warn(
      `[sms] Could not text a signing link: ${error instanceof Error ? error.message : "unknown error"}`,
    );
    return false;
  }
}
