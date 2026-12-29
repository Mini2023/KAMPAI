<div align="center">
  <img src="public/assets/app_icon.png" alt="KAMPAI! App Icon" width="128" />

  <h1>KAMPAI! 乾杯 — After Hours</h1>
  <p><strong>Mobile-first anime bartender gacha drinking game PWA — built for one phone in the middle of the table.</strong></p>

  <p>
    <img alt="Version" src="https://img.shields.io/badge/version-v1.0.0%20BETA-38bdf8?style=for-the-badge" />
    <img alt="PWA" src="https://img.shields.io/badge/PWA-Mobile--First-a3e635?style=for-the-badge" />
    <img alt="React + TypeScript" src="https://img.shields.io/badge/React%2019%20%2B%20TypeScript-Vite%206-c084fc?style=for-the-badge" />
    <img alt="Modes" src="https://img.shields.io/badge/Modes-16%2B%20%26%2018%2B-fbbf24?style=for-the-badge" />
  </p>
</div>

---

## Meet Your Bartenders

Pick your bartender before opening the bar — each has **6 live expressive anime poses**, custom dialogue, a distinct neon izakaya color theme, and her own mixology style:

<div align="center">
  <table>
    <tr>
      <td align="center" width="33%">
        <img src="public/assets/bartenders/aoi/idle.png" alt="Aoi — Chill Craft Master" width="180" /><br />
        <strong>Aoi 葵</strong><br />
        <em>Chill Craft Master</em><br />
        <sub>Balanced 3★–5★ pours, genuinely tasty mixes, and rare wild surprises.</sub>
      </td>
      <td align="center" width="33%">
        <img src="public/assets/bartenders/vexy/idle.png" alt="Vexy — Quirky Alchemist" width="180" /><br />
        <strong>Vexy 実験</strong><br />
        <em>Quirky Alchemist</em><br />
        <sub>Loves weird &amp; chaotic experimental combos (Beer + Vodka, cursed lab brews).</sub>
      </td>
      <td align="center" width="33%">
        <img src="public/assets/bartenders/nyx/idle.png" alt="Nyx — The Ruthless One" width="180" /><br />
        <strong>Nyx 夜姫</strong><br />
        <em>The Ruthless One</em><br />
        <sub>Heavy pours, brutal straight shots, double trials, and high 5★ SSR rates.</sub>
      </td>
    </tr>
  </table>
</div>

---

## Features

- **Built for One Phone on the Table** — Portrait mobile-first PWA (`100dvh`, dark neon izakaya contrast, huge table-readable Drink & Punishment cards, circular player turn order).
- **Raw Bottles In → Bartender Mixes Out** — Simply tap the raw drinks & mixers sitting on your table (plus custom bottles like *Korn*, *Pfeffi*, *Spezi*, *Club-Mate*). Your bartender invents named cocktails and chaotic potions using **only** what you have.
- **3★ / 4★ / 5★ Gacha Pours & Fake-Out Upgrades** — Smooth 3★ chills, 4★ spicy mixes, and 5★ SSR legendaries complete with a **5★ Pity Heat meter**, dramatic **3★ → Shatter → 5★ Fake-Out Upgrades**, and rare **"On the House"** group toasts.
- **16+ Mode (German JuSchG § 9) & 18+ Full Bar Mode**:
  - **16+ Mode**: Strictly fermented drinks (*Pils/Beer*, *Wheat Beer / Weizen*, *Radler*, *Red/White/Rosé Wine*, *Prosecco/Sekt*, *Cider/Apfelwein*, *Mead/Met*, *Fruit Wine/Sangria*, *Sake*) + mixers — unlocking real German 16+ mixes (*Bananenweizen*, *Kalte Muschi*, *Diesel*, *Colaweizen*, *Sekt-O*, *16+ Hugo Spritz*, *Weinschorle*, *Wikinger-Blut*, *Sake Mule*) and high-energy 16+ 5★ trials with zero spirits.
  - **18+ Mode**: Full spirits bar (*Vodka*, *Whiskey*, *Rum*, *Gin*, *Tequila*, *Jägermeister*, *Korn*, *Liqueurs*, *Overproof*) with straight shots, stiff 50/50 mixes, and double-spirit trials.
