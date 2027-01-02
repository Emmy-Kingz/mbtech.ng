# MBTECH NG Security Policy

## Supported Versions

The `main` branch is the supported production line. Security fixes should be applied to `main` and validated before deployment.

| Branch | Status |
|---|---|
| `main` | Supported source branch |
| `gh-pages` | Generated static deployment output; do not edit directly |
| Temporary feature branches | Remove after their changes are merged or discarded |

## Reporting a Vulnerability

Do not publish an unpatched vulnerability in a public issue, discussion, pull request, or social post.

Send a private report to:

- `emmanuel.amobi03@gmail.com`
- `support@mbtech.ng`

Include:

- Affected URL, file, feature, or API.
- Reproduction steps and expected/observed behavior.
- Screenshots, HTTP responses, or logs where useful.
- Whether the issue requires authentication or a real admin account.
- Any known impact or proof of concept.

Please avoid:

- Accessing data that is not yours.
- Modifying or deleting production records.
- Testing with real customer or payment data.
- Denial-of-service or destructive load testing.
- Sharing credentials or secrets in the report.

## Response Targets

- Initial acknowledgement: within 48 hours.
- Triage and severity assessment: as soon as practical.
- Fix or mitigation: according to severity and operational impact.
- Coordinated public disclosure: only after a fix is available and affected users can be protected.

## Authorization Model

The browser is not a security boundary.

### Public Content

The public catalog collections are readable without authentication:

- `mbtech_products`
- `mbtech_courses`
- `mbtech_updates`
- `mbtech_events`
- `mbtech_gigs`

Public reads are limited to the content intended for the public website.

### Public Writes

Public writes are validated by Firestore rules:

- Orders use a valid `MB-*` reference and a strict field allowlist.
- Orders must contain valid customer details, positive totals, allowed item lists, and an allowed payment/status combination.
- `userId` must be `anonymous` or match the authenticated UID.
- Public lead submissions are validated for type, name, phone, email, status, skill, and opportunity fields.
- Public chatbot follow-ups require a `chatbot` source and validated source, contact, enquiry, status, and priority fields.
- Public browser code cannot update existing orders or set an order to `Paid`.
- Only administrators can read or manage chatbot follow-ups.

### Registered Users

Email/password and Google account identities are handled through Firebase Authentication.

Registered user profile stubs are restricted to:

- A real, non-anonymous account.
- Matching authenticated email.
- A strict field allowlist.

### Admins

Administrative access requires both authentication and authorization.

An account is treated as an admin when it is real/non-anonymous and has one of:

- A document at `/admins/<firebase-auth-uid>`.
- A validated Firebase custom claim of `admin: true`.

Admin authorization is enforced in Firestore rules. An admin document or custom claim must not be confused with UI visibility or email checks.

Only staff with administrative responsibility should receive admin documents or claims.

### Super-admins

Super-admin access is separate and is required for order deletion:

- A real/non-anonymous account with a `superadmin: true` custom claim.
- A document at `/superadmins/<firebase-auth-uid>`.

Super-admin privileges should be limited to staff who are authorized to perform destructive operations.

## Firestore Security

`firestore.rules` is the authoritative access-control file.

Important protections:

- Product, course, update, event, and gig writes are admin-only.
- Order updates are admin-only.
- Order deletion additionally requires super-admin authorization.
- Only admins can list and manage leads.
- CRM notes require admin access.
- Chatbot follow-ups require admin access for reads and management.
- Registered user profile administration is admin-only.
- All unmatched document paths default to deny.

Deploy rules and indexes explicitly:

```bash
npx firebase-tools deploy --only firestore:rules,firestore:indexes --project mbtechstore-17984
```

Test rules before deployment with staging or emulator credentials that cover:

- Signed-out public catalog reads.
- Public lead and order creation.
- Signed-in order ownership.
- Unauthorized update/delete operations.
- Admin UID document access.
- Admin custom claims.
- Super-admin UID document access and order deletion.
- Chatbot follow-up validation and admin-only management.
- Anonymous account denial for protected operations.

## Authentication Operations

Firebase Authentication should use only providers required by operations:

- Email/password for password-based staff or customer accounts.
- Google for staff Google sign-in.
- Anonymous sign-in is not required for public lead/order operations.

Disable unused providers.

After creating/removing an admin, verify:

1. The Firebase user exists under **Authentication > Users**.
2. The UID is used as the `/admins/<uid>` document ID.
3. The account has not been deleted or disabled.
4. Custom claims are refreshed where used.
5. The account can sign in but receives no extra access beyond the rules.

## Brevo Worker Security

The Brevo worker runs from GitHub Actions on `main` only, on its schedule or by manual dispatch, and is gated by the `BREVO_DRAFTS_ENABLED` repository variable. It does not run on pull requests. Its workflow has `contents: read` permission and provides provider/Firebase credentials only to the worker step.

Operational controls:

- Keep `BREVO_API_KEY` in GitHub Actions Secrets; never place it in source, repository variables, workflow logs, or browser code.
- Keep the key restricted to the worker’s required contact and campaign-draft permissions. The worker does not send campaigns.
- Firebase worker credentials must belong to the dedicated restricted worker account, not an administrator.
- Worker logs must not contain API keys, email addresses, contact records, or raw provider responses.
- The worker applies double opt-in only to leads with explicit, validated consent metadata. The Firestore contact mirror is not evidence of consent.
- Review queued jobs, failed runs, and manual reconciliation before retrying ambiguous jobs.

