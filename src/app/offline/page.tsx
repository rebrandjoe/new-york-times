import type { Metadata } from "next";
import { OfflineRetryButton } from "@/components/pwa/OfflineRetryButton";

export const metadata: Metadata = {
  title: "Offline",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center px-4 py-20 text-center sm:px-6 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Offline</p>
      <h1 className="mt-4 font-serif text-3xl font-extrabold text-white sm:text-4xl">
        You&apos;re offline
      </h1>
      <p className="mt-6 max-w-md text-base leading-relaxed text-gray-secondary-light sm:text-lg">
        This page hasn&apos;t been saved for offline reading. Reconnect to the internet and try
        again — anything you&apos;ve already read on The Mmwa Health Network stays available offline.
      </p>
      <div className="mt-10">
        <OfflineRetryButton />
      </div>
    </div>
  );
}
