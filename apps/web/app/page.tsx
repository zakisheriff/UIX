import { GlassButton } from "@zakisheriff/liquid-glass";
import { CopyButton } from "../components/CopyButton";
import { SymbioteDemo } from "../components/SymbioteDemo";

const INSTALL = "npm install @zakisheriff/uix";

const SYMBIOTE = `import { SymbioteButton } from "@zakisheriff/uix";

<div style={{ position: "relative", height: 480, display: "grid", placeItems: "center" }}>
  <SymbioteButton hoverLabel="tap me" spread>come near me</SymbioteButton>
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
          <div>
            <h1 className="title">Components</h1>
            <p className="count">1 component</p>
          </div>
          <div className="install">
            <code>{INSTALL}</code>
            <CopyButton value={INSTALL} variant="filled" size="sm">Copy</CopyButton>
          </div>
        </div>
        <article>
          <SymbioteDemo />
          <div className="meta">
            <div>
              <h2 className="name">Symbiote Button</h2>
              <p className="category">Buttons</p>
            </div>
            <CopyButton value={SYMBIOTE}>Copy code</CopyButton>
          </div>
        </article>
      </main>
    </>
  );
}
