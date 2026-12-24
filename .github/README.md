<p align="center">
  <a href="https://shermanoaksmedical.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/soms-logo-light.png">
      <img src="assets/soms-logo.png" alt="Sherman Oaks Medical Equipment" height="64">
    </picture>
  </a>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <a href="https://github.com/NYLLON-SOFTWARE/SignuDoc">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/signudoc-logo-light.png">
      <img src="assets/signudoc-logo.png" alt="SignuDoc" height="64">
    </picture>
  </a>
</p>

<h3 align="center">E-signatures for Sherman Oaks Medical Supplies</h3>

<p align="center">
  Send, sign and seal documents on our own infrastructure, built on the open-source <a href="https://github.com/NYLLON-SOFTWARE/SignuDoc">SignuDoc</a>.
</p>

<p align="center">
  <a href="https://sign.shermanoaksmedical.com"><b>sign.shermanoaksmedical.com</b></a> ·
  <a href="https://shermanoaksmedical.com">shermanoaksmedical.com</a> ·
  <a href="https://github.com/untamed-jr/SignuDoc-SOMS/releases">Releases</a>
</p>

<p align="center">
  <a href="https://github.com/untamed-jr/SignuDoc-SOMS/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/untamed-jr/SignuDoc-SOMS?label=release&color=0a7bbb"></a>
  <a href="https://github.com/NYLLON-SOFTWARE/SignuDoc/releases"><img alt="SignuDoc version" src="https://img.shields.io/github/package-json/v/untamed-jr/SignuDoc-SOMS?label=SignuDoc&color=5b4ee6"></a>
  <a href="https://github.com/untamed-jr/SignuDoc-SOMS/actions/workflows/update-signudoc.yml"><img alt="Update SignuDoc" src="https://github.com/untamed-jr/SignuDoc-SOMS/actions/workflows/update-signudoc.yml/badge.svg"></a>
  <a href="https://sign.shermanoaksmedical.com"><img alt="Site status" src="https://img.shields.io/website?url=https%3A%2F%2Fsign.shermanoaksmedical.com%2Flogin&label=site"></a>
  <a href="https://vercel.com"><img alt="Hosted on Vercel" src="https://img.shields.io/badge/hosted%20on-Vercel-000000?logo=vercel"></a>
  <a href="../LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue"></a>
  <a href="https://github.com/prettier/prettier"><img alt="Code style: Prettier" src="https://img.shields.io/badge/code_style-prettier-ff69b4.svg"></a>
</p>

---

## About

