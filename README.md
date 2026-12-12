# Visa Undertaking Form

Client-only Next.js App Router application with React Hook Form, Zod, Tailwind, a shadcn-style Radix button, pdf-lib and a locally bundled PDF.js worker. Applicant values live only in React memory. There is no backend, analytics, storage or external runtime asset service.

## Original PDF template

The supplied original is bundled unchanged at `public/templates/visa-undertaking-form.pdf`. Its verified, SHA-256-bound coordinate map is at `public/templates/coordinates.json`. The document is a single unrotated US Letter page (612 × 792 PDF points).

The generator overlays both applicant-name locations, passport number, nationality, birth date, Bangladesh address, purpose, return country, and combined place/date. All original declarations, tables, signature lines and the instruction for parents are preserved. No replacement template or generated signature is used.

The original has one narrow address row and limited name/place spaces. Text shrinks down to 9pt where needed. Values that cannot fit cause an inline error and disable export; no value is silently truncated. Use an accurate concise address and signing location. Unsupported characters produce an explicit error; use passport Latin spelling. The overlay font is embedded Helvetica.

To replace the template later, inspect it visually and update every overlay box in the mapping. Coordinates use the bottom-left origin and describe a blank rectangle with x, y, width, height and fontSize. Update templateSha256 with the lowercase SHA-256 of the new original. The application checks hash, page bounds and text fit, but a maintainer must visually verify that boxes cover blank spaces without touching existing text.

## Interface

Short fields are grouped into bordered sections with two columns: name/passport, nationality/birth date, purpose/return country and signing place/date. Address and custom purpose use the full row. At widths below 360px fields stack. Tablets and phones below 960px use Form/Preview tabs and a fixed download/print bar; desktop uses a sticky document viewer. Dates use native browser calendar pickers, with date of birth capped at today. The browser controls the input's locale format; the helper and PDF always show DD/MM/YYYY. Preview starts at fit-to-width for readable text, with fit-to-page, zoom and fullscreen controls.

Nationality suggestions contain adjectives such as Bangladeshi, Indian and British. Return country retains country names such as Bangladesh and India. English nationality data is bundled locally from [i18n-nationality](https://github.com/sourcecode911/i18n-nationality), with normalized territory labels; its MIT notice is included in `licenses/i18n-nationality.txt` and `public/licenses/i18n-nationality.txt`.

The footer includes the unchanged original PDF download, the user-specified application/appointment/status links and the Sudipta Roy credit. External links open only on user interaction, in a new tab with `noopener noreferrer`. No external resources or third-party pages are loaded automatically.

## Development

Use Node.js 24 LTS (or supported Node.js 26) and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No environment variables, API keys or database are required. `postinstall` copies PDF.js workers, CMaps, standard fonts and WASM resources from the installed package to `public/pdfjs`. Fonts for the interface use system fonts; no Google Fonts requests occur. Do not enter real applicant data on a development server; Next.js development tooling itself uses a development connection.

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

The static website is produced in `out/`. `npm start` serves that export locally at http://127.0.0.1:4173 for preview. Deploy on Vercel for the configured security headers. PDF content is never rendered through HTML screenshots.

## Vercel

The project is built with Next.js and deployed as a static site on Vercel. The included `vercel.json` disables the server framework adapter (`framework: null`) and sets `npm run build`, output directory `out`, and security headers. Use Vercel's Other/static preset; its Next.js server adapter expects server-build manifests instead of this export. No application environment configuration is required. The original PDF and verified mapping are included. Other hosts must apply equivalent HTTP headers. A build-generated hash policy permits only the exact inline bootstrap scripts emitted by that production build, in addition to same-origin script files. External requests, inline event handlers, framing and form submissions are blocked. See [SECURITY.md](SECURITY.md) for the protections and their limits.

The GitHub repository is https://github.com/devsudipta/indian-visa-undertaking-form. The dedicated Vercel project is linked to it so future pushes to the production branch can deploy automatically. Do not commit `.env*`, `.vercel/`, generated output, credentials or applicant information. The application requires no runtime secrets.

CI runs least-privilege, commit-pinned actions for lint, types, tests, the production build, browser security checks, and dependency advisory checks. Dependabot proposes weekly npm and GitHub Actions updates. Enable account two-factor authentication and protected-branch review in the GitHub/Vercel dashboards as appropriate for the project.

## Printing and privacy

Download and printing regenerate through the same pdf-lib engine used by the 250ms debounced preview. Outdated preview work cannot replace newer results. Rendering documents and Blob URLs are released when unused. Print opens the generated PDF in a new tab for the viewer's native print button or Ctrl/Cmd+P. This manual fallback is consistent across browsers; the app never reports print success. Choose US Letter and actual size, and disable any viewer-added print headers/footers where applicable. Mobile browsers may offer sharing or saving instead.

Only static assets are fetched. Applicant values are not placed in HTTP requests, URLs, logs, cookies or browser storage. Downloads are explicit user actions and save a file on the user's device. Browser/OS form autofill and PDF viewer behavior are outside the application's storage controls. Full reload restores blank fields with Tourism and Bangladesh defaults. Theme choice is also memory-only.

## Verification scope

Run `npm test` for validation and PDF tests, and `npm run test:browser` after `npm run build` for browser tests (installed Microsoft Edge). Ten Node tests cover calendar dates, nationality/country distinction, passport characters, conditional purpose, trimming, filenames, template identity, one-page output and overflow. The real-template test confirms that every original text item remains at its original position, both name locations are filled, dates are formatted, and the signature area is untouched.

Eight browser tests cover reset confirmation, theme switching, custom purpose, completion, reload clearing, download gating, rendered PDF preview, real PDF download, print fallback, native date inputs, nationality suggestions, footer link destinations, unchanged original download, and responsive widths 320, 360, 390, 768, 820, 1024 and 1440px. They check sample applicant values do not appear in requests or local/session storage and cookies, and that resource links trigger no external requests on page load. The original and a filled sample have also been rendered and visually inspected for alignment.

The browser tests verify opening the generated PDF for printing, not physical print completion. Browser-native dialogs and downloading/printing on real mobile devices still depend on the browser and OS.
