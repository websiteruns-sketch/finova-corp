"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Brand";
import { Icon } from "./icons";
import { ThemeToggle } from "./ThemeToggle";
import { LanguageSwitcher } from "./LanguageSwitcher";

/* ---------------------------------------------------------------
   Navigation — the single source of truth for the header, the mobile
   menu and the footer, so a new page only has to be added once.
---------------------------------------------------------------- */
export const NAV = [
  {
    label: "Banking",
    items: [
      { href: "/banking/personal", label: "Personal Banking", desc: "Everyday accounts, savings and cards", icon: Icon.Wallet },
      { href: "/banking/business", label: "Business Banking", desc: "Invoicing, payroll and multi-user access", icon: Icon.Building },
      { href: "/banking/corporate", label: "Corporate Banking", desc: "Treasury, FX and structured finance", icon: Icon.Bank },
    ],
  },
  {
    label: "Loans",
    items: [
      { href: "/loans/personal", label: "Personal Loans", desc: "Fixed rates from $2,000 to $50,000", icon: Icon.User },
      { href: "/loans/business", label: "Business Loans", desc: "Working capital, equipment and property", icon: Icon.Growth },
      { href: "/loans/agricultural", label: "Agricultural Loans", desc: "Operating lines, land and machinery", icon: Icon.Leaf },
    ],
  },
  {
    label: "Insurance",
    href: "/insurance",
  },
];