[Sherman Oaks Medical Supplies](https://shermanoaksmedical.com) sells, rents and repairs durable medical equipment (hospital beds, lift chairs, wheelchairs, mobility scooters, patient lifts, oxygen concentrators and bathroom safety) across Los Angeles and Southern California.

This repository runs the company's own e-signature site, replacing DocuSign. Staff upload a PDF, place fields and email a signing link. Customers sign on any phone or computer without an account, and everyone receives a sealed PDF with an audit certificate that anyone can check on the site's `/verify` page.

| Location                      | Address                                           | Phone                     | Hours                               |
| ----------------------------- | ------------------------------------------------- | ------------------------- | ----------------------------------- |
| **Showroom**                  | 14120 Magnolia Blvd Ste A, Sherman Oaks, CA 91423 | (818)&nbsp;981&#8209;9906 | Mon–Fri 9am–6pm · Sat 10am–3pm      |
| **Repair Center & Warehouse** | 10725 San Fernando Rd, Pacoima, CA 91331          | (818)&nbsp;896&#8209;9996 | Mon–Fri 9am–5:30pm · Sat–Sun closed |

## What goes into a document

Sherman Oaks Medical Supplies sells to private, cash-pay customers (card, check or cash) and does not bill insurance. Signed documents are stored in our database and file store and emailed to every signer, so staff follow these rules on every document.

| ✅ Fine to use                                              | ❌ Never put in a document                      |
| ----------------------------------------------------------- | ----------------------------------------------- |
| Sales, rental and repair agreements, receipts, return forms | Full card numbers, CVV codes, card expiry dates |
| Customer name, address, phone, email, billing ZIP           | Full driver's license or passport numbers       |
| Last 4 digits of a card, "ID checked"                       | Diagnoses, prescriptions, medical conditions    |
| Vendor contracts, NDAs, purchase orders, quotes             | Insurance, Medicare or Medi-Cal information     |
| Offer letters, HR policies, W-4 and I-9 acknowledgements    | Wills, court or notarized documents             |

> [!IMPORTANT]
>
> - **Card data** stays in the payment processor. A full card number in a signed PDF breaks PCI DSS rules.
> - **ID numbers** count as personal information under California's data-breach law. Record that ID was checked, or the last 4 digits.
> - **Medical details** can fall under California's medical-privacy law (CMIA) even without insurance. Describe the product sold, not why the customer needs it. Prescriptions for oxygen equipment are handled outside this site.
> - **Insurance:** if the business ever bills insurance, HIPAA applies and those documents need a tool that signs a Business Associate Agreement (BAA). This site does not have one.
>
> When in doubt, ask the administrator before sending.

## Using the site (staff)

1. Sign in at **[sign.shermanoaksmedical.com](https://sign.shermanoaksmedical.com)**, then choose **New document** and upload a PDF (one PDF per envelope).
2. Add signers in signing order, plus anyone who only needs a copy.
3. Drag fields onto the page (signature, initials, date, name, text, checkbox, dropdown) and assign each one to a signer.
4. Check the document against the rules above, then **Send**.
5. Follow it on the dashboard. Reminders go out automatically. Void it, send a reminder or correct a signer's email from the envelope page.
6. When everyone has signed, each person gets the sealed PDF and audit certificate by email. On the envelope page, **View signed PDF** opens it in the browser, and **Download signed PDF** saves it. **View document**, **View signed PDF** and clicking the document's thumbnail open it in a new window; each person can switch to a new tab under **Settings**, **Opening documents** (saved per browser).
7. To correct a document already sent: **Void envelope**, then **Copy to new draft** (same PDF, signers, fields and mobile numbers), make the changes, and send again. Anyone who already signed signs the corrected version.

For documents you send every week, open a finished envelope and choose **Save as template**, or go to **Templates**, **New template** to set one up straight from a PDF. **Share with my teams** lets your teammates use it.

**Texting the signing link.** On **Add signers**, fill in **Mobile for text (optional)** and the customer gets the signing link by text as well as by email, with reminders the same way. Every signer still needs an email address. Texts go through [Textbelt](https://textbelt.com) and only once the `TEXTBELT_API_KEY` setting exists in Vercel; each text uses one Textbelt credit, automatic reminders included. Every text is written to the envelope's audit trail like the email is (**text_sent** when Textbelt accepted it, **text_failed** when it refused), with the number, Textbelt's id and the time, and it appears on the sender's audit certificate and CSV. Recipients' certificates leave the number out, as they do email addresses.

## How it's built

| Part     | Service                                                                                                             | Plan  |
| -------- | ------------------------------------------------------------------------------------------------------------------- | ----- |
| App      | [SignuDoc](https://github.com/NYLLON-SOFTWARE/SignuDoc) (Next.js; version in the badge above), plus texting (below) | MIT   |
| Hosting  | Vercel project `signudoc-soms`, deploying `main` to production                                                      | Hobby |
| Database | Neon Postgres                                                                                                       | Free  |
| Files    | Private Vercel Blob store (PDFs are never publicly reachable)                                                       | Free  |
| Email    | Resend, sending from `notifications@sign.shermanoaksmedical.com`                                                    | Free  |
| Texts    | Textbelt (`TEXTBELT_API_KEY`), off without the key                                                                  | Paid  |
| DNS      | Cloudflare (`sign.shermanoaksmedical.com`)                                                                          | —     |

The free plans carry about 250 documents a month, well above our roughly 100. They never bill for going over; they pause until the month resets. Resend's free plan also has a limit of **100 emails a day**, and a two-signer document uses about five. Vercel limits its Hobby plan to non-commercial use, so the long-term plan for a business is **Vercel Pro at $20 a month**.

Besides `.github/` (this README, the logos in `.github/assets/` and the release notes in `.github/releases/`), this repository adds a few features to SignuDoc:

- **Signing links by text message** through Textbelt. New files: `src/lib/sms.ts` (with `sms.test.ts` and `sms.dbtest.ts`) `db/migrations/20261211120000_signer_phones.sql` (a `signer_phones` table) and `db/migrations/20261211130000_text_audit_events.sql` (the `text_sent` and `text_failed` audit events, written by `recordTextDelivery` in `src/lib/services/audit.ts` and shown in `src/lib/envelopes.ts` and `src/lib/services/pdf-finalize.ts`). One-line calls to `textSigningLink(...)` after each invitation and reminder email in `src/lib/envelopes.ts`, `src/lib/signing.ts` and `src/lib/reminders.ts`; the optional `phone` in `src/lib/schemas/signer.ts`; the mobile field in `src/components/envelopes/signers-shell.tsx`; and numbers in the signer data export (`src/lib/signer-data.ts`).
- **View signed PDF** on a completed envelope: `?view=1` on `src/app/api/envelopes/[id]/download/route.ts` opens the file in the browser (`inline` in `src/lib/download-response.ts`, tested in `download-response.test.ts`), and the button in `src/components/envelopes/envelope-detail-shell.tsx`. Offered to SignuDoc as a pull request; drop this change once they ship it.
- **Envelope ID under each signature** in the signed PDF, as DocuSign prints it, tying each signature to its audit certificate and the Verify page: `src/lib/services/pdf-finalize.ts` adds it to the text printed under signatures (the same placement Part 11 mode uses), tested in `pdf-finalize.test.ts`.
- **Open documents in a new window or tab**: `src/lib/view-preference.ts` (tested in `view-preference.test.ts`), the **Opening documents** panel in `src/components/settings/viewing-panel.tsx` (added in `settings-shell.tsx`), and a `followsViewPreference` option on `ShellButton` in `src/components/shared/form-shell.tsx`, used by both view buttons in `envelope-detail-shell.tsx`.

We contributed one fix back to SignuDoc: filled-in PDF forms now keep their values when sealed ([NYLLON-SOFTWARE/SignuDoc v0.9.7](https://github.com/NYLLON-SOFTWARE/SignuDoc/releases/tag/v0.9.7)).

## Keeping it up to date

Updates need no action. Every Monday:

1. **Update SignuDoc** looks for a new SignuDoc release, merges it with our changes on a branch and opens a pull request.
2. **SOMS auto release** runs every test on that pull request and waits for Vercel's preview build.
3. If everything passes, it merges the pull request. Vercel deploys it and applies any database changes, which stay even if the site is rolled back.
4. Once the site is live, it publishes our release, numbered as below, with SignuDoc's changes as the notes.

If the update clashes with our changes, a test fails or Vercel cannot build it, it stops and opens an issue called **SignuDoc update needs attention**, which GitHub emails to the owner. To check for an update right away, go to **Actions**, then **Update SignuDoc**, then **Run workflow**. To pause automatic updates, go to **Actions**, then **SOMS auto release**, then **⋯**, then **Disable workflow**: update pull requests then wait to be merged by hand. Leave the `SIGNUDOC_AUTO_MERGE` variable unset, because it skips the tests.

Files: `.github/workflows/soms-auto-release.yml`, `.github/scripts/auto-release.sh` (tested by `auto-release.test.sh` beside it), and `workflow_dispatch` added to `.github/workflows/ci.yml` so the tests can be started. The update workflow cannot change files in `.github/workflows`, so an update never overwrites these.

Because this repository keeps SignuDoc's full history and changes little outside `.github/`, updates normally merge cleanly. If an update reports a clash in one of the texting files above, keep SignuDoc's version of the file and re-add our lines: the `phone` field, and the `textSigningLink(...)` call after the email it follows.

<details>
<summary>GitHub settings the workflow needs (already set)</summary>

In **Settings**, then **Actions**, then **General**: **Allow all actions and reusable workflows**; under _Workflow permissions_, **Read and write permissions** with **Allow GitHub Actions to create and approve pull requests** ticked. If SignuDoc's "Open the update workflow" button gives a 404, check these first.

</details>

## Releases

| Field       | Format                                                                                                 | Example                    |
| ----------- | ------------------------------------------------------------------------------------------------------ | -------------------------- |
| Tag         | `v<our version>`, created on `main`                                                                    | `v1.2`                     |
| Title       | `v<our version> (SignuDoc v<their version>)`                                                           | `v1.2 (SignuDoc v0.10.0)`  |
| Description | first line in bold, `**SOMS e-signatures v<our version> (SignuDoc v<their version>)**`, then the notes | `.github/releases/v1.2.md` |

Our version numbers drop a third digit that is 0: `v1.0`, `v1.1`, `v2.0`, but `v1.1.1` and `v1.4.555`. Our version moves at the same level as SignuDoc's: a SignuDoc patch (`0.9.4` → `0.9.5`) bumps our last number (`v1.0` → `v1.0.1`), a SignuDoc minor release (`0.9.x` → `0.10.0`) bumps our middle number (`v1.0.1` → `v1.1`), and a SignuDoc major release bumps our first number. A fix of our own, with SignuDoc unchanged, also bumps the last number (`v1.0.1` → `v1.0.2`). SignuDoc's own versions keep their three-digit format and appear only in the brackets. Release notes up to v1.2 are also kept in `.github/releases/`.

Releases for SignuDoc updates are published automatically. **When you publish one for a change of our own**, use the formats above (the title must name the SignuDoc version, because the next automatic release reads it), create the tag on `main`, and describe the feature in this README: how staff use it (**Using the site**), what it runs on (**How it's built**) and which files it changes. The badges at the top update themselves.

## Help

- **Using the site:** the support address shown on every signing page.
- **How SignuDoc works:** [self-hosting guide](../docs/self-hosting.md), [backup and restore](../docs/backup-and-restore.md), [API](../docs/api.md).
- **SignuDoc bugs:** [upstream issues](https://github.com/NYLLON-SOFTWARE/SignuDoc/issues).

## Maintainers

- [@untamed-jr](https://github.com/untamed-jr): Developer. Deployment, infrastructure (Vercel, Neon, Resend, Cloudflare DNS), configuration and documentation.
- Built with [Claude Code](https://claude.com/claude-code)

## License, credits and trademarks

This site runs [SignuDoc](https://github.com/NYLLON-SOFTWARE/SignuDoc), Copyright (c) 2026 Nyllon Software, used under the [MIT License](../LICENSE). As that license requires, its copyright notice and license text ship unchanged with this repository in [`LICENSE`](../LICENSE). SignuDoc also redistributes third-party components (including PDF.js under Apache-2.0 and bundled fonts) under their own licenses: see [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md) and [`LICENSES/`](../LICENSES). Keep these three files unchanged when taking updates. The Sherman Oaks Medical logo and name in `.github/assets/` belong to Sherman Oaks Medical Supplies and are **not** covered by the MIT license. The SignuDoc name and logo belong to Nyllon Software and are shown here to credit the project this site is built on. This project is not affiliated with or endorsed by DocuSign, Inc. Nothing here is legal advice: whether an e-signature is enough for a given document depends on the document.