- **In-Store Shopping List Generator (`16+` & `18+`)** — Standing in REWE, Edeka, Aldi, or Lidl? Generate a recommended basket scaled to your group size (`2–16 friends`) across 4 vibes (**Smooth**, **Budget**, **Chaos Lab**, **Ruthless**), check items off in the aisle, preview unlocked mixes, copy to group chat, or **Apply to Your Table** in one tap.
- **Refuse → 3-Coaster Punishment Gacha** — Tap `REFUSE · 拒否` to draw 3 face-down izakaya coasters (`壱 / 弐 / 参`) rolling `3★ Chill`, `4★ Spicy`, or `5★ Unhinged` real-world dares (ChatGPT history, 24h browser history, Notes titles, social dares). Includes a one-tap **Mixed-Group / Clothing Dares** toggle (OFF by default for boys' night), optional custom punishments, and a **Chicken Out → Double Drink** escape hatch.
- **Synthesized Web Audio Anime Bar SFX & Haptics** — Zero external audio files; crisp Web Audio shaker, ice clinks, gacha chimes, glass shatter, `NANI?!` refuse slams, coaster flips, cheers clinks, and receipt printing.
- **End-of-Night Izakaya Bar Receipt (`領収書`)** — Stylized Japanese thermal receipt with House Awards (*Iron Liver*, *Honorary Chicken*, *Alchemy Survivor*) and an itemized player scoreboard.

---

## Quick Start

### Prerequisites
- **Node.js** 20+ and **npm**

### Install & Run
```bash
git clone https://github.com/Mini2023/KAMPAI.git
cd KAMPAI
npm install

# Start development server (accessible on local network)
npm run dev

# Or build & preview the production PWA bundle
npm run build
npm run preview
```

### Playing on Your Phone (Same Wi-Fi)
Run `npm run preview` and open the printed **Network** URL (e.g. `http://<your-pc-ip>:4173/`) on your phone.
*(If your Linux firewall like `ufw` is active, allow LAN access to port `4173` first. For full standalone "Add to Home Screen" PWA offline install, serve `dist/` over HTTPS.)*

### Scripts
| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite dev server with `--host` |
| `npm run build` | Strict TypeScript check + production Vite bundle (`dist/`) |
| `npm run preview` | Preview the production build with `--host` |
| `npm test` | Run Vitest suite (mixology, 16+ enforcement, punishments, shopping list, audio) |
| `npm run typecheck` | Run strict `tsc --noEmit` |

---

## Project Structure

```text
KAMPAI/
├── public/
│   ├── manifest.webmanifest       # Standalone portrait PWA manifest
│   ├── sw.js                      # Offline-capable service worker
│   └── assets/
│       ├── app_icon.png           # PWA icon artwork (+ 180/192/512 sizes)
│       ├── bg_bar.png             # Midnight izakaya bar backdrop
│       └── bartenders/
│           ├── aoi/               # 6 transparent pose PNGs
│           ├── vexy/              # 6 transparent pose PNGs
│           └── nyx/               # 6 transparent pose PNGs
├── scripts/
│   └── remove_bg.py               # Studio-gray background cleanup helper
└── src/
    ├── components/                # Setup, BarTable, GachaReveal, Coasters, ShoppingList, Receipt, Modals
    ├── data/                      # Bartenders, 16+/18+ raw drinks, 48 curated punishments
    ├── engine/                    # Mixology brain, punishment gacha, shopping list, Web Audio SFX + tests
    ├── hooks/                     # Game state machine + image asset preloader
    ├── styles/                    # Theme tokens, anime FX keyframes, mobile-first PWA layout
    └── types/                     # Shared TypeScript interfaces
```

---

## Tech Stack

- **React 19** + **TypeScript 5 (strict)** + **Vite 6**
- **Pure Modern CSS** (`dvh`, `@starting-style`, `in oklab` perceptual gradients, native `<dialog>` top-layer modals, `prefers-reduced-motion`, `forced-colors`)
- **Web Audio API** procedural anime bar sound engine
- **Vitest** unit test suite (`16` automated tests covering mixology invariants, 16+ compliance, punishment filtering, and shopping list generation)
- **Lucide React** icons

---

## Responsible Play

**KAMPAI! v1.0.0 BETA** is designed for legal-age entertainment (16+ fermented beverages / 18+ spirits under German JuSchG § 9 — please follow your local drinking age laws). Pace yourself, keep water on the table, never pressure anyone into a drink or dare, and get home safe. 乾杯！
