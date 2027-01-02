# MBTECH NG

MBTECH NG is a responsive Vite/React web platform for Mesobest Technology NG. It combines a tech academy, gadget and solar store, talent/gig network, customer CRM, and administration workspace in one application.

- Live site: https://mbtech.com.ng
- Public repository: https://github.com/Emmy-Kingz/mbtech.ng
- Default branch: `main`

## Platform Features

### Public Website

- Responsive public experience for desktop, tablet, and mobile.
- Hash-based navigation with deep routes such as `#courses`, `#store`, `#connect`, `#info`, `#store/<id>`, and `#courses/<id>`.
- Academy catalog with category filtering and course selection.
- Product and service catalog with category filtering, search, sorting, featured products, and live Firestore updates.
- Persistent cart for products and courses, including quantities and totals.
- Store checkout with customer details and delivery address.
- WhatsApp-assisted checkout and Paystack payments. Checkout validates customer details; WhatsApp orders are stored in Firestore before the handoff, and Paystack orders remain pending until server-side webhook verification.
- Expanded services menu covering digital solutions, professional training, solar/electrical services and the tech store.
- Confirmed WhatsApp quote actions for digital and solar/electrical service requests.
- Consent-based Google Analytics 4 and Meta Pixel reporting for navigation, catalog, cart, checkout, lead and purchase activity.
- Dynamic route titles and descriptions plus Organization, WebSite and ProfessionalService structured data.
- Automatic lite mode for embedded and slow browsers, with `?lite=1` for testing.
- Optimized 1200×630 social/ad preview image for Meta and other ad platforms.
- Talent and gig network with talent registration and gig applications.
- Quick project/request form and direct WhatsApp handoff.
- Public updates/news, events, legal pages, consent controls, and MBTECH assistant recommendations.
- Standalone FAQ content covering courses, payments, delivery, warranties, support and opportunities.
- Context-aware MBTECH AI that observes in-session page, catalog, search and selected-item activity to personalize later replies.
- Mobile chatbot bottom sheet that adapts to the visible viewport and does not force page zoom or steal focus on open.
- Google Analytics and Facebook Pixel loading only after analytics consent.
- Installable Progressive Web App support and offline caching.
- Accessible modals, keyboard labels, responsive tables/cards, lazy-loaded imagery, and image fallbacks.

### Admin Portal

The staff portal is available at `/admin.html`.

- Firebase Authentication with Google and email/password sign-in.
- Server-backed role verification through an `/admins/<uid>` document or an `admin: true` custom claim.
- Public system overview with live platform counts.
- Store inventory CRUD: create, edit, delete, feature, and categorize products/services.
- Academy CRUD: create, edit, delete, categorize, and manage course curriculum.
- Gig management: publish, edit, remove, and filter opportunities.
- Event management: create, edit, remove, and track event status.
- Blog/news management: create, edit, publish, and organize posts.
- Lead overview for talent registrations and project requests.
- CSV bulk import for store inventory and gig listings.
- Responsive desktop tab navigation and mobile tab navigation.
- Sync status, loading states, confirmations, and toast notifications.

### CRM

The CRM is available at `/crm.html`.

- Order and sales management with payment and fulfillment states.
- Customer directory built from orders and connect leads.
- Customer profiles with order history and CRM notes.
- Lead pipeline with status movement.
- Lead and customer searching and pagination.
- Internal CRM notes stored in Firestore.
- Order filtering and status updates.
- Admin-only access enforced by Firestore rules.
- Super-admin-only order deletion.
- Chatbot follow-up capture and CRM management.

### Email Automation (Brevo)

- GitHub Actions worker at `.github/workflows/brevo-crm.yml`, gated by `BREVO_DRAFTS_ENABLED=true` and limited to `main`.
- Scheduled four times daily, with manual dispatch available from GitHub Actions.
- Mirrors existing Brevo list contacts into a Firestore CRM snapshot; the snapshot does not grant marketing consent.
- Requests double opt-in only for legacy leads with explicit affirmative consent metadata.
- Builds Brevo campaign drafts for supported queued publication jobs and handles queued contact-removal requests. The worker does not send campaigns.
- Brevo API credentials are stored in GitHub Actions Secrets. The worker requires `BREVO_API_KEY`, `FIREBASE_WORKER_EMAIL`, and `FIREBASE_WORKER_PASSWORD`; non-secret IDs and sender/template settings use repository variables.
- Hosted runner egress addresses change. If Brevo IP blocking is enabled, a stable egress address or maintained runner allowlist is required.

