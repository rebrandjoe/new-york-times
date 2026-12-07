import type { Metadata } from "next";
import { ForgotPasswordForm } from "./ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Reset Your Password",
  description: "Reset the password for your account with The Mmwa Health Network.",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
