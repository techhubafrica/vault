import type { Metadata } from "next";
import { OperatorSignIn } from "@/components/admin/OperatorSignIn";

export const metadata: Metadata = {
  title: "Operator sign-in — SecureVault",
  description: "Sign in to the SecureVault operator console. This entrance does not unlock a member vault.",
};

export default function OperatorSignInPage() {
  return <OperatorSignIn />;
}
