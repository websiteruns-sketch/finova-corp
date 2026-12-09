"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { MarketingHeader, MarketingFooter } from "@/components/Marketing";
import { openSupportChat } from "@/components/ChatWidget";

/* ------------------------------------------------------------------ data */

const RATES = {
  featured: [
    { rate: "3.75%", unit: "APY", name: "High Yield Savings Account", sub: "High Yield Savings Rate" },
    { rate: "3.65%", unit: "APY", name: "18 Month Certificate", sub: "North Wind Standard Certificate Rates" },
    { rate: "4.00%", unit: "APY", name: "36 Month Certificate", sub: "North Wind Standard Certificate Rates" },
    { rate: "15.49%", unit: "APR", name: "Cash Rewards Mastercard", sub: "Variable APR", prefix: "AS LOW AS" },
  ],
  savings: [
    { rate: "3.75%", unit: "APY", name: "High Yield Savings Account", sub: "High Yield Savings Rate" },
    { rate: "3.75%", unit: "APY", name: "24 Month Certificate", sub: "North Wind Standard Certificate Rates" },
    { rate: "4.00%", unit: "APY", name: "36 Month Certificate", sub: "North Wind Standard Certificate Rates" },
    { rate: "4.20%", unit: "APY", name: "60 Month Certificate", sub: "North Wind Standard Certificate Rates" },
  ],
  cards: [
    { rate: "15.49%", unit: "APR", name: "Cash Rewards Mastercard", sub: "Variable APR", prefix: "AS LOW AS" },
    { rate: "9.99%", unit: "APR", name: "Rewards Mastercard", sub: "Fixed APR", prefix: "AS LOW AS" },
    { rate: "11.49%", unit: "APR", name: "Choice Mastercard", sub: "Variable APR", prefix: "AS LOW AS" },
    { rate: "14.49%", unit: "APR", name: "World Mastercard", sub: "Variable APR", prefix: "AS LOW AS" },
  ],
  loans: [
    { rate: "5.89%", unit: "APR", name: "New Auto, up to 66 months", sub: "Auto Loan Rates", prefix: "AS LOW AS" },
    { rate: "6.19%", unit: "APR", name: "Used Auto, up to 66 months", sub: "Auto Loan Rates", prefix: "AS LOW AS" },
    { rate: "11.99%", unit: "APR", name: "Personal Loan", sub: "Personal Loan Rates", prefix: "AS LOW AS" },
  ],
  mortgages: [
    { rate: "2.49%", unit: "INTRO", name: "Interest-Only HELOC", sub: "Variable rate", prefix: "AS LOW AS" },
    { rate: "6.375%", unit: "REG", name: "10 Year Refinance Rate", sub: "Fixed rate", prefix: "AS LOW AS" },
    { rate: "6.875%", unit: "REG", name: "30 Year Purchase Rate", sub: "Fixed rate", prefix: "AS LOW AS" },
    { rate: "6.625%", unit: "REG", name: "10/1 Year ARM", sub: "Variable rate", prefix: "AS LOW AS" },
  ],
};

const RATE_TABS = [
  { key: "featured", label: "Featured", icon: Icon.Growth },
  { key: "savings", label: "Savings", icon: Icon.Bank },
  { key: "cards", label: "Credit Cards", icon: Icon.Card },
  { key: "loans", label: "Loans", icon: Icon.Receive },
  { key: "mortgages", label: "Mortgages", icon: Icon.Home },
];

const MEMBER_CARE = [
  { icon: Icon.Chat, label: "Send Us a Message", href: "mailto:support@finovacorp.online" },
  { icon: Icon.Phone, label: "Call Us", href: "tel:+13459498200" },
  { icon: Icon.Calendar, label: "Schedule an Appointment", href: "mailto:support@finovacorp.online" },
  { icon: Icon.Shield, label: "FAQs and Support", href: "#faq" },
];

