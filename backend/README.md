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
