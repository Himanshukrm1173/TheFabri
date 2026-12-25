# The Fabri enquiry API

The Express server accepts same-origin JSON submissions on `POST /api/inquiries` for the studio and `POST /api/gift-orders` for Gifts. Neither endpoint has a public read or list route. Opening a form or a WhatsApp link alone does not create a submission. The customer reviews and sends the WhatsApp draft in their own app.

## Run and verify

1. From the repository root, run `npm run build`, then `npm test`. Use Node.js 22 or later for the tests. The tests isolate database settings, exercise failures and simulate SMTP acceptance with an offline JSON capture. They cannot confirm real inbox delivery.
2. Set `MONGO_URI` on the server to a private MongoDB database with acknowledged, journaled writes. Local development defaults to `mongodb://127.0.0.1:27017/the_fabri`. Use a separate database for testing.
3. Run `npm start`. The Node process serves the built frontend and API together. Use `BIND_HOST=127.0.0.1` for local-only access. The default `PORT` is `5050`. The health endpoint reports whether MongoDB is connected. Restart the server if the initial database connection failed.
4. On a separate static host, route both form paths to this Node server over HTTPS before the single-page fallback. Static files alone provide the WhatsApp draft but cannot store requests or send notifications. Exclude request bodies, headers and WhatsApp URLs from analytics and access logs. Apply per-client rate limits at the edge. The process also limits valid requests to 30 per minute per connecting IP, which may be a shared reverse proxy.

## Private notifications

Set values in the hosting provider's server environment or an ignored `backend/.env` file. Keep them out of frontend variables, source control and build output.

| Variable | Purpose |
| --- | --- |
| `STUDIO_ENQUIRY_TO` | One private inbox for both forms. Change this to switch inboxes. |
| `SMTP_FROM` | Sender address approved by the mail provider. |
| `SMTP_HOST`, `SMTP_PORT` | SMTP submission host and port. Use 465 for implicit TLS or 587 for required STARTTLS. |
| `SMTP_USER`, `SMTP_PASS` | SMTP credentials for the sending account. Use a dedicated provider credential. |
| `ENQUIRY_MAIL_ENABLED` | Leave disabled until the sender, credentials and outbound SMTP access are verified. Set to `true` to opt in, then restart the server. |

An inbox address alone cannot send email. A configured sender can notify a different inbox. No automated email goes to the customer. Changing the recipient does not change the sender credentials. The mailer sends a plain-text copy only after a new durable submission, using the business recipient configured on the server.

## Receipts and recovery

Each explicit submission needs a fresh UUID v4 as `requestId`. Send `name` (1–80 characters), `phone` (7–15 digits with optional punctuation), `message` (1–1,500 characters) and optionally `email` and `deliveryDate` (YYYY-MM-DD). Studio requests include `service`. Gifts require `occasion` and `packageId`. The server reads the price from `src/gift-prices.json`.

A 201 response contains only `success`, `receipt` and `emailCopy`. The receipt confirms storage. Use authorised database access to look it up in `studio_inquiries` or `gift_orders`. New studio requests are isolated from the older `inquiries` collection. Restrict access to the team that handles enquiries and set an appropriate retention period.

| `emailCopy` | Meaning |
| --- | --- |
| `unavailable` | Mail was disabled or incompletely configured. |
| `pending` | The attempt is in progress or the final status could not be recorded. |
| `accepted` | The SMTP server accepted the copy. Inbox delivery is unconfirmed. |
| `failed` | SMTP acceptance could not be confirmed. The enquiry is still saved. |

For a timeout, retry the unchanged form with the same request ID. The original receipt is returned without sending another copy. A changed request under the same ID returns 409. Review failed or stale pending copies privately before any manual follow-up. No retry automatically resends email.

Invalid input returns 400, an oversized body 413, too many submissions 429 and an unconfirmed database write 503. Keep the customer's draft available for retry or WhatsApp on any unconfirmed submission. The server does not collect payment or send WhatsApp messages.

## Private local studio

Use a dedicated local MongoDB database and a private directory outside this repository. Set `STUDIO_ADMIN=local`, `BIND_HOST=127.0.0.1` and `STUDIO_LOCAL_DIR` to the absolute path of that directory. Start the server and open `http://127.0.0.1:5050/studio-admin/` using the configured port. Do not expose this route through a tunnel or proxy. Use a trusted machine with access restricted to the database and its files.

On first start, each founder gets a separate private access file. Save the password in a password manager, add the setup key to an authenticator and remove the plain-text file once both are secured. Use separate accounts. Both can manage projects, read receipts and prepare quotations. Early permanent deletion needs the account password and a current authenticator code. Ownership transfers and access removals require both founders. The private quotation is a working template. Save a reviewed copy as PDF before leaving it.

The portfolio starts with the built-in selection. Drafts are private in the dashboard. Moving an item to the bin removes it from the catalogue for visitors on refresh. Restoring it creates a draft. After 30 days the server clears expired entries and cleans up unused managed uploads. Built-in files, screenshots and the edited showreel remain in the website files. Remove any withdrawn material from those assets separately before publishing. Back up the private directory and MongoDB together.

