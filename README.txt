QORVIAN - real full-stack (Node + Express + MongoDB Atlas + Cloudinary)

1) Backend
   cd backend
   npm install
   npm run dev          (or: npm start)      -> http://localhost:5000
   First start auto-creates the "qorvian" database, the Super Admin (SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD
   from backend/.env), 6 starter products and 3 hero slides.
2) Frontend: open the project ROOT folder in VS Code > Live Server > index.html (port 5500)
   Admin: /admin/login.html
3) Deploy later: put backend on Render, then set the live URL in data.js (KIVIX_LIVE_API) and add your
   site URL to CORS_ORIGIN.

Secrets live only in backend/.env (git-ignored). Never upload that file.
Brand name: find & replace "QORVIAN" / "Qorvian" in all files and replace assets/logo-full-*.png.
Product/hero/offer images: upload from the admin panel (Cloudinary).

CATEGORIES (collection-page filters)
   Admin > Categories: add / rename / delete categories. Each one becomes a filter button on
   Products/products.html. In Admin > Products the form has a Category dropdown (and "+ New category"
   to create one on the spot). Renaming a category updates its products; deleting one leaves its
   products uncategorised. On first start (fresh or older DB with no categories) the server creates
   defaults: Smartphones, Earbuds, Smart Watches, Power Banks, Speakers, Chargers, and tags matching
   products. Restart the backend once after updating so the new /api/categories route is live.

RENAME TO QORVIAN: the database is now "qorvian" (see MONGODB_URI in backend/.env). Atlas has no "rename",
   so the first start creates a fresh, seeded "qorvian" database. To carry over your old data (orders,
   customers, products, reviews...) from "gadget_hub" run once, from /backend:  npm run migrate-db
   (add  -- --replace  to overwrite collections already seeded in qorvian). The old database is left untouched.
Logos live in /assets: logo-full-*, logo-wordmark-*, logo-symbol-*, favicon.png  (-light = for dark backgrounds,
   -dark = for light backgrounds).


=== SECURITY NOTES (read me) ===
1. backend/.env is NOT in this zip. Keep your own .env (copy backend/.env.example if needed) and add:
     GOOGLE_CLIENT_ID=<same id as in auth.js>     (Google login is rejected without it)
     NODE_ENV=production                           (on Render)
   JWT_SECRET must be 32+ random characters or the server refuses to start.
2. Run `npm install` again (dependencies were upgraded; package-lock.json was removed so fresh versions install),
   then `npm audit`.
3. Admin sessions now last 12h; changing a password logs out the old sessions.
4. Password rules: 8+ characters with a letter and a number.
5. There is no email verification/OTP (by design). Instead: public signup can never use a staff email, staff access only
   comes from an admin creating/promoting someone (and that asks the admin to re-enter THEIR password), and if a person
   later signs in with Google using an email that already has a password account, that old password is wiped (they can set
   a new one in their profile) — so someone who pre-registered another person's email can't keep access.
6. Atlas: use a dedicated DB user with readWrite on your database only; no 0.0.0.0/0 in production; rotate the DB password,
   Cloudinary API secret and your admin password.
7. Frontend headers: see _headers (CSP in report-only mode first).


=== NEW SECURITY FEATURES (all optional / safe by default) ===
A) Cookie login (stops token theft by XSS) — OFF by default.
   Only works when the website and API share one domain (e.g. qorvian.com + api.qorvian.com).
   Turn on: backend .env  COOKIE_AUTH=true  (+ NODE_ENV=production, CORS_ORIGIN=https://qorvian.com)
            data.js       const KIVIX_COOKIE_AUTH = true;
   Different domains (netlify.app + onrender.com) do NOT work reliably — browsers block those cookies.
B) Admin two-step login (authenticator app): Admin panel > click your name > "Two-step login".
   Save the 8 recovery codes it shows once. Lost phone + no codes = remove totpEnabled from the admin in MongoDB.
D) Weak old passwords: users with a <8 char / letters-only password get a warning toast at login.
E) Changing a password signs out every old session, then sends the user to the login page.

=== EXTRA PROTECTIONS ADDED ===
F) Creating/removing admins and changing roles asks for YOUR admin password (a hijacked login session alone can't add a backdoor).
G) Every text from the database (product names, reviews, customer names...) is HTML-escaped on the storefront and admin pages
   (a Mod can't plant script that runs in a full admin's browser). Escaping now also covers quotes inside attributes.
H) Login takes the same time for unknown emails as for wrong passwords (no email guessing by timing).


=== LAUNCH CHECKLIST (19 items) — what is done / what YOU must fill ===
FILL BEFORE LAUNCH
 1. site-config.js : supportEmail, phone, address (shown on Privacy/Terms), gaId (Google Analytics), turnstileSiteKey (optional)
 2. Run once:  node set-domain.js https://your-real-domain.com     (canonical links, social tags, sitemap, robots)
 3. Before each deploy:  node generate-sitemap.js https://your-real-domain.com https://your-api.onrender.com/api   (adds every product to sitemap.xml)
 4. Read privacy.html and terms.html and edit them to match how you REALLY work (delivery times, return days, warranty). They are templates, not legal advice.
 5. data.js : KIVIX_LIVE_API = your real https backend URL;  header.js : your Facebook / WhatsApp links
 6. Host: deploy so that 404.html is used as the not-found page (Netlify / Cloudflare Pages / GitHub Pages do this automatically) and _headers is read (Netlify / Cloudflare).
 7. After deploy run Google PageSpeed Insights + check Search Console (submit sitemap.xml).
 8. Optional spam CAPTCHA: create a Cloudflare Turnstile widget -> site key in site-config.js, secret in backend/.env TURNSTILE_SECRET.
DONE IN CODE
 01 sitemap.xml + robots.txt + generate-sitemap.js     02 privacy.html        03 terms.html (+FAQ)       04 cookie consent banner (site-extras.js)
 05 no secrets in frontend (only public IDs)            06 social preview image (assets/og-image.png + og/twitter tags)
 07 HTTPS: redirect (site-extras.js + backend), HSTS (server + _headers)                               08 mobile layout checked at 360/390/768/1280px
 09 unique title + description + canonical on every page; per-product tags + schema.org data          10 404.html
 11 alt text on all images        12 logos compressed (-65%), product photos use Cloudinary auto size/format + lazy loading
 13 load speed: lazy images, preconnect, cache headers (_headers)   14 colour contrast fixed to WCAG AA (a11y.css)
 15 favicon (.ico/png/apple-touch-icon/manifest)   16 broken links fixed (/Checkout/checkout.html case bug)
 17 form validation: type/pattern/maxlength/autocomplete on inputs + server-side checks             18 spam protection: honeypot + time check + rate limits (+ optional Turnstile)
 19 analytics: Google Analytics 4, loads ONLY after the visitor accepts cookies; "purchase" event on orders
