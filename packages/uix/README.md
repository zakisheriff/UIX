# @zakisheriff/uix

React components that behave like real materials. Rendered with WebGL 2, no dependencies besides React.

```bash
npm install @zakisheriff/uix
```

## SymbioteButton

A pill of black goo that clings to the pointer and stretches after it.

```tsx
import { SymbioteButton } from "@zakisheriff/uix";

<div style={{ position: "relative", height: 480, display: "grid", placeItems: "center", overflow: "hidden" }}>
  <SymbioteButton hoverLabel="tap me" spread>come near me</SymbioteButton>
</div>;
```

| Prop | Type | Default |
| --- | --- | --- |
| `children` | `string` | |
| `hoverLabel` | `string` | |
| `againLabel` | `string` | |
| `spread` | `boolean` | `false` |
| `onSpreadChange` | `(open: boolean) => void` | |
| `releaseLabel` | `string` | `"tap to let go"` |
| `boundsRef` | `RefObject<HTMLElement>` | the parent |

`againLabel` replaces `children` after the first spread. With `spread`, a click lets the goo out over the whole page. Click again, or press Escape, to call it back.

The goo stretches across the button's parent, which must be positioned. Pass `boundsRef` to use another element. Every native button prop works, and the whole button scales with `style={{ fontSize }}`.

## DiscoSwitch

A switch with a mirror ball for a knob. Click it, drag it, or use the arrow keys.

```tsx
import { DiscoSwitch } from "@zakisheriff/uix";

<DiscoSwitch onCheckedChange={(on) => console.log(on)} />;
```

| Prop | Type | Default |
| --- | --- | --- |
| `checked` | `boolean` | uncontrolled |
| `defaultChecked` | `boolean` | `false` |
| `onCheckedChange` | `(checked: boolean) => void` | |
| `disabled` | `boolean` | `false` |
| `label` | `string` | `"Disco mode"` |

It fills the width of its container at 4:3. Override `style.aspectRatio` or `style.height` to change that.

## Notes

- Both components pause off screen and respect `prefers-reduced-motion`.
- Without WebGL 2, `SymbioteButton` falls back to a plain black pill.
