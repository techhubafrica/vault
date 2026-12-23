import type { ReactNode } from "react";
import { SkipBoot } from "@/components/access/SkipBoot";

export default function AccessLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipBoot />
      {children}
    </>
  );
}
