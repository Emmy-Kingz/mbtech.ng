# MBTECH 2027 — secure Brevo foundation

This release is **draft-only**, disabled by default. It cannot send campaigns or transactional messages. When enabled, it can send Brevo's double-opt-in confirmation only for a lead who checked an explicit, unchecked-by-default consent box. It cannot buy credits. Campaigns still require review in Brevo. Legacy CRM records without consent evidence are never imported as subscribers.

## Before production

1. Revoke the key previously shared via chat. Generate a new API key in Brevo; don't paste it into chat, Git, logs or any VITE_ setting.
2. Verify the real sending address and authenticate its domain using the exact DNS records supplied by Brevo. The public website is mbtech.com.ng, but the existing contact address uses mbtech.ng; confirm which domain is actually owned and used for sending.
3. Create a dedicated marketing list populated only by explicit consent. The contact and talent forms now have an unchecked, specific email marketing consent. Configure a Brevo DOI template and verify that only confirmed opt-ins enter the list. For a legacy lead, an admin must record the prior consent date and where its written evidence can be verified in the Admin lead details before the worker can request DOI. Never bulk-import the CRM; legacy leads without evidence remain CRM-only.
4. In Firebase Authentication, create a separate email/password worker user (not a staff admin). Add its UID in /emailWorkers/<uid> using the Firebase console. Do NOT add it to /admins or /superadmins. Its Firestore rules allow reading only leads with valid consent metadata; it can record campaign outcomes and bounded Brevo list snapshots. Remove its roster document to revoke access.
5. Test deployment of Firestore rules in the emulator before deploying rules to the actual Firebase project. The revised payment rules require the updated CRM frontend: coordinate UI and rules changes, and check legacy manual payments. No Cloud Functions deployment is needed for Brevo drafts.
6. Set GitHub Actions secrets: BREVO_API_KEY, FIREBASE_WORKER_EMAIL, FIREBASE_WORKER_PASSWORD. Protect write access to main and secret-bearing workflow changes; never run the worker on pull_request triggers. The worker is deliberately limited via Firebase client rules, not a broad Admin SDK key.
7. Set repository variables: BREVO_SENDER_EMAIL, BREVO_OPTIN_LIST_ID (numeric ID of confirmed opt-in list), BREVO_DOI_TEMPLATE_ID, BREVO_DOI_REDIRECT_URL, VITE_FIREBASE_API_KEY, VITE_FIREBASE_PROJECT_ID. The verified hosted form URL belongs in VITE_BREVO_SIGNUP_URL (a sibforms.com HTTPS URL). DOI template and redirect URL are required before consented leads can sync.
8. Set VITE_EMAIL_QUEUE_ENABLED=true only after deploying rules, then redeploy Pages and test the CRM tab using a staff account. Leave BREVO_DRAFTS_ENABLED unset until a dedicated testing list, sender and worker have been verified.
9. Set BREVO_DRAFTS_ENABLED=true and run the Brevo CRM drafts workflow manually on main. Review the draft, check recipients, unsubscribe link, and verify delivery by sending a test from Brevo to an owned test inbox. No script creates live sends. Keep marketing disabled until consent and quota checks pass.
10. Review the New Year, existing subscriber, welcome and digest drafts in CRM. For individual welcome emails use a native Brevo opt-in automation; don't send the welcome-new draft as an indiscriminate broadcast. Confirm actual sender and recipients prior to live campaign scheduling.

## Operating the queue

The admin dashboard creates one deterministic draft job per newly published product or active course/event/article. Existing edits don't create repeated jobs; hidden or cancelled content is rechecked by the worker. Bulk imports intentionally do not trigger per-item email jobs. The CRM can queue a consolidated launch digest. A campaign is created as a draft, not sent.

