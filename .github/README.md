# Sherman Oaks Medical Supplies — e-signatures (SignuDoc)

Our own e-signature site, replacing DocuSign. Staff upload a PDF, place fields, and email signing links; signers sign on any device without an account; everyone gets a sealed PDF with an audit certificate.

It runs [SignuDoc](https://github.com/NYLLON-SOFTWARE/SignuDoc) (MIT licensed, unmodified) on our own Vercel account, with a Neon Postgres database, a private Vercel Blob file store and Resend for email.

> [!WARNING]
> **What may and may not go into a document here.** Sherman Oaks Medical Supplies sells to private, cash-pay customers (card, check, cash) and does not bill insurance. Signed documents are stored in our database and file store and emailed to every signer, so:
> - **Never enter full card numbers, CVV codes or card expiry dates** in a document or field. That would put card data outside our payment processor and break PCI DSS rules. The last 4 digits and the billing ZIP are fine.
> - **Avoid full ID numbers** (driver's license, passport). Record that ID was checked, or the last 4 digits. A full ID number is "personal information" under California's data-breach law.
> - **No diagnoses, prescriptions or medical conditions.** Even without insurance, California's medical-privacy law (CMIA) can apply to a health-care supplier's customer records. Describe the product sold, not why the customer needs it.
> - **No insurance or Medicare information.** If we ever start billing insurance, HIPAA applies and those documents need a tool that signs a Business Associate Agreement (BAA). This site does not have one.

## What it's for

| ✅ Use SignuDoc for                                          | ❌ Never put in a document                                |
| ------------------------------------------------------------ | --------------------------------------------------------- |
| Customer sales and rental agreements, receipts, return forms | Full card numbers, CVV, card expiry dates                  |
| Customer name, address, phone, email, billing ZIP            | Full driver's license or passport numbers                  |
| Vendor and supplier contracts, NDAs, purchase orders, quotes | Diagnoses, prescriptions, medical conditions               |
| Employee offer letters, HR policies, W-4/I-9 acknowledgements | Insurance, Medicare or Medi-Cal numbers or claims          |
|                                                              | Wills, court documents, notarized documents                |

When in doubt, ask the administrator before sending.

## Addresses

| What                | Where                                                                 |
| ------------------- | --------------------------------------------------------------------- |
| The site            | `https://sign.shermanoaksmedical.com` (Vercel project `signudoc-soms`; the old `signudoc-soms.vercel.app` redirects here) |
| Vercel team         | Sherman Oaks Medical Supplies                                         |
| Code                | this repository; every push to `main` deploys to production          |
| Upstream project    | <https://github.com/NYLLON-SOFTWARE/SignuDoc>                         |
| Verify a signed PDF | `<site>/verify`                                                       |

## What it costs

About 100 documents a month fits inside the free plans (they carry roughly 250 a month).

| Service            | Plan               | Cost per year |
| ------------------ | ------------------ | ------------- |
| Vercel (hosting)   | Hobby, free        | $0            |
| Neon (database)    | Free               | $0            |
| Vercel Blob (files)| included in Vercel | $0            |
| Resend (email)     | Free (3,000/month, 100/day) | $0   |
| **Total**          |                    | **$0**        |

Vercel limits its Hobby plan to personal, non-commercial use. For a business the right plan is **Vercel Pro, $20 a month ($240 a year)**: upgrade the team under Vercel, Settings, Billing. Nothing else changes.

Watch the **100 emails a day** limit on Resend's free plan: one two-signer document uses about five emails. Free plans never bill for going over; they stop until the month resets.

## First-time setup checklist

Done by the deployment:

- [x] Repository with SignuDoc v0.9.4 and its full history (so updates merge cleanly)
- [x] Vercel project linked to this repository
- [x] Neon Postgres database, private Blob store and Resend email connected
- [x] Database tables created by the first build

Still to do, by a person:

1. **Claim the site straight away.** Open the site; it opens on `/setup`. Enter the organization name `Sherman Oaks Medical Supplies`, the support email, and create the administrator account with your own password. The first visitor becomes the administrator.
2. **Turn on two-step sign-in** for yourself, then under Settings require it for everyone.
3. **Settings, Organization:** upload the logo, set the brand color, set who may create accounts (choose "people at your email domains": `shermanoaksmedical.com`), and set how long finished documents are kept.
4. **Lock down the database secrets** (clears the yellow "Needs Attention" badge): see [Database variables marked "Needs Attention"](../docs/self-hosting.md#database-variables-marked-needs-attention). Do this before staff start using it.
5. **Email from our own domain** (needed before sending to anyone outside): under Settings, Organization, set "Send email from" to `notifications@sign.shermanoaksmedical.com`, then add the DNS records the page lists wherever `shermanoaksmedical.com` DNS is managed. Until then email reaches only the Resend account's own address, which is fine for a test send to yourself.
6. **Optional:** a nicer address such as `sign.shermanoaksmedical.com` for the site itself: add it under the Vercel project, Settings, Domains, then redeploy.

## Everyday use (staff)

1. Sign in, then **New document** and upload a PDF (PDF only, one per envelope).
2. Add signers in signing order, plus anyone who only needs a copy.
3. Drag fields onto the page (signature, initials, date, name, text, checkbox, dropdown) and assign each to a signer.
4. Check the document against the rules above (no full card numbers, ID numbers or medical details), then **Send**.
5. Follow it on the dashboard. Reminders go out automatically; void, remind or correct a signer's email from the envelope page.
6. When it's done everyone gets the sealed PDF and audit certificate by email; it's also on the dashboard.

Documents you send every week: open a finished envelope and choose **Save as template**.

## Keeping it up to date

The **Update SignuDoc** GitHub Actions workflow runs every Monday, merges the newest SignuDoc release on a branch, and opens a pull request. Vercel builds a preview; merge the pull request to go live. Because this repository keeps SignuDoc's history and our only change is this README (in `.github/`), updates merge cleanly.

This needs GitHub Actions turned on for this repository (done once, already set): *Settings, Actions, General*, then **Allow all actions and reusable workflows**, and under *Workflow permissions* **Read and write permissions** with **Allow GitHub Actions to create and approve pull requests** ticked. If SignuDoc's "Open the update workflow" button gives a 404, check these first.

To take an update: open the pull request the workflow made, check the Vercel **Preview** link, then **Merge pull request**. Vercel deploys it and applies any database changes. To check for an update right away: *Actions, Update SignuDoc, Run workflow*.

Releases of this repository follow this format (see [Releases](../../releases) and `v1.0` as the example):

| Field       | Format                                                    | Example                                      |
| ----------- | --------------------------------------------------------- | -------------------------------------------- |
| Tag         | `v<our version>`, created on `main`                       | `v1.0`                                       |
| Title       | `v<our version> (SignuDoc v<their version>)`              | `v1.0 (SignuDoc v0.9.4)`                     |
| Description | first line in bold: `**SOMS e-signatures v<our version> (SignuDoc v<their version>)**`, then the notes | see `.github/releases/v1.0.md` |

Our version numbers drop a third digit that is 0: `v1.0`, `v2.0`, `v1.1`, `v2.1`, but `v1.1.1`, `v1.4.1`, `v1.4.555`. Release notes are kept in `.github/releases/v<our version>.md`. SignuDoc's own versions (such as `v0.9.4`) keep their three-digit format and live only in the brackets.

## Help

- Using the site: the support address shown on every signing page.
- How SignuDoc works: [self-hosting guide](../docs/self-hosting.md), [backup and restore](../docs/backup-and-restore.md), [API](../docs/api.md).
- SignuDoc bugs: [upstream issues](https://github.com/NYLLON-SOFTWARE/SignuDoc/issues).

SignuDoc is not legal advice; whether an e-signature is enough for a given document depends on the document. SignuDoc is © Nyllon Software, [MIT licensed](../LICENSE), and is not affiliated with DocuSign.


## Maintainers

- [@untamed-jr](https://github.com/untamed-jr): Developer. Deployment, infrastructure (Vercel, Neon, Resend, Cloudflare DNS), configuration and documentation.
- Built with [Claude Code](https://claude.com/claude-code)
