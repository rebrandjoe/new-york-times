"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { PaystackCheckoutButton } from "@/components/PaystackCheckoutButton";
import { PaypalCheckoutButton } from "@/components/PaypalCheckoutButton";
import { LogoMark, Tagline } from "@/components/Wordmark";

type PaymentGateway = "mpesa" | "card" | "paypal";
type BillingTier = "monthly" | "annual";

const BENEFITS = [
  "Exclusive health investigations and in-depth reporting",
  "Analysis of medical research, discoveries and their implications",
  "Selected reports from our health journalism archive",
  "An ad-free reading experience across The Mmwa Health Network",
] as const;

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M3.5 8.5 6.5 11.5 12.5 4.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MpesaBrand() {
  return (
    <span
      className="inline-flex h-7 items-center rounded bg-[#41B649] px-2.5 font-sans text-[11px] font-black tracking-tight text-white"
      aria-hidden
    >
      M-PESA
    </span>
  );
}

function CardBrands() {
  return (
    <span className="inline-flex items-center gap-1.5" aria-hidden>
      <span className="inline-flex h-6 items-center rounded bg-[#1A1F71] px-1.5 text-[10px] font-bold italic tracking-wide text-white">
        VISA
      </span>
      <span className="relative inline-flex h-6 w-10 items-center justify-center">
        <span className="absolute left-0 h-5 w-5 rounded-full bg-[#EB001B]" />
        <span className="absolute right-0 h-5 w-5 rounded-full bg-[#F79E1B]/95" />
      </span>
    </span>
  );
}

function PaypalBrand() {
  return (
    <span
      className="inline-flex h-7 items-center rounded bg-[#003087] px-2.5 font-serif text-xs font-extrabold italic tracking-tight"
      aria-hidden
    >
      <span className="text-white">Pay</span>
      <span className="text-[#009CDE]">Pal</span>
    </span>
  );
}

function PaymentBrand({ id }: { id: PaymentGateway }) {
  if (id === "mpesa") return <MpesaBrand />;
  if (id === "card") return <CardBrands />;
  return <PaypalBrand />;
}

