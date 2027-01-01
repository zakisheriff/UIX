import { GlassButton } from "@zakisheriff/liquid-glass";
import { CopyButton } from "../components/CopyButton";
import { Logo } from "../components/Logo";
import { SymbioteDemo } from "../components/SymbioteDemo";
import { SYMBIOTE_PROMPT } from "./prompt";

const INSTALL = "npm install @zakisheriff/uix";

export default function Page() {
  return (
    <>
      <header className="header">
        <a href="/" className="home">
          <Logo />
        </a>
        <GlassButton href="https://github.com/zakisheriff/UIX">GitHub</GlassButton>
      </header>
      <main className="main">
        <article>
          <SymbioteDemo />
          <div className="meta">
            <div>
              <h1 className="name">Symbiote Button</h1>
              <p className="category">Buttons</p>
            </div>
            <CopyButton value={SYMBIOTE_PROMPT} event="copy-ai">Copy for AI</CopyButton>
          </div>
        </article>
      </main>
      <div className="dock">
        <div className="install">
          <code>{INSTALL}</code>
          <CopyButton value={INSTALL} event="copy-install" variant="filled" size="sm">Copy</CopyButton>
        </div>
      </div>
    </>
  );
}
