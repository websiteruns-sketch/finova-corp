"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { MarketingHeader, MarketingFooter } from "@/components/Marketing";
import { openSupportChat } from "@/components/ChatWidget";

/* ------------------------------------------------------------------ data */
const SLIDES = [
  {
    img: "/people/friends.jpg",
    pos: "center 35%",
    kicker: "Personal banking",
    title: ["Money that moves", "at the speed of life."],
    body: "Multi-currency accounts, cards and savings — with a named advisor a phone call away.",
    href: "/banking/personal",
  },
  {
    img: "/people/owner-pos.jpg",
    pos: "center 30%",
    kicker: "Business banking",
    title: ["Built for owners", "who wear every hat."],
    body: "Invoicing, payroll, multi-user access and cross-border payments in one calm place.",
    href: "/banking/business",
  },
  {
    img: "/landing/advisory.jpg",
    pos: "center 40%",
    kicker: "Your advisor",
    title: ["A real person,", "on the other end."],
    body: "No phone trees. Call or message the advisor who already knows your story.",
    href: "/banking/personal",
  },
  {
    img: "/people/banker.jpg",
    pos: "center 25%",
    kicker: "Corporate banking",
    title: ["Treasury with", "a direct line."],
    body: "Liquidity, FX and structured finance, handled by a dedicated relationship team.",
    href: "/banking/corporate",
  },
];
const SLIDE_MS = 6500;

const TRUST = [
  "Federally insured by NCUA",
  "Building strength for over 80 years",
  "Bank-grade 256-bit encryption",
  "PIN-confirmed transfers",
  "24/7 fraud monitoring",
  "Service across all channels",
  "Every major currency",
  "Plain-English terms",
];

const STATS = [
  { to: 80, label: "Years of service", fmt: (n) => `${Math.round(n)}+`, from: 0 },
  { to: 250, label: "Members served", fmt: (n) => `${n}k+` },
  { to: 4.2, label: "Moved each year", fmt: (n) => `$${n.toFixed(1)}B`, dec: 1 },
  { to: 2, label: "Minutes to a human", fmt: (n) => `< ${Math.round(n)}` },
];

const SEGMENTS = [
  {
    id: "personal",
    tab: "Personal",
    img: "/people/pay-phone.jpg",
    href: "/banking/personal",
    title: "Everyday banking, done properly.",
    body: "From a first paycheck to a lifetime of savings — one account for every currency you live in.",
    points: ["Multi-currency accounts & virtual cards", "Savings that actually earn", "A named advisor, not a call centre"],
  },
  {
    id: "business",
    tab: "Business",
    img: "/landing/business.jpg",
    href: "/banking/business",
    title: "Your business, one clean account.",
    body: "Get paid faster, pay your team on time and see exactly where every dollar goes.",
    points: ["Invoicing, payroll and multi-user access", "Cross-border payments with clear rates", "Lending from people who read your whole story"],
  },
  {
    id: "corporate",
    tab: "Corporate",
    img: "/landing/towers.jpg",
    href: "/banking/corporate",
    title: "Treasury with a direct line.",
    body: "Complex structures, simple conversations. A dedicated relationship team that answers the phone.",
    points: ["Liquidity & FX management", "Structured and syndicated finance", "Dedicated relationship manager"],
  },
];

const ADVISORS = [
  { photo: "/people/advisor-1.jpg", name: "Karen Bishop", role: "Personal Banking" },
  { photo: "/people/advisor-2.jpg", name: "Michael Reyes", role: "Corporate Relationships" },
  { photo: "/people/advisor-3.jpg", name: "Adaeze Okafor", role: "Business Banking" },
  { photo: "/people/advisor-4.jpg", name: "Thomas Wright", role: "Wealth & Lending" },
  { photo: "/people/face-3.jpg", name: "Robert Hale", role: "Private Client" },
  { photo: "/people/face-5.jpg", name: "Priya Nair", role: "Treasury Services" },
];

const TESTIMONIALS = [
  { photo: "/people/face-3.jpg", name: "Robert Hammond", role: "Retired engineer", quote: "After 30 years with a big bank, switching felt daunting. Finova made it simple — and I actually reach a human when I call." },
  { photo: "/people/face-2.jpg", name: "Linda Marsh", role: "Studio owner", quote: "I invoice clients in three currencies. Having it all in one clean account, and knowing it's insured, gives me real peace of mind." },
  { photo: "/people/face-1.jpg", name: "David Tran", role: "Consultant", quote: "The app is refreshingly straightforward. No gimmicks, no clutter. My transfers arrive when they say they will." },
  { photo: "/people/face-4.jpg", name: "Susan Delacroix", role: "Finance director", quote: "Our treasury moved over in a week. When I had a question, my relationship manager picked up the phone himself." },
  { photo: "/people/face-7.jpg", name: "Gregory Pearson", role: "Restaurant owner", quote: "Getting paid used to mean waiting days. Now the money's there and I can see exactly where every dollar goes." },
  { photo: "/people/face-8.jpg", name: "Margaret Cole", role: "Architect", quote: "It feels like a bank that's actually on my side. Clear statements, no surprise fees, and my savings finally earn something." },
];

/* ----------------------------------------------------------------- hooks */
function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") return el.classList.add("in");
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add("in");
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

