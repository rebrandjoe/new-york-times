"use client";

import { useEffect } from "react";

export function NewsletterJump() {
  useEffect(() => {
    window.location.replace("/#newsletter");
  }, []);

  return <div className="min-h-screen bg-black" />;
}
