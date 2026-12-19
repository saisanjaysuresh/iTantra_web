# iTantra Promotional Website

Single-page promotional website for the **iTantra** Android APK. Built as zero-build static HTML/CSS/JS inside `public/` for **Firebase Hosting**.

## Files
- `public/index.html` — Single-page layout, scroll-driven 3D phone showcase, Bento features, architecture flowchart, and Ten Languages hub
- `public/styles.css` — Dark obsidian + electric cyan + neon teal theme
- `public/app.js` — Scroll-driven 3D phone animation, interactive preview, and `APK_CONFIG`
- `public/firebase-init.js` — Initializes Firebase & Analytics using generated `public/firebase-config.js`
- `scripts/generate-firebase-config.mjs` — Generates gitignored `public/firebase-config.js` from `.env`
- `.env` — Local Firebase credentials (gitignored — never commit)
- `.env.example` — Safe template committed to GitHub
- `firebase.json` & `.firebaserc` — Firebase Hosting config (project: `itantra-multilingual`)

## First-Time Setup (After Cloning from GitHub)
1. Copy `.env.example` to `.env` and fill in your Firebase values:
   ```bash
   cp .env.example .env
   ```
2. Generate the local browser config:
   ```bash
   node scripts/generate-firebase-config.mjs
   ```

## Configure Your APK Download Link
Open `public/app.js` and update `APK_CONFIG.downloadUrl` (for example, a GitHub Release URL or `"/downloads/itantra.apk"`).

## Deploy to Firebase Hosting
```bash
npm install -g firebase-tools
firebase login
firebase deploy --only hosting
```
*(The `predeploy` hook in `firebase.json` automatically regenerates `public/firebase-config.js` from your local `.env` before deploying.)*

## Security Note
`.gitignore` keeps `.env` and `public/firebase-config.js` out of GitHub. Because Firebase web apps always expose their client config to browsers at runtime, restrict your API key to your Hosting domains in **Google Cloud Console → APIs & Services → Credentials**.