function Reveal({ children, className = "", delay = 0 }) {
  const ref = useReveal();
  return (
    <div ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

function useAutoAdvance(length, ms, paused) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => setI((n) => (n + 1) % length), ms);
    return () => clearTimeout(t);
  }, [i, length, ms, paused]);
  return [i, setI];
}

/* ------------------------------------------------------------- primitives */
function Stars({ className = "" }) {
  return (
    <div className={`flex gap-0.5 text-accent-500 ${className}`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <svg key={i} viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
          <path d="m12 2 3 6.5 7 .8-5.2 4.7 1.5 6.9L12 17.8 5.2 20.9l1.5-6.9L1.5 9.3l7-.8L12 2Z" />
        </svg>
      ))}
    </div>
  );
}

function Eyebrow({ children, dark = false }) {
  return (
    <p className={`flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.2em] ${dark ? "text-white/70" : "text-brand-600"}`}>
      <span className="h-px w-6 bg-accent-500" />
      {children}
    </p>
  );
}

function SectionHead({ eyebrow, title, aside }) {
  return (
    <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
      <div className="max-w-xl">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="mt-4 text-[34px] font-semibold leading-[1.05] tracking-[-0.035em] text-fg md:text-[46px]">{title}</h2>
      </div>
      {aside && <p className="max-w-sm text-fg-soft">{aside}</p>}
    </Reveal>
  );
}

function CountUp({ to, fmt, dec = 0, from = 0 }) {
  const ref = useRef(null);
  const [v, setV] = useState(from);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || typeof IntersectionObserver === "undefined") return setV(to);
    let raf;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / 1600);
        const eased = 1 - Math.pow(1 - p, 3);
        setV(from + (to - from) * eased);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to, from]);
  return <span ref={ref}>{fmt(dec ? Number(v.toFixed(dec)) : Math.round(v))}</span>;
}

