"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CloseIcon, MenuIcon, SearchIcon } from "@/components/icons";
import { HeaderBrand, PublicationName, Tagline, WordmarkLink } from "@/components/Wordmark";
import { signOutAction } from "@/lib/actions/auth";
import { ADMIN_EMAIL } from "@/lib/constants";
import { useAuthUser } from "@/lib/hooks/useAuthUser";
import type { ActiveTicker } from "@/lib/cms/ticker";
import { primaryNav } from "@/lib/nav";
import { LiveTicker } from "./LiveTicker";
import { TopicsMenu } from "./TopicsMenu";

export function Header({ ticker = null }: { ticker?: ActiveTicker | null }) {
  const pathname = usePathname();
  const isAboutPage = pathname === "/about";
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [topicsExpanded, setTopicsExpanded] = useState(false);
  const user = useAuthUser();
  const isAdmin = user?.email === ADMIN_EMAIL;

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  return (
    <header className="sticky top-0 z-50 bg-black">
      <LiveTicker headline={ticker?.headline ?? null} href={ticker?.href ?? null} />

      {/* Brand row: logo left; two-line publication name + actions top-right */}
      <div
        className={`mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 ${
          isAboutPage ? "py-3" : "py-4"
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            {!isAboutPage && (
              <>
                {/* Mobile/tablet: logo + two-line name together on the left for clarity */}
                <div className="md:hidden">
                  <HeaderBrand className="text-xl" />
                  <Tagline className="mt-1 text-xs text-gray-secondary" />
                </div>
                {/* Desktop: logo alone on the left */}
                <div className="hidden md:block">
                  <Link href="/" className="focus-ring inline-flex" aria-label="The Mmwa Health Bureau home">
                    <span className="relative block h-10 w-10 overflow-hidden rounded-full border border-charcoal bg-black">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="https://uhkmgirkogzmnkkidcgm.supabase.co/storage/v1/object/public/logo/WhatsApp%20Image%202026-09-13%20at%2014.28.22%20(1).jpeg"
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    </span>
                  </Link>
                  <Tagline className="mt-1 text-xs text-gray-secondary sm:text-sm" />
                </div>
              </>
            )}
          </div>

          {/* Desktop: two-line publication name top-right, then actions */}
          <div className="hidden items-start gap-5 pt-0.5 md:flex">
            {!isAboutPage && (
              <Link href="/" className="focus-ring shrink-0" aria-label="The Mmwa Health Bureau home">
                <PublicationName align="right" className="text-xl lg:text-2xl" />
              </Link>
            )}
            {!isAboutPage && (
              <Link
                href="/search"
                aria-label="Search"
                className="focus-ring mt-1 text-offwhite transition-colors hover:text-accent"
              >
                <SearchIcon className="h-5 w-5" />
              </Link>
            )}
            {user === undefined ? (
              <span className="mt-1 inline-block h-5 w-14" aria-hidden="true" />
            ) : user ? (
              <div className="mt-1 flex items-center gap-5">
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="focus-ring text-sm font-semibold text-offwhite transition-colors hover:text-accent"
                  >
                    Admin
                  </Link>
                )}
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="focus-ring text-sm font-semibold text-offwhite transition-colors hover:text-accent"
                  >
                    Sign out
                  </button>
                </form>
              </div>
            ) : (
              <Link
                href="/sign-in"
                className="focus-ring mt-1 text-sm font-semibold text-offwhite transition-colors hover:text-accent"
              >
                Sign in
              </Link>
            )}
            <Link
              href="/premium"
              className="focus-ring mt-0.5 bg-accent px-4 py-2 text-sm font-bold text-black transition-opacity hover:opacity-90"
            >
              Subscribe
            </Link>
          </div>

          <div className="flex items-center gap-2 pt-1 md:hidden">
            {!isAboutPage && (
              <Link
                href="/search"
                aria-label="Search"
                className="focus-ring text-offwhite touch-manipulation"
              >
                <SearchIcon className="h-5 w-5" />
              </Link>
            )}
            <button
              type="button"
              className="focus-ring text-offwhite touch-manipulation"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              aria-expanded={drawerOpen}
            >
              <MenuIcon className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>

      <nav
        aria-label="Primary"
        className="hidden border-t border-charcoal md:block"
      >
        <div className="mx-auto flex max-w-[1440px] items-center gap-7 px-4 sm:px-6 lg:px-8">
          {primaryNav.map((item) =>
            item.label === "TOPICS" ? (
              <TopicsMenu key={item.href} />
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className="focus-ring py-4 text-[13px] font-semibold tracking-wide text-offwhite transition-colors hover:text-accent"
              >
                {item.label}
              </Link>
            )
          )}
        </div>
      </nav>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            aria-label="Close menu"
            className="absolute inset-0 bg-black/70"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute right-0 top-0 flex h-full w-[85%] max-w-sm flex-col overflow-y-auto border-l border-charcoal bg-charcoal-deep p-6">
            <div className="flex items-center justify-between">
              <WordmarkLink className="text-xl" />
              <button
                type="button"
                className="focus-ring text-offwhite"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
              >
                <CloseIcon className="h-6 w-6" />
              </button>
            </div>

            <div className="mt-6 flex flex-col gap-2">
              <Link
                href="/premium"
                onClick={() => setDrawerOpen(false)}
                className="focus-ring bg-accent px-4 py-3 text-center text-sm font-bold text-black"
              >
                Subscribe
              </Link>
              {user ? (
                <>
                  {isAdmin && (
                    <Link
                      href="/admin"
                      onClick={() => setDrawerOpen(false)}
                      className="focus-ring border border-charcoal px-4 py-3 text-center text-sm font-semibold text-offwhite"
                    >
                      Admin
                    </Link>
                  )}
                  <form action={signOutAction}>
                    <button
                      type="submit"
                      onClick={() => setDrawerOpen(false)}
                      className="focus-ring w-full border border-charcoal px-4 py-3 text-center text-sm font-semibold text-offwhite"
                    >
                      Sign out
                    </button>
                  </form>
                </>
              ) : (
                <Link
                  href="/sign-in"
                  onClick={() => setDrawerOpen(false)}
                  className="focus-ring border border-charcoal px-4 py-3 text-center text-sm font-semibold text-offwhite"
                >
                  Sign in
                </Link>
              )}
            </div>

            <nav aria-label="Mobile" className="mt-6 flex flex-col divide-y divide-charcoal border-t border-charcoal">
              {primaryNav
                .filter((item) => item.label !== "TOPICS" && item.label !== "ABOUT")
                .map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className="focus-ring py-3 text-sm font-semibold tracking-wide text-offwhite transition-colors hover:text-accent"
                  >
                    {item.label}
                  </Link>
                ))}

              <div>
                <button
                  type="button"
                  className="focus-ring flex w-full items-center justify-between py-3 text-sm font-semibold tracking-wide text-offwhite"
                  onClick={() => setTopicsExpanded((v) => !v)}
                  aria-expanded={topicsExpanded}
                >
                  TOPICS
                  <span className="text-accent">{topicsExpanded ? "\u2212" : "+"}</span>
                </button>
                {topicsExpanded && (
                  <div className="flex flex-col gap-2 pb-3 pl-3">
                    <Link
                      href="/topics"
                      onClick={() => setDrawerOpen(false)}
                      className="focus-ring text-sm text-accent"
                    >
                      All topics
                    </Link>
                  </div>
                )}
              </div>

              <Link
                href="/about"
                onClick={() => setDrawerOpen(false)}
                className="focus-ring py-3 text-sm font-semibold tracking-wide text-offwhite transition-colors hover:text-accent"
              >
                ABOUT
              </Link>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
