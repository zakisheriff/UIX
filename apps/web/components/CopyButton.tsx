"use client";

import { GlassButton, type GlassButtonProps } from "@zakisheriff/liquid-glass";
import { useEffect, useState } from "react";
import { count, type CountedEvent } from "./count";

interface Props extends Pick<GlassButtonProps, "variant" | "tint" | "size"> {
  /** Text placed on the clipboard. */
  value: string;
  /** Daily total this copy adds to. */
  event: CountedEvent;
  children: string;
}

export function CopyButton({ value, event, children, ...glass }: Props) {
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
      onClick={() =>
        navigator.clipboard.writeText(value).then(
          () => {
            setCopied(true);
            count(event);
          },
          () => {},
        )
      }
    >
      <span aria-live="polite">{copied ? "Copied" : children}</span>
    </GlassButton>
  );
}