/* ------------------------------------------------------------------ hero */
function Hero() {
  return (
    <section className="relative overflow-hidden bg-surface-muted">
      {/* Decorative paper grain + faint radial glow */}
      <div className="pointer-events-none absolute inset-0 grain opacity-60" />
      <div className="pointer-events-none absolute -left-32 top-10 h-[420px] w-[420px] rounded-full bg-brand-50 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-[380px] w-[380px] rounded-full bg-accent-100/60 blur-3xl" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-14 md:grid-cols-[1.05fr_1fr] md:gap-20 md:pb-28 md:pt-24">
        {/* Left — editorial headline */}
        <div>
          <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-brand-700">
            <span className="h-px w-8 bg-brand-700" />
            Over 80 Years · Federally Insured by NCUA
          </p>

          <h1 className="mt-8 font-serif text-[52px] font-normal leading-[1.02] tracking-[-0.025em] text-fg sm:text-[68px] md:text-[86px]">
            Building strength<br />
            <em className="italic text-brand-700">together.</em>
          </h1>

          <p className="mt-7 max-w-md text-[17px] leading-relaxed text-fg-soft">
            We put people first — face to face, over the phone, online
            and through our app. Personal, business and corporate banking
            with clear terms and an advisor who picks up.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/signup"
              className="group inline-flex items-center justify-center gap-2 rounded-full bg-brand-700 px-7 py-4 text-[14px] font-semibold tracking-wide text-white transition hover:bg-brand-800"
            >
              Open an account
              <Icon.ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/login"
              className="group inline-flex items-center justify-center gap-2 rounded-full border border-fg/15 px-7 py-4 text-[14px] font-semibold tracking-wide text-fg transition hover:bg-surface"
            >
              Log in
            </Link>
          </div>

          {/* Secondary quiet link — opens the live chat widget. */}
          <button
            type="button"
            onClick={openSupportChat}
            className="mt-5 inline-flex items-center gap-2 text-[13px] font-semibold tracking-wide text-brand-700 underline decoration-brand-700/30 underline-offset-4 transition hover:decoration-brand-700"
          >
            <Icon.Chat className="h-4 w-4" />
            Or speak to an advisor now
          </button>

          {/* Social proof row */}
          <div className="mt-10 flex items-center gap-5">
            <div className="flex -space-x-2.5">
              {["face-6", "face-1", "face-4", "face-5"].map((f) => (
                <img key={f} src={`/people/${f}.jpg`} alt="" className="h-9 w-9 rounded-full border-2 border-surface-muted object-cover" />
              ))}
            </div>
            <div>
              <Stars />
              <p className="mt-0.5 text-[13px] text-fg-soft">
                <span className="font-semibold text-fg">4.9</span> from 12,400+ clients
              </p>
            </div>
          </div>
        </div>

        {/* Right — framed portrait with gold corner + floating cards */}
        <div className="relative mx-auto w-full max-w-[460px]">
          {/* Gold frame corners */}
          <span aria-hidden className="pointer-events-none absolute -left-4 -top-4 h-16 w-16 border-l-2 border-t-2 border-accent-500" />
          <span aria-hidden className="pointer-events-none absolute -bottom-4 -right-4 h-16 w-16 border-b-2 border-r-2 border-accent-500" />

          {/* Main portrait */}
          <div className="relative overflow-hidden rounded-[8px] shadow-pop ring-1 ring-black/5">
            <img
              src="/people/hero-woman.jpg"
              alt="A Finova private-client advisor"
              className="h-[520px] w-full object-cover md:h-[600px]"
            />
            <div className="absolute inset-0 bg-linear-to-t from-navy-deep/40 via-transparent to-transparent" />
            {/* Caption plate inside the frame */}
            <div className="absolute inset-x-5 bottom-5 flex items-center gap-3 rounded-xl bg-surface/90 p-3 pr-4 backdrop-blur-sm">
              <img src="/people/advisor-1.jpg" alt="" className="h-10 w-10 rounded-full object-cover" />
              <div>
                <p className="text-[13px] font-semibold text-fg">Karen Bishop</p>
                <p className="flex items-center gap-1.5 text-[11px] text-fg-faint">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Private Client Advisor · Available now
                </p>
              </div>
            </div>
          </div>

          {/* Floating balance card */}
          <div className="absolute -left-6 top-24 hidden w-[230px] rounded-2xl bg-surface p-4 shadow-pop ring-1 ring-black/5 sm:block">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-fg-faint">USD · Private</p>
              <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
            </div>
            <p className="tabular mt-2 font-serif text-[30px] leading-none tracking-[-0.02em] text-fg">
              $84,560<span className="text-fg-faint">.42</span>
            </p>
            <div className="mt-3 flex h-8 items-end gap-1">
              {[40, 65, 35, 80, 55, 90, 70, 100].map((h, i) => (
                <span key={i} className={`flex-1 rounded-[2px] ${i === 7 ? "bg-brand-600" : "bg-surface-sunken"}`} style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>

          {/* Floating notification pill */}
          <div className="absolute -right-4 bottom-20 hidden items-center gap-3 rounded-2xl bg-surface p-3 pr-4 shadow-pop ring-1 ring-black/5 sm:flex">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-500/10 text-emerald-600">
              <Icon.Check className="h-4 w-4" strokeWidth={2.5} />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-fg">Wire received</p>
              <p className="text-[11px] text-fg-faint">+$42,850.00 · just now</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom credentials rail */}
      <div className="relative border-t border-surface-sunken bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-5 text-[12px] font-medium uppercase tracking-[0.18em] text-fg-faint">
          <span className="flex items-center gap-2"><Icon.Shield className="h-4 w-4 text-brand-700" /> Insured by NCUA</span>
          <span className="hidden sm:inline">256-bit encryption</span>
          <span className="hidden md:inline">George Town, Cayman Islands</span>
          <span className="hidden sm:inline">24/7 member support</span>
          <span className="hidden lg:inline">Routing # 251480576</span>
          <span>$4.2B moved annually</span>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ trust strip */
function TrustMarquee() {
  const items = [...TRUST, ...TRUST];
  return (
    <section className="marquee overflow-hidden border-b border-surface-sunken bg-surface py-5">
      <div className="marquee-track flex w-max gap-12 whitespace-nowrap">
        {items.map((t, n) => (
          <span key={n} className="flex items-center gap-3 text-[13px] font-medium text-fg-soft">
            <span className="h-1.5 w-1.5 rotate-45 bg-brand-600" />
            {t}
          </span>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ stats */
function Stats() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-16 md:py-20">
      <div className="grid grid-cols-2 gap-y-10 md:grid-cols-4">
        {STATS.map((s, n) => (
          <Reveal key={s.label} delay={n * 90} className={`px-2 md:px-6 ${n ? "md:border-l md:border-surface-sunken" : ""}`}>
            <p className="tabular text-[40px] font-semibold leading-none tracking-[-0.04em] text-brand-700 md:text-[52px]">
              <CountUp to={s.to} fmt={s.fmt} dec={s.dec} from={s.from} />
            </p>
            <p className="mt-2 text-[13px] text-fg-faint">{s.label}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- segments */
function Segments() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [i, setI] = useAutoAdvance(SEGMENTS.length, 7000, paused);
  useEffect(() => setActive(i), [i]);
  const s = SEGMENTS[active];

  return (
    <section className="bg-surface-muted">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
        <SectionHead
          eyebrow="Who we bank"
          title={<>One bank, <span className="font-serif font-normal italic">every</span> stage of your finances.</>}
          aside="From a first paycheck to a multi-entity treasury — the same people, the same standards."
        />

        <Reveal className="mt-10" >
          <div className="inline-flex rounded-full border border-surface-sunken bg-surface p-1">
            {SEGMENTS.map((seg, n) => (
              <button
                key={seg.id}
                onClick={() => { setI(n); setPaused(true); }}
                className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${n === active ? "bg-brand-600 text-white" : "text-fg-soft hover:text-fg"}`}
              >
                {seg.tab}
              </button>
            ))}
          </div>

          <div
            className="mt-6 grid overflow-hidden rounded-[32px] bg-surface shadow-card md:grid-cols-2"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <div className="relative min-h-[300px] md:min-h-[460px]">
              {SEGMENTS.map((seg, n) => (
                <img
                  key={seg.id}
                  src={seg.img}
                  alt={seg.title}
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${n === active ? "opacity-100" : "opacity-0"}`}
                />
              ))}
              <div className="absolute inset-0 bg-linear-to-t from-navy-deep/50 to-transparent md:bg-linear-to-r md:from-transparent md:to-navy-deep/10" />
            </div>
            <div key={active} className="animate-fade-in flex flex-col justify-center p-8 md:p-12">
              <h3 className="text-[28px] font-semibold leading-tight tracking-[-0.03em] text-fg md:text-[36px]">{s.title}</h3>
              <p className="mt-4 text-fg-soft">{s.body}</p>
              <ul className="mt-6 space-y-3">
                {s.points.map((p) => (
                  <li key={p} className="flex items-start gap-3 text-[15px] text-fg">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700">
                      <Icon.Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
              <Link href={s.href} className="group mt-8 inline-flex w-fit items-center gap-2 rounded-full bg-brand-600 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-brand-700">
                Explore {s.tab.toLowerCase()} banking
                <Icon.ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ app showcase */
function AppShowcase() {
  return (
    <section className="px-3 py-20 md:px-5 md:py-28">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[36px] bg-navy text-white">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="relative grid items-center gap-12 px-6 py-16 md:grid-cols-2 md:px-14 md:py-24">
          <Reveal>
            <Eyebrow dark>The Finova app</Eyebrow>
            <h2 className="mt-4 text-[34px] font-semibold leading-[1.05] tracking-[-0.035em] md:text-[48px]">
              Every account. <span className="font-serif font-normal italic text-accent-300">One</span> calm screen.
            </h2>
            <p className="mt-5 max-w-md leading-relaxed text-white/70">
              See USD, EUR, GBP and CAD side by side, send money with a PIN, freeze a card in a tap, and message your advisor without leaving the app.
            </p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
              {[
                [Icon.Send, "Instant transfers", "Between Finova accounts in seconds"],
                [Icon.Card, "Virtual cards", "Issue, freeze and limit in a tap"],
                [Icon.Shield, "PIN-confirmed", "Every payment verified by you"],
                [Icon.Chat, "Real advisors", "Message a person, not a bot"],
              ].map(([Ico, t, d]) => (
                <li key={t} className="flex gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.07] text-accent-300 ring-1 ring-white/10">
                    <Ico className="h-[18px] w-[18px]" />
                  </span>
                  <div>
                    <p className="text-[14px] font-semibold">{t}</p>
                    <p className="text-[13px] text-white/55">{d}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={150} className="relative mx-auto w-[300px]">
            <div className="rounded-[44px] bg-[#0a0b0f] p-3 shadow-2xl ring-1 ring-white/10">
              <div className="overflow-hidden rounded-[34px] bg-[#f8f6f1] p-4 text-ink">
                <div className="flex items-center gap-2.5">
                  <img src="/people/face-6.jpg" alt="" className="h-9 w-9 rounded-full object-cover" />
                  <div>
                    <p className="text-[10px] text-ink-faint">Good morning</p>
                    <p className="text-[14px] font-semibold">Amara.</p>
                  </div>
                </div>
                <div className="relative mt-4 overflow-hidden rounded-3xl bg-linear-to-br from-brand-500 to-brand-800 p-4 text-white">
                  <p className="text-[9px] uppercase tracking-[0.16em] text-white/60">USD Everyday</p>
                  <p className="mt-5 text-[9px] text-white/60">Available balance</p>
                  <p className="text-[24px] font-semibold tracking-[-0.03em]">$442,971<span className="text-white/50">.00</span></p>
                </div>
                <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                  {[Icon.Send, Icon.Receive, Icon.Card, Icon.History].map((I, n) => (
                    <span key={n} className={`mx-auto grid h-10 w-10 place-items-center rounded-xl ${n === 0 ? "bg-brand-600 text-white" : "border border-black/5 bg-white"}`}>
                      <I className="h-4 w-4" />
                    </span>
                  ))}
                </div>
                <div className="mt-4 space-y-2 rounded-2xl bg-white p-3">
                  {[["Payroll — Northwind", "+$8,450.00", true], ["Apple Store", "−$1,299.00", false], ["Delta Air Lines", "−$843.20", false]].map(([n, a, c]) => (
                    <div key={n} className="flex items-center justify-between text-[11px]">
                      <span className="font-medium">{n}</span>
                      <span className={`font-semibold ${c ? "text-emerald-600" : ""}`}>{a}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="absolute -left-10 top-16 hidden items-center gap-3 rounded-2xl bg-surface p-3 pr-4 text-fg shadow-pop sm:flex">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-500/10 text-emerald-600">
                <Icon.Check className="h-4 w-4" strokeWidth={2.5} />
              </span>
              <div>
                <p className="text-[13px] font-semibold">Invoice paid</p>
                <p className="text-[11px] text-fg-faint">+$8,450.00 · just now</p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ people / team */
function PeopleCarousel() {
  const ref = useRef(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      const el = ref.current;
      if (!el) return;
      const card = el.querySelector("[data-card]");
      const step = card ? card.clientWidth + 20 : 280;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 8) el.scrollTo({ left: 0, behavior: "smooth" });
      else el.scrollBy({ left: step, behavior: "smooth" });
    }, 3200);
    return () => clearInterval(id);
  }, [paused]);

  const step = (d) => {
    const el = ref.current;
    const card = el?.querySelector("[data-card]");
    el?.scrollBy({ left: d * ((card?.clientWidth || 260) + 20), behavior: "smooth" });
  };

  return (
    <section className="overflow-hidden bg-surface-muted">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
        <div className="flex items-end justify-between gap-6">
          <SectionHead
            eyebrow="Our people"
            title={<>Meet the people behind <span className="font-serif font-normal italic">your</span> money.</>}
          />
          <div className="hidden gap-2 md:flex">
            {[-1, 1].map((d) => (
              <button
                key={d}
                onClick={() => step(d)}
                aria-label={d < 0 ? "Previous" : "Next"}
                className="grid h-11 w-11 place-items-center rounded-full border border-surface-sunken bg-surface text-fg transition hover:bg-brand-600 hover:text-white"
              >
                {d < 0 ? <Icon.ArrowLeft className="h-5 w-5" /> : <Icon.ArrowRight className="h-5 w-5" />}
              </button>
            ))}
          </div>
        </div>
        <div
          ref={ref}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="no-scrollbar -mx-5 mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-2"
        >
          {ADVISORS.map((a) => (
            <div key={a.name} data-card className="group w-[62%] shrink-0 snap-start sm:w-[34%] lg:w-[23.5%]">
              <div className="relative overflow-hidden rounded-[24px]">
                <img src={a.photo} alt={a.name} className="aspect-4/5 w-full object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-navy-deep/85 to-transparent p-4 pt-12 text-white">
                  <p className="font-semibold">{a.name}</p>
                  <p className="text-[13px] text-white/70">{a.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- security */
function Security() {
  const items = [
    [Icon.Shield, "Federally insured", "Your deposits are federally insured by NCUA, backed by the full faith of the U.S. government."],
    [Icon.Lock, "Bank-grade encryption", "Your data is secured in transit and at rest, 24/7."],
    [Icon.Check, "PIN-confirmed transfers", "Every payment you send is confirmed with your private PIN."],
    [Icon.Bell, "Fraud monitoring", "We watch for unusual activity and alert you the moment it matters."],
  ];
  return (
    <section id="security" className="mx-auto max-w-6xl px-5 py-20 md:py-28">
      <div className="grid items-center gap-12 md:grid-cols-[1fr_1.1fr]">
        <Reveal className="relative">
          <img src="/landing/advisory.jpg" alt="An advisor reviewing accounts with a client" className="h-[380px] w-full rounded-[32px] object-cover md:h-[520px]" />
          <div className="absolute -bottom-5 left-5 flex items-center gap-3 rounded-2xl bg-surface p-4 shadow-pop ring-1 ring-black/5">
            <img src="/people/advisor-1.jpg" alt="" className="h-11 w-11 rounded-full object-cover" />
            <div>
              <p className="text-[14px] font-semibold text-fg">Karen Bishop</p>
              <p className="flex items-center gap-1.5 text-[12px] text-fg-faint">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Your advisor · available now
              </p>
            </div>
          </div>
        </Reveal>
        <div>
          <Reveal>
            <Eyebrow>Security first</Eyebrow>
            <h2 className="mt-4 text-[34px] font-semibold leading-[1.05] tracking-[-0.035em] text-fg md:text-[46px]">
              Your money is safe, and it <span className="font-serif font-normal italic">stays</span> yours.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2">
            {items.map(([Ico, t, d], n) => (
              <Reveal key={t} delay={n * 90}>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-700">
                  <Ico className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-semibold text-fg">{t}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-fg-soft">{d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ testimonials */
function Testimonials() {
  const [paused, setPaused] = useState(false);
  const [i, setI] = useAutoAdvance(TESTIMONIALS.length, 7000, paused);
  const t = TESTIMONIALS[i];

  return (
    <section id="reviews" className="bg-navy text-white">
      <div
        className="mx-auto max-w-6xl px-5 py-20 md:py-28"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <Reveal className="flex flex-col items-center text-center">
          <Eyebrow dark>Client stories</Eyebrow>
          <div className="mt-4 flex items-center gap-3">
            <Stars />
            <span className="text-[13px] text-white/70">4.9 from 12,400+ clients</span>
          </div>
        </Reveal>

        <div className="relative mx-auto mt-10 min-h-[270px] max-w-3xl text-center md:min-h-[240px]">
          <figure key={i} className="animate-fade-in">
            <blockquote className="font-serif text-[26px] leading-[1.25] tracking-[-0.01em] md:text-[38px]">“{t.quote}”</blockquote>
            <figcaption className="mt-7 flex items-center justify-center gap-3">
              <img src={t.photo} alt={t.name} className="h-12 w-12 rounded-full object-cover ring-2 ring-white/30" />
              <div className="text-left">
                <p className="font-semibold">{t.name}</p>
                <p className="text-sm text-white/60">{t.role}</p>
              </div>
            </figcaption>
          </figure>
        </div>

        <div className="mt-10 flex items-center justify-center gap-3">
          {TESTIMONIALS.map((x, n) => (
            <button
              key={x.name}
              onClick={() => setI(n)}
              aria-label={`Read ${x.name}'s story`}
              className={`overflow-hidden rounded-full transition ${n === i ? "h-14 w-14 ring-2 ring-white" : "h-10 w-10 opacity-50 hover:opacity-90"}`}
            >
              <img src={x.photo} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- final CTA */
function FinalCTA() {
  return (
    <section className="px-3 py-16 md:px-5 md:py-24">
      <Reveal className="relative mx-auto max-w-7xl overflow-hidden rounded-[36px] bg-brand-700 text-white">
        <img src="/landing/towers.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity" />
        <div className="relative grid items-center gap-10 px-6 py-16 md:grid-cols-[1.3fr_1fr] md:px-14 md:py-20">
          <div>
            <h2 className="text-[36px] font-semibold leading-[1.02] tracking-[-0.04em] md:text-[56px]">
              Open your account <span className="font-serif font-normal italic">today.</span>
            </h2>
            <p className="mt-4 max-w-md text-white/75">It takes about five minutes. No branch visit, no paperwork, no pressure.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/signup" className="group inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-4 text-sm font-semibold text-brand-700 transition hover:bg-brand-50">
                Open your account <Icon.ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
              <Link href="/login" className="inline-flex items-center justify-center rounded-full border border-white/30 px-7 py-4 text-sm font-semibold text-white transition hover:bg-white/10">
                Log in
              </Link>
            </div>
          </div>
          <div className="relative hidden min-h-[240px] md:block">
            <img src="/people/face-5.jpg" alt="" className="absolute right-28 top-0 h-40 w-40 rounded-[28px] object-cover shadow-pop" />
            <img src="/people/face-2.jpg" alt="" className="absolute bottom-0 right-0 h-44 w-44 rounded-[28px] object-cover shadow-pop" />
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/* ---------------------------------------------------------- services grid */
const SERVICES = [
  { icon: Icon.Wallet,   title: "Instant Accounts", body: "Open checking and savings accounts in minutes. No minimums, no hidden fees." },
  { icon: Icon.Growth,   title: "High Yield Savings", body: "Up to 4.20% APY on certificates. Your money works while you sleep." },
  { icon: Icon.Card,     title: "Credit Cards",   body: "Cash Rewards, World and Choice Mastercards — rates as low as 9.99%." },
  { icon: Icon.Building, title: "Business Banking", body: "Accounts, lending and payroll for businesses that need a partner, not a portal." },
  { icon: Icon.Receive,  title: "Loans",      body: "Personal, auto, mortgage and home equity — underwritten by people who listen." },
  { icon: Icon.Bank,     title: "Wealth & Retire", body: "Financial planning, retirement, estate planning and IRA rollover assistance." },
  { icon: Icon.Shield,   title: "Insurance",  body: "Medicare, auto, homeowners, life and accident — all in one place." },
  { icon: Icon.User,     title: "Payments",   body: "One-time payments, auto loan center and pay-at-branch — simple and flexible." },
];

function Services() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-20 md:py-28">
      <SectionHead
        eyebrow="What we offer"
        title={<>Everything you need, under <span className="font-serif font-normal italic">one</span> roof.</>}
        aside="A full-service private bank — from your first debit card to a syndicated facility. Every service staffed by people you can name."
      />
      <div className="mt-14 grid gap-px overflow-hidden rounded-[28px] border border-surface-sunken bg-surface-sunken sm:grid-cols-2 lg:grid-cols-4">
        {SERVICES.map((s, i) => (
          <Reveal key={s.title} delay={i * 60} className="bg-surface">
            <div className="group relative flex h-full flex-col p-7 transition hover:bg-surface-muted">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white">
                <s.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 text-[17px] font-semibold tracking-[-0.01em] text-fg">{s.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-fg-soft">{s.body}</p>
              <span className="mt-6 text-[12px] font-semibold uppercase tracking-[0.18em] text-brand-700 opacity-0 transition group-hover:opacity-100">
                Learn more →
              </span>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------- how it works */
const STEPS = [
  { n: "01", title: "Apply in five minutes", body: "Open your account from your phone. One form, no branch visit, no faxed documents." },
  { n: "02", title: "Verify, calmly", body: "A real person reviews your application the same business day and lets you know what's next." },
  { n: "03", title: "Meet your advisor", body: "You'll be introduced by name on day one — not a call centre, not a chatbot, not ever." },
];

function HowItWorks() {
  return (
    <section className="bg-navy-deep text-white">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
        <Reveal className="max-w-2xl">
          <Eyebrow dark>How it works</Eyebrow>
          <h2 className="mt-4 text-[34px] font-semibold leading-[1.05] tracking-[-0.035em] md:text-[46px]">
            Three steps between you and a <span className="font-serif font-normal italic text-accent-300">calmer</span> bank.
          </h2>
        </Reveal>
        <div className="mt-14 grid gap-px overflow-hidden rounded-[28px] bg-white/10 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 110} className="bg-navy-deep">
              <div className="flex h-full flex-col p-8 md:p-10">
                <p className="font-mono text-[13px] tracking-[0.2em] text-accent-300">{s.n}</p>
                <h3 className="mt-6 font-serif text-[26px] leading-tight tracking-[-0.01em] text-white md:text-[30px]">
                  {s.title}
                </h3>
                <p className="mt-4 text-[15px] leading-relaxed text-white/70">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------- global presence */
const CITIES = [
  "New York", "London", "Zürich", "Singapore", "Toronto", "Dubai",
  "San Francisco", "Chicago", "Miami", "Boston", "Dallas", "Luxembourg",
  "Hong Kong", "Geneva",
];

function GlobalPresence() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-20 md:py-28">
      <div className="grid items-center gap-14 md:grid-cols-[1fr_1.15fr]">
        <Reveal>
          <Eyebrow>Where we work</Eyebrow>
          <h2 className="mt-4 font-serif text-[40px] leading-[1.05] tracking-[-0.025em] text-fg md:text-[56px]">
            Fourteen cities.<br />
            <em className="italic text-brand-700">One</em> standard.
          </h2>
          <p className="mt-6 max-w-md text-[16px] leading-relaxed text-fg-soft">
            Finova keeps a small, considered footprint — only where a private bank makes a difference.
            Your account travels with you, and the advisor you know does too.
          </p>
          <Link href="/banking/corporate" className="mt-8 inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.18em] text-brand-700 hover:text-brand-800">
            Our offices <Icon.ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>

        <Reveal delay={120} className="relative overflow-hidden rounded-[28px] bg-navy-deep p-8 text-white md:p-10">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-500/30 blur-3xl" />
          <p className="relative text-[11px] font-semibold uppercase tracking-[0.3em] text-accent-300">
            Presence
          </p>
          <ul className="relative mt-6 grid grid-cols-2 gap-x-6 gap-y-3 font-serif text-[22px] leading-tight sm:grid-cols-3">
            {CITIES.map((c) => (
              <li key={c} className="group flex items-center gap-2 border-b border-white/10 pb-3">
                <span className="h-1 w-1 rounded-full bg-accent-400 transition group-hover:bg-white" />
                {c}
              </li>
            ))}
          </ul>
          <p className="relative mt-8 text-[12px] text-white/50">
            Opening soon in Mumbai, Sydney and São Paulo.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- awards */
const AWARDS = [
  { year: "2025", title: "Private Bank of the Year", org: "Euromoney Awards for Excellence" },
  { year: "2024", title: "Best Multi-Currency Account", org: "The Banker Innovation Awards" },
  { year: "2024", title: "Top 10 Private Banks in the US", org: "Forbes" },
  { year: "2023", title: "Client Satisfaction, Platinum", org: "J.D. Power" },
];

function Awards() {
  return (
    <section className="bg-surface-muted">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
        <SectionHead
          eyebrow="Recognition"
          title={<>Judged by the people who <span className="font-serif font-normal italic">judge</span> banks.</>}
        />
        <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {AWARDS.map((a, i) => (
            <Reveal key={a.title} delay={i * 80}>
              <div className="group h-full rounded-2xl border border-surface-sunken bg-surface p-6 transition hover:-translate-y-1 hover:border-brand-200 hover:shadow-card">
                <div className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-accent-100 text-accent-700 transition group-hover:bg-accent-500 group-hover:text-navy">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M12 2 9.3 8.3 2.5 9.3l5 4.9L6.3 21 12 17.7 17.7 21l-1.2-6.8 5-4.9-6.8-1z"/></svg>
                  </span>
                  <span className="font-mono text-[12px] tracking-widest text-fg-faint">{a.year}</span>
                </div>
                <h3 className="mt-6 font-serif text-[20px] leading-tight tracking-[-0.01em] text-fg">{a.title}</h3>
                <p className="mt-2 text-[13px] text-fg-soft">{a.org}</p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Press-as-featured-in strip */}
        <Reveal delay={200} className="mt-14 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 border-t border-surface-sunken pt-10 opacity-80">
          <span className="text-[11px] font-semibold uppercase tracking-[0.3em] text-fg-faint">As featured in</span>
          {["The New York Times", "The Economist", "Bloomberg", "Financial Times", "Forbes", "WSJ"].map((p) => (
            <span key={p} className="font-serif text-[18px] font-semibold tracking-tight text-fg-soft">{p}</span>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- insights */
const INSIGHTS = [
  {
    tag: "Markets",
    date: "Oct 24, 2026",
    read: "6 min read",
    img: "/landing/towers.jpg",
    title: "What the latest Fed decision means for your cash deposits",
    body: "Our Chief Economist breaks down the dot plot and what to actually do about it.",
    author: { name: "Priya Nair", role: "Treasury Services" },
  },
  {
    tag: "Business",
    date: "Oct 18, 2026",
    read: "4 min read",
    img: "/landing/business.jpg",
    title: "A simpler way to think about working capital in 2026",
    body: "Three balance-sheet moves small businesses can make before year-end.",
    author: { name: "Adaeze Okafor", role: "Business Banking" },
  },
  {
    tag: "Private Client",
    date: "Oct 11, 2026",
    read: "7 min read",
    img: "/landing/advisory.jpg",
    title: "Multi-currency savings: when a dollar isn't just a dollar",
    body: "How families with cross-border lives are rethinking where cash sleeps.",
    author: { name: "Karen Bishop", role: "Personal Banking" },
  },
];

function Insights() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-20 md:py-28">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <Reveal className="max-w-xl">
          <Eyebrow>Insights</Eyebrow>
          <h2 className="mt-4 font-serif text-[36px] leading-[1.05] tracking-[-0.025em] text-fg md:text-[46px]">
            Reading worth your <em className="italic text-brand-700">time</em>.
          </h2>
        </Reveal>
        <Reveal delay={120}>
          <Link href="#" className="inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.18em] text-brand-700 hover:text-brand-800">
            All insights <Icon.ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {INSIGHTS.map((a, i) => (
          <Reveal key={a.title} delay={i * 100}>
            <article className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-surface-sunken bg-surface transition hover:-translate-y-1 hover:shadow-pop">
              <div className="relative h-52 overflow-hidden">
                <img src={a.img} alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                <span className="absolute left-4 top-4 rounded-full bg-surface/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-fg backdrop-blur-sm">
                  {a.tag}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-6">
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-fg-faint">{a.date} · {a.read}</p>
                <h3 className="mt-3 font-serif text-[22px] leading-tight tracking-[-0.015em] text-fg">{a.title}</h3>
                <p className="mt-3 flex-1 text-[14px] leading-relaxed text-fg-soft">{a.body}</p>
                <div className="mt-6 flex items-center justify-between border-t border-surface-sunken pt-4">
                  <div>
                    <p className="text-[13px] font-semibold text-fg">{a.author.name}</p>
                    <p className="text-[11px] text-fg-faint">{a.author.role}</p>
                  </div>
                  <Icon.ArrowRight className="h-4 w-4 text-brand-700 transition group-hover:translate-x-1" />
                </div>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- newsletter */
function Newsletter() {
  return (
    <section className="px-3 pb-20 md:px-5 md:pb-24">
      <div className="mx-auto grid max-w-6xl gap-10 overflow-hidden rounded-[32px] border border-surface-sunken bg-surface-muted p-8 md:grid-cols-[1.2fr_1fr] md:p-14">
        <div>
          <Eyebrow>The Finova Letter</Eyebrow>
          <h3 className="mt-4 font-serif text-[30px] leading-tight tracking-[-0.02em] text-fg md:text-[38px]">
            Monthly reading, from a bank that reads.
          </h3>
          <p className="mt-4 max-w-md text-[15px] text-fg-soft">
            A short dispatch — the markets in plain English, a client story, and one idea
            worth your attention. No sales, no spam, no five-page prospectus.
          </p>
        </div>
        <form onSubmit={(e) => e.preventDefault()} className="flex flex-col justify-center gap-3">
          <label htmlFor="newsletter" className="text-[12px] font-semibold uppercase tracking-[0.2em] text-fg-faint">Email address</label>
          <div className="flex gap-2">
            <input
              id="newsletter"
              type="email"
              required
              placeholder="you@example.com"
              className="flex-1 rounded-full border border-surface-sunken bg-surface px-5 py-3.5 text-[15px] text-fg outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
            />
            <button type="submit" className="rounded-full bg-brand-700 px-6 py-3.5 text-[13px] font-semibold text-white transition hover:bg-brand-800">
              Subscribe
            </button>
          </div>
          <p className="text-[12px] text-fg-faint">We send one letter a month. Unsubscribe in a tap.</p>
        </form>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------- FAQ */
const FAQS = [
  { q: "Is Finova federally insured?", a: "Yes. As a not-for-profit credit union bank, Finova Corp is federally insured by NCUA. Your deposits are backed by the full faith and credit of the United States government." },
  { q: "What do I need to open an account?", a: "A government-issued ID, your Social Security number (or passport and visa if you're a non-resident), and about five minutes. For businesses, your formation documents and the names of signatories." },
  { q: "Do you really answer the phone?", a: "Yes. Every client is introduced by name to an advisor. You'll reach them directly, not a call centre — most calls are answered inside two minutes during business hours." },
  { q: "How quickly do international wires settle?", a: "Within our correspondent network (36 countries), same-day. SWIFT MT103 wires clear in 1–2 business days. You see every status update live in the app." },
  { q: "Are there account fees?", a: "No monthly fees on Personal and Business checking. Wires and FX are quoted upfront — no spread baked in. Corporate pricing is bespoke and always in writing." },
  { q: "Can I switch from my existing bank?", a: "We'll move your recurring transfers, standing orders and payroll deposits for you. Most switches finish in under a week; our team coordinates with your old bank on your behalf." },
];

function FaqItem({ q, a, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-surface-sunken">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-6 py-6 text-left"
      >
        <span className="text-[17px] font-semibold tracking-[-0.005em] text-fg md:text-[19px]">{q}</span>
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border border-surface-sunken text-fg-soft transition ${open ? "rotate-45 bg-brand-600 text-white" : ""}`}>
          <svg viewBox="0 0 24 24" className="h-4 w-4"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </span>
      </button>
      <div className={`grid overflow-hidden transition-all duration-300 ${open ? "grid-rows-[1fr] pb-6" : "grid-rows-[0fr]"}`}>
        <div className="min-h-0">
          <p className="max-w-3xl text-[15px] leading-relaxed text-fg-soft">{a}</p>
        </div>
      </div>
    </div>
  );
}

function Faq() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-20 md:py-28">
      <div className="grid gap-12 md:grid-cols-[1fr_1.5fr]">
        <Reveal>
          <Eyebrow>Questions</Eyebrow>
          <h2 className="mt-4 font-serif text-[36px] leading-[1.05] tracking-[-0.025em] text-fg md:text-[48px]">
            Everything you were <em className="italic text-brand-700">going</em> to ask.
          </h2>
          <p className="mt-6 text-[15px] text-fg-soft">
            Still unsure? Message an advisor directly — most questions answered inside the hour.
          </p>
          <Link href="/signup" className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-brand-800">
            Talk to us <Icon.ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>
        <Reveal delay={120}>
          <div className="border-t border-surface-sunken">
            {FAQS.map((f, i) => (
              <FaqItem key={f.q} q={f.q} a={f.a} defaultOpen={i === 0} />
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-surface text-fg">
      <MarketingHeader />
      <Hero />
      <Stats />
      <Segments />
      <Services />
      <AppShowcase />
      <HowItWorks />
      <Security />
      <GlobalPresence />
      <PeopleCarousel />
      <Testimonials />
      <Awards />
      <Insights />
      <Faq />
      <Newsletter />
      <FinalCTA />
      <MarketingFooter />
    </div>
  );
}
