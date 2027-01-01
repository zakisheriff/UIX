import { GlassButton } from "@zakisheriff/liquid-glass";
import { Card } from "../components/Card";
import { CopyButton } from "../components/CopyButton";
import { DiscoDemo } from "../components/DiscoDemo";
import { SymbioteDemo } from "../components/SymbioteDemo";

const INSTALL = "npm install @zakisheriff/uix";

const SYMBIOTE = `import { SymbioteButton } from "@zakisheriff/uix";

<div style={{ position: "relative", height: 480, display: "grid", placeItems: "center" }}>
  <SymbioteButton onClick={() => {}}>let’s collaborate</SymbioteButton>
</div>`;

const DISCO = `import { DiscoSwitch } from "@zakisheriff/uix";

<DiscoSwitch onCheckedChange={(on) => console.log(on)} />`;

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
            <p className="count">2 components</p>
          </div>
          <div className="install">
            <code>{INSTALL}</code>
            <CopyButton value={INSTALL} variant="filled" size="sm">Copy</CopyButton>
          </div>
        </div>
        <div className="grid">
          <Card name="Symbiote Button" category="Buttons" code={SYMBIOTE}>
            <SymbioteDemo />
          </Card>
          <Card name="Disco Switch" category="Switches" code={DISCO}>
            <DiscoDemo />
          </Card>
        </div>
      </main>
    </>
  );
}
