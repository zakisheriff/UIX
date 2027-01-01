"use client";

import { SymbioteButton } from "@zakisheriff/uix";
import styles from "./SymbioteDemo.module.css";

export function SymbioteDemo() {
  return (
    <div className={styles.stage}>
      <SymbioteButton>let’s collaborate</SymbioteButton>
    </div>
  );
}
