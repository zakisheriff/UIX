"use client";

import { SymbioteButton } from "@zakisheriff/uix";
import { useEffect } from "react";
import { count } from "./count";
import styles from "./SymbioteDemo.module.css";

export function SymbioteDemo() {
  useEffect(() => count("visit"), []);
  return (
    <div className={styles.stage}>
      <SymbioteButton
        hoverLabel="tap me"
        againLabel="come tap again"
        spread
        onSpreadChange={(open) => open && count("tap")}
      >
        come near me
      </SymbioteButton>
    </div>
  );
}
