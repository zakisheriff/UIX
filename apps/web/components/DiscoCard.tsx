"use client";

import { DiscoSwitch } from "@zakisheriff/uix";
import { useState } from "react";
import { Card } from "./Card";

export function DiscoCard({ code }: { code: string }) {
  const [on, setOn] = useState(false);
  return (
    <Card name="Disco Switch" category="Switches" code={code} scene={on ? "dark" : "light"}>
      <DiscoSwitch checked={on} onCheckedChange={setOn} style={{ height: "100%", aspectRatio: "auto" }} />
    </Card>
  );
}
