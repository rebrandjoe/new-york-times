import { ProfilePhoto } from "./ProfilePhoto";
import { SocialFollow } from "@/components/SocialFollow";

export function AboutHero() {
  return (
    <section className="border-b border-charcoal bg-black">
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="flex flex-col items-center gap-8 text-center sm:gap-10">
          <ProfilePhoto size={160} />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
              The Mmwa Health Network
            </p>
            <h1 className="mt-3 font-serif text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Joseph Mmwa
            </h1>
            <p className="mt-3 text-base text-gray-secondary-light sm:text-lg">
              Health Journalist and Founder of The Mmwa Health Network
            </p>
            <p className="mt-2 font-sans text-sm text-gray-muted">
              <span className="text-offwhite">If it&apos;s health,</span>{" "}
              <span className="text-accent">it&apos;s here</span>
            </p>
          </div>
          <SocialFollow align="center" iconSize="md" />
        </div>
      </div>
    </section>
  );
}
