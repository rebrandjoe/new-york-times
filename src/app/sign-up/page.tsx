import type { Metadata } from "next";
import { SignUpForm } from "./SignUpForm";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create an account with The Mmwa Health Network.",
};

export default function SignUpPage() {
  return <SignUpForm />;
}
