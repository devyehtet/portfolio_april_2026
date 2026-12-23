This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Environment

Copy `.env.example` to `.env.local` and fill in your Formspree, tracking, and Meta values before testing forms or Meta Conversions API:

```bash
cp .env.example .env.local
```

Forms use Formspree through `FORMSPREE_ENDPOINT`. Add
`NEXT_PUBLIC_TOOLKIT_CHECKOUT_URL` only after you have a live payment link; until
then, the toolkit page uses the manual payment and email delivery flow.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Report download landing page and lead dashboard

Open `/reports` for the public report library and `/admin` for the private lead
workspace. Name, email, phone, company, and report choice are validated on the
server. Valid requests are saved to the lead database. When a configured download
URL exists, the visitor is redirected after saving. Otherwise their request is
saved with an “Awaiting link” status and the page explains that the download is
not available yet. Database failures never unlock downloads.

### Local admin access

```bash
node scripts/create-admin.mjs
npm run build -- --webpack
npm start -- --hostname 127.0.0.1 --port 3005
```

The setup script generates a random administrator password, writes only its
bcrypt hash to `.env.local`, and puts the local login details in
`.data/admin-login.txt`. Both files are private and excluded from Git. It does not
overwrite existing credentials. Use `node scripts/create-admin.mjs --rotate` and
restart the server to rotate the password and invalidate previous sessions.
Never commit or upload `.data/admin-login.txt` or `.env.local`.

The dashboard supports search across contact fields, report and UTC date filters,
25-row pagination, refresh, and CSV export of all matching rows across pages.
Each row has a Delete button. A confirmation displays the lead name, email, and
report before permanently deleting that single request. Cancel keeps the record.
The API requires an authenticated admin session, same-origin request, valid lead
ID, and explicit confirmation. Counts, pagination, and future CSV exports refresh
after deletion; previously downloaded CSV files are not changed.
Exports are capped at 50,000 rows per request; narrow the filters for larger lists.
CSV uses UTF-8 with a BOM, proper quoting, and spreadsheet formula neutralization.
Admin pages and API responses are private/no-store and noindex. Public analytics
and advertising scripts do not render on admin pages. Login sessions expire after
12 hours; sign-out revokes them in the database. Login attempts are rate limited.

### Lead storage and deployment

Local preview uses SQLite at `.data/leads.db`. Leads persist across server
restarts. This folder must remain private and must not be served as public files.
Use a persistent hosted **libSQL** database for Vercel: set `TURSO_DATABASE_URL`
and `TURSO_AUTH_TOKEN`, plus `ADMIN_USERNAME` and `ADMIN_PASSWORD_HASH`. If copying
a bcrypt hash to a dotenv file, escape `$` as `\$`; when entering it directly in
a hosting dashboard, use the raw hash. Never use NEXT_PUBLIC variables for these
settings. Schema creation runs automatically on the first database request.

The app refuses to use local file storage on Vercel if the remote database is not
configured. A self-hosted deployment may use a persistent local volume via
`LEADS_DATA_DIR`. Back up and restrict access to the database as it contains
personal contact details. For local file backups, stop the server before copying
the database files. Protect remote backups through your database provider.

New leads are saved to this database. Historical Formspree submissions are not
automatically imported. Optional email notifications can be enabled with
`REPORT_EMAIL_NOTIFICATIONS=true` and the existing Formspree configuration; an
email notification failure does not undo or block an already saved request.

### Download configuration

Set `REPORT_DOWNLOAD_URL` for one shared destination, or `REPORT_DOWNLOAD_URLS`
to a JSON object with individual report destinations. Use HTTPS URLs:

```dotenv
REPORT_DOWNLOAD_URLS='{"travel-tourism":"https://example.com/your-report"}'
```

Report IDs: `travel-tourism`, `financial-services`, `ecommerce`, `food-grocery`,
`housing`, `healthcare`, `visa-employment`, `education`, `beauty-lifestyle`,
`telecom-digital`, `logistics`, `business-investment`. Titles are maintained in
`lib/report-access.ts`. Actual download links are returned only after saving a
valid request. Recipients can share the external link after access; use
access-controlled file hosting when ongoing document authorization is required.

### Verification

```bash
node --experimental-strip-types --test tests/*.test.mjs
npm run lint
npm run build -- --webpack
# With the local preview running and email notifications disabled:
node tests/admin.integration.mjs
```

The integration test uses the local admin credentials and temporary fake records.
It checks authorization, durable capture, pagination, filters, CSV contents, and
logout, then removes only its own test records. It sends no real emails.
