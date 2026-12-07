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

      {/* Brand row: logo + two-line publication name top-left; controls top-right */}
      <div
        className={`mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 ${
          isAboutPage ? "py-3" : "py-3 sm:py-4"
        }`}
      >
        <div className="flex items-start justify-between gap-3 sm:gap-4">
          {/* Left: logo immediately next to two-line publication name */}
          <div className="min-w-0">
            {!isAboutPage && (
              <>
                <Link
                  href="/"
                  className="focus-ring inline-flex items-center gap-2.5 sm:gap-3"
                  aria-label="The Mmwa Health Network home"
                >
                  <LogoMark size={40} />
                  <PublicationName className="text-base sm:text-lg" />
                </Link>
              </>
            )}
            {isAboutPage && (
              <Link href="/" className="focus-ring inline-flex" aria-label="The Mmwa Health Network home">
                <LogoMark size={40} />
              </Link>
            )}
          </div>

          {/* Right controls */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Link
              href="/search"
              className="focus-ring inline-flex h-10 w-10 items-center justify-center text-gray-secondary-light transition-colors hover:text-white"
              aria-label="Search"
            >
              <SearchIcon className="h-5 w-5" />
            </Link>
            <Link
              href="/premium"
              className="focus-ring hidden items-center border border-accent px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-accent transition-colors hover:bg-accent hover:text-black sm:inline-flex"
            >
              Subscribe
            </Link>
            {user ? (
              <form action={signOutAction}>
                <button
                  type="submit"
                  className="focus-ring hidden text-xs font-semibold uppercase tracking-wider text-gray-secondary-light transition-colors hover:text-white sm:inline-flex"
                >
                  Sign out
                </button>
              </form>
            ) : (
              <Link
                href="/sign-in"
                className="focus-ring hidden text-xs font-semibold uppercase tracking-wider text-gray-secondary-light transition-colors hover:text-white sm:inline-flex"
              >
                Sign in
              </Link>
            )}
            {isAdmin && (
              <Link
                href="/admin"
                className="focus-ring hidden text-xs font-semibold uppercase tracking-wider text-accent transition-colors hover:text-white sm:inline-flex"
              >
                Admin
              </Link>
            )}
            <button
              type="button"
              className="focus-ring inline-flex h-10 w-10 items-center justify-center text-gray-secondary-light transition-colors hover:text-white lg:hidden"
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
            >
              <MenuIcon className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>

      {/* Desktop nav */}
      <nav
        aria-label="Primary"
        className="hidden border-t border-charcoal lg:block"
      >
        <div className="mx-auto flex max-w-[1440px] items-center gap-1 px-4 sm:px-6 lg:px-8">
          {primaryNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`focus-ring px-3 py-3 text-xs font-bold uppercase tracking-[0.12em] transition-colors ${
                pathname === item.href || pathname.startsWith(item.href + "/")
                  ? "text-accent"
                  : "text-gray-secondary-light hover:text-white"
              }`}
            >
              {item.label}
            </Link>
          ))}
          <TopicsMenu />
        </div>
      </nav>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/70"
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute inset-y-0 right-0 flex w-full max-w-xs flex-col bg-black border-l border-charcoal">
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
            <nav aria-label="Mobile" className="mt-6 flex flex-col divide-y divide-charcoal border-t border-charcoal">
              {primaryNav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="focus-ring px-4 py-3.5 text-sm font-bold uppercase tracking-[0.12em] text-gray-secondary-light"
                  onClick={() => setDrawerOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              <button
                type="button"
                className="focus-ring flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-bold uppercase tracking-[0.12em] text-gray-secondary-light"
                onClick={() => setTopicsExpanded((v) => !v)}
              >
                Topics
                <span className="text-accent">{topicsExpanded ? "−" : "+"}</span>
              </button>
              {topicsExpanded && (
                <div className="bg-charcoal-deep px-4 py-2">
                  <TopicsMenu mobile onNavigate={() => setDrawerOpen(false)} />
                </div>
              )}
              <Link
                href="/premium"
                className="focus-ring px-4 py-3.5 text-sm font-bold uppercase tracking-[0.12em] text-accent"
                onClick={() => setDrawerOpen(false)}
              >
                Subscribe
              </Link>
              {user ? (
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="focus-ring w-full px-4 py-3.5 text-left text-sm font-bold uppercase tracking-[0.12em] text-gray-secondary-light"
                  >
                    Sign out
                  </button>
                </form>
              ) : (
                <Link
                  href="/sign-in"
                  className="focus-ring px-4 py-3.5 text-sm font-bold uppercase tracking-[0.12em] text-gray-secondary-light"
                  onClick={() => setDrawerOpen(false)}
                >
                  Sign in
                </Link>
              )}
              {isAdmin && (
                <Link
                  href="/admin"
                  className="focus-ring px-4 py-3.5 text-sm font-bold uppercase tracking-[0.12em] text-accent"
                  onClick={() => setDrawerOpen(false)}
                >
                  Admin
                </Link>
              )}
            </nav>
            <div className="mt-auto border-t border-charcoal p-4">
              <Tagline className="text-sm" />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
