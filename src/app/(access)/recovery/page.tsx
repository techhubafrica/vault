import type { Metadata } from "next";
import { AuthShell } from "@/components/access/AuthShell";
import { RecoveryForm } from "@/components/access/RecoveryForm";

export const metadata: Metadata = {
  title: "Recovery — SecureVault",
  description: "Test or use a SecureVault recovery key. The drill does not change the vault.",
};

export default function RecoveryPage() {
  return (
    <AuthShell
      title="Recovery"
      lede="Use the recovery key to test access, or to unlock the vault if the master password is gone."
    >
      <RecoveryForm />
    </AuthShell>
  );
}
