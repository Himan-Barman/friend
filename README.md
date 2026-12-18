# BestiePass™ — Friendship Subscription Renewal Portal

A playful React + TypeScript + Tailwind CSS web app built for **Brishti** (from **Himan**) to decide whether to activate and renew her official friendship subscription — complete with animated cute stickers, high-resolution treat cards, a dramatic cancel-persuasion flow, a cute Free-tier miser poem roast, and an interactive sticker scrapbook certificate.

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Framer Motion** (interactive sticker animations & draggable scrapbook)
- **Lucide React** & **canvas-confetti**

## Features

- **Reactive Mochi Mascot Sticker**: Reacts dynamically (`hopeful`, `excited`, `pleading`, `paused`, `celebrating`) based on hovered buttons and flow state.
- **Friendship Subscription Tiers**:
  - **Free Tier** (`Free`) — unlocks a cute affectionate best-friend miser roast + poem when activated!
  - **Bestie Pro** (`1 Kinder Joy`) — featuring a high-res Kinder Joy showcase.
  - **Chocolate VIP** (`1 Chocolate`) — featuring a high-res chocolate bar showcase.
- **Playful Cancel Persuasion Flow**: Escalating 2-step pleading cards and a dramatic paused mode with one-tap reactivation.
- **Official Activated Certificate & Sticker Scrapbook**: Stamp, drag, or peel animated stickers onto the certificate, copy the friendship receipt, or download a keepsake PNG card.
- **Shareable Personalization**: Customize names, streak label, and note via the **Customize** modal or URL parameters (`?to=...&from=...`).

## Run Locally

```bash
npm install
npm run dev
```

Build and lint:

```bash
npm run lint
npm run build
```
