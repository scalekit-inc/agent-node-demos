# User Verification Demo (Node.js)

This example verifies that a user controls a connector account (for example, Gmail) using Scalekit.

## Prerequisites

- Node.js 18+ (20+ recommended)
- A Scalekit tenant and client credentials
- A connector configured in your tenant (for example `gmail`)

## Setup

```bash
git clone https://github.com/scalekit-inc/agent-node-demos.git
cd agent-node-demos
cd user_verification
npm install
cp .env.example .env
```

Update `.env` with your real values:

```env
SCALEKIT_CLIENT_ID=...
SCALEKIT_CLIENT_SECRET=...
SCALEKIT_ENVIRONMENT_URL=https://<your-tenant>.scalekit.dev
```

## Test the flow

Run with a user identifier and connector name:

```bash
npx tsx user_verification.ts <userIdOrEmail> <connector>
```

Example:

```bash
npx tsx user_verification.ts alice@example.com gmail
```

You can also use the npm script:

```bash
npm run start -- alice@example.com gmail
```

## What to expect

1. The script checks connection status for the provided user + connector.
2. If already connected, it prints `<connector> is already ACTIVE` and exits.
3. If not connected, it prints a magic link. Open it in your browser.
4. Complete provider consent. The provider redirects back to:
   `http://localhost:9000/user/verify?...`
5. The local verify endpoint confirms identity and finishes the flow.

Success output includes:

- `state matches: true`
- `Verified! Connection is now ACTIVE.`

## Quick re-test

- First run usually performs the full authorization flow.
- Second run with the same user + connector should report `already ACTIVE`.

## Troubleshooting

- `Usage: npx tsx user_verification.ts <userId> <connector>`:
  You did not pass both required arguments.
- Credential/auth errors:
  Recheck `.env` values and ensure your client has access to the configured connector.
- Callback issues:
  Make sure port `9000` is available on your machine.
