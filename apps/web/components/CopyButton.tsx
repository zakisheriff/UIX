"use client";

import { useEffect, useState } from "react";
import styles from "./CopyButton.module.css";

interface Props {
  /** Text placed on the clipboard. */
  value: string;
  children: string;
}

export function CopyButton({ value, children }: Props) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(id);
  }, [copied]);

  return (
    <button
      type="button"
      className={styles.copy}
      onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true), () => {})}
    >
      <span aria-live="polite">{copied ? "Copied" : children}</span>
    </button>
  );
}
