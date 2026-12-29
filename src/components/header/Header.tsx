"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CloseIcon, MenuIcon, SearchIcon } from "@/components/icons";
import { LogoMark, PublicationName, Tagline, WordmarkLink } from "@/components/Wordmark";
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
  const isAdmin = (user?.email ?? "").trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  return (
    <header className="sticky top-0 z-50 bg-black">
      <LiveTicker headline={ticker?.headline ?? null} href={ticker?.href ?? null} />

      {/* Brand row: logo + two-line publication name top-left; controls top-right */}
      <div
        className={`mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 ${
          isAboutPage ? "py-3" : "py-3 sm:py-4"
        }`}
      >
        <div className="flex items-start justify-between gap-3 sm:gap-4">
          {/* Left: logo immediately next to the publication name, including mobile */}
          <div className="min-w-0 flex-1">
            {!isAboutPage && (
              <Link
                href="/"
                className="focus-ring inline-flex max-w-full items-center gap-2 sm:gap-3"
                aria-label="The Mmwa Health Network home"
              >
                <LogoMark size={32} className="shrink-0 sm:hidden" />
                <LogoMark size={40} className="hidden shrink-0 sm:inline-block" />
                <PublicationName className="text-[11px] leading-none sm:text-lg" />
              </Link>
            )}
            {isAboutPage && (
              <Link href="/" className="focus-ring inline-flex" aria-label="The Mmwa Health Network home">
                <LogoMark size={40} />
              </Link>
            )}
          </div>

          {/* Right: search, auth, subscribe / mobile menu */}
          <div className="flex shrink-0 items-start gap-2.5 sm:gap-4 md:gap-5">
            {!isAboutPage && (
              <Link
                href="/search"
                aria-label="Search"
                className="focus-ring mt-1 text-offwhite transition-colors hover:text-accent touch-manipulation"
              >
                <SearchIcon className="h-5 w-5" />
              </Link>
            )}

            <div className="hidden items-start gap-5 md:flex">
              {user === undefined ? (
                <span className="mt-1 inline-block h-5 w-14" aria-hidden="true" />
              ) : user ? (
                <div className="mt-1 flex items-center gap-5">
                  {isAdmin && (
                    <Link
                      href="/admin-portal"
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

            <button
              type="button"
              className="focus-ring mt-1 text-offwhite touch-manipulation md:hidden"
              aria-label="Open menu"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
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
            item.href === "/topics" ? (
              <TopicsMenu key={item.href} />
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className={`focus-ring py-4 text-[13px] font-semibold tracking-wide transition-colors ${
                  pathname === item.href || pathname.startsWith(item.href + "/")
                    ? "text-accent"
                    : "text-offwhite hover:text-accent"
                }`}
              >
                {item.label.toUpperCase()}
              </Link>
            )
          )}
        </div>
      </nav>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[60] md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/70"
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute inset-y-0 right-0 flex w-full max-w-xs flex-col border-l border-charcoal bg-black">
            <div className="flex items-center justify-between border-b border-charcoal px-4 py-3">
              <WordmarkLink className="text-lg" />
              <button
                type="button"
                className="focus-ring inline-flex h-10 w-10 items-center justify-center text-gray-secondary-light"
                aria-label="Close menu"
                onClick={() => setDrawerOpen(false)}
              >
                <CloseIcon className="h-6 w-6" />
              </button>
            </div>
            <nav aria-label="Mobile" className="flex flex-1 flex-col gap-1 overflow-y-auto px-4 py-4">
              {primaryNav.map((item) =>
                item.href === "/topics" ? (
                  <div key={item.href}>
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
                ) : (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className="focus-ring py-3 text-sm font-semibold tracking-wide text-offwhite transition-colors hover:text-accent"
                  >
                    {item.label.toUpperCase()}
                  </Link>
                )
              )}
              <Link
                href="/about"
                onClick={() => setDrawerOpen(false)}
                className="focus-ring py-3 text-sm font-semibold tracking-wide text-offwhite transition-colors hover:text-accent"
              >
                ABOUT
              </Link>
              <Link
                href="/premium"
                onClick={() => setDrawerOpen(false)}
                className="focus-ring bg-accent px-4 py-3 text-center text-sm font-bold text-black"
              >
                Subscribe
              </Link>
              {user ? (
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="focus-ring w-full py-3 text-left text-sm font-semibold tracking-wide text-offwhite"
                  >
                    SIGN OUT
                  </button>
                </form>
              ) : (
                <Link
                  href="/sign-in"
                  onClick={() => setDrawerOpen(false)}
                  className="focus-ring py-3 text-sm font-semibold tracking-wide text-offwhite"
                >
                  SIGN IN
                </Link>
              )}
              {isAdmin && (
                <Link
                  href="/admin-portal"
                  onClick={() => setDrawerOpen(false)}
                  className="focus-ring py-3 text-sm font-semibold tracking-wide text-accent"
                >
                  ADMIN
                </Link>
              )}
            </nav>
            <div className="border-t border-charcoal p-4">
              <Tagline className="text-sm" />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