Brevo API IP blocking is currently disabled because GitHub-hosted runners use changing egress addresses. This allows the worker to connect without repeatedly approving each new runner IP, but removes Brevo’s source-IP gate. The compensating controls are the restricted API key, encrypted GitHub Secrets, a `main`-only workflow, minimal workflow permissions, secret exposure only in the worker step, and sanitized logs. Re-enable IP blocking if the worker moves to a stable egress IP. GitHub’s broad hosted-runner ranges require ongoing maintenance and are not a narrow source allowlist.

SMTP is not a fallback for CRM sync, contact management, or campaign draft operations. SMTP keys are only for email sending and should be separately scoped and protected.

## Secrets and Configuration

Never commit:

- Firebase service-account JSON.
- Google Application Default Credential files.
- Paystack secret keys.
- Brevo API keys.
- Private API keys or signing secrets.
- OAuth client secrets.
- Session cookies or bearer tokens.

The following are public client identifiers and are not secrets:

- Firebase web `apiKey`
- Firebase project/domain/storage/app IDs
- Firebase measurement IDs
- Paystack public key
- WhatsApp number
- Analytics/pixel IDs

Store server-only Paystack secrets with Firebase Functions:

```bash
npx firebase-tools functions:secrets:set PAYSTACK_SECRET_KEY --project mbtechstore-17984
```

Do not add the secret to `.env.local`, `.env.example`, repository variables, source code, or GitHub Actions logs.

## Paystack and Payment Security

The Paystack webhook is the only code path intended to mark an order `Paid`.

Operational requirements:

- Verify the `x-paystack-signature` HMAC.
- Verify the event and transaction status.
- Verify NGN currency.
- Recalculate the order total from Firestore catalog prices.
- Verify the paid amount before setting `Paid`.
- Preserve mismatch and repeated-event handling.
- Use test keys and test webhook deliveries before production.
- Rotate the Paystack secret if exposure is suspected.

Browser-side payment fields are user interface data only and must not be trusted by Firestore or the webhook.
The Paystack completion callback may start a WhatsApp confirmation flow, but it is not an authorization event and must not be treated as proof of payment. Firestore payment status changes only through the verified webhook or an authorized manual operation.

## Data Protection

Collections contain personal information. Limit access and collection to operational purposes:

- Names, phone numbers, and email addresses.
- Order and delivery details.
- Talent skills and opportunity requests.
- Internal CRM notes.
- Chatbot enquiries, submitted names and email addresses.
- Temporary in-session browsing context used only to personalize chatbot replies.

Operations should define and honor:

- Retention periods.
- Data export and deletion procedures.
- Customer notification requirements.
- Access review for former staff.
- Backup and restore procedures.
- Incident handling and breach notification requirements.

Legal text in the application is a draft. Confirm Nigerian NDPA obligations and operational promises with qualified legal counsel before launch or changes to retention, refund, notification, or personal-data practices.

## Content and Third Parties

The application loads external resources for fonts and integrations. Before production use:

- Review consent behavior for Google Analytics and Facebook Pixel.
- Ensure consent banners match the installed integration behavior.
- Validate the lawful privacy notice and cookie/analytics text.
- Review third-party domains and image/CDN requests.
- Remove unused CDN, analytics, and marketing integrations.
- Verify social, WhatsApp, Paystack, and support links.

## Dependency and Repository Security

Before deployment:

```bash
npm ci
npm run lint
npm test
npm run build
npm audit
```

Use Dependabot alerts and security review for dependency updates. Do not use `npm audit fix --force` without checking for breaking dependency changes.

Protect the repository and production deployment:

- Require pull-request review on `main`.
- Protect `main` and the live deployment workflow.
- Limit repository, Pages, Firebase, and GitHub Actions permissions.
- Avoid broad organization or personal access tokens.
- Review workflow secrets and environment variables.
- Keep `live-backup` as a rollback reference.

## Incident Response

If a secret or admin account is compromised:

1. Disable or rotate the affected credential immediately.
2. Revoke sessions and reset passwords where applicable.
3. Remove unauthorized `/admins/<uid>` documents or custom claims.
4. Review Firebase Authentication and Firestore audit logs.
5. Review Paystack activity and webhook deliveries.
6. Review GitHub repository, Actions, Pages, and account activity.
7. Preserve relevant logs and timestamps.
8. Notify affected users and regulators if required.
9. Patch the vulnerability and redeploy rules/functions.
10. Verify no persistent access remains.

## Deployment Safety

Before a production deployment:

- Test the Vite build locally.
- Verify the custom domain remains `mbtech.com.ng`.
- Preserve `public/CNAME`.
- Run Firebase rule emulator or staged-project tests.
- Verify admin and CRM login with real test accounts.
- Verify public leads and WhatsApp orders.
- Verify Paystack test payment and webhook behavior.
- Verify GitHub Pages HTTPS and custom-domain status.
- Keep a known-good rollback branch.
