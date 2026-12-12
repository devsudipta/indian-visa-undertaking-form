# Security policy

Applicant information is handled only in browser memory. No account, database,
server API, analytics, applicant cookies, or browser storage is used. Explicit
PDF downloads save files to the user's device. External links receive no referrer
and never include form values.

## Production protections

- The deployment is a static export; there is no application server processing
  applicant data.
- Vercel supplies HTTPS. HSTS requests HTTPS for future visits for one year.
- Response headers block framing, MIME sniffing, external connections, embedded
  objects, unwanted device permissions, and cross-origin access to app resources.
- Every production HTML page receives a build-generated hash-based script CSP
  before any script. Only same-origin scripts and the exact Next.js inline
  bootstrap scripts from that build are permitted. Inline event handlers and
  injected inline scripts are blocked.
- The HTTP CSP is the baseline policy. Its bootstrap exception is narrowed by
  the stricter per-page hash policy; browsers enforce both policies together.
  Inline styles remain permitted for React's progress and PDF canvas sizing.
- The PDF is matched to its coordinate mapping by SHA-256. Output values are
  validated, measured, and rejected if they cannot fit. The signature is blank.
- Printing opens a locally generated Blob PDF with its opener detached. Blob
  URLs and PDF rendering tasks are released when no longer needed.
- CI runs validation, browser, production build and dependency advisory checks.
  Dependency-update proposals run weekly. CI has read-only repository access;
  third-party actions are pinned to commit SHAs.

## Maintenance and limits

Run `npm audit`, review dependency update proposals, and apply supported security
releases promptly. Build with `npm run build` so the HTML security policy is
generated; do not publish a raw `next build` export without this step.
The CSP postprocessor depends on Next.js static HTML and must be covered by
browser tests when upgrading Next.js. For other hosts, apply equivalent HTTP
headers; the local test server applies Vercel's configured headers.

No application can guarantee complete security. Browser extensions, a compromised
device or hosting account, OS downloads, and third-party visa portals are outside
this utility's control. Deployment access controls, domain ownership and GitHub
branch protection are account settings, not application-code guarantees.

Please report vulnerabilities privately using this repository's GitHub security
advisory reporting when available. Do not put passport numbers or real applicant
information in public issues, pull requests, or logs.
