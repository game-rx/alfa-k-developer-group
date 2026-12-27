# Alfa K Developer Group — Official Website

A complete, responsive, zero-build official software and game publishing website for **Alfa K Developer Group**, ready to deploy on Netlify, Vercel, Cloudflare Pages, GitHub Pages, or any static host.

## Included Pages

- **`index.html`** — Official homepage (AK combined logo, hero *"Innovating Digital Experiences."*, Featured Products, Dukaan Hisaab ERP showcase, Latest Releases, Upcoming Projects, About intro, Contact form, Footer)
- **`products.html`** — Dynamic Apps & Games catalog with category filtering and search
- **`product.html?slug=...`** — Individual dynamic product detail page (logo, description, features, screenshots gallery + lightbox, promo images, YouTube embed, direct demo video, platform, version, file size, release date, What's New, and verified download button with automatic *Coming Soon* / *Download Unavailable* states)
- **`dukaan-hisaab.html`** — Dedicated **Dukaan Hisaab ERP** Windows showcase page (**strictly showcase-only**: zero download button, EXE upload, or APK upload; *Contact for Purchase* flow instead)
- **`upcoming.html`** — Upcoming Projects hub with logo, poster, preview video, expected status, and *Coming Soon* badge
- **`about.html`** — About Alfa K Developer Group
- **`contact.html`** — Contact form with subject prefill support
- **`team.html`** — Dedicated **Team Login Portal** (PBKDF2-SHA256 authenticated login with `Owner`, `Team Leader`, `Editor`, and `Support` roles)
- **`admin.html`** — Role-aware Team & Owner Console (Apps/Games CRUD, **Team Leader APK Upload Center** with Browser IndexedDB `.apk` storage + SHA-256 checksum AND **GitHub Releases** public APK publisher, publish/unpublish, image uploads, YouTube/video links, download links, locked Dukaan Hisaab showcase editor, Upcoming Projects CRUD, Contact Inquiries inbox, **Team Members Management** for Owners, Export/Import `catalog.json`)
- **`sitemap.xml`**, **`robots.txt`**, **`404.html`** — SEO & error handling

## Live Site

- **GitHub Pages:** `https://game-rx.github.io/alfa-k-developer-group/`
- **Repository:** `https://github.com/game-rx/alfa-k-developer-group`

## Before Going Live

1. **Set Your Official Contact Email**
   Open `js/config.js` and replace:
   ```js
   officialEmail: "[ADD OFFICIAL EMAIL]"
   ```
   with your real official email address, and update `siteUrl` with your real domain.

2. **Update SEO Domain**
   Replace `https://example.com` in `sitemap.xml` and `robots.txt` with your production domain.

3. **Add Your Real Products**
   - Open `admin.html` in your browser.
   - Complete the **Initial Owner Setup** (creates a PBKDF2-salted password hash).
   - Add your real Android Apps, Mobile Games, PC Games, Windows Software, and Upcoming Projects.
   - Go to **Deploy & Security → Export `catalog.json`**, replace `data/catalog.json` in your repo/host, and redeploy so every visitor sees your latest published catalog.

## Important Security & Deployment Notes

- **Dukaan Hisaab ERP Showcase Lock:** Both the UI (`dukaan-hisaab.html`, `admin.html`) and the data layer (`js/store.js`) permanently strip any download URLs or EXE/APK fields for Dukaan Hisaab ERP.
- **No Fake Data:** Only real product information (`Dukaan Hisaab ERP`) is pre-seeded. No invented apps, fake ratings, or fake download URLs exist anywhere in the codebase.
- **Client-Side Admin Auth:** `admin.html` hashes your password with PBKDF2-SHA256 (120,000 iterations) in the browser for local/single-owner management. When hosting publicly with multi-device writes, protect `admin.html` behind server-side access control (such as Cloudflare Access, Netlify Identity, or a backend like Supabase Auth + Postgres + Storage).

## Local Preview

Run with Node.js (works even on older Node versions):

```bash
node dev-server.js
```

Then open `http://localhost:4173`.
