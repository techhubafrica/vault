"use client";

import { useEffect } from "react";
import { skipBoot } from "@/components/cinematic/navTransition";

/** The vault and auth pages are not the cinematic landing, so the hall never covers them. */
export function SkipBoot() {
  useEffect(() => {
    document.documentElement.dataset.app = "1";
    skipBoot();
    return () => {
      delete document.documentElement.dataset.app;
    };
  }, []);
  return null;
}
