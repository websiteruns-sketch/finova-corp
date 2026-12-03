import {
  MarketingShell,
  Breadcrumb,
  PageHero,
  StatBand,
  FeatureGrid,
  PlanCards,
  SplitSection,
  StepList,
  Faq,
  CtaBand,
} from "@/components/Marketing";

export const metadata = {
  title: "Business Loans — Finova Corp",
  description:
    "Working capital lines, equipment finance and commercial property lending from $10,000 to $5M, underwritten by people who read the accounts.",
};

const IMG = {
  hero: "/people/team-highfive.jpg",
  advisor: "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=1200&q=80",
};

export default function BusinessLoansPage() {
  return (
    <MarketingShell>
      <Breadcrumb trail={[{ label: "Loans" }, { label: "Business Loans" }]} />

      <PageHero
        eyebrow="Business Loans"
        icon="Growth"
        title="Funding decided by someone who read your accounts."
        body="Working capital, equipment and commercial property finance from $10,000 to $5M — underwritten against how your business actually trades, not a credit score alone."
        bullets={[
          "Indicative terms within two working days",
          "Seasonal and interest-only structures available",
          "No early settlement charge on variable facilities",
        ]}
        image={IMG.hero}
        imageAlt="Business growth"
        primary={{ href: "/signup", label: "Apply for funding" }}
        secondary={{ href: "/banking/business", label: "Business banking" }}
      />

      <StatBand
        items={[
          { value: "$5M", label: "Maximum facility" },
          { value: "2 days", label: "To indicative terms" },
          { value: "7.4%", label: "Rates from" },
          { value: "10 yrs", label: "Longest term" },
        ]}
      />

      <FeatureGrid
        title="Three ways we lend"
        body="Most businesses use more than one. We'll tell you which combination costs you least."
        items={[
          {
            icon: "Wallet",
            title: "Working capital lines",
            body: "A revolving facility you draw on when the cash cycle is tight and repay when receivables land. Interest only on what you use.",
          },
          {
            icon: "Settings",
            title: "Equipment finance",
            body: "Fund machinery, vehicles or fit-out over the asset's useful life, secured on the asset itself rather than your home.",
          },
          {
            icon: "Building",
            title: "Commercial property",
            body: "Purchase or refinance premises over terms up to ten years, with interest-only periods while a site is being brought into use.",
          },
          {
            icon: "Clock",
            title: "Seasonal repayment",
            body: "If your revenue is lumpy, your repayments can be too. We'll shape the schedule around your trading year.",
          },
          {
            icon: "Doc",
            title: "Straightforward paperwork",
            body: "Two years of accounts, recent management figures and bank statements. We ask for more only if something needs explaining.",
          },
          {
            icon: "User",
            title: "A named credit analyst",
            body: "The person assessing your file is someone you can talk to — and the same person who reviews your limit next year.",
          },
        ]}
      />

      <PlanCards
        title="Indicative pricing"
        body="Final terms follow a credit review. These are the ranges most clients land in."
        items={[
          {
            name: "Working capital",
            for: "$10,000 – $250,000",
            rate: "8.9%",
            rateNote: "variable, from",
            features: [
              "Revolving facility, drawn as needed",
              "Interest only on the drawn balance",
              "Reviewed annually",
              "No early repayment charge",
            ],
          },
          {
            name: "Equipment & growth",
            for: "$25,000 – $1M",
            rate: "7.4%",
            rateNote: "fixed, from",
            featured: true,
            features: [
              "1 to 7 year terms",
              "Secured on the asset financed",
              "Fixed monthly repayment",
              "Seasonal schedules available",
              "Named credit analyst",
            ],
          },
          {
            name: "Commercial property",
            for: "$250,000 – $5M",
            rate: "6.8%",
            rateNote: "from",
            features: [
              "Up to 10 year terms",
              "Interest-only periods considered",
              "Purchase or refinance",
              "Dedicated relationship director",
            ],
          },
        ]}
        footnote="All lending is subject to status, affordability and a credit assessment. Rates shown are indicative starting points — your terms depend on the facility, security offered and trading history. Security may be required, and a personal guarantee may be requested for smaller facilities."
      />

      <SplitSection
        reverse
        eyebrow="Underwriting"
        title="We read the accounts before we answer"
        body="Automated scoring turns down plenty of good businesses for the wrong reasons — a slow quarter, a one-off write-down, a young trading history. A person reads your file here."
        points={[
          ["Context counts", "Tell us what happened in a bad quarter and it gets weighed properly."],
          ["Faster than it sounds", "Indicative terms within two working days; full offer usually inside two weeks."],
          ["A straight no", "If the answer's no, you get the reason and what would need to change — not a form letter."],
        ]}
        image={IMG.advisor}
        imageAlt="A lending advisor"
      />

      <StepList
        title="How to apply"
        steps={[
          { title: "Send the numbers", body: "Two years of filed accounts, recent management figures and six months of bank statements." },
          { title: "Talk it through", body: "A credit analyst reviews the file and comes back — usually within two working days — with indicative terms." },
          { title: "Draw down", body: "Once terms are agreed and security is in place, funds are released to your business account." },
        ]}
      />

      <Faq
        items={[
          ["How long has my business needed to trade?", "Normally at least 18 months with filed accounts. Younger businesses can still apply where there's strong security or a solid contract book."],
          ["Will you ask for a personal guarantee?", "Sometimes, particularly on smaller unsecured facilities. We'll tell you up front — it's never introduced late in the process."],
          ["How quickly can we get funds?", "Indicative terms in about two working days. From agreed terms to drawdown is usually one to two weeks, depending on security."],
          ["Can repayments follow our season?", "Yes. If your revenue concentrates into part of the year, we'll shape repayments around it rather than forcing a flat schedule."],
          ["Do we have to move our banking to you?", "No, though clients who bank with us get faster decisions because we can already see the trading activity."],
        ]}
      />

      <CtaBand
        title="Tell us what you're funding"
        body="Send the numbers and we'll come back with indicative terms in two working days."
        primary={{ href: "/signup", label: "Apply for funding" }}
      />
    </MarketingShell>
  );
}
