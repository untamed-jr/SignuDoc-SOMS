import assert from "node:assert/strict";
import test from "node:test";

import { createDownloadResponse } from "./download-response.ts";

const signed = {
  body: new Uint8Array([37, 80, 68, 70]),
  contentLength: 4,
  contentType: "application/pdf",
  envelopeId: "envelope-1",
  fileName: "Lease - signed.pdf",
  fileType: "signed" as const,
  key: "signed.pdf",
};

test("a download is saved as a file unless it is opened to view", async () => {
  const saved = await createDownloadResponse(signed);
  const viewed = await createDownloadResponse(signed, { inline: true });

  assert.match(saved.headers.get("content-disposition") ?? "", /^attachment;/);
  assert.match(viewed.headers.get("content-disposition") ?? "", /^inline;/);
  assert.equal(viewed.headers.get("content-type"), "application/pdf");
  assert.equal(viewed.headers.get("cache-control"), "private, no-store");
});