/* ---------------------------------------------------------------
   Header
---------------------------------------------------------------- */
function DesktopNav() {
  const [open, setOpen] = useState(null);
  const navRef = useRef(null);
  const pathname = usePathname();

  useEffect(() => setOpen(null), [pathname]);

  // Close on an outside click or Escape.
  useEffect(() => {
    if (open === null) return;
    const onClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) setOpen(null);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(null);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <nav ref={navRef} className="hidden items-center gap-7 text-sm font-semibold text-fg-soft lg:flex">
      {NAV.map((group, i) =>
        group.items ? (
          <div key={group.label} className="relative" onMouseEnter={() => setOpen(i)} onMouseLeave={() => setOpen(null)}>
            {/* Hover opens the menu; click and keyboard focus only ever open it
                (a toggle here would immediately close what the hover opened). */}
            <button
              type="button"
              aria-expanded={open === i}
              onClick={() => setOpen(i)}
              onFocus={() => setOpen(i)}
              className={`flex items-center gap-1 py-2 transition hover:text-fg ${open === i ? "text-fg" : ""}`}
            >
              {group.label}
              <Icon.ChevronDown className={`h-4 w-4 transition-transform ${open === i ? "rotate-180" : ""}`} />
            </button>
            {open === i && (
              <div className="absolute left-1/2 top-full z-50 w-[340px] -translate-x-1/2 pt-2">
                <div className="overflow-hidden rounded-2xl border border-surface-sunken bg-surface p-2 shadow-pop">
                  {group.items.map((it) => (
                    <Link
                      key={it.href}
                      href={it.href}
                      className="flex items-start gap-3 rounded-xl p-3 transition hover:bg-surface-muted"
                    >
                      <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">
                        <it.icon className="h-4 w-4" />
                      </span>
                      <span>
                        <span className="block font-semibold text-fg">{it.label}</span>
                        <span className="block text-xs font-normal text-fg-faint">{it.desc}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <Link key={group.label} href={group.href} className="py-2 transition hover:text-fg">
            {group.label}
          </Link>
        )
      )}
      <Link href="/#security" className="py-2 transition hover:text-fg">
        Security
      </Link>
    </nav>
  );
}

function MobileNav({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="absolute inset-y-0 right-0 flex w-[86%] max-w-sm flex-col overflow-y-auto bg-surface p-5 shadow-pop">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Logo showText={false} className="h-10 w-10" />
            <span className="font-display text-[22px] font-semibold tracking-[-0.02em] text-fg">Finova Corp</span>
          </div>
          <button onClick={onClose} aria-label="Close menu" className="grid h-10 w-10 place-items-center rounded-full text-fg-soft hover:bg-surface-muted">
            <Icon.Close className="h-5 w-5" />
          </button>
        </div>

        {/* Account actions first, so they're reachable without scrolling. */}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <Link onClick={onClose} href="/login" className="rounded-lg border border-surface-sunken px-2 py-3 text-center text-sm font-semibold text-fg transition hover:bg-surface-muted">
            Log in
          </Link>
          <Link onClick={onClose} href="/signup" className="rounded-lg bg-accent-500 px-2 py-3 text-center text-sm font-semibold whitespace-nowrap text-navy transition hover:bg-accent-400">
            Open an account
          </Link>
        </div>

        <nav className="mt-6 flex-1">
          {NAV.map((group) => (
            <div key={group.label} className="border-b border-surface-sunken py-4 first:pt-0">
              {group.items ? (
                <>
                  <p className="text-xs font-semibold uppercase tracking-widest text-fg-faint">{group.label}</p>
                  <ul className="mt-3 space-y-1">
                    {group.items.map((it) => (
                      <li key={it.href}>
                        <Link onClick={onClose} href={it.href} className="flex items-center gap-3 rounded-xl py-2.5 transition hover:bg-surface-muted">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">
                            <it.icon className="h-4 w-4" />
                          </span>
                          <span className="font-semibold text-fg">{it.label}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <Link onClick={onClose} href={group.href} className="block font-semibold text-fg">
                  {group.label}
                </Link>
              )}
            </div>
          ))}
          <div className="py-4">
            <Link onClick={onClose} href="/#security" className="block font-semibold text-fg">
              Security
            </Link>
          </div>
        </nav>

        <div className="mt-4 space-y-3 border-t border-surface-sunken pt-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-fg-soft">Dark mode</span>
            <ThemeToggle />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-fg-soft">Language</span>
            <LanguageSwitcher />
          </div>
        </div>
      </div>
    </div>
  );
}

export function MarketingHeader() {
  const [menu, setMenu] = useState(false);
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-surface-sunken bg-surface/85 backdrop-blur-xl">
        <div className="hidden bg-navy text-[12px] text-white/80 md:block">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-1.5">
            <span className="flex items-center gap-2"><Icon.Shield className="h-3.5 w-3.5 text-accent-400" /> Federally insured by NCUA · Building Strength Together</span>
            <span className="flex items-center gap-5"><span>support@finovacorp.online</span><span>Routing # 251480576</span></span>
          </div>
        </div>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <Link href="/" aria-label="Finova Corp home" className="group flex items-center gap-2.5">
            <Logo showText={false} className="h-11 w-11" />
            <span className="leading-none">
              <span className="block font-display text-[26px] font-semibold tracking-[-0.02em] text-fg">Finova</span>
              <span className="mt-0.5 block text-[9.5px] font-semibold uppercase tracking-[0.28em] text-brand-700">Corp</span>
            </span>
          </Link>
          <DesktopNav />
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-3 lg:flex">
              <LanguageSwitcher compact />
              <ThemeToggle />
            </div>
            <div className="lg:hidden">
              <LanguageSwitcher compact />
            </div>
            <Link
              href="/login"
              className="hidden whitespace-nowrap rounded-full border border-surface-sunken px-5 py-2 text-sm font-semibold text-fg transition hover:bg-surface-muted sm:block"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="hidden whitespace-nowrap rounded-full border border-transparent bg-accent-500 px-4 py-2 text-sm font-semibold text-navy transition hover:bg-accent-400 sm:block sm:px-5"
            >
              Open account
            </Link>
            <button
              onClick={() => setMenu(true)}
              aria-label="Open menu"
              className="grid h-10 w-10 place-items-center rounded-xl border border-surface-sunken text-fg lg:hidden"
            >
              <Icon.Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>
      {menu && <MobileNav onClose={() => setMenu(false)} />}
    </>
  );
}

/* ---------------------------------------------------------------
   Footer
---------------------------------------------------------------- */
export function MarketingFooter() {
  return (
    <footer className="bg-navy-deep text-white/70">
      <div className="mx-auto max-w-6xl px-5 py-12">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <Logo showText={false} className="h-12 w-12" />
              <span className="inline-flex flex-col leading-none">
                <span className="block font-display text-[30px] font-bold tracking-[-0.02em] text-white">Finova</span>
                <span className="mt-1 block text-[11px] font-semibold uppercase tracking-[0.28em] text-accent-400">Corp</span>
              </span>
            </Link>
            <h3 className="mt-4 text-sm font-semibold text-white">Member Services</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="#" className="transition hover:text-accent-400">Loan Payments</Link></li>
              <li><Link href="#" className="transition hover:text-accent-400">Referral Service</Link></li>
              <li><Link href="#" className="transition hover:text-accent-400">Finova Security&trade;</Link></li>
              <li><a href="mailto:support@finovacorp.online" className="transition hover:text-accent-400">Email Us</a></li>
            </ul>
          </div>
          {NAV.filter((g) => g.items).map((g) => (
            <div key={g.label}>
              <p className="text-sm font-semibold text-white">{g.label}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {g.items.map((it) => (
                  <li key={it.href}>
                    <Link href={it.href} className="transition hover:text-accent-400">
                      {it.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 border-t border-white/10 pt-6">
          <p className="text-center text-sm text-white/50">
            The Harbour Center, 42 North Church Street, George Town, Cayman Islands
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-6 text-sm text-white/50">
            <Link href="#" className="transition hover:text-white/80">Privacy Policy</Link>
            <Link href="#" className="transition hover:text-white/80">FAQs</Link>
            <Link href="#" className="transition hover:text-white/80">Sitemap</Link>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-6">
            <span className="rounded bg-white/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/70">
              NCUA Insured
            </span>
            <span className="text-[12px] text-white/50">Federally Insured by NCUA</span>
          </div>
          <p className="mt-6 text-center text-[12px] text-white/40">
            © {new Date().getFullYear()} Finova Corp. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

/* ---------------------------------------------------------------
   Page shell + reusable sections

   Pages are server components, and a React component is a function — which
   can't be passed across the server/client boundary. So section props take an
   icon *name* ("Wallet") and it gets resolved against the icon set here.
---------------------------------------------------------------- */
const resolveIcon = (i) => (typeof i === "string" ? Icon[i] || Icon.Check : i || Icon.Check);

export function MarketingShell({ children }) {
  return (
    <div className="min-h-screen bg-surface text-fg">
      <MarketingHeader />
      {children}
      <MarketingFooter />
    </div>
  );
}

export function Breadcrumb({ trail = [] }) {
  return (
    <nav className="mx-auto max-w-6xl px-5 pt-6 text-xs font-semibold text-fg-faint">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <Link href="/" className="hover:text-fg-soft">Home</Link>
        </li>
        {trail.map((t, i) => (
          <li key={t.label} className="flex items-center gap-1.5">
            <span aria-hidden>/</span>
            {i === trail.length - 1 || !t.href ? (
              <span className="text-fg-soft">{t.label}</span>
            ) : (
              <Link href={t.href} className="hover:text-fg-soft">{t.label}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHero({ eyebrow, icon, title, body, image, imageAlt, bullets = [], primary, secondary }) {
  const Ico = resolveIcon(icon);
  return (
    <section>
    <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-10 md:grid-cols-2 md:py-14">
      <div>
        {eyebrow && (
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
            <Ico className="h-4 w-4 text-accent-600" /> {eyebrow}
          </span>
        )}
        <h1 className="mt-4 text-[28px] font-semibold leading-[1.05] tracking-[-0.035em] text-fg sm:text-[38px] md:text-[52px]">{title}</h1>
        <p className="mt-3.5 max-w-md text-[15px] leading-relaxed text-fg-soft sm:text-base">{body}</p>
        {bullets.length > 0 && (
          <ul className="mt-5 space-y-2">
            {bullets.map((b) => (
              <li key={b} className="flex gap-3 text-[15px] text-fg-soft">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                  <Icon.Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
                {b}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            href={primary?.href || "/signup"}
            className="rounded-full bg-brand-600 px-6 py-3 text-center text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            {primary?.label || "Open an account"}
          </Link>
          <Link
            href={secondary?.href || "/login"}
            className="rounded-full border border-fg/15 px-6 py-3 text-center text-sm font-semibold text-fg transition hover:bg-surface-muted"
          >
            {secondary?.label || "Log in"}
          </Link>
        </div>
      </div>
      <div className="overflow-hidden rounded-[32px] bg-surface-sunken">
        <img src={image} alt={imageAlt || ""} className="h-[320px] w-full object-cover md:h-[440px]" />
      </div>
    </div>
    </section>
  );
}

export function StatBand({ items = [] }) {
  return (
    <section className="border-y border-surface-sunken bg-surface-muted">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-5 px-5 py-8 md:grid-cols-4">
        {items.map((s) => (
          <div key={s.label} className="text-center">
            <p className="text-2xl font-semibold tracking-tight text-brand-700">{s.value}</p>
            <p className="mt-0.5 text-[13px] text-fg-soft">{s.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function SectionHead({ title, body, center = true }) {
  return (
    <div className={`max-w-2xl ${center ? "mx-auto text-center" : ""}`}>
      <h2 className="text-[28px] font-semibold leading-[1.08] tracking-[-0.03em] text-fg md:text-[38px]">{title}</h2>
      {body && <p className="mt-3 text-fg-soft">{body}</p>}
    </div>
  );
}

export function FeatureGrid({ title, body, items = [], columns = 3 }) {
  return (
    <section className="mx-auto max-w-6xl px-5 py-12 md:py-16">
      {title && <SectionHead title={title} body={body} />}
      <div className={`mt-12 grid gap-6 ${columns === 4 ? "md:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-3"}`}>
        {items.map((f) => {
          const Ico = resolveIcon(f.icon);
          return (
          <div key={f.title} className="rounded-2xl border border-surface-sunken bg-surface p-5">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-50 text-brand-700">
              <Ico className="h-[18px] w-[18px]" />
            </span>
            <h3 className="mt-4 font-semibold text-fg">{f.title}</h3>
            <p className="mt-1.5 text-[15px] leading-relaxed text-fg-soft">{f.body}</p>
          </div>
          );
        })}
      </div>
    </section>
  );
}

export function SplitSection({ eyebrow, title, body, points = [], image, imageAlt, reverse = false, muted = false }) {
  return (
    <section className={muted ? "bg-surface-muted" : ""}>
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-12 md:grid-cols-2 md:py-16">
        <div className={`overflow-hidden rounded-[28px] bg-surface-sunken ${reverse ? "md:order-2" : ""}`}>
          <img src={image} alt={imageAlt || ""} className="h-[300px] w-full object-cover" />
        </div>
        <div className={reverse ? "md:order-1" : ""}>
          {eyebrow && (
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              {eyebrow}
            </span>
          )}
          <h2 className="mt-4 text-2xl font-semibold tracking-tight text-fg md:text-3xl">{title}</h2>
          {body && <p className="mt-3 leading-relaxed text-fg-soft">{body}</p>}
          {points.length > 0 && (
            <ul className="mt-5 space-y-3.5">
              {points.map(([t, d]) => (
                <li key={t} className="flex gap-3">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                    <Icon.Check className="h-4 w-4" strokeWidth={2.5} />
                  </span>
                  <div>
                    <p className="font-semibold text-fg">{t}</p>
                    <p className="text-fg-soft">{d}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

// Product/rate cards — e.g. loan tiers or account tiers.
export function PlanCards({ title, body, items = [], footnote }) {
  return (
    <section className="bg-surface-muted">
      <div className="mx-auto max-w-6xl px-5 py-12 md:py-16">
        {title && <SectionHead title={title} body={body} />}
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {items.map((p) => (
            <div
              key={p.name}
              className={`flex flex-col rounded-2xl border bg-surface p-6 ${
                p.featured ? "border-brand-600 shadow-pop" : "border-surface-sunken"
              }`}
            >
              {p.featured && (
                <span className="mb-4 self-start rounded-full bg-accent-500 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-navy">
                  Most chosen
                </span>
              )}
              <h3 className="text-lg font-semibold text-fg">{p.name}</h3>
              <p className="mt-1 text-sm text-fg-faint">{p.for}</p>
              <p className="mt-4 text-2xl font-semibold tracking-tight text-brand-700">{p.rate}</p>
              <p className="text-sm text-fg-faint">{p.rateNote}</p>
              <ul className="mt-5 flex-1 space-y-2 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2.5 text-fg-soft">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                      <Icon.Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href="/signup"
                className={`mt-6 rounded-xl px-4 py-2.5 text-center text-sm font-semibold transition ${
                  p.featured
                    ? "bg-brand-600 text-white hover:bg-brand-700"
                    : "border border-surface-sunken text-fg hover:bg-surface-muted"
                }`}
              >
                {p.cta || "Apply now"}
              </Link>
            </div>
          ))}
        </div>
        {footnote && <p className="mx-auto mt-8 max-w-3xl text-center text-xs text-fg-faint">{footnote}</p>}
      </div>
    </section>
  );
}

export function StepList({ title, body, steps = [] }) {
  return (
    <section className="mx-auto max-w-6xl px-5 py-12 md:py-16">
      {title && <SectionHead title={title} body={body} />}
      <div className="mt-10 grid gap-8 md:grid-cols-3">
        {steps.map((s, i) => (
          <div key={s.title} className="rounded-2xl border border-surface-sunken bg-surface p-6">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-600 font-semibold tracking-tight text-white">
              {i + 1}
            </span>
            <h3 className="mt-4 text-lg font-semibold text-fg">{s.title}</h3>
            <p className="mt-1.5 text-[15px] leading-relaxed text-fg-soft">{s.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Faq({ title = "Common questions", items = [] }) {
  return (
    <section className="bg-surface-muted">
      <div className="mx-auto max-w-3xl px-5 py-12 md:py-16">
        <SectionHead title={title} />
        <div className="mt-8 divide-y divide-surface-sunken overflow-hidden rounded-2xl border border-surface-sunken bg-surface">
          {items.map(([q, a]) => (
            <details key={q} className="group p-4 open:bg-surface-muted/40">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-fg">
                {q}
                <Icon.ChevronDown className="h-5 w-5 shrink-0 text-fg-faint transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2.5 text-[15px] leading-relaxed text-fg-soft">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CtaBand({ title, body, primary, secondary }) {
  return (
    <section className="mx-auto max-w-6xl px-5 py-12 md:py-16">
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-navy via-navy-soft to-brand-800 px-6 py-12 text-center text-white">
        <span className="mx-auto mb-5 block h-1 w-12 rounded-full bg-accent-500" />
        <h2 className="mx-auto max-w-2xl text-2xl font-semibold tracking-tight md:text-3xl">{title}</h2>
        {body && <p className="mx-auto mt-3 max-w-xl text-white/80">{body}</p>}
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href={primary?.href || "/signup"}
            className="rounded-full bg-accent-500 px-6 py-3 text-sm font-semibold text-navy transition hover:bg-accent-400"
          >
            {primary?.label || "Open your account"}
          </Link>
          <Link
            href={secondary?.href || "/login"}
            className="rounded-full border border-white/30 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            {secondary?.label || "Log in"}
          </Link>
        </div>
      </div>
    </section>
  );
}