export default function PremiumPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [tier, setTier] = useState<BillingTier>("monthly");
  const [selectedGateway, setSelectedGateway] = useState<PaymentGateway>("mpesa");

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const pricing = {
    monthly: {
      KES: 260,
      USD: 2,
      periodLabel: "/ month",
      kesNote: "Approximately KES 260 per month",
    },
    annual: {
      KES: 1950,
      USD: 15,
      periodLabel: "/ year",
      kesNote: "Save with an annual subscription.",
    },
  } as const;

  const displayKes = pricing[tier].KES;
  const displayUsd = pricing[tier].USD;
  const planSlug = tier;

  const paystackLabel =
    selectedGateway === "mpesa"
      ? `Continue to payment · KES ${displayKes.toLocaleString("en-KE")}`
      : `Continue to payment · $${displayUsd} / KES ${displayKes.toLocaleString("en-KE")}`;

  const paypalLabel = `Continue to payment · $${displayUsd}`;

  if (!isMounted) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-black text-sm text-gray-muted">
        Loading membership options…
      </div>
    );
  }

  return (
    <div className="bg-black text-offwhite">
      <main className="mx-auto max-w-3xl px-4 pb-8 pt-12 sm:px-6 sm:pt-16">
        <div className="mx-auto max-w-xl text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
            Member Access
          </p>
          <h1 className="mt-4 font-serif text-3xl font-extrabold leading-tight text-white sm:text-4xl sm:text-[2.5rem]">
            Health Journalism Beyond the Headlines
          </h1>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-gray-secondary-light sm:text-base">
            Go deeper into the health stories shaping Kenya, Africa and the world.
          </p>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-gray-secondary-light sm:text-base">
            A membership with The Mmwa Health Network gives you access to exclusive health reporting,
            in-depth research analysis and selected reports from our archive, alongside an ad-free
            reading experience.
          </p>
          <p className="mx-auto mt-3 max-w-md text-sm font-semibold text-offwhite sm:text-base">
            Independent health journalism, with more to discover.
          </p>
        </div>

        <div className="mx-auto mt-10 flex max-w-[420px] justify-center">
          <div
            className="inline-flex border border-charcoal bg-charcoal-deep p-0.5"
            role="group"
            aria-label="Billing period"
          >
            <button
              type="button"
              onClick={() => setTier("monthly")}
              className={`px-4 py-2 text-xs font-bold tracking-wide transition-colors ${
                tier === "monthly"
                  ? "bg-accent text-black"
                  : "bg-transparent text-gray-muted hover:text-offwhite"
              }`}
            >
              Monthly membership
            </button>
            <button
              type="button"
              onClick={() => setTier("annual")}
              className={`px-4 py-2 text-xs font-bold tracking-wide transition-colors ${
                tier === "annual"
                  ? "bg-accent text-black"
                  : "bg-transparent text-gray-muted hover:text-offwhite"
              }`}
            >
              Annual membership
              {tier !== "annual" && (
                <span className="ml-1.5 font-semibold text-accent">· Save</span>
              )}
            </button>
          </div>
        </div>

        <div className="mx-auto mt-8 max-w-[420px] border border-charcoal bg-charcoal-deep">
          <div className="px-6 py-8 sm:px-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
              Choose your membership
            </p>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="font-serif text-4xl font-extrabold tracking-tight text-white">
                ${displayUsd}
              </span>
              <span className="text-sm text-gray-muted">{pricing[tier].periodLabel}</span>
            </div>
            <p className="mt-1.5 text-sm text-gray-secondary-light">{pricing[tier].kesNote}</p>

            <div className="my-7 border-t border-charcoal" />

            <p className="text-xs font-bold uppercase tracking-[0.12em] text-offwhite">
              Your membership includes
            </p>
            <ul className="mt-4 space-y-3">
              {BENEFITS.map((benefit) => (
                <li key={benefit} className="flex items-start gap-2.5 text-sm text-gray-secondary-light">
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>

            <div className="my-7 border-t border-charcoal" />

            <p className="text-xs font-bold uppercase tracking-[0.12em] text-offwhite">
              Select your payment method
            </p>
            <p className="mt-1.5 text-xs text-gray-muted">
              Choose your preferred payment method to continue.
            </p>

            <div className="mt-4 space-y-2">
              {(
                [
                  {
                    id: "mpesa" as const,
                    title: "M-PESA",
                    subtitle: "Secure STK push · Pay in KES",
                  },
                  {
                    id: "card" as const,
                    title: "Credit or debit card",
                    subtitle: "Visa · Mastercard · Amount shown at checkout",
                  },
                  {
                    id: "paypal" as const,
                    title: "PayPal",
                    subtitle: "International payments · USD",
                  },
                ] as const
              ).map((option) => {
                const selected = selectedGateway === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setSelectedGateway(option.id)}
                    className={`flex w-full items-center gap-3 border px-3 py-3 text-left transition-colors ${
                      selected
                        ? "border-accent bg-black"
                        : "border-charcoal bg-black/40 hover:border-white/20"
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        selected ? "border-accent" : "border-gray-muted"
                      }`}
                    >
                      {selected && <span className="h-2 w-2 rounded-full bg-accent" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-offwhite">
                        {option.title}
                      </span>
                      <span className="mt-0.5 block text-xs leading-snug text-gray-muted">
                        {option.subtitle}
                      </span>
                    </span>
                    <span className="shrink-0">
                      <PaymentBrand id={option.id} />
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-7">
              {selectedGateway === "mpesa" && (
                <PaystackCheckoutButton
                  planSlug={planSlug}
                  displayAmountKes={displayKes}
                  displayAmountUsd={displayUsd}
                  method="mpesa"
                  buttonLabel={paystackLabel}
                  variant="editorial"
                />
              )}
              {selectedGateway === "card" && (
                <PaystackCheckoutButton
                  planSlug={planSlug}
                  displayAmountKes={displayKes}
                  displayAmountUsd={displayUsd}
                  method="card"
                  buttonLabel={paystackLabel}
                  variant="editorial"
                />
              )}
              {selectedGateway === "paypal" && (
                <PaypalCheckoutButton
                  planSlug={planSlug}
                  displayAmountUsd={displayUsd}
                  displayAmountKes={displayKes}
                  buttonLabel={paypalLabel}
                  variant="editorial"
                />
              )}
            </div>

            <p className="mt-4 text-center text-[11px] leading-relaxed text-gray-muted">
              By continuing, you agree to The Mmwa Health Network's{" "}
              <Link
                href="/terms-of-service"
                className="font-semibold text-accent underline-offset-2 hover:underline"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy-policy"
                className="font-semibold text-accent underline-offset-2 hover:underline"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="mx-auto mt-14 max-w-xl text-center">
          <h2 className="font-serif text-xl font-extrabold text-white sm:text-2xl">
            Support independent health journalism
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-gray-secondary-light">
            Your membership helps sustain independent reporting that brings important health
            developments into focus and makes medical research and public health news accessible to a
            wider audience.
          </p>
        </div>

        <div className="mx-auto mt-16 flex max-w-sm flex-col items-center border-t border-charcoal pt-12 text-center">
          <LogoMark size={72} className="ring-1 ring-charcoal" />
          <p className="mt-4 font-serif text-lg font-bold text-white">The Mmwa Health Network</p>
          <Tagline className="mt-1 text-sm text-gray-secondary sm:text-base" />
        </div>
      </main>
    </div>
  );
}