### Server and Payment Infrastructure

- Firebase Authentication for real staff/customer accounts.
- Cloud Firestore for products, courses, updates, events, gigs, orders, leads, users, and notes.
- Firestore Security Rules as the authoritative authorization layer.
- UID-based admin roster through `/admins/<uid>`.
- Optional Firebase custom claim: `admin: true`.
- Paystack signature verification in a Cloud Function.
- Server-side order re-pricing against Firestore catalog data.
- Firestore order status updates only after valid verified payment events.
- Firebase Functions runtime configured for Node.js 24.
- Admin and super-admin roles managed through server-backed Firebase authorization.

## Technology Stack

| Area | Technology |
|---|---|
| Front end | React 19, Vite 8 |
| Styling | Tailwind CSS, custom CSS |
| Data and auth | Firebase 13: Authentication and Firestore |
| Icons | Lucide React |
| CSV | Papa Parse |
| Payments | Paystack |
| Messaging | WhatsApp links |
| PWA | Vite PWA plugin and Workbox |
| Tests | Vitest |
| Lint | ESLint |
| Hosting | GitHub Pages / GitHub Actions |
| Server functions | Firebase Admin SDK and Firebase Functions |

## Project Structure

```text
admin.html                 Admin portal HTML entry
crm.html                   CRM HTML entry
index.html                 Public SPA HTML entry
public/                    Images, favicon, robots, sitemap, CNAME
src/
  admin/                   Admin React application
  crm/                     CRM React application
  features/                Cart, catalog, checkout, forms, router, assistant
  lib/                     Firebase, auth, config, consent, utilities
  styles/                  Site and admin styles
functions/
  index.js                 Server-side Paystack webhook
  scripts/add-admin.js     Server credential admin registration helper
firestore.rules            Firestore Security Rules
firestore.indexes.json     Firestore indexes
firebase.json              Firebase Functions and Firestore configuration
.github/workflows/         CI and GitHub Pages deployment
```

## Local Development

Requirements:

- Node.js 22 or newer for local development
- npm
- Firebase project access for live data
- A Firebase web app configuration

```bash
npm ci
cp .env.example .env.local
npm run dev
```

The default development address is `http://localhost:5173`.

Configure [`.env.local`](/.env.local) with public Firebase and integration values:

```dotenv
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_DATABASE_URL=
VITE_FIREBASE_MEASUREMENT_ID=
VITE_PAYSTACK_PUBLIC_KEY=
VITE_WHATSAPP_NUMBER=
VITE_GA_ID=
VITE_FB_PIXEL_ID=
VITE_SITE_URL=
```

Firebase web API keys and measurement IDs are public identifiers. Do not place service-account credentials or Paystack secret keys in `VITE_*` variables or source files.

## Free Quality Checks

The repository includes local and GitHub Actions checks for release safety. They use existing project dependencies, Playwright browsers, and the Firebase Auth/Firestore emulators; they do not contact production Firebase for security tests or create Paystack transactions.

```bash
npm ci
npm run lint
npm test
npm run test:payments
npm run test:payment-webhook
npm run test:security
npm run build
npm run check:seo
npm run check:performance
npm run test:a11y
npm run test:mobile
```

- `test:security` runs against the local Firebase emulators using the non-production `demo-mbtech-rules` project ID.
- `test:payments` verifies payment helpers against local fixtures only; no payment provider is called.
- `test:payment-webhook` runs the actual HTTPS function against local Firestore/Functions emulators using an ephemeral dummy secret; it does not call Paystack or Google Cloud.
- `test:a11y` and `test:mobile` use a local Vite preview. Browser tests block Firebase and Paystack network requests.
- `check:performance` enforces a static-JavaScript budget and checks that the assistant stays out of the initial page bundle.
- `check:seo` inspects built HTML, structured data, robots.txt, sitemap.xml and the Pages custom-domain file.
- GitHub Actions checks these items before Pages deployment. A separate workflow checks the live public routes after a successful deployment and on a daily schedule. The deploy workflow also publishes the built `dist/` files to `gh-pages` with `rsync --delete`, removing stale generated assets; `gh-pages` is a deployment output, not a source mirror.