const QUICK_LINKS = [
  { icon: Icon.Wallet, label: "Instant Accounts", href: "/banking/personal" },
  { icon: Icon.Card, label: "Credit Cards", href: "/cards" },
  { icon: Icon.Receive, label: "Loans", href: "/loans/personal" },
  { icon: Icon.Building, label: "Business Banking", href: "/banking/business" },
  { icon: Icon.Bank, label: "Wealth & Retire", href: "/banking/corporate" },
  { icon: Icon.User, label: "About North Wind", href: "#about" },
];

const ARTICLES = [
  {
    img: "/landing/article-tax.jpg",
    alt: "tax checklist",
    category: "Starting Out",
    title: "Tax Checklist: 5 Things to Remember",
    excerpt: "Tax season is approaching — do you know what you need to claim, and what forms to submit? This checklist makes filing simple.",
  },
  {
    img: "/landing/article-checking.jpg",
    alt: "open a checking account online",
    category: "Starting Out",
    title: "How to Manage Your Checking Account",
    excerpt: "Simple strategies to keep your checking account organized and avoid unnecessary fees.",
  },
  {
    img: "/landing/article-vacation.jpg",
    alt: "saving for a summer vacation",
    category: "Starting Out",
    title: "How to Save for Summer Vacation",
    excerpt: "Planning a getaway? Start saving now with these practical tips for building your vacation fund.",
  },
  {
    img: "/landing/article-business.jpg",
    alt: "Rising interest rates",
    category: "Running a Business",
    title: "How Rising Rates and Inflation Impact Businesses",
    excerpt: "What rising rates mean for your business and how to prepare for changing market conditions.",
  },
];

const TESTIMONIALS = [
  { name: "Ralph Morris", quote: "I am impressed with the customer service and speed of payout. North Wind has been nothing but reliable." },
  { name: "Ted Moralee", quote: "All one has to do is to look at your investment to see how well it is being looked after. First-class service throughout." },
  { name: "Susan Delacroix", quote: "Our treasury moved over in a week. When I had a question, my relationship manager picked up the phone himself." },
  { name: "Robert Hammond", quote: "After 30 years with a big bank, switching felt daunting. North Wind made it simple — and I actually reach a human when I call." },
];

const STATS = [
  { value: "80+", label: "Years of service" },
  { value: "$12B", label: "Assets under management" },
  { value: "420K", label: "Members strong" },
  { value: "A+", label: "BBB rating" },
];

const PRODUCTS = [
  {
    icon: Icon.User,
    tag: "Personal",
    title: "Everyday banking, reimagined",
    body: "Checking, savings and certificates with no monthly fees, mobile deposits and 55,000+ free ATMs nationwide.",
    href: "/banking/personal",
  },
  {
    icon: Icon.Building,
    tag: "Business",
    title: "Built for ambitious teams",
    body: "Treasury, merchant services, payroll and credit — all on a single dashboard with a dedicated relationship manager.",
    href: "/banking/business",
  },
  {
    icon: Icon.Bank,
    tag: "Wealth",
    title: "Advice from people who answer",
    body: "Retirement planning, investment management and private banking from fiduciaries who pick up the phone.",
    href: "/banking/corporate",
  },
];

