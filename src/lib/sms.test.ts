import assert from "node:assert/strict";
import test from "node:test";

import type { DbExecutor } from "./db/connection.ts";
import { draftSignerSchema } from "./schemas/signer.ts";
import {
  buildSigningText,
  maskPhone,
  normalizePhone,
  sendSms,
  textSigningLink,
} from "./sms.ts";

const withKey = {
  TEXTBELT_API_KEY: "test-key",
} as unknown as NodeJS.ProcessEnv;
const withoutKey = {} as unknown as NodeJS.ProcessEnv;

function fakeFetch(
  reply: unknown,
  calls: { body: string }[] = [],
): typeof fetch {
  return (async (_url: unknown, init?: RequestInit) => {
    calls.push({ body: String(init?.body) });
    return new Response(JSON.stringify(reply), { status: 200 });
  }) as typeof fetch;
}

function fakeDatabase(phone: string | null): DbExecutor {
  return {
    query: async () => ({ rows: phone ? [{ phone }] : [] }),
  } as unknown as DbExecutor;
}

const invitation = {
  envelopeId: "envelope-1",
  envelopeTitle: "Rental agreement",
  kind: "invitation" as const,
  productName: "Sherman Oaks Medical Supplies",
  signerId: "signer-1",
  signingUrl: "https://sign.example.com/sign/abc",
};

test("normalizes US and international numbers to E.164", () => {
  assert.equal(normalizePhone("(818) 555-0123"), "+18185550123");
  assert.equal(normalizePhone("1-818-555-0123"), "+18185550123");
  assert.equal(normalizePhone("+44 20 7946 0958"), "+442079460958");
  assert.equal(normalizePhone("555-0123"), null);
  assert.equal(normalizePhone("not a number"), null);
  assert.equal(maskPhone("+18185550123"), "•••0123");
});

test("the signer schema stores a number as E.164 and refuses a bad one", () => {
  const base = { email: "jane@example.com", name: "Jane" };

  assert.equal(
    draftSignerSchema.parse({ ...base, phone: "818.555.0123" }).phone,
    "+18185550123",
  );
  assert.equal(draftSignerSchema.parse({ ...base, phone: null }).phone, null);
  assert.equal(draftSignerSchema.parse(base).phone, undefined);
  assert.equal(
    draftSignerSchema.safeParse({ ...base, phone: "12345" }).success,
    false,
  );
});

test("the text names the sender's organization, the document and the link", () => {
  assert.equal(
    buildSigningText(invitation),
    'Sherman Oaks Medical Supplies: Please sign "Rental agreement": https://sign.example.com/sign/abc',
  );
  assert.match(
    buildSigningText({ ...invitation, kind: "reminder" }),
    /^Sherman Oaks Medical Supplies: Reminder: please sign/,
  );
});

test("sends through Textbelt only with a key, and reports its answer", async () => {
  const calls: { body: string }[] = [];

  assert.equal(
    (
      await sendSms("+18185550123", "hi", {
        env: withKey,
        fetchImpl: fakeFetch({ success: true }, calls),
      })
    ).accepted,
    true,
  );
  assert.match(calls[0]!.body, /phone=%2B18185550123/);
  assert.match(calls[0]!.body, /key=test-key/);

  assert.equal(
    (
      await sendSms("+18185550123", "hi", {
        env: withKey,
        fetchImpl: fakeFetch({ success: false, error: "Out of quota" }),
      })
    ).accepted,
    false,
  );
  assert.equal(
    (
      await sendSms("+18185550123", "hi", {
        env: withoutKey,
        fetchImpl: fakeFetch({ success: true }, calls),
      })
    ).accepted,
    false,
  );
  // Without a key nothing reaches Textbelt.
  assert.equal(calls.length, 1);
});

test("a network failure is reported, not thrown", async () => {
  const failing = (async () => {
    throw new Error("offline");
  }) as typeof fetch;

  assert.equal(
    (await sendSms("+18185550123", "hi", { env: withKey, fetchImpl: failing }))
      .accepted,
    false,
  );
});

test("texts a signer's link only when they have a number and a key is set", async () => {
  const calls: { body: string }[] = [];
  const fetchImpl = fakeFetch({ success: true }, calls);

  assert.equal(
    await textSigningLink(invitation, fakeDatabase("+18185550123"), {
      env: withKey,
      fetchImpl,
    }),
    true,
  );
  assert.match(calls[0]!.body, /sign.example.com%2Fsign%2Fabc/);

  assert.equal(
    await textSigningLink(invitation, fakeDatabase(null), {
      env: withKey,
      fetchImpl,
    }),
    false,
  );
  assert.equal(
    await textSigningLink(invitation, fakeDatabase("+18185550123"), {
      env: withoutKey,
      fetchImpl,
    }),
    false,
  );
  assert.equal(calls.length, 1);
});

test("a refusal is logged without the key Textbelt quotes in it", async () => {
  const logged: string[] = [];
  const warn = console.warn;
  console.warn = (message: string) => logged.push(message);

  try {
    await sendSms("+18185550123", "hi", {
      env: withKey,
      fetchImpl: fakeFetch({
        error:
          "URLs are limited to verified accounts. Go to https://textbelt.com/whitelist?key=test-key",
        success: false,
      }),
    });
  } finally {
    console.warn = warn;
  }

  assert.equal(logged.length, 1);
  assert.doesNotMatch(logged[0]!, /test-key/);
  assert.match(logged[0]!, /whitelist\?key=\[key\]/);
});
