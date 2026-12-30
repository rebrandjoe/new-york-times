import Image from "next/image";

interface HeroProps {
  imageSrc?: string | null;
  imageAlt?: string;
}

export function Hero({
  imageSrc = null,
  imageAlt = "Scientists examining a sample under a microscope",
}: HeroProps) {
  return (
    <section className="relative min-h-[78vh] overflow-hidden bg-black lg:min-h-[72vh]">
      {imageSrc ? (
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          priority
          sizes="100vw"
          className="object-cover object-[72%_center] sm:object-[68%_center] lg:object-[right_center]"
        />
      ) : (
        <div className="absolute inset-0 bg-charcoal" />
      )}

      <div className="absolute inset-0 bg-gradient-to-r from-black via-black/85 to-black/15 sm:via-black/75 lg:via-black/55 lg:to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20 lg:hidden" />

      <div className="relative mx-auto flex min-h-[78vh] max-w-[1440px] items-center px-5 py-16 sm:px-8 lg:min-h-[72vh] lg:px-12">
        <div className="max-w-xl lg:w-1/2">
          <h1 className="font-serif text-[11vw] font-extrabold leading-[0.96] tracking-tight text-white sm:text-6xl lg:text-7xl">
            <span className="block">YOUR FRONT ROW TO</span>
            <span className="block text-accent">HEALTH NEWS THAT MATTERS</span>
          </h1>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-gray-secondary-light sm:text-lg">
            The world's biggest health and medical stories explained as they happen
          </p>

          {/* Tagline with small yellow underline — sits in the empty space below the subtitle */}
          <div className="mt-8">
            <p className="font-serif text-xl italic tracking-wide text-offwhite sm:text-2xl lg:text-3xl">
              If it's health, <span className="text-accent">it's here</span>
            </p>
            <div className="mt-2 h-[2px] w-20 bg-accent" />
          </div>
        </div>
      </div>
    </section>
  );
}
