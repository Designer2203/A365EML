# Aladdin365 Email Signature Generator

A React + Vite web app that creates the official Aladdin365 email signature and copies it
for direct pasting into Outlook and Gmail.

## Features

- Inputs for name, designation, department, mobile, email and website
- Live, responsive preview (desktop and mobile widths)
- **Copy signature for Outlook / Gmail** – copies formatted HTML for direct pasting
- **Copy HTML code** – copies the raw, table-based HTML
- **Download .htm** – standalone signature file (useful for Outlook signature folders)
- Reset to defaults and clear form
- Details are remembered in the browser between visits

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run preview  # serve the production build locally
```

## Deploying to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Vercel reads `vercel.json` (framework: Vite, output: `dist`). Click **Deploy**.

## Signature images

Email clients load the signature logo from a public URL, so copy signatures from the
**deployed** site, not from `localhost`.

The logo is emitted at a stable, un-hashed path: `/email/a365-sig-logo.png`. Redeploys never
change this URL, so signatures already installed keep working. To replace the logo, overwrite
`src/assets/signature/a365-sig-logo.png` with an image of the same name (190 × 61 px display
size).

To pin images to a specific domain (for example a custom domain), create `.env`:

```
VITE_ASSET_BASE_URL=https://signature.aladdin365.com
```

## Project structure

```
public/favicon.svg
src/
  main.jsx               app entry
  App.jsx                form, preview and actions
  styles.css             app styles
  assets/brand/          logo used in the app header
  assets/signature/      images embedded in the email signature
  signature/assets.js    brand colours and image URLs
  signature/buildSignature.js  signature HTML / text builders
  signature/clipboard.js copy and download helpers
```
