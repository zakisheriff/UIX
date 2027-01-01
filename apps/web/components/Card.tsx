import type { ReactNode } from "react";
import { CopyButton } from "./CopyButton";
import styles from "./Card.module.css";

interface Props {
  name: string;
  category: string;
  code: string;
  children: ReactNode;
}

export function Card({ name, category, code, children }: Props) {
  return (
    <article className={styles.card}>
      <div className={styles.media}>
        <div className={styles.preview}>{children}</div>
        {/* A sibling of the preview, because clipping a parent would clip the glass. */}
        <div className={styles.action}>
          <CopyButton value={code}>Copy code</CopyButton>
        </div>
      </div>
      <div className={styles.meta}>
        <h2 className={styles.name}>{name}</h2>
        <p className={styles.category}>{category}</p>
      </div>
    </article>
  );
}
