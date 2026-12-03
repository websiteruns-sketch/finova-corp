import {
  MarketingShell,
  Breadcrumb,
  PageHero,
  StatBand,
  FeatureGrid,
  SplitSection,
  PlanCards,
  Faq,
  CtaBand,
} from "@/components/Marketing";

export const metadata = {
  title: "Business Banking — Finova Corp",
  description:
    "Business accounts with invoicing, payroll runs, multi-user access and multi-currency settlement — built for owner-run companies.",
};

const IMG = {
  hero: "/people/owner-pos.jpg",
  team: "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1200&q=80",
};

export default function BusinessBankingPage() {
  return (
    <MarketingShell>
      <Breadcrumb trail={[{ label: "Banking" }, { label: "Business Banking" }]} />

      <PageHero
        eyebrow="Business Banking"
        icon="Building"
        title="A business account that keeps up with the work."
        body="Invoice clients, pay your team and settle in six currencies — from one account, with an advisor who knows your business by name."
        bullets={[
          "Unlimited domestic transfers on every plan",
          "Give your bookkeeper access without sharing a password",
          "Get paid in USD, EUR or GBP without a second bank",
        ]}
        image={IMG.hero}
        imageAlt="A small business workspace"
        primary={{ href: "/signup", label: "Open a business account" }}
      />

      <StatBand
        items={[
          { value: "18,000+", label: "Businesses banking with us" },
          { value: "Same day", label: "Domestic payments" },
          { value: "6", label: "Settlement currencies" },
          { value: "1", label: "Named advisor" },
        ]}
      />

      <FeatureGrid
        title="Everything the day-to-day needs"
        body="The tools owner-run businesses actually use — nothing that only looks good in a demo."
        items={[
          {
            icon: "Doc",
            title: "Invoicing and payment links",
            body: "Send an invoice from the app and get paid straight into the account. Track what's outstanding without a spreadsheet.",
          },
          {
            icon: "User",
            title: "Multi-user access",
            body: "Add your accountant, bookkeeper or office manager with their own sign-in and a permission level you choose.",
          },
          {
            icon: "Send",
            title: "Payroll runs",
            body: "Pay salaries and contractors in one batch, on a schedule. Everyone gets a clear reference on their statement.",
          },
          {
            icon: "Globe",
            title: "Multi-currency settlement",
            body: "Hold and invoice in USD, EUR, GBP, CAD, AUD and JPY, and convert at rates you can see before you commit.",
          },
          {
            icon: "Card",
            title: "Cards for the team",
            body: "Issue a card per person or per project with its own limit, then freeze it the moment a project wraps up.",
          },
          {
            icon: "Stats",
            title: "Books that reconcile",
            body: "Categorised transactions and exportable statements, so month-end doesn't turn into a weekend job.",
          },
        ]}
      />

      <SplitSection
        muted
        reverse
        eyebrow="Support"
        title="One advisor who knows your business"
        body="You get a named business advisor — not a queue. They learn how your company runs, so you're not re-explaining it every time something needs doing."
        points={[
          ["Direct line", "Message your advisor in-app, or book a call at a time that suits your day."],
          ["Faster decisions", "Limit increases and payment queries get handled by someone with context, not a script."],
          ["Growth planning", "When it's time for a facility or a loan, you're talking to someone who already knows the numbers."],
        ]}
        image={IMG.team}
        imageAlt="A business owner at work"
      />

      <PlanCards
        title="Plans that scale with you"
        body="Start free, move up when the volume justifies it. Change or cancel at any time."
        items={[
          {
            name: "Starter",
            for: "Sole traders and new companies",
            rate: "$0",
            rateNote: "per month",
            features: [
              "1 user, 1 USD account",
              "Unlimited domestic transfers",
              "2 virtual cards",
              "Invoicing and payment links",
              "In-app support",
            ],
            cta: "Start free",
          },
          {
            name: "Growth",
            for: "Established, growing businesses",
            rate: "$29",
            rateNote: "per month",
            featured: true,
            features: [
              "Up to 5 users with permissions",
              "Multi-currency wallets (6 currencies)",
              "10 cards with per-card limits",
              "Batch payroll runs",
              "Named business advisor",
            ],
          },
          {
            name: "Scale",
            for: "Teams with international volume",
            rate: "$89",
            rateNote: "per month",
            features: [
              "Unlimited users and cards",
              "Priority FX rates",
              "Dedicated advisor and phone line",
              "Custom approval workflows",
              "Statement exports for your accountant",
            ],
          },
        ]}
        footnote="Plan pricing is billed monthly and can be changed or cancelled at any time. Transaction and FX charges are shown in full before you confirm a payment."
      />

      <Faq
        items={[
          ["What do I need to open a business account?", "Your company registration details, a form of ID for each owner with a significant stake, and proof of your business address."],
          ["How long does approval take?", "Most applications are reviewed within 24 to 48 hours. We'll message you in-app the moment there's a decision."],
          ["Can my accountant have access?", "Yes. Add them as a user on the Growth plan or above and choose what they can see and do — view-only is a common choice."],
          ["Do you charge for transfers?", "Domestic transfers are unlimited and free on every plan. Wires and currency conversions carry a charge that's shown before you confirm."],
          ["Can I switch plans later?", "Any time, in either direction. The change takes effect from your next billing month."],
        ]}
      />

      <CtaBand
        title="Open your business account"
        body="Apply online in about ten minutes. We'll come back to you within two working days."
        primary={{ href: "/signup", label: "Open a business account" }}
      />
    </MarketingShell>
  );
}
