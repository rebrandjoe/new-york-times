import Image from "next/image";

interface HeroProps {
  imageSrc?: string | null;
  imageAlt?: string;
}

/** Brand hero only. No story headlines live on the photograph. */
export function Hero({
  imageSrc = null,
  imageAlt = "Scientists examining a sample under a microscope",
}: HeroProps) {
  return (
    <section className="relative left-1/2 min-h-[420px] w-screen -translate-x-1/2 overflow-hidden bg-black sm:min-h-[480px] lg:min-h-[520px]">
      {imageSrc ? (
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          priority
          sizes="100vw"
          className="object-cover object-[72%_center]"
        />
      ) : null}

      <div className="absolute inset-0 bg-gradient-to-r from-black from-20% via-black/85 via-42% to-black/10" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20" />

      <div className="relative mx-auto flex min-h-[420px] max-w-[1440px] items-center px-4 py-10 sm:min-h-[480px] sm:px-6 lg:min-h-[520px] lg:px-8">
        <div className="max-w-xl">
          <h1 className="font-serif text-4xl font-extrabold uppercase leading-[0.95] tracking-tight sm:text-5xl lg:text-6xl">
            <span className="block text-white">Your front row to</span>
            <span className="block text-accent">health news that matters</span>
          </h1>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-white sm:text-base">
            The world’s biggest health and medical stories explained as they happen
          </p>
          <span className="mt-5 block h-[3px] w-16 bg-accent" aria-hidden="true" />
          <p className="mt-4 font-serif text-lg italic text-accent sm:text-xl">
            If it’s health, it’s here.
          </p>
        </div>
      </div>
    </section>
  );
}
