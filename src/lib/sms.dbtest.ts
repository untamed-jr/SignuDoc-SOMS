import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";

import type pg from "pg";

import { openTestDatabase } from "./db/test-database.ts";
import {
  getDraftSignerStepDataForUser,
  replaceDraftEnvelopeSigners,
} from "./envelopes.ts";

// Signers' mobile numbers for text invitations (sms.ts), against a real
// Postgres: saved with a draft's signers, kept, cleared, and gone with the
// signer. Run with `npm run test:db`.

let database: pg.Pool;
const createdUsers: string[] = [];

before(async () => {
  database = await openTestDatabase();
});

after(async () => {
  await database.query(`delete from public."user" where id = any($1)`, [
    createdUsers,
  ]);
  await database.end();
});

async function createDraft() {
  const userId = randomUUID();
  const envelopeId = randomUUID();

  createdUsers.push(userId);
  await database.query(
    `insert into public."user" (id, name, email, role) values ($1, 'Sam Sender', $2, 'user')`,
    [userId, `${userId}@example.test`],
  );
  await database.query(
    `
      insert into envelopes (
        id, user_id, title, status, source_pdf_key, source_pdf_filename,
        source_pdf_size_bytes, page_count, source_pdf_hash
      ) values ($1, $2, 'Lease', 'draft', 'k.pdf', 'lease.pdf', 10, 1, $3)
    `,
    [envelopeId, userId, "a".repeat(64)],
  );

  return { envelopeId, userId };
}

async function phonesOf(userId: string, envelopeId: string) {
  const data = await getDraftSignerStepDataForUser(
    userId,
    envelopeId,
    database,
  );

  return Object.fromEntries(
    (data?.signers ?? []).map((signer) => [signer.name, signer.phone]),
  );
}

test("a draft's signers keep, change and clear their mobile numbers", async () => {
  const { envelopeId, userId } = await createDraft();
  const riley = { email: "riley@example.test", name: "Riley" };
  const sam = { email: "sam@example.test", name: "Sam" };

  const saved = await replaceDraftEnvelopeSigners(
    userId,
    envelopeId,
    { signers: [{ ...riley, phone: "(818) 555-0123" }, sam] },
    database,
  );
  assert.deepEqual(await phonesOf(userId, envelopeId), {
    Riley: "+18185550123",
    Sam: null,
  });

  const ids = Object.fromEntries(
    saved.signers.map((signer) => [signer.name, signer.id]),
  );

  // Left out keeps the number; a new one replaces it.
  await replaceDraftEnvelopeSigners(
    userId,
    envelopeId,
    {
      signers: [
        { ...riley, id: ids.Riley },
        { ...sam, id: ids.Sam, phone: "+44 20 7946 0958" },
      ],
    },
    database,
  );
  assert.deepEqual(await phonesOf(userId, envelopeId), {
    Riley: "+18185550123",
    Sam: "+442079460958",
  });

  // Null clears it, and a signer taken off the draft takes theirs along.
  await replaceDraftEnvelopeSigners(
    userId,
    envelopeId,
    { signers: [{ ...riley, id: ids.Riley, phone: null }] },
    database,
  );
  assert.deepEqual(await phonesOf(userId, envelopeId), { Riley: null });

  const left = await database.query(
    `select count(*)::int as n from signer_phones where signer_id = any($1)`,
    [[ids.Riley, ids.Sam]],
  );
  assert.equal(left.rows[0].n, 0);
});
