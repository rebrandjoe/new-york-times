"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CloseIcon, MenuIcon, SearchIcon } from "@/components/icons";
import { LogoMark, Tagline, WordmarkLink } from "@/components/Wordmark";
import { SearchBox } from "@/components/search/SearchBox";
import { signOutAction } from "@/lib/actions/auth";
import { ADMIN_EMAIL } from "@/lib/constants";
import { useAuthUser } from "@/lib/hooks/useAuthUser";
import type { ActiveTicker } from "@/lib/cms/ticker";
import { primaryNav } from "@/lib/nav";
import { LiveTicker } from "./LiveTicker";

export function Header({ ticker = null }: { ticker?: ActiveTicker | null }) {
  const pathname = usePathname();
  const isAboutPage = pathname === "/about";
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [topicsExpanded, setTopicsExpanded] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const user = useAuthUser();
  const isAdmin = user?.email === ADMIN_EMAIL;

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  useEffect(() => {
    setSearchOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-50 bg-black">
      <LiveTicker headline={ticker?.headline ?? null} href={ticker?.href ?? null} />

      <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-3 sm:gap-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="focus-ring flex min-w-0 items-center gap-2 sm:gap-2.5"
          aria-label="The Mmwa Health Network home"
        >
          <LogoMark size={32} className="shrink-0 sm:hidden" />
          <LogoMark size={36} className="hidden shrink-0 sm:inline-block" />
          {!isAboutPage && (
            <span className="font-serif text-[11px] font-extrabold uppercase leading-tight tracking-tight sm:text-[13px] lg:text-sm">
              <span className="block text-white">THE MMWA</span>
              <span className="block text-accent">HEALTH NETWORK</span>
            </span>
          )}
        </Link>

        <nav aria-label="Primary" className="hidden flex-1 items-center justify-center gap-5 xl:flex">
          {primaryNav.map((item) => {
            const active = item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`focus-ring relative py-1 text-[12px] font-semibold tracking-wide ${
                  active ? "text-accent" : "text-white/90 hover:text-accent"
                }`}
              >
                {item.label}
                {active && <span className="absolute -bottom-1.5 left-0 right-0 h-[2px] bg-accent" />}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            className="focus-ring p-1 text-white hover:text-accent"
            aria-label="Search"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((v) => !v)}
          >
            <SearchIcon className="h-5 w-5" />
          </button>
          {user === undefined ? (
            <span className="hidden h-8 w-20 lg:inline-block" aria-hidden="true" />
          ) : user ? (
            <div className="hidden items-center gap-3 lg:flex">
              {isAdmin && (
                <Link href="/admin-portal" className="focus-ring text-xs font-semibold text-white hover:text-accent">
                  Portal
                </Link>
              )}
              <form action={signOutAction}>
                <button type="submit" className="focus-ring text-xs font-semibold text-white hover:text-accent">
                  Sign out
                </button>
              </form>
            </div>
          ) : (
            <Link
              href="/sign-in"
              className="focus-ring hidden border border-white/80 px-3 py-1.5 text-[11px] font-bold tracking-wide text-white hover:border-accent hover:text-accent lg:inline-flex"
            >
              SIGN IN
            </Link>
          )}
          <Link
            href="/premium"
            className="focus-ring bg-[#D71920] px-3 py-1.5 text-[11px] font-bold tracking-wide text-white hover:opacity-90"
          >
            SUBSCRIBE
          </Link>
          <button
            type="button"
            className="focus-ring text-white xl:hidden"
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <MenuIcon className="h-6 w-6" />
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-white/10 bg-black px-4 py-3 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl">
            <SearchBox compact onSubmitted={() => setSearchOpen(false)} />
          </div>
        </div>
      )}

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[60] xl:hidden">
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
                  PORTAL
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
