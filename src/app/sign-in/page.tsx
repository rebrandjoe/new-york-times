import type { Metadata } from "next";
import { SignInForm } from "./SignInForm";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your account with The Mmwa Health Network.",
};

export default function SignInPage() {
  return <SignInForm />;
}
