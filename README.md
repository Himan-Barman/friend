# BestiePass™ — Friendship Subscription Renewal Portal

A playful React + TypeScript + Tailwind CSS web app built for **Brishti** (from **Himan**) to decide whether to activate and renew her official friendship subscription — complete with animated cute stickers, high-resolution treat cards, a dramatic cancel-persuasion flow, a cute Free-tier miser poem roast, an interactive sticker scrapbook certificate, and zero-backend email delivery via **EmailJS**.

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Framer Motion** (interactive sticker animations & draggable scrapbook)
- **EmailJS (`@emailjs/browser`)** (client-side email delivery to Brishti and Himan with no backend server)
- **Lucide React** & **canvas-confetti**

## Features

- **Reactive Mochi Mascot Sticker**: Reacts dynamically (`hopeful`, `excited`, `pleading`, `paused`, `celebrating`) based on hovered buttons and flow state.
- **Friendship Subscription Tiers**:
  - **Free Tier** (`Free`) — unlocks a cute affectionate best-friend miser roast + poem when activated!
  - **Bestie Pro** (`1 Kinder Joy`) — featuring a high-res Kinder Joy showcase.
  - **Chocolate VIP** (`1 Chocolate`) — featuring a high-res chocolate bar showcase.
- **Email Capture & Dual Delivery (No Backend)**:
  - Prompts Brishti to enter her email address before activating.
  - Sends one confirmation email to **Brishti** (with her pass details & miser poem if she chose Free) and one notification email to **Himan** (`srhimonbarman@gmail.com`).
  - Also includes a `mailto:` draft fallback if EmailJS keys are not set yet.
- **Playful Cancel Persuasion Flow**: Escalating 2-step pleading cards and a dramatic paused mode with one-tap reactivation.
- **Official Activated Certificate & Sticker Scrapbook**: Stamp, drag, or peel animated stickers onto the certificate, copy the friendship receipt, or download a keepsake PNG card.

## EmailJS Setup (2-Minute Zero-Backend Setup)

1. Create a free account at [EmailJS](https://www.emailjs.com/) and connect your Gmail service (`Email Services` -> `Add New Service` -> copy your **Service ID**).
2. Create an Email Template (`Email Templates` -> `Create New Template`):
   - Set the **To Email** field to `{{to_email}}`.
   - Set the **From Name** field to `{{from_name}}`.
   - Set the **Subject** field to `{{subject}}`.
   - Set the **Reply To** field to `{{reply_to}}`.
   - Click **Edit Content** -> **Source Code (`</>`)** and replace the body with `{{{html_content}}}` (triple curly braces render the full website-styled HTML card for both Brishti and Himan).
   - Copy your **Template ID**.
3. Copy your **Public Key** from **Account -> General** in EmailJS.
4. Copy `.env.example` to `.env` and fill in your values:

```env
VITE_EMAILJS_PUBLIC_KEY=your_public_key
VITE_EMAILJS_SERVICE_ID=your_service_id
VITE_EMAILJS_TEMPLATE_ID=your_template_id
VITE_OWNER_EMAIL=srhimonbarman@gmail.com
```

> If deploying to Vercel, Netlify, or GitHub Pages, add these same `VITE_*` variables in your hosting environment settings.

## Background Music

Both editions list audio included in `public/audio/`. Add Valley-only tracks to `public/valley/audio/`. The hosted playlist reflects the files included in the deployed build. To play files directly from your device, open **Music** and select **Add songs from device**.

If `pascal-friendships.mp3` is present, the portal keeps its 44-second loop point when the track is long enough.

## Run Locally

Run these commands from this repository. The dev server opens the original portal at `http://localhost:5174/` and Cherry Blossom Valley at `/valley/`. Tap the BestiePass logo in either edition to switch.

```bash
npm ci
npm run dev
```

Build and lint:

```bash
npm run lint
npm run build
```

The valley source lives in `valley/`. `npm run build` bundles both editions into `dist/`, which the existing Vercel project serves as one site with the original portal at `/` and the game at `/valley/`. Add songs to `public/valley/audio/` to include them in the valley playlist.
