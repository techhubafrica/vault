import type { Metadata } from "next";
import { AuthShell } from "@/components/access/AuthShell";
import { GetStartedForm } from "@/components/access/GetStartedForm";

export const metadata: Metadata = {
  title: "Get started — SecureVault",
  description: "Create a local preview of a SecureVault. Nothing you enter is sent to a server.",
};

export default function GetStartedPage() {
  return (
    <AuthShell
      wide
      title="Create your vault"
      lede="Two steps, all in this browser: one master password, then a recovery key. No real account is created."
    >
      <GetStartedForm />
    </AuthShell>
  );
}
