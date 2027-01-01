"use client";

import { useEffect, useState } from "react";
import styles from "./CopyButton.module.css";

interface Props {
  /** Text placed on the clipboard. */
  value: string;
  children: string;
  mono?: boolean;
}

export function CopyButton({ value, children, mono }: Props) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(id);
  }, [copied]);

  return (
    <button
      type="button"
      className={mono ? `${styles.copy} ${styles.mono}` : styles.copy}
      onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true), () => {})}
    >
      {children}
      <span className={styles.state} aria-live="polite">
        {copied ? "Copied" : "Copy"}
      </span>
    </button>
  );
}