The worker runs four times daily on standard GitHub runners, up to 20 draft jobs and 2,000 list records per run. It sends DOI confirmation only for records with validated consent metadata and writes only an email hash to its duplicate-prevention ledger. This means at most 8,000 contact snapshot writes daily plus queue updates, so monitor Firestore quota and reduce frequency if needed. Contact snapshots are bounded and may be stale; never use them as a send authority. Deleting a consented lead queues removal from the MBTECH opt-in list; the Brevo contact itself is retained in case it belongs to other lists. All provider calls time out. If a worker is interrupted or a response is ambiguous, jobs stay processing and require manual reconciliation; no blind retries or automatic duplicates.

GitHub scheduled runs can be delayed or disabled after inactivity. Use Actions status and manual dispatch for recovery. The integration does not consume Brevo send allowance until a campaign is actually sent in Brevo. Brevo currently documents 300 sends per day and up to 2,000 unique contacts entering active automations on the Free plan; confirm current account limits before activation. Never enable paid SMS/WhatsApp or upgrade billing without explicit approval.

## Automation recipes

Configure these in Brevo only after the double-opt-in form is verified. Save each workflow inactive first and test it with an owned address. The GitHub worker does not activate workflows or send campaigns.

| Goal | Trigger and action | Guardrail |
| --- | --- | --- |
| Welcome new subscribers | Contact is added to `MBTECH NG — Confirmed Email Subscribers` after double opt-in; send the reviewed `welcome-new` template once. | Do not trigger on raw form submission. Keep the consent checkbox unchecked by default and use the confirmed list as the trigger. |
| Welcome existing subscribers | Prepare a one-off `welcome-existing` campaign draft for the confirmed list. | Review the recipient segment and suppress unsubscribed or blocked contacts in Brevo. Do not put this broadcast in the new-subscriber workflow. |
| Welcome to 2027 | Review the existing `new-year` draft and send only to an explicitly selected, confirmed segment. | This is a campaign, not a sign-up trigger. Review timing and recipient count first. |
| New product, course, update or event | Publishing a newly visible item creates one deterministic queue job. The worker rechecks visibility and makes a named Brevo draft. | No draft is sent automatically. Edits do not generate repeat jobs; hiding or cancelling an item before processing marks it skipped. |
| Periodic news digest | An admin queues the consolidated digest in the CRM, then reviews its draft in Brevo. | Keep it on a predictable cadence and avoid one email per item when a digest is clearer. |
| Event reminder | Use a Brevo date-based workflow only after the event record has a validated start date and timezone and the content is reviewed. | Do not infer a reminder date from publication time. Cancelled events must not receive reminders. |

The CRM customer directory deduplicates existing records by email and offers operational filters for registered accounts, store customers, website leads and chat follow-ups. Its CSV export includes customer identity and paid order totals; restrict exports to authorized staff and store them securely. Admin and CRM lead views show whether consent was recorded. CRM membership alone is never proof of opt-in; Brevo remains authoritative for confirmed status and unsubscribes.

## Free-tier and cost guardrails

- Use standard email and existing free allowances only; do not turn on SMS, WhatsApp, paid add-ons, a dedicated IP or paid upgrades.
- Keep `VITE_EMAIL_QUEUE_ENABLED` and `BREVO_DRAFTS_ENABLED` unset until the hosted form, worker, sender, list and rules are verified.
- Creating and reviewing a draft is not permission to send it. Check the account's current allowance, audience size and suppression state immediately before each send.
- Prefer one reviewed digest to several repetitive announcements. The publication queue already de-duplicates each first publication.
- Keep contact snapshots bounded and avoid moving full CRM records into Brevo. The worker reads only leads with explicit consent and sends only DOI confirmation until Brevo confirms subscription.

## Testing (no production requests)
- node --test scripts/brevo-core.test.mjs
- node scripts/brevo-worker.mjs (defaults to dry-run)
- npm run test:security (local emulator; new worker access and payment rules)
- npm run lint && npm test && npm run build
- npm run test:payments && npm run test:payment-webhook
- npm run check:seo && npm run check:performance && npm run test:a11y && npm run test:mobile

All credentialed operations remain disabled until the steps above are completed.