const SECURITY = [
  { icon: Icon.Shield, title: "24/7 fraud monitoring", body: "Our team watches every transaction, around the clock, and alerts you the moment something looks off." },
  { icon: Icon.Lock, title: "Biometric sign-in", body: "Face ID and fingerprint unlock, PIN-protected transfers, and encrypted device binding on every session." },
  { icon: Icon.Check, title: "$0 fraud liability", body: "If fraud ever happens on your North Wind account, you pay nothing. We cover it, every time, no questions." },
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

/* ------------------------------------------------------------------ hero */
function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="relative min-h-[520px] md:min-h-[620px]">
        <img
          src="/landing/hero-cafe.jpg"
          alt="A person using mobile banking"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/30 to-black/10" />

        <div className="relative mx-auto flex min-h-[520px] max-w-6xl flex-col justify-end px-5 pb-16 md:min-h-[620px] md:pb-20">
          <h1 className="font-display text-[48px] font-bold leading-[1.02] tracking-[-0.02em] text-white sm:text-[64px] md:text-[80px]">
            North Wind
          </h1>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-white/85 md:text-[18px]">
            We do banking differently. We believe that people come first, and that everyone
            deserves a great experience every step of the way — whether it&apos;s face to face,
            over the phone, online or on our app.
          </p>
        </div>
      </div>

      <div className="border-t border-white/10 bg-navy">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <div className="flex items-center gap-4">
            <Link
              href="/login"
              className="rounded-lg bg-white px-6 py-2.5 text-[14px] font-semibold text-navy transition hover:bg-white/90"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-brand-600 px-6 py-2.5 text-[14px] font-semibold text-white transition hover:bg-brand-700"
            >
              Open Account
            </Link>
          </div>
          <button
            type="button"
            onClick={openSupportChat}
            className="flex items-center gap-2 rounded-full bg-brand-500 p-3 text-white shadow-lg transition hover:bg-brand-600"
            aria-label="Chat with us"
          >
            <Icon.Chat className="h-5 w-5" />
          </button>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ rates panel */
function RatesPanel() {
  const [tab, setTab] = useState("rates");
  const [rateTab, setRateTab] = useState("featured");

  return (
    <section className="bg-surface-muted">
      <div className="mx-auto max-w-6xl px-5 py-10 md:py-14">
        <div className="flex justify-center gap-2">
          <button
            onClick={() => setTab("rates")}
            className={`rounded-t-lg px-6 py-3 text-sm font-semibold transition ${
              tab === "rates"
                ? "bg-surface text-brand-700 shadow-card"
                : "text-fg-soft hover:text-fg"
            }`}
          >
            Rates
          </button>
          <button
            onClick={() => setTab("care")}
            className={`rounded-t-lg px-6 py-3 text-sm font-semibold transition ${
              tab === "care"
                ? "bg-surface text-brand-700 shadow-card"
                : "text-fg-soft hover:text-fg"
            }`}
          >
            Member Care
          </button>
        </div>

        <div className="rounded-2xl bg-surface p-6 shadow-card md:p-8">
          {tab === "rates" ? (
            <>
              <div className="flex flex-wrap justify-center gap-2 border-b border-surface-sunken pb-4">
                {RATE_TABS.map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setRateTab(t.key)}
                    className={`flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold transition ${
                      rateTab === t.key
                        ? "bg-brand-600 text-white"
                        : "border border-surface-sunken text-fg-soft hover:bg-surface-muted hover:text-fg"
                    }`}
                  >
                    <t.icon className="h-4 w-4" />
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {(RATES[rateTab] || []).map((r, i) => (
                  <div key={i} className="rounded-xl border border-surface-sunken p-5 text-center transition hover:border-brand-200 hover:shadow-card">
                    {r.prefix && (
                      <p className="text-[10px] font-semibold uppercase tracking-widest text-fg-faint">{r.prefix}</p>
                    )}
                    <p className="mt-1 text-[32px] font-bold tracking-tight text-brand-700">
                      {r.rate}<sup className="ml-0.5 text-[13px] font-semibold text-fg-faint">{r.unit}</sup>
                    </p>
                    <p className="mt-2 text-[14px] font-semibold text-fg">{r.name}</p>
                    <p className="mt-0.5 text-[12px] text-fg-faint">{r.sub}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {MEMBER_CARE.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  className="flex flex-col items-center gap-3 rounded-xl border border-surface-sunken p-6 text-center transition hover:border-brand-200 hover:shadow-card"
                >
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-brand-700">
                    <item.icon className="h-6 w-6" />
                  </span>
                  <p className="text-[14px] font-semibold text-fg">{item.label}</p>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- quick links */
function QuickLinks() {
  return (
    <section className="bg-brand-700">
      <div className="mx-auto max-w-6xl px-5 py-14 md:py-20">
        <Reveal>
          <h2 className="text-center font-display text-[28px] font-bold tracking-tight text-white md:text-[36px]">
            How Can We Help You Today?
          </h2>
        </Reveal>
        <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {QUICK_LINKS.map((item, i) => (
            <Reveal key={item.label} delay={i * 60}>
              <Link
                href={item.href}
                className="group flex flex-col items-center gap-3 rounded-xl border border-white/15 p-6 text-center transition hover:border-white/40 hover:bg-white/10"
              >
                <span className="grid h-14 w-14 place-items-center rounded-full border border-white/20 text-white transition group-hover:border-white/40 group-hover:bg-white/10">
                  <item.icon className="h-6 w-6" />
                </span>
                <p className="text-[13px] font-semibold uppercase tracking-wider text-white">{item.label}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ promo feature */
function PromoFeature() {
  return (
    <section className="bg-surface">
      <div className="mx-auto grid max-w-6xl items-center gap-0 md:grid-cols-2">
        <div className="relative min-h-[300px] md:min-h-[420px]">
          <img
            src="/landing/feature-promo.jpg"
            alt="$300 Cash Back Checking Bonus"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
        <Reveal className="p-8 md:p-14">
          <h2 className="font-display text-[30px] font-bold leading-tight tracking-tight text-fg md:text-[38px]">
            Get $300* With a Checking Account Built for You
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-fg-soft">
            For a limited time, get a $300 bonus when you open any new checking account.
            No minimum balance required. Start banking with North Wind today.
          </p>
          <p className="mt-3 text-[12px] text-fg-faint">
            *Select &ldquo;Learn More&rdquo; to see important offer details.
          </p>
          <Link
            href="/signup"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-6 py-3 text-[14px] font-semibold text-white transition hover:bg-brand-700"
          >
            Learn More
            <Icon.ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ articles */
function Articles() {
  return (
    <section className="bg-surface-muted">
      <div className="mx-auto max-w-6xl px-5 py-14 md:py-20">
        <Reveal>
          <h2 className="text-center font-display text-[28px] font-bold tracking-tight text-fg md:text-[36px]">
            Start Building Your Financial Strength
          </h2>
        </Reveal>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {ARTICLES.map((article, i) => (
            <Reveal key={article.title} delay={i * 80}>
              <article className="group flex h-full flex-col overflow-hidden rounded-2xl bg-surface shadow-card transition hover:-translate-y-1 hover:shadow-pop">
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={article.img}
                    alt={article.alt}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <span className="text-[11px] font-semibold uppercase tracking-widest text-brand-600">
                    {article.category}
                  </span>
                  <h3 className="mt-2 font-display text-[17px] font-semibold leading-snug text-fg">
                    {article.title} <span className="text-brand-600">&rsaquo;</span>
                  </h3>
                  <p className="mt-2 flex-1 text-[13px] leading-relaxed text-fg-soft">
                    {article.excerpt}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- testimonials */
function Testimonials() {
  const [i, setI] = useState(0);

  const prev = () => setI((n) => (n - 1 + TESTIMONIALS.length) % TESTIMONIALS.length);
  const next = () => setI((n) => (n + 1) % TESTIMONIALS.length);

  useEffect(() => {
    const t = setTimeout(next, 7000);
    return () => clearTimeout(t);
  }, [i]);

  const t = TESTIMONIALS[i];

  return (
    <section className="bg-surface">
      <div className="mx-auto max-w-4xl px-5 py-16 text-center md:py-24">
        <Reveal>
          <h2 className="font-display text-[32px] font-bold italic tracking-tight text-brand-700 md:text-[44px]">
            Hear From Our Customers
          </h2>
        </Reveal>

        <div className="relative mt-10 min-h-[180px] md:min-h-[160px]">
          <blockquote key={i} className="animate-fade-in">
            <p className="text-[18px] leading-relaxed text-fg-soft md:text-[22px]">
              &ldquo;{t.quote}&rdquo;
            </p>
            <footer className="mt-6">
              <cite className="not-italic">
                <span className="font-display text-[16px] font-bold italic text-brand-700">{t.name}</span>
              </cite>
            </footer>
          </blockquote>
        </div>

        <div className="mt-8 flex items-center justify-center gap-4">
          <button
            onClick={prev}
            aria-label="Previous testimonial"
            className="grid h-10 w-10 place-items-center rounded-full border border-surface-sunken text-fg-soft transition hover:bg-brand-600 hover:text-white"
          >
            <Icon.ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex gap-2">
            {TESTIMONIALS.map((_, n) => (
              <button
                key={n}
                onClick={() => setI(n)}
                className={`h-2.5 w-2.5 rounded-full transition ${n === i ? "bg-brand-600" : "bg-surface-sunken"}`}
                aria-label={`Go to testimonial ${n + 1}`}
              />
            ))}
          </div>
          <button
            onClick={next}
            aria-label="Next testimonial"
            className="grid h-10 w-10 place-items-center rounded-full border border-surface-sunken text-fg-soft transition hover:bg-brand-600 hover:text-white"
          >
            <Icon.ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- info strip */
function InfoStrip() {
  return (
    <section className="border-y border-surface-sunken bg-surface-muted">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-5 py-8 md:grid-cols-4">
        <div className="text-center">
          <h3 className="font-display text-[14px] font-bold uppercase tracking-wider text-fg">Routing #</h3>
          <p className="mt-1 text-[18px] font-semibold tabular text-brand-700">251480576</p>
        </div>
        <div className="text-center">
          <h3 className="font-display text-[14px] font-bold uppercase tracking-wider text-fg">Branch Hours</h3>
          <div className="mt-1 space-y-0.5 text-[12px] text-fg-soft">
            <p>Mon–Thu: 8:30am–5:00pm</p>
            <p>Fri: 8:30am–6:00pm</p>
            <p>Sat: 9:00am–1:00pm</p>
          </div>
        </div>
        <div className="text-center">
          <h3 className="font-display text-[14px] font-bold uppercase tracking-wider text-fg">Customer Service</h3>
          <a href="mailto:support@finovacorp.online" className="mt-1 block text-[14px] font-medium text-brand-600 hover:underline">
            support@finovacorp.online
          </a>
        </div>
        <div className="text-center">
          <h3 className="font-display text-[14px] font-bold uppercase tracking-wider text-fg">Chat Virtually</h3>
          <button
            onClick={openSupportChat}
            className="mt-1 text-[14px] font-medium text-brand-600 hover:underline"
          >
            Video Connect
          </button>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ about section */
function AboutSection() {
  return (
    <section id="about" className="bg-navy-deep text-white">
      <div className="mx-auto max-w-6xl px-5 py-14 md:py-20">
        <div className="grid gap-10 md:grid-cols-[1.3fr_1fr]">
          <Reveal>
            <h2 className="font-display text-[36px] font-bold leading-tight tracking-tight md:text-[48px]">
              Building Strength Together
            </h2>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-white/70">
              North Wind is a not-for-profit credit union bank built on the unshakeable promise to
              serve those who work every day to build a better future for us all. For over 80 years,
              we&apos;ve delivered a breadth of financial services, expert guidance, and innovative tools
              to help strengthen and grow businesses, families, and our local communities. We are your
              North Wind, and we are Building Strength Together.
            </p>
          </Reveal>

          <Reveal delay={120}>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <h3 className="text-[13px] font-semibold uppercase tracking-widest text-accent-400">About North Wind</h3>
                <ul className="mt-3 space-y-2 text-[14px]">
                  <li><Link href="#" className="text-white/60 transition hover:text-accent-400">Who we are</Link></li>
                  <li><Link href="#" className="text-white/60 transition hover:text-accent-400">Contact Us</Link></li>
                </ul>
              </div>
              <div>
                <h3 className="text-[13px] font-semibold uppercase tracking-widest text-accent-400">News & Events</h3>
                <ul className="mt-3 space-y-2 text-[14px]">
                  <li><Link href="#" className="text-white/60 transition hover:text-accent-400">Latest News</Link></li>
                </ul>
              </div>
              <div>
                <h3 className="text-[13px] font-semibold uppercase tracking-widest text-accent-400">Careers</h3>
                <ul className="mt-3 space-y-2 text-[14px]">
                  <li><Link href="#" className="text-white/60 transition hover:text-accent-400">Get Started</Link></li>
                </ul>
              </div>
              <div>
                <h3 className="text-[13px] font-semibold uppercase tracking-widest text-accent-400">Giving Back</h3>
                <ul className="mt-3 space-y-2 text-[14px]">
                  <li><Link href="#" className="text-white/60 transition hover:text-accent-400">North Wind Charity</Link></li>
                </ul>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- stats bar */
function StatsBar() {
  return (
    <section className="border-b border-surface-sunken bg-surface">
      <div className="mx-auto max-w-6xl px-5 py-10 md:py-14">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {STATS.map((s, i) => (
            <Reveal key={s.label} delay={i * 80} className="text-center">
              <p className="font-display text-[40px] font-bold leading-none tracking-[-0.03em] text-brand-700 md:text-[52px]">
                {s.value}
              </p>
              <p className="mt-3 text-[12px] font-semibold uppercase tracking-widest text-fg-soft">
                {s.label}
              </p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- products */
function Products() {
  return (
    <section className="bg-surface">
      <div className="mx-auto max-w-6xl px-5 py-14 md:py-20">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-[12px] font-semibold uppercase tracking-widest text-brand-600">What we do</p>
          <h2 className="mt-2 font-display text-[32px] font-bold tracking-[-0.02em] text-fg md:text-[44px]">
            Three ways to bank with North Wind
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-fg-soft">
            Whether you&apos;re starting out, running a business, or planning what&apos;s next — there&apos;s a
            North Wind account built for the way you actually live.
          </p>
        </Reveal>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {PRODUCTS.map((p, i) => (
            <Reveal key={p.tag} delay={i * 100}>
              <Link
                href={p.href}
                className="group flex h-full flex-col rounded-2xl border border-surface-sunken bg-surface p-7 transition hover:-translate-y-1 hover:border-brand-200 hover:shadow-pop"
              >
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white">
                  <p.icon className="h-6 w-6" />
                </span>
                <p className="mt-6 text-[11px] font-semibold uppercase tracking-widest text-brand-600">{p.tag}</p>
                <h3 className="mt-2 font-display text-[22px] font-bold leading-snug tracking-[-0.01em] text-fg">
                  {p.title}
                </h3>
                <p className="mt-3 flex-1 text-[14px] leading-relaxed text-fg-soft">{p.body}</p>
                <span className="mt-6 inline-flex items-center gap-2 text-[13px] font-semibold text-brand-600">
                  Explore accounts
                  <Icon.ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- security */
function SecuritySection() {
  return (
    <section id="security" className="bg-linear-to-br from-navy-deep to-navy text-white">
      <div className="mx-auto max-w-6xl px-5 py-14 md:py-20">
        <div className="grid items-start gap-12 lg:grid-cols-[1fr_1.2fr]">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-accent-400">
              <Icon.Shield className="h-3.5 w-3.5" /> North Wind Shield&trade;
            </span>
            <h2 className="mt-5 font-display text-[32px] font-bold leading-[1.1] tracking-[-0.02em] md:text-[46px]">
              Your money, watched by people who care.
            </h2>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-white/70">
              Banking at North Wind comes with proactive fraud monitoring, biometric sign-in and zero-liability
              protection. If anything ever goes wrong, our team is ready — not a script.
            </p>
            <Link
              href="/signup"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-accent-500 px-6 py-3 text-[14px] font-semibold text-navy transition hover:bg-accent-400"
            >
              Open a protected account
              <Icon.ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
          <div className="grid gap-4">
            {SECURITY.map((s, i) => (
              <Reveal key={s.title} delay={i * 100}>
                <div className="flex gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm transition hover:border-white/20 hover:bg-white/10">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-500/20 text-accent-400">
                    <s.icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-[17px] font-semibold tracking-[-0.01em]">{s.title}</h3>
                    <p className="mt-1 text-[13px] leading-relaxed text-white/60">{s.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- app cta */
function AppCta() {
  return (
    <section className="bg-brand-50">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 md:grid-cols-2 md:py-20">
        <Reveal>
          <p className="text-[12px] font-semibold uppercase tracking-widest text-brand-600">North Wind Mobile</p>
          <h2 className="mt-2 font-display text-[32px] font-bold leading-tight tracking-[-0.02em] text-fg md:text-[44px]">
            Your branch, in your pocket.
          </h2>
          <p className="mt-5 text-[15px] leading-relaxed text-fg-soft">
            Check balances, send money, deposit checks and chat with your advisor — any time of day,
            without waiting on hold. Our app is rated 4.9 across iOS and Android.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-[14px] font-semibold text-white transition hover:bg-brand-800"
            >
              <Icon.Phone className="h-4 w-4" />
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-surface px-6 py-3 text-[14px] font-semibold text-brand-700 transition hover:border-brand-400"
            >
              Open an account
              <Icon.ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-8 flex items-center gap-4 text-[12px] text-fg-soft">
            <div className="flex items-center gap-1">
              {[0, 1, 2, 3, 4].map((n) => (
                <Icon.Check key={n} className="h-4 w-4 text-accent-500" />
              ))}
            </div>
            <span>4.9 average · 120K+ reviews · updated weekly</span>
          </div>
        </Reveal>
        <Reveal delay={120}>
          <div className="relative mx-auto aspect-[9/16] w-full max-w-[280px] rounded-[36px] border-8 border-navy-deep bg-navy-deep shadow-pop">
            <div className="absolute inset-0 overflow-hidden rounded-[28px] bg-linear-to-br from-brand-700 to-navy-deep p-5 text-white">
              <div className="flex items-center justify-between text-[10px] opacity-70">
                <span>9:41</span>
                <span className="flex gap-1"><span>5G</span> <span>100%</span></span>
              </div>
              <div className="mt-6">
                <p className="text-[11px] opacity-70">Good morning, Jamie</p>
                <p className="mt-6 text-[11px] opacity-70">Available balance</p>
                <p className="mt-1 font-display text-[32px] font-bold tracking-tight">$18,420.73</p>
                <div className="mt-3 flex items-center gap-1 text-[10px] text-accent-400">
                  <Icon.Growth className="h-3 w-3" /> +$320 this week
                </div>
              </div>
              <div className="mt-8 grid grid-cols-3 gap-2">
                {[
                  { I: Icon.Send, label: "Send" },
                  { I: Icon.Receive, label: "Receive" },
                  { I: Icon.Card, label: "Cards" },
                ].map((a) => (
                  <div key={a.label} className="flex flex-col items-center gap-1.5 rounded-xl bg-white/10 py-3">
                    <a.I className="h-4 w-4 text-accent-400" />
                    <span className="text-[9px]">{a.label}</span>
                  </div>
                ))}
              </div>
              <div className="mt-5 rounded-xl bg-white/10 p-3">
                <p className="text-[10px] opacity-70">Recent</p>
                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <span>Corner Cafe</span>
                  <span className="text-accent-400">-$4.80</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px]">
                  <span>Paycheck</span>
                  <span className="text-accent-400">+$2,120</span>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- page */
export default function LandingPage() {
  return (
    <div className="min-h-screen bg-surface text-fg">
      <MarketingHeader />
      <Hero />
      <StatsBar />
      <RatesPanel />
      <Products />
      <QuickLinks />
      <PromoFeature />
      <SecuritySection />
      <AppCta />
      <Articles />
      <Testimonials />
      <InfoStrip />
      <AboutSection />
      <MarketingFooter />
    </div>
  );
}
