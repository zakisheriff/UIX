/** What "Copy for AI" puts on the clipboard: everything an agent needs to add the button. */
export const SYMBIOTE_PROMPT = `Add the Symbiote Button to this React / Next.js app using @zakisheriff/uix. It is a pill of living black goo that clings to the cursor and, when clicked, spreads over the whole page.

1. Install version 0.2 or later: npm install @zakisheriff/uix@latest
   (Use pnpm, yarn or bun instead if this project does.) It needs React 18 or later and has no stylesheet to import.

2. Use it like this:

import { SymbioteButton } from "@zakisheriff/uix";

export function SymbioteSection() {
  return (
    <div style={{ position: "relative", height: 480, display: "grid", placeItems: "center" }}>
      <SymbioteButton hoverLabel="tap me" againLabel="come tap again" spread>
        come near me
      </SymbioteButton>
    </div>
  );
}

3. Props:
   - children: the text at rest. It must be a plain string, not elements or icons.
   - hoverLabel: the text while the cursor is on the button. Keep it shorter than children.
   - againLabel: replaces children after the first click. Needs spread.
   - spread: a click lets the goo cover the whole page. Another click, or Escape, calls it back.
   - onSpreadChange(open): runs when the goo starts to spread and when it starts to retreat.
   - releaseLabel: the text shown over the covered page. Default: "tap to let go".
   - boundsRef: a ref to the element in which the goo follows the cursor. Default: the button's parent.
   - Every normal button prop works too: onClick, disabled, aria-label, style and so on.

4. Rules:
   - The parent must have position: relative and plenty of empty space around the button, because the goo stretches across it. About 480px tall works well.
   - Don't put overflow: hidden on the parent unless the goo should be cut off at its edge.
   - Change the size with style={{ fontSize: 32 }}. Don't set a width, height, background, border or shadow on the button.
   - If a click should do something else, such as open a page or submit a form, leave spread out and use onClick.
   - In the Next.js App Router, add "use client" to the file if you pass onClick, onSpreadChange or boundsRef.
   - Use one per page. Reduced motion and keyboard use are already handled.

5. Put it where it fits best in this app, such as the hero or a call to action. Keep my existing text, routes and handlers, and change nothing else.

6. When done, run the type check and the build, open the page at desktop and phone width, and tell me what you changed.

Live example: https://uix.theatom.lk
README: https://github.com/zakisheriff/UIX/tree/main/packages/uix#readme`;
