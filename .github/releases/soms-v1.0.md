First release of Sherman Oaks Medical Supplies' own e-signature site, replacing DocuSign.

**Carries:** SignuDoc [v0.9.4](https://github.com/NYLLON-SOFTWARE/SignuDoc/releases/tag/v0.9.4), unmodified, with its full history so the weekly *Update SignuDoc* workflow merges new releases cleanly.

**Added for SOMS**
- `.github/README.md`: what the site is for, the **no-PHI / no patient documents** rule, costs, first-time setup checklist, staff how-to, and how updates work.

**Runs on**
- Vercel project `signudoc-soms` (team Sherman Oaks Medical Supplies), deploying the default branch
- Neon Postgres (free), private Vercel Blob store `signudoc-soms-files` (iad1), Resend email (free)

**Cost:** $0/yr on free plans ($240/yr once on Vercel Pro), vs. $3,500/yr for DocuSign.

> Not HIPAA-covered. Patient documents (delivery tickets, AOB, ABN, CMN, intake) stay on a BAA-covered tool.