## Dedicated Supabase project

The Mac preview can use the private Postgres schema in the dedicated The Fabri project. The migration in the repository creates a restricted role with no login by default. Only provision that role through a trusted operator. The running site never needs a database owner password, public enquiry table or service-role API key. Server-only configuration uses STUDIO_DATABASE=supabase, SUPABASE_PROJECT_REF, SUPABASE_POOLER_HOST (Mumbai session pooler, port 5432) and STUDIO_DB_PASSWORD for fabri_runtime. Use verified TLS with the bundled Supabase Root 2021 CA, obtained from https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt. Review CA rotation before expiry in April 2031.

The local preview uses a per-directory macOS Keychain entry and private activation marker. Keep this directory outside the project. When active, both enquiry types, the portfolio, media records and new activity use Supabase. No older enquiries or founder credentials are copied. The private local dashboard continues to use MongoDB for founder authentication, two-person approvals and the local enquiry archive. On database failure new submissions return an error. Do not silently redirect new enquiries to a different store. Back up both databases and the private directory separately.

## Cloudinary media

The approved launch files live in The Fabri/Portfolio as authenticated media. The preview can stream these from a private portfolio-links.json file in STUDIO_LOCAL_DIR with STUDIO_PORTFOLIO_CLOUD=true. Keep signed links outside Git and outside the browser. Bundled originals remain an offline fallback. Only the media identifiers in portfolio-media.json are tracked. The optimised showreel is a separate copy.

New dashboard uploads stay local until access for writes is enabled. On the Mac use the separate media setup launcher. It verifies the environment and Free plan before storing credentials in Keychain. For a separately configured server, provide CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET only to the backend, with STUDIO_CLOUDINARY_ENABLED=true. New uploads require a recent Free-plan check with at least one credit remaining, use authenticated delivery in The Fabri/Studio and are served through the published-project check. Account usage is shared across folders. A preflight check cannot guarantee future bandwidth availability. Do not remove credentials needed to serve existing media.

## Local assistant

The assistant answers from the shared studio guide. For creative requests it can ask an already installed Ollama instance at 127.0.0.1 on port 11434 to choose from approved suggestions with gemma3:4b. It falls back to the guide when the model is busy or offline. Set `STUDIO_LOCAL_AI=off` to use only the guide. No external model key is required.

## Mac Gmail connection for the private preview

The optional Gmail connector sends one test code to the Gmail inbox configured in the private backend environment. The same mailbox is the sender and recipient. With 2-Step Verification turned on, create a dedicated Google app password for The Fabri. Keep the password and setup code inside the local prompt. Never paste them into a chat, ticket or source file.

Use the Mac launcher next to the repository, or run `node scripts/connect-gmail.js` from the backend in a terminal with the preview’s absolute `STUDIO_LOCAL_DIR`. Type `CONNECT` and follow the prompts. A correct inbox code within ten minutes saves the password in macOS Keychain and writes a non-secret activation marker in that private directory. The marker is specific to the directory and recipient. To turn off notifications, run the same launcher and type `DISCONNECT`, then revoke the password in Google.

The local server requires `STUDIO_ADMIN=local`, `BIND_HOST=127.0.0.1`, `STUDIO_GMAIL_KEYCHAIN=true` and `ENQUIRY_MAIL_ENABLED=true`. It checks activation for each new submission. Without the verified marker, notifications stay off, even if unrelated SMTP settings exist. Only newly stored enquiries are eligible. The dashboard distinguishes mail server acceptance from inbox delivery. Keychain access is local to the Mac and does not configure a hosted sender.

## Founder sign-in on the review Mac

The local dashboard uses Supabase Auth once both named founders have passed sign-in verification. This does not grant Dashboard access to the Supabase project or change project ownership. The local server selects the exact email and Supabase user ID for the chosen founder. A new registration or matching display name cannot grant access. The browser only receives an HTTP-only session cookie. The local two-hour limit, authenticator requirement for sensitive actions, suspension checks and two-founder approvals remain in force. MongoDB stores the private identity mapping and existing governance state. No dashboard route is available from a public host.

Run the local setup launcher with the preview running. Its private configuration in STUDIO_LOCAL_DIR/founder-setup.json is outside the checkout and contains the publishable key and two approved email addresses. The privileged key is needed once in the hidden prompt only. Create a temporary secret key in the dedicated project and remove it after success. Never paste it into a shell command or save it in the website. The setup uses admin-confirmed accounts and sends no messages. Check both addresses carefully. Only the project operator should run this step. If interrupted, keep the protected founder-start folder and rerun the launcher. Never overwrite an unrelated account or reuse another project's keys.

Give each founder only their own temporary password privately. They choose a new password at first sign-in, then sign in again. The temporary password stops working after the change. Remove the spent temporary file after verification. Keep the original authenticator safe for protected actions. Do not distribute old access files. The dashboard denies access if Supabase cannot verify the account after activation. A password reset requires a verified operator while no outbound Auth email provider is configured.
