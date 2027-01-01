# Real Estate Broker Assistant
## Run
`npm install`, then `npm run dev`. Offline and install work only in a build: `npm run build && npm run preview`.
## Deploy (Cloudflare Pages)
1. `npm run build`
2. `npx wrangler d1 create broker-forms`
3. `npx wrangler d1 execute broker-forms --remote --file=schema.sql`
4. `npx wrangler pages project create broker-assistant`
5. `npx wrangler pages secret put BROKER_KEY --project-name broker-assistant`
6. In the dashboard, add D1 binding `DB` = broker-forms to the Pages project.
7. `npx wrangler pages deploy dist --project-name broker-assistant`
Then open the site in Chrome on Android and choose "Install app". Add a rate limiting rule for /api/forms. Check current free tier limits.
## Backup
Settings > Download backup, weekly, kept outside the phone.
## Not included
Not built:  background reminders,  .
PDFs support English text only.

## Google Forms setup (once)
1. script.google.com > New project > paste google-apps-script/Code.gs > Save > run `setup` > allow access. Copy the two form links and the Spreadsheet ID from the log. Never run setup twice.
2. console.cloud.google.com > new project > enable "Google Sheets API".
3. Google Auth Platform: configure consent screen (External, Testing) and add your Gmail as a test user.
4. Clients > Create client > Web application. Authorised JavaScript origins: http://localhost:5173, http://localhost:4173 and your deployed https address. Copy the Client ID (no secret is needed).
5. In the app: Settings > paste Client ID, Spreadsheet ID and both form links.
6. Keep the spreadsheet private. Test both form links in an incognito window.
Photos (optional): add a File upload question in the form editor. Respondents must then sign in to Google.
Do not rename form questions: the app matches them by title.
"# brokerassitent" 
