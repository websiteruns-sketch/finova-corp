import {
  MarketingShell,
  Breadcrumb,
  PageHero,
  StatBand,
  FeatureGrid,
  PlanCards,
  StepList,
  Faq,
  CtaBand,
} from "@/components/Marketing";

export const metadata = {
  title: "Personal Loans — North Wind",
  description:
    "Fixed-rate personal loans from $2,000 to $50,000, with terms from 12 to 84 months, no early repayment penalty and a decision in minutes.",
};

const IMG = {
  hero: "/people/friends.jpg",
};

export default function PersonalLoansPage() {
  return (
    <MarketingShell>
      <Breadcrumb trail={[{ label: "Loans" }, { label: "Personal Loans" }]} />

      <PageHero
        eyebrow="Personal Loans"
        icon="User"
        title="A straight answer, a fixed rate, and no surprises."
        body="Borrow $2,000 to $50,000 over 12 to 84 months. The rate you're quoted is the rate you pay, and you can settle early without a penalty."
        bullets={[
          "Check your rate without affecting your credit score",
          "Fixed monthly payment for the whole term",
          "No arrangement fee and no early repayment charge",
        ]}
        image={IMG.hero}
        imageAlt="Keys to a new home"
        primary={{ href: "/signup", label: "Check your rate" }}
      />

      <StatBand
        items={[
          { value: "6.9%", label: "Representative APR" },
          { value: "$50,000", label: "Maximum amount" },
          { value: "84 mo", label: "Longest term" },
          { value: "2 min", label: "Typical decision" },
        ]}
      />

      <FeatureGrid
        title="How our personal loans work"
        body="One product, honestly priced, with the terms stated up front."
        items={[
          {
            icon: "Check",
            title: "Fixed for the full term",
            body: "Your rate and your monthly payment are locked on day one. They don't move if base rates do.",
          },
          {
            icon: "Bolt",
            title: "Same-day funding",
            body: "Approved before 3pm on a working day and the money usually lands in your account the same afternoon.",
          },
          {
            icon: "Wallet",
            title: "Overpay whenever",
            body: "Pay extra or clear the balance early at no charge. You only pay interest for the time you actually borrow.",
          },
          {
            icon: "Shield",
            title: "A soft check first",
            body: "See your personalised rate before you apply. The initial check leaves no mark on your credit file.",
          },
          {
            icon: "Clock",
            title: "Pick your payment date",
            body: "Line the repayment up with payday so it leaves when the money is there, not two days before.",
          },
          {
            icon: "Chat",
            title: "Talk to someone if it changes",
            body: "If your circumstances shift, message us early. We'd far rather restructure a plan than chase a missed payment.",
          },
        ]}
      />

      <PlanCards
        title="Representative rates"
        body="The rate you're offered depends on the amount, the term and your circumstances."
        items={[
          {
            name: "Small",
            for: "$2,000 – $7,499",
            rate: "9.9%",
            rateNote: "APR from",
            features: ["12 to 48 month terms", "No arrangement fee", "Fixed monthly payment", "Settle early at no cost"],
          },
          {
            name: "Standard",
            for: "$7,500 – $24,999",
            rate: "6.9%",
            rateNote: "representative APR",
            featured: true,
            features: [
              "12 to 72 month terms",
              "No arrangement fee",
              "Same-day funding available",
              "Choose your payment date",
              "Settle early at no cost",
            ],
          },
          {
            name: "Large",
            for: "$25,000 – $50,000",
            rate: "7.4%",
            rateNote: "APR from",
            features: ["24 to 84 month terms", "Dedicated lending advisor", "Optional payment protection", "Settle early at no cost"],
          },
        ]}
        footnote="Representative example: borrow $10,000 over 48 months at 6.9% APR (fixed) and repay $238.71 a month — total repayable $11,458.08. Rates shown are representative; your own rate depends on the amount, term and an assessment of your circumstances. Lending is subject to status and affordability."
      />

      <StepList
        title="From quote to money in the account"
        steps={[
          { title: "Check your rate", body: "Tell us the amount and term. We run a soft search and show your personalised rate in about two minutes." },
          { title: "Apply", body: "If you're happy with the quote, confirm your details. This is where we run a full credit check." },
          { title: "Get funded", body: "Sign the agreement in-app. Approved before 3pm on a working day and the funds usually arrive the same afternoon." },
        ]}
      />

      <Faq
        items={[
          ["Will checking my rate hurt my credit score?", "No. The initial quote uses a soft search, which is visible to you but not to other lenders. A full search only happens if you decide to apply."],
          ["Can I repay early?", "Yes, in part or in full, at any time and at no extra cost. Interest is only charged for the period you held the money."],
          ["What can I use the loan for?", "Most personal purposes — consolidating debt, a car, home improvements, a wedding, unexpected bills. We don't lend for business purposes or speculative investment."],
          ["What if I miss a payment?", "Contact us as soon as you know. Missed payments do affect your credit file, but we'd much rather agree a revised plan with you than let it get there."],
          ["Do I need to bank with North Wind?", "It helps — existing members often get a better rate and faster funding — but it isn't a requirement to apply."],
        ]}
      />

      <CtaBand
        title="See your rate in two minutes"
        body="A soft check, a clear number, and no obligation to go ahead."
        primary={{ href: "/signup", label: "Check your rate" }}
      />
    </MarketingShell>
  );
}
