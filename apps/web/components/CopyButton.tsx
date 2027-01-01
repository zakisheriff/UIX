"use client";

import { GlassButton, type GlassButtonProps } from "@zakisheriff/liquid-glass";
import { useEffect, useState } from "react";

interface Props extends Pick<GlassButtonProps, "variant" | "tint" | "size"> {
  /** Text placed on the clipboard. */
  value: string;
  children: string;
}

export function CopyButton({ value, children, ...glass }: Props) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(id);
  }, [copied]);

  return (
    <GlassButton
      type="button"
      {...glass}
      onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true), () => {})}
    >
      <span aria-live="polite">{copied ? "Copied" : children}</span>
    </GlassButton>
  );
}
