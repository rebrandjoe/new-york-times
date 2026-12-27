"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function LiveRefresh({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const handle = window.setInterval(() => router.refresh(), 2000);
    return () => window.clearInterval(handle);
  }, [active, router]);
  return null;
}
