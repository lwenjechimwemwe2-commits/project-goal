# Server README

This folder contains a minimal Node/Express backend for the test-hosting app.

Env setup (copy `.env.example` to `.env` and fill values):

- `DATABASE_URL` - Postgres connection string
- `JWT_SECRET` - JWT signing secret
- `AIRTEL_API_KEY`, `AIRTEL_API_SECRET`, `AIRTEL_TOKEN_URL`, `AIRTEL_PAYMENT_URL`, `AIRTEL_CALLBACK_URL`, `AIRTEL_WEBHOOK_SECRET`
- `MTN_API_KEY`, `MTN_API_SECRET`, `MTN_TOKEN_URL`, `MTN_PAYMENT_URL`, `MTN_CALLBACK_URL`, `MTN_WEBHOOK_SECRET`

Install and run:

```bash
cd server
npm install
npm run dev
```

Docker (optional): run the app and a local Postgres with Docker Compose.

```bash
docker compose up --build
```

This exposes the backend on `http://localhost:4000` and serves the static frontend from the project root.

Payments integration:
- The `server/payments/airtel.js` and `server/payments/mtn.js` modules use configurable endpoints. Fill the token and payment URLs from your provider's merchant documentation.
- `POST /payments/initiate` will create a pending payment record and call the configured provider.
- Providers should POST to `/payments/webhook/:provider` for status notifications. The webhook verification will use the configured `*_WEBHOOK_SECRET` if set.

- `POST /payments/verify-credentials` lets you test provider token credentials without saving them. Send JSON `{ "provider": "airtel|mtn", "tokenUrl": "...", "api_key": "...", "api_secret": "..." }` and the server will attempt to exchange the credentials at the token URL and return the provider response.

Webhooks and auto-reconciliation:
- The server attempts to verify incoming webhooks using provider-specific verification logic.
- When a webhook arrives, the server will try to match an existing payment by `provider_reference`.
- If no payment matches, the server will attempt to find a host by the `recipient`/`destination` number in the webhook payload (matches `hosts.payment_number`) and create a completed payment record for that host.
- If a provider_reference exists but no host is found, the server will create an unmatched payment record (no user association) so it can be reconciled later.

Notes:
- The modules intentionally leave provider-specific details (exact auth params and field names) configurable because Airtel/MTN merchant APIs differ by region and account type. Provide sandbox credentials and endpoints to finish the concrete integration.