The Cloud Functions runtime is Node.js 24. These checks intentionally avoid production writes and paid monitoring services. Functions deployment is deliberately not part of GitHub Pages release: Cloud Functions deployment requires Firebase Blaze billing. Run the emulator webhook test before any separately approved staging deployment.

## Commands

```bash
npm run dev       # Start the Vite development server
npm run lint      # Run ESLint
npm test          # Run Vitest
npm run build     # Create a production build in dist/
npm run preview   # Preview the production build
npm run format    # Format source files
npm run deploy:rules
```

## Environment and Hosting

GitHub Pages builds and deploys through `.github/workflows/deploy.yml`.

GitHub Actions must use the Pages build source:

1. Open **GitHub Pages** repository settings.
2. Set **Source** to **GitHub Actions**.
3. Keep `public/CNAME` set to `mbtech.com.ng`.
4. Use repository variables for public `VITE_*` values.

The workflow runs:

```text
npm ci
npm run lint
npm test
npm run build
GitHub Pages artifact upload and deployment
```

## Firebase Setup

### Authentication

Create Firebase users under **Authentication > Users**. Real email/password and Google accounts are used for staff access.

Anonymous Authentication is not required by the current public rules or public forms.

### Admin Roster

Create at least one admin document before enabling restricted staff access:

```text
Collection: admins
Document ID: Firebase Auth UID
Field: isAdmin = true
```

You may instead set a custom claim:

```text
admin: true
```

Custom claims require token refresh/sign-out and sign-in by the affected user.

For a server-side script, set Google Application Default Credentials and run:

```bash
cd functions
npm ci
npm run admin:add -- AUTH_USER_UID
# Grant order-deletion and super-admin privileges separately:
npm run admin:add -- AUTH_USER_UID --superadmin
```

Only grant `--superadmin` to staff who are explicitly authorized to delete orders.

### Firestore

Deploy rules and indexes:

```bash
npx firebase-tools deploy --only firestore:rules,firestore:indexes --project mbtechstore-17984
```

Public data is stored under:

```text
artifacts/mbtech-public-store/public/data/<collection>/<document>
```

Firestore is authoritative for:

- Public catalog reads.
- Public lead and order creation.
- Admin catalog and CRM writes.
- Admin-only internal CRM notes.
- User profile creation and ownership checks.

### Paystack and Functions

Configure the server-side Paystack secret:

```bash
npx firebase-tools functions:secrets:set PAYSTACK_SECRET_KEY --project mbtechstore-17984
npx firebase-tools deploy --only functions --project mbtechstore-17984
```

Set the deployed `paystackWebhook` URL in the Paystack Dashboard. Test using Paystack test keys before production use.

The webhook verifies the `x-paystack-signature` header, the Paystack currency and amount, and live catalog totals before updating an order.
The browser Paystack callback is a user-experience confirmation only. It does not change the Firestore order status or payment record.

## Security Summary

- The browser UI does not control authorization.
- Firestore rules use real Firebase Auth identities and server-backed admin checks.
- Public lead/order writes are schema-validated.
- Admin catalog and CRM writes require an admin document or custom claim.
- Orders cannot set themselves to `Paid` in the browser.
- Paystack secrets belong in Firebase Secrets or server environment variables, never in Git.
- Paystack public keys and Firebase web configuration are public identifiers.

See [SECURITY.md](./SECURITY.md) for reporting and security operations.

## Migration and Deployment

Production deployments happen by merging validated changes into `main`. The live repository should retain:

- `public/CNAME` with `mbtech.com.ng`
- GitHub Pages source set to GitHub Actions
- HTTPS/custom-domain certificate settings
- `gh-pages` contains the generated static site and is rebuilt from `main` by the deployment workflow; do not edit it manually.

## Known Limitations

- Hash routes are not individual indexable paths; prerendering or server routing would improve SEO.
- Firebase and React bundles are large; route-level or dependency-level code splitting can improve first-load performance.
- Legal text is a draft and must be reviewed by qualified Nigerian legal counsel before operational use.
- Art and product content should be replaced with verified, licensed real product and team photography when available.
- Paystack and Firebase secrets and live credentials require their respective dashboard configuration.
