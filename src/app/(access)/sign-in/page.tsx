import type { Metadata } from "next";
import { SignInForm } from "@/components/access/SignInForm";

export const metadata: Metadata = {
  title: "Sign in — SecureVault",
  description: "Unlock your SecureVault with your email and master password.",
};

export default function SignInPage() {
  return <SignInForm />;
}
