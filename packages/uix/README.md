# <div align="center">UIX</div>

<div align="center">
<strong>A Collection of Interactive React Components</strong>
</div>

<br />

<div align="center">

![React](https://img.shields.io/badge/React-18+-61dafb?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![WebGL](https://img.shields.io/badge/WebGL-2.0-990000?style=for-the-badge&logo=webgl&logoColor=white)
![npm](https://img.shields.io/npm/v/@zakisheriff/uix?style=for-the-badge&logo=npm&logoColor=white&color=CB3837)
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

> **"Components should be fun to touch."**
>
> UIX is a home for interactive React components. Try them live on the site, then install them from npm.  
> Each one is drawn live with WebGL, so it moves and reacts to your hand.

---

## 🌟 Vision

UIX's mission is to be:

- **A home for interactive React components** — try them live, then use them in your own app
- **A simple install** — one npm package, no stylesheet, no dependencies besides React
- **Free and open source** — MIT licensed, for personal and commercial projects

---

## ✨ Why UIX?

Most component libraries give you flat rectangles with a hover colour.  
UIX gives you **components people stop to play with**, each ready to drop into your React app.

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

## 🚀 Quick Start

### Prerequisites

- **React** (v18+)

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

- **React** — Component layer
- **TypeScript** — Types for every prop
- **WebGL 2** — Rendering, with handwritten shaders
- **tsup** — ESM and CommonJS builds

---

## 🔒 Privacy & Security

✅ **No Tracking in the Package** — `@zakisheriff/uix` makes no network requests  
✅ **No Dependencies** — Nothing is installed besides React  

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

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request on [GitHub](https://github.com/zakisheriff/UIX).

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
<em>Because components should be fun to touch.</em>
</p>
