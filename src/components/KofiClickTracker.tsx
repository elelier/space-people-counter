"use client";

import type { AnchorHTMLAttributes } from "react";
import { sendCoreDbSignal } from "@/lib/coreDbSignal";

type KofiClickTrackerProps = AnchorHTMLAttributes<HTMLAnchorElement>;

export function KofiClickTracker({ onClick, ...props }: KofiClickTrackerProps) {
  return (
    <a
      {...props}
      onClick={(event) => {
        void sendCoreDbSignal({
          kind: "share",
          summary: "Clic en Ko-fi",
          data: { subtype: "kofi_click" },
        });
        onClick?.(event);
      }}
    />
  );
}
