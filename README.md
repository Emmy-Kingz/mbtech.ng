# MBTECH NG

Tech academy, gadgets/solar store and talent network for Nigeria. Static front end (Vite) on GitHub Pages,
Firebase (Auth + Firestore) as the backend, Paystack for card payments, WhatsApp for assisted checkout.

| App | Path | Notes |
|-----|------|-------|
| Public site | `index.html`, `src/main.js`, `src/features/*` | Hash-routed SPA: `#courses`, `#store`, `#connect`, `#info`, deep links like `#store/<id>` |
| Admin | `admin.html`, `src/admin/` | Catalog, posts, events, gigs, leads (React) |
| CRM | `crm.html`, `src/crm/` | Orders, customers, email campaigns (React) |
| Security rules | `firestore.rules` | **The real access control.** Deploy them. |
| Payment webhook | `functions/index.js` | Only code path that can mark an order `Paid` |

## Develop
```bash
npm install
cp .env.example .env.local   # fill VITE_FIREBASE_API_KEY
npm run dev                  # http://localhost:5173
npm run lint && npm test && npm run build
```

## Go-live checklist (do in this order)
1. **Verify the Firebase API key.** The old `index.html` and `admin.html`/`crm.html` contained two keys differing by one character. Copy the correct one from Firebase Console > Project settings > Web app into `.env.local` and the repo variable `VITE_FIREBASE_API_KEY` (Settings > Secrets and variables > Actions > Variables).
2. **Create the admins list.** Firestore > new collection `admins` > document ID = each admin's Auth UID (Authentication > Users). See `scripts/README.md`. Do this *before* step 3 or you will lock yourself out.
3. **Deploy rules:** `npx firebase-tools deploy --only firestore:rules`. Test on a staging project first (browse the site, place a WhatsApp order, submit the talent form, sign in to admin and CRM).
4. **Paystack webhook (recommended):** `firebase functions:secrets:set PAYSTACK_SECRET_KEY`, `firebase deploy --only functions`, then set the webhook URL in the Paystack dashboard. Test with Paystack *test* keys. Until it is live, Paystack orders stay `Awaiting Payment` and must be confirmed manually in the CRM.
5. In Firebase Auth, remove any admin accounts you no longer use, and consider disabling public email/password sign-up if you don't need customer accounts.
6. GitHub > Settings > Pages > Source: **GitHub Actions**. Push to `main`.

## What changed from v1
- Tailwind compiled at build time (was the runtime CDN compiler); React compiled at build time (was Babel in the browser).
- Firebase config no longer "obfuscated" (it is public by design). Real protection is `firestore.rules`.
- Admin/CRM authorization is verified against Firestore/custom claims instead of client-side email lists or "any signed-in user".
- Orders can't self-declare `Paid`; order IDs double as Paystack references.
- Consent banner gates Google Analytics and Facebook Pixel.
- Search, sort, persistent cart with quantities, deep links, share, password reset, validation, skeleton loaders, offline cache (PWA), accessible modals.

## Known limitations / next steps
- Hero/Academy/Store artwork is original SVG in `public/img/` (regenerate with `python3 scripts/make-art.py`). Swap in real photos of your team, classes and installations when you have them; they will convert the best.
- Legal pages (`src/lib/legal.js`) are full drafts (NDPA 2023 / FCCPA 2018 aware) but **not legal advice**. Before launch, a Nigerian lawyer should review them and you should confirm every operational promise matches reality: 6-year order retention, 24-month talent-profile retention, 2-business-day refund replies, 7-14 day refund processing, 48-hour damage reporting, 30-day rights-request response. Consider adding your CAC registration number and a registered address.
- Hash routes aren't indexable per-page; moving to path routing + prerendering would improve SEO.
- Firebase SDK is ~196 kB gzipped; lazy-loading Auth would cut first-load size further.
- Admin and CRM are ported as-is (large single components); splitting them is the next maintainability win.
