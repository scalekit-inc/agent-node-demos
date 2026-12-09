/**
 * Scalekit User Verification — Node.js
 * Uses the EXACT code samples from the docs to validate them:
 * https://docs.scalekit.com/agentkit/user-verification/
 *
 * Usage:
 *   npm install
 *   npx tsx user_verification.ts <userId> <connector>
 */

import { createServer } from "node:http";
import { URL } from "node:url";
import { parseArgs } from "node:util";
import "dotenv/config";

// ============================================================================
// Doc Step 1: Set up your environment (EXACT from docs)
// ============================================================================
import { ScalekitClient } from "@scalekit-sdk/node";
import crypto from "node:crypto";

const scalekit = new ScalekitClient(
  process.env.SCALEKIT_ENVIRONMENT_URL!,
  process.env.SCALEKIT_CLIENT_ID!,
  process.env.SCALEKIT_CLIENT_SECRET!,
);

// ============================================================================
// CLI args (test harness)
// ============================================================================
const { positionals } = parseArgs({ allowPositionals: true });

const [userId, connector] = positionals;
if (!userId && !connector) {
  console.error("Usage: npx tsx user_verification.ts <userId> <connector>");
  process.exit(1);
}

const VERIFY_PORT = 9000;

async function main() {
  // Pre-step: get or create connected account to check status
  const accountResponse = await scalekit.actions.getOrCreateConnectedAccount({
    connectionName: connector,
    identifier: userId,
  });
  const connectedAccount = accountResponse.connectedAccount!;
  console.log(`Connected account: ${connectedAccount.id}  status=${connectedAccount.status}`);

  // ConnectorStatus.ACTIVE = 1
  if (connectedAccount.status === 1) {
    console.log(`${connector} is already ACTIVE`);
    return;
  }

  console.log(`${connector} is not connected: status=${connectedAccount.status}\n`);

  // ==========================================================================
  // Doc Step 2: Create the magic link with verification params (EXACT from docs)
  // ==========================================================================

  // Generate a state value to prevent CSRF
  const state = crypto.randomUUID();
  // Store state in a secure, HTTP-only cookie to validate on callback

  const { link } = await scalekit.actions.getAuthorizationLink({
    identifier: userId,                        // current user id or email
    connectionName: connector,                    // e.g. 'gmail'
    userVerifyUrl: `http://localhost:${VERIFY_PORT}/user/verify`,
    state,
  });

  console.log(`Click the link to authorize ${connector}: ${link}`);
  console.log("Waiting for you to complete authorization...\n");

  // ==========================================================================
  // Doc Steps 3 & 4: Build the verify route / Confirm the user's identity
  // ==========================================================================
  await new Promise<void>((resolve) => {
    const server = createServer(async (req, res) => {
      const url = new URL(req.url!, `http://localhost:${VERIFY_PORT}`);
      const auth_request_id = url.searchParams.get("auth_request_id") ?? "";
      const returnedState = url.searchParams.get("state") ?? "";

      console.log(`[verify] auth_request_id=${auth_request_id}`);
      console.log(`[verify] state matches: ${returnedState === state}`);

      // Doc Step 4: Confirm the user's identity (EXACT from docs)
      // Get auth_request_id and state from URL query params
      // Read the stored state from the cookie

      // 1. Validate the state query param matches the state stored in the cookie
      // 2. Call Scalekit to verify the user identity
      const { postUserVerifyRedirectUrl } =
        await scalekit.actions.verifyConnectedAccountUser({
          authRequestId: auth_request_id,
          identifier: userId,     // must match what was stored at link creation
        });
      console.log('Redirect user to:', postUserVerifyRedirectUrl);

      const redirectUrl = postUserVerifyRedirectUrl || process.env.SCALEKIT_ENVIRONMENT_URL!;
      res.writeHead(302, { Location: redirectUrl });
      res.end();

      server.close();
      resolve();
    });

    server.listen(VERIFY_PORT, "localhost");
  });

  const postVerifyResponse = await scalekit.actions.getOrCreateConnectedAccount({
    connectionName: connector,
    identifier: userId,
  });
  const postVerifyAccount = postVerifyResponse.connectedAccount!;
  console.log(
    `[post-verify] Connected account: ${postVerifyAccount.id}  status=${postVerifyAccount.status}`,
  );

  if (postVerifyAccount.status === 1) {
    console.log("Verified! Connection is now ACTIVE.");
  } else {
    console.log(`Verification completed, but status is still ${postVerifyAccount.status}.`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
