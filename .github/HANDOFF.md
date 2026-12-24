# Handoff for the next Claude session

Read this first, then `.github/README.md`. It holds everything needed to keep running this install without the earlier conversation.

## What this is

Sherman Oaks Medical Supplies' e-signature site, replacing DocuSign: [SignuDoc](https://github.com/NYLLON-SOFTWARE/SignuDoc) (MIT, © Nyllon Software) on Vercel.

| What                             | Value                                                                                                                                   |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Live site                        | https://sign.shermanoaksmedical.com (old `signudoc-soms.vercel.app` redirects there)                                                    |
| This repo                        | `untamed-jr/SignuDoc-SOMS`, public, deploys `main` to production                                                                        |
| SignuDoc fork (for upstream PRs) | `untamed-jr/SignuDoc`                                                                                                                   |
| Vercel team                      | Untamed Jr (`untamedjr`), `team_YIRsBXxoLafuBgzmm19R1VpE` (Hobby plan); moved there on 2026-12-24                                       |
| Vercel project                   | `signudoc-soms`, `prj_B5ei1EiI41KKWrl7UPd1Wmaefqjg`                                                                                     |
| Database / files / email         | Neon (free, pdx1, production only) / private Blob `signudoc-soms-files` / Resend (free)                                                 |
| DNS                              | Cloudflare; `sign` CNAME to Vercel, **DNS only (grey cloud)**; Resend records under `send.sign` and `resend._domainkey.sign` (verified) |
| Current version                  | See the latest release                                                                                                                  |

## Rules the owner set

- **Change as little outside `.github/` as possible.** The one exception is texting (README, "How it's built"): keep it to its own files plus one-line calls, so weekly updates merge cleanly. Keep `LICENSE`, `LICENSES/`, `THIRD_PARTY_NOTICES.md` unchanged (MIT credit).
- **Always keep the README current:** every new or changed feature is described in `.github/README.md` (staff steps, "How it's built", files changed) and in this handoff, in the same change.
- **Releases:** automatic for SignuDoc updates (`soms-auto-release.yml`). For a change of our own, follow "Releases" in the README and give the notes as copy-ready Markdown in a code block.
- **Versions:** tag `v<ours>`, title `v<ours> (SignuDoc v<theirs>)`, first line of notes bold `**SOMS e-signatures v<ours> (SignuDoc v<theirs>)**`. Drop a trailing `.0` (`v1.0`, `v1.1`, `v1.0.4`). Our version moves at the same level as SignuDoc's (patch → last number, minor → middle).
- Run Prettier on README and notes changes. Never commit secrets or customer data.
- Explain to the owner step by step, with exact clicks; they are not a developer.

## Routine: SignuDoc updates

1. Automatic since 2026-12-24 (the owner asked for no manual steps): **Update SignuDoc** opens the PR on Mondays, then **SOMS auto release** tests, merges, waits for the live deploy and publishes the release. Details in the README, "Keeping it up to date".
2. When it stops, it opens the issue "SignuDoc update needs attention" with the reason. Fix the cause and merge the update PR; the release then publishes itself (it runs on any push to `main` that changes `package.json`).
3. The Vercel preview shows "connect a database": expected, previews have no DB access. Only a failed build matters.
4. **If the run fails with a clash:** the workflow's update commits are not true git merges, so plain `git merge` uses an old base. Use the workflow's base (the `SignuDoc-Commit:` trailer, or the last SignuDoc tag): build a two-parent merge whose tree is the new SignuDoc tag plus our `.github/` files (`git merge --no-commit -s ours vX; git read-tree -u --reset vX; git checkout HEAD -- .github/...`), add trailers `SignuDoc-Version`, `SignuDoc-Commit`, `SignuDoc-Workflows-Commit`, push a branch and open a PR. That is how v0.9.7 was done (PR #3).

## Things already checked (don't re-debug)

- Daily cron jobs work (200s). Vercel's scheduler calls the deployment's own URL, not the vercel.app alias. A project route redirects the alias to the custom domain except `/api/internal/*`.
- Successful cron runs write nothing to Runtime Logs; use Logs → CDN Requests to see status codes. Hobby keeps logs 1 hour.
- Secrets `BETTER_AUTH_SECRET`, `CRON_SECRET`, `RESEND_API_KEY` are set (Sensitive, Production). Never print or recreate them without the owner.
- Session timeout: 30 min idle, 12 h max (Settings → Security). `main` is protected against deletion and force-push. Vercel fork protection is on.
- Shields.io badges sometimes return a 520; if one breaks, change its URL slightly (e.g. add `.svg`).

## Open items

- SMS signing invitations: built here (Textbelt, `TEXTBELT_API_KEY`, off without it); to be offered upstream as a PR from the fork only after it is tested live. Feature request [NYLLON-SOFTWARE/SignuDoc#299](https://github.com/NYLLON-SOFTWARE/SignuDoc/issues/299).
- Our PDF form fix was accepted upstream in SignuDoc v0.9.7.
- Optional: Vercel Pro ($20/mo) for business use; daily backups are off.
- Document policy (owner's decision, keep as written in the README): customer forms currently include card and ID details; the README lists the recommended limits.
