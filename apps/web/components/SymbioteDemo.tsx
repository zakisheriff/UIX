"use client";

import { SymbioteButton } from "@zakisheriff/uix";
import styles from "./SymbioteDemo.module.css";

export function SymbioteDemo() {
  return (
    <div className={styles.stage}>
      <SymbioteButton hoverLabel="tap me" againLabel="come tap again" spread>
        come near me
      </SymbioteButton>
    </div>
  );
}
