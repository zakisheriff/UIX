import { GlassButton } from "@zakisheriff/liquid-glass";
import { CopyButton } from "../components/CopyButton";
import { SymbioteDemo } from "../components/SymbioteDemo";

const INSTALL = "npm install @zakisheriff/uix";

const SYMBIOTE = `import { SymbioteButton } from "@zakisheriff/uix";

<div style={{ position: "relative", height: 480, display: "grid", placeItems: "center" }}>
  <SymbioteButton hoverLabel="tap me" againLabel="come tap again" spread>come near me</SymbioteButton>
</div>`;

export default function Page() {
  return (
    <>
      <header className="header">
        <GlassButton href="/">UIX</GlassButton>
        <GlassButton href="https://github.com/zakisheriff/UIX">GitHub</GlassButton>
      </header>
      <main className="main">
        <div className="intro">
          <div className="install">
            <code>{INSTALL}</code>
            <CopyButton value={INSTALL} variant="filled" size="sm">Copy</CopyButton>
          </div>
        </div>
        <article>
          <SymbioteDemo />
          <div className="meta">
            <div>
              <h1 className="name">Symbiote Button</h1>
              <p className="category">Buttons</p>
            </div>
            <CopyButton value={SYMBIOTE}>Copy code</CopyButton>
          </div>
        </article>
      </main>
    </>
  );
}
