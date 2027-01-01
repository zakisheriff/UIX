# <div align="center">UIX</div>

<div align="center">
<strong>React Components That Behave Like Real Materials</strong>
</div>

<br />

<div align="center">

![React](https://img.shields.io/badge/React-18+-61dafb?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![WebGL](https://img.shields.io/badge/WebGL-2.0-990000?style=for-the-badge&logo=webgl&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

<br />

<a href="https://uix.theatom.lk">
<img src="https://img.shields.io/badge/View%20Live%20Demo-Click%20Here-0071e3?style=for-the-badge&logo=safari&logoColor=white" height="50" />
</a>

<br />
<br />

**[Visit Live Site: https://uix.theatom.lk](https://uix.theatom.lk)**

</div>

<br />

> **"A button should feel alive."**
>
> UIX isn't just another component library; it's a set of controls you want to touch.  
> Every component is simulated and drawn live with WebGL, so it stretches, drips, rolls and reacts to your hand.

---

## 🌟 Vision

UIX's mission is to be:

- **A library of physical components** — controls that move like liquid, metal and light
- **A simple install** — one npm package, no stylesheet, no dependencies besides React
- **Free and open source** — MIT licensed, for personal and commercial projects

---

## ✨ Why UIX?

Most component libraries give you flat rectangles with a hover colour.  
UIX gives you **living black goo that grabs the cursor and swallows the whole page**, in one line of JSX.

---

## 🎨 Apple-Inspired "Liquid Glass" Design

- **Minimalist Showcase**  
  One page, one component, nothing in the way.

- **Liquid Glass Controls**  
  The site's buttons come from [`@zakisheriff/liquid-glass`](https://www.npmjs.com/package/@zakisheriff/liquid-glass).

- **Light and Dark**  
  The site follows the system theme, and the goo catches a silver and violet edge on dark pages.

- **System Fonts**  
  Native `-apple-system` typography, which is SF Pro on Apple devices.

---

## 🖤 Symbiote Button

- **Alive at Rest**  
  Tentacles creep out and sink back, drips hang, and the surface keeps rippling.

- **Clings to the Cursor**  
  The cursor becomes a glove. The goo stretches after it, wraps it and slowly takes it over.

- **Presses Like Liquid**  
  It swells, dents under your finger, sends out a ripple and wobbles when you let go.

- **Takes Over the Page**  
  With `spread`, a click lets the goo cover the whole website, eyes and teeth included.

- **Changes Its Words**  
  Labels blur into each other: "come near me", "tap me", "come tap again".

---

## 🪩 Disco Switch

- **A Mirror Ball for a Knob**  
  Click it, drag it or use the arrow keys, and the ball rolls across its groove.

- **Real Reflections**  
  The light spots are calculated from the ball's mirror tiles, so they move as it turns.

- **Off and On**  
  Silver and calm when off, neon pink, violet, blue and gold when on.

---

## 🤖 Ready for AI Agents

- **Copy for AI**  
  The live site has a button that copies a full prompt: install command, example, props and rules.

- **Paste and Go**  
  Give it to your coding agent, and it has everything it needs to add the button to your app.

---

## 📁 Project Structure

```
UIX/
├── packages/
│   └── uix/                      # The npm package, @zakisheriff/uix
│       └── src/
│           ├── index.ts          # Public exports
│           ├── symbiote/         # SymbioteButton
│           │   ├── SymbioteButton.tsx  # React component and pointer handling
│           │   ├── renderer.ts   # WebGL passes
│           │   ├── shaders.ts    # Goo, glove and label shading
│           │   ├── strands.ts    # Strand physics
│           │   ├── tendrils.ts   # Tentacles and drips at rest
│           │   ├── grabbers.ts   # Strands that hold the glove on the button
│           │   ├── infection.ts  # Goo that grows on the glove
│           │   ├── press.ts      # Press, lean and wobble
│           │   ├── takeover.ts   # The full-page spread
│           │   └── face.ts       # Eyes and teeth
│           ├── disco/            # DiscoSwitch
│           ├── gl/               # Small WebGL helpers
│           └── math/             # Springs, pill shape, seeded random
│
└── apps/
    └── web/                      # The Next.js showcase
        ├── app/
        │   ├── page.tsx          # Landing page
        │   ├── prompt.ts         # The "Copy for AI" prompt
        │   └── globals.css       # Theme and layout
        ├── components/           # Demo and copy buttons
        ├── worker/               # Cloudflare Worker that counts daily totals
        └── wrangler.jsonc        # Cloudflare configuration
```

---

## 🚀 Quick Start

### Prerequisites

- **React** (v18+)
- **Node.js** (v20.9+), only to work on this repository

### 1. Install the Package

```bash
npm install @zakisheriff/uix
```

### 2. Use the Button

```tsx
import { SymbioteButton } from "@zakisheriff/uix";

export function Hero() {
  return (
    <div style={{ position: "relative", height: 480, display: "grid", placeItems: "center" }}>
      <SymbioteButton hoverLabel="tap me" againLabel="come tap again" spread>
        come near me
      </SymbioteButton>
    </div>
  );
}
```

The goo stretches across the button's parent, so give it `position: relative` and some empty space.

### 3. Clone the Repository

```bash
git clone https://github.com/zakisheriff/UIX.git
cd UIX
```

### 4. Install Dependencies

```bash
npm install
```

### 5. Run the Showcase

```bash
npm run dev
```

Visit **http://localhost:3210** 🎉

After changing the package, rebuild it with `npm run build -w @zakisheriff/uix`.

---

## 🎯 Key Features

### For Visitors

✅ **Mouse and Touch** — Works with a cursor, a finger or a drag  
✅ **Keyboard** — Focus, Enter, Space and Escape all work  
✅ **Reduced Motion** — Calms down when the system asks for it  
✅ **Long Press** — Holding the button doesn't select the page's text  

### For Developers

✅ **Typed** — Written in TypeScript, with types included  
✅ **No Stylesheet** — Nothing extra to import  
✅ **Native Props** — Every normal button prop works, and `fontSize` scales it all  
✅ **Theme Aware** — Lights its own edges on a dark page  
✅ **Pauses Off Screen** — Stops drawing when nobody can see it  
✅ **Graceful Fallback** — A plain black pill without WebGL 2  

---

## 🔧 Tech Stack

### Package
- **React** — Component layer
- **TypeScript** — Types for every prop
- **WebGL 2** — Rendering, with handwritten shaders
- **tsup** — ESM and CommonJS builds

### Showcase
- **Next.js** — Static export
- **@zakisheriff/liquid-glass** — Glass buttons
- **Cloudflare Workers** — Hosting
- **Cloudflare D1** — Daily totals

---

## 📊 Database Schema

1 small table for the showcase's usage counter:

- **daily** — `day`, `event` and `total`, one row per event per day

The events are `visit`, `tap`, `copy-install` and `copy-ai`. Read them with `npm run stats`.

---

## 🔒 Privacy & Security

✅ **No Tracking in the Package** — `@zakisheriff/uix` makes no network requests  
✅ **Totals Only** — The showcase's own counter stores nothing about the visitor  
✅ **Same-Origin Check** — The counter turns away requests from other sites  
✅ **Fixed Event List** — Unknown events are rejected  

The live site also uses Cloudflare Web Analytics.

---

## 📜 API Documentation

### SymbioteButton
- `children` — `string`, the text at rest
- `hoverLabel` — `string`, the text while the cursor is on the button
- `againLabel` — `string`, replaces `children` after the first spread
- `spread` — `boolean`, a click lets the goo cover the page. Default `false`
- `onSpreadChange` — `(open: boolean) => void`
- `releaseLabel` — `string`, shown over the covered page. Default `"tap to let go"`
- `boundsRef` — `RefObject<HTMLElement>`, the area the goo follows the cursor in. Default: the parent

### DiscoSwitch
- `checked` — `boolean`, for controlled use
- `defaultChecked` — `boolean`. Default `false`
- `onCheckedChange` — `(checked: boolean) => void`
- `disabled` — `boolean`. Default `false`
- `label` — `string`, the accessible name. Default `"Disco mode"`

### Showcase Endpoint
- `POST /api/count?event=tap` — Adds one to today's total

---

## 🌐 Deployment

### Showcase (Cloudflare)
1. Sign in: `npx wrangler login`
2. Set your own domain and database in `apps/web/wrangler.jsonc`
3. Deploy: `npm run deploy`

### Package (npm)
1. Raise the version in `packages/uix/package.json`
2. Publish: `npm publish -w @zakisheriff/uix`

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

## 📄 License

MIT License — 100% Free and Open Source

---

## ☕️ Support the Project

If UIX made your website more fun or inspired your next project:

- Consider buying me a coffee
- It keeps development alive and motivates future updates

<div align="center">
<a href="https://buymeacoffee.com/theoneatom">
<img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" height="60" width="217">
</a>
</div>

---

<p align="center">
Made by <strong>Zaki Sheriff</strong>
</p>

<p align="center">
<em>Because a button should feel alive.</em>
</p>
