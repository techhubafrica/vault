import type { Metadata } from "next";
import { VaultApp } from "@/components/vault/VaultApp";

export const metadata: Metadata = {
  title: "Your vault — SecureVault",
  description: "A design preview of the SecureVault organization dashboard: logins, documents, identities, cards, notes, and secrets.",
};

export default function VaultPage() {
  return <VaultApp />;
}
