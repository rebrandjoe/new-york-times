"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Tagline, WordmarkLink } from "@/components/Wordmark";
import { SocialFollow } from "@/components/SocialFollow";
import {
  footerEditorial,
  footerInformation,
  footerNews,
  footerTopics,
} from "@/lib/nav";
import type { NavLink } from "@/lib/nav";

function FooterColumn({ title, links }: { title: string; links: NavLink[] }) {
  return (
    <div>
      <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-gray-muted">
        {title}
      </h3>
      <ul className="mt-4 flex flex-col gap-3">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="focus-ring text-sm text-gray-secondary-light transition-colors hover:text-accent"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Footer() {
  const pathname = usePathname();
  const isAboutPage = pathname === "/about";
  const isContactPage = pathname === "/contact";
  const isArticlePage = pathname?.startsWith("/article/") ?? false;

  return (
    <footer className="border-t border-charcoal bg-black">
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
        {!isAboutPage && (
          <>
            <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
              <FooterColumn title="News" links={footerNews} />
              <FooterColumn title="Information" links={footerInformation} />
              <FooterColumn title="Topics" links={footerTopics} />
              <FooterColumn title="Editorial" links={footerEditorial} />
            </div>

            <div className="mt-14 flex flex-col items-center border-t border-charcoal pt-10 text-center">
              <WordmarkLink className="text-2xl" />
              <Tagline className="mt-2 text-sm text-gray-secondary" />
            </div>

            <div className="mx-auto mt-10 max-w-2xl space-y-3 border-t border-charcoal pt-8 text-center">
              <h4 className="text-xs font-bold uppercase tracking-[0.15em] text-white">
                About The Mmwa Health Network
              </h4>
              <p className="text-xs leading-relaxed text-gray-secondary-light">
                The Mmwa Health Network is a health news platform reporting on the biggest stories
                shaping Kenya, Africa and the world. We help people understand the latest health
                developments, their implications for public health and the policies, research and
                decisions shaping the future of healthcare — making health information clear,
                credible and accessible across borders.
              </p>
              <Link
                href="/about"
                className="focus-ring inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent transition-colors hover:text-white"
              >
                Full about
                <span aria-hidden="true">→</span>
              </Link>
            </div>

            {!isContactPage && (
              <div className="mt-10 flex justify-center">
                <SocialFollow align="center" iconSize="sm" />
              </div>
            )}
          </>
        )}

        <div
          className={`flex flex-col items-center gap-3 text-center ${
            isAboutPage ? "pt-2" : "mt-10 border-t border-charcoal pt-6"
          }`}
        >
          {isArticlePage && (
            <div className="max-w-md space-y-1.5 px-2">
              <p className="text-[11px] font-medium leading-snug text-gray-muted">
                Need a Professional Website?
              </p>
              <p className="text-[11px] leading-relaxed text-gray-muted/90">
                I design and develop modern, responsive websites for businesses, organisations and
                individuals.
              </p>
              <p className="text-[11px] leading-relaxed text-gray-muted/90">
                Interested in building a website like this? Get in touch:{" "}
                <a
                  href="mailto:contact@josephmmwa.com"
                  className="text-gray-muted underline decoration-charcoal underline-offset-2 transition-colors hover:text-gray-secondary-light"
                >
                  contact@josephmmwa.com
                </a>
              </p>
            </div>
          )}
          <p className="text-xs text-gray-muted">© 2026 The Mmwa Health Network. All rights reserved</p>
        </div>
      </div>
    </footer>
  );
}
