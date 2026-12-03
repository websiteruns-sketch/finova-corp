"use client";

import Link from "next/link";
import { Logo } from "./Brand";
import { ThemeToggle } from "./ThemeToggle";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { BRAND } from "@/lib/data";
import { t } from "@/lib/i18n";

// Split-screen auth layout shared by /login and /signup: a full-height photo
// panel (real clients) with the headline + numbered steps, and the form on the right.
export function AuthSplit({ title, subtitle, steps, image = "/people/hero-woman.jpg", children }) {
  return (
    <div className="min-h-dvh w-full bg-card lg:flex">
      <aside className="relative flex flex-col justify-between overflow-hidden bg-navy px-6 py-8 sm:px-10 sm:py-10 lg:sticky lg:top-0 lg:h-dvh lg:w-[44%] lg:max-w-[620px] lg:shrink-0 lg:px-12 lg:py-12">
        <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-0 lg:opacity-100" />
        <div className="absolute inset-0 hidden bg-linear-to-t from-navy via-navy/70 to-navy/20 lg:block" />
        <div className="relative">
          <Link href="/" aria-label="Home">
            <Logo mono className="h-10" />
          </Link>
        </div>
        <div className="relative">
          <h1 className="mt-8 max-w-md text-[28px] font-semibold leading-[1.08] tracking-[-0.03em] text-white sm:text-[34px] lg:text-[44px]">
            {title}
          </h1>
          {subtitle && <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-white/70">{subtitle}</p>}

          {steps && steps.length > 0 && (
            <ol className="mt-8 hidden gap-3 lg:grid lg:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.title} className="rounded-2xl bg-white/8 p-3.5 ring-1 ring-white/10 backdrop-blur-md">
                  <span className="font-mono text-[11px] text-accent-400">0{i + 1}</span>
                  <p className="mt-1 text-[13px] font-semibold leading-snug text-white">{s.title}</p>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-8 hidden text-xs text-white/40 lg:block">
            © {new Date().getFullYear()} {BRAND.name} · {t("auth.memberFdic")}
          </p>
        </div>
      </aside>

      <main className="relative flex flex-1 flex-col lg:min-h-dvh">
        <div className="flex items-center justify-end gap-3 px-6 pt-6 sm:px-8 lg:px-12 lg:pt-10">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-6 pb-10 sm:px-8 lg:px-12 lg:pb-16">{children}</div>
      </main>
    </div>
  );
}
