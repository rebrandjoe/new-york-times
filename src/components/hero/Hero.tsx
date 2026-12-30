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
    <section className="relative min-h-[64vh] overflow-hidden bg-black sm:min-h-[60vh] lg:min-h-[58vh]">
      {imageSrc ? (
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          priority
          sizes="100vw"
          className="object-cover object-[35%_center] sm:object-[40%_center] lg:object-[left_center]"
        />
      ) : (
        <div className="absolute inset-0 bg-charcoal" />
      )}

      {/* Dark only on the left for readable text; fades quickly so the image stays visible */}
      <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent sm:via-black/55 lg:via-black/40 lg:to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10 lg:hidden" />

      <div className="relative mx-auto flex min-h-[64vh] max-w-[1440px] items-center px-5 py-12 sm:min-h-[60vh] sm:px-8 lg:min-h-[58vh] lg:px-12">
        <div className="max-w-lg lg:max-w-xl lg:w-[48%]">
          <h1 className="font-serif text-[11vw] font-extrabold leading-[0.96] tracking-tight text-white sm:text-6xl lg:text-7xl">
            <span className="block">YOUR FRONT ROW TO</span>
            <span className="block text-accent">HEALTH NEWS THAT MATTERS</span>
          </h1>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-gray-secondary-light sm:text-lg">
            The world's biggest health and medical stories explained as they happen
          </p>

          <div className="mt-6">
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
