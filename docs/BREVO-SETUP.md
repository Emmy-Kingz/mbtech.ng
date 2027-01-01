# MBTECH 2027 — secure Brevo foundation

This release is **draft-only**, disabled by default. It cannot send email, purchase credits or enrol a Firebase user in a marketing list. All email content and recipient lists must be reviewed in Brevo. Native marketing automation, payment/order/lead transactional templates, send-credit ledger, unsubscribe reconciliation, complete CRM contact migration, and event reminders are later work requiring account configuration and tests. This avoids unwanted mail and billing risk.

## Before production

1. Revoke the key previously shared via chat. Generate a new API key in Brevo; don't paste it into chat, Git, logs or any VITE_ setting.
2. Verify the real sending address and authenticate its domain using the exact DNS records supplied by Brevo. The public website is mbtech.com.ng, but the existing contact address uses mbtech.ng; confirm which domain is actually owned and used for sending.
3. Create a dedicated marketing list populated only by explicit consent. Create a Brevo hosted sign-up form using double opt-in, with an unchecked, specific email marketing consent. Confirm that only verified opt-ins enter this list. Never import the entire CRM as marketing subscribers.
4. In Firebase Authentication, create a separate email/password worker user (not a staff admin). Add its UID in /emailWorkers/<uid> using the Firebase console. Do NOT add it to /admins or /superadmins. Only this identity can record campaign worker outcomes and list snapshots. Remove its roster document to revoke access.
5. Test deployment of Firestore rules in the emulator before deploying rules to the actual Firebase project. The revised payment rules require the updated CRM frontend: coordinate UI and rules changes, and check legacy manual payments. No Cloud Functions deployment is needed for Brevo drafts.
6. Set GitHub Actions secrets: BREVO_API_KEY, FIREBASE_WORKER_EMAIL, FIREBASE_WORKER_PASSWORD. Protect write access to main and secret-bearing workflow changes; never run the worker on pull_request triggers. The worker is deliberately limited via Firebase client rules, not a broad Admin SDK key.
7. Set repository variables: BREVO_SENDER_EMAIL, BREVO_OPTIN_LIST_ID (numeric ID of confirmed opt-in list), VITE_FIREBASE_API_KEY, VITE_FIREBASE_PROJECT_ID. The verified hosted form URL belongs in VITE_BREVO_SIGNUP_URL (a sibforms.com HTTPS URL).
8. Set VITE_EMAIL_QUEUE_ENABLED=true only after deploying rules, then redeploy Pages and test the CRM tab using a staff account. Leave BREVO_DRAFTS_ENABLED unset until a dedicated testing list, sender and worker have been verified.
9. Set BREVO_DRAFTS_ENABLED=true and run the Brevo CRM drafts workflow manually on main. Review the draft, check recipients, unsubscribe link, and verify delivery by sending a test from Brevo to an owned test inbox. No script creates live sends. Keep marketing disabled until consent and quota checks pass.
10. Review the New Year, existing subscriber, welcome and digest drafts in CRM. For individual welcome emails use a native Brevo opt-in automation; don't send the welcome-new draft as an indiscriminate broadcast. Confirm actual sender and recipients prior to live campaign scheduling.

## Operating the queue

The admin dashboard creates one deterministic draft job per newly published product or active course/event/article. Existing edits don't create repeated jobs; hidden or cancelled content is rechecked by the worker. Bulk imports intentionally do not trigger per-item email jobs. The CRM can queue a consolidated launch digest. A campaign is created as a draft, not sent.

The worker runs four times daily on standard GitHub runners, up to 20 jobs and 2,000 list records per run. This means at most 8,000 contact snapshot writes daily plus queue updates, so monitor Firestore quota and reduce frequency if needed. Contact snapshots are bounded and may be stale (including membership removals); never use them as a send authority. Actual recipients and suppression must be checked in Brevo. All provider calls time out. If a worker is interrupted or the provider response is ambiguous, jobs stay processing: inspect Brevo for a draft named MBTECH:<job ID> before manually resolving; no blind retries or automatic duplicates. Cancel is available only before a job is claimed.

GitHub scheduled runs can be delayed or disabled after inactivity. Use Actions status and manual dispatch for recovery. The integration does not consume the 300 daily email allowance until a campaign is actually sent in Brevo. Never enable paid SMS/WhatsApp or upgrade billing without explicit approval.

## Testing (no production requests)
- node --test scripts/brevo-core.test.mjs
- node scripts/brevo-worker.mjs (defaults to dry-run)
- npm run test:security (local emulator; new worker access and payment rules)
- npm run lint && npm test && npm run build
- npm run test:payments && npm run test:payment-webhook
- npm run check:seo && npm run check:performance && npm run test:a11y && npm run test:mobile

All credentialed operations remain disabled until the steps above are completed.
