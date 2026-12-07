import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthTabsPage } from "@/components/form/AuthTabsPage";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your account with The Mmwa Health Network.",
};

export default function SignInPage() {
  return (
    <Suspense>
      <AuthTabsPage defaultTab="sign-in" />
    </Suspense>
  );
}
