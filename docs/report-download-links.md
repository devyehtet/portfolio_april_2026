# Managing report download links

Sign in at `/admin` and choose **Report links** to open `/admin/reports`.

Each of the 12 reports has a separate HTTPS download URL. Choose **Save link** after editing a report. The saved link applies immediately to new lead submissions without a deployment. **Open saved link** lets an administrator check file access; Google Drive or similar files must allow the intended visitors to view them.

Clear the URL and save to pause that report's download. Visitors can still submit their contact details and will see the saved-request message until a link is available.

Settings persist in the `report_download_links` table in the existing Turso database (local SQLite during development). The application creates this table automatically without changing existing leads. Dashboard values take precedence over `REPORT_DOWNLOAD_URLS` and `REPORT_DOWNLOAD_URL`, including explicitly empty values. Environment configuration remains the fallback for reports that have never been saved in the dashboard.

`GET` and `PUT /api/admin/report-links` require the existing admin session. Updates require a matching request origin and a known report ID. URLs are limited to 2,048 characters, require HTTPS, and cannot contain credentials. URLs are returned to visitors only after a valid lead has been saved. Existing lead download statuses describe availability when the request was submitted.

Verification: `npm run lint`, `npm run build -- --webpack`, `node --experimental-strip-types --test tests/*.test.mjs`, and `node tests/admin.integration.mjs` against local preview on port 3005. The integration test checks authentication, cross-origin rejection, invalid destinations, add/edit/clear persistence, download responses, and restoration of prior settings.
