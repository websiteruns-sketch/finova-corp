import {
  MarketingShell,
  Breadcrumb,
  PageHero,
  StatBand,
  FeatureGrid,
  SplitSection,
  StepList,
  Faq,
  CtaBand,
} from "@/components/Marketing";

export const metadata = {
  title: "Corporate Banking — Finova Corp",
  description:
    "Treasury management, FX and hedging, structured lending and a dedicated relationship team for mid-market and corporate clients.",
};

const IMG = {
  hero: "/people/banker.jpg",
  treasury: "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?auto=format&fit=crop&w=1200&q=80",
};

export default function CorporateBankingPage() {
  return (
    <MarketingShell>
      <Breadcrumb trail={[{ label: "Banking" }, { label: "Corporate Banking" }]} />

      <PageHero
        eyebrow="Corporate Banking"
        icon="Bank"
        title="Banking built around your treasury, not our product list."
        body="For mid-market and corporate clients: liquidity management, cross-border settlement, hedging and structured credit — run by a relationship team that stays with you."
        bullets={[
          "Dedicated relationship director and credit analyst",
          "Multi-entity structures with consolidated reporting",
          "Same-day domestic settlement, next-day cross-border",
        ]}
        image={IMG.hero}
        imageAlt="Corporate towers"
        primary={{ href: "/signup", label: "Talk to our corporate team" }}
        secondary={{ href: "/banking/business", label: "Compare business banking" }}
      />

      <StatBand
        items={[
          { value: "$4.2B", label: "Settled each year" },
          { value: "420+", label: "Corporate clients" },
          { value: "35 yrs", label: "In the market" },
          { value: "6", label: "Settlement currencies" },
        ]}
      />

      <FeatureGrid
        title="A full corporate toolkit"
        body="Structured around the three things treasurers ask us for first: visibility, control and certainty."
        items={[
          {
            icon: "Wallet",
            title: "Liquidity management",
            body: "Pool balances across entities, sweep surplus into interest-bearing accounts, and see a single consolidated position each morning.",
          },
          {
            icon: "Globe",
            title: "Cross-border payments",
            body: "Settle in six currencies with published rates and full remittance detail, so your counterparties can reconcile on their side.",
          },
          {
            icon: "Shield",
            title: "FX and hedging",
            body: "Forward contracts and orders to protect margin on known exposures, with a dealer who explains the trade before you commit.",
          },
          {
            icon: "Growth",
            title: "Structured credit",
            body: "Revolving facilities, term debt and asset-backed lending, sized to your cash cycle rather than a standard product grid.",
          },
          {
            icon: "User",
            title: "Approval workflows",
            body: "Dual authorisation, payment limits by role and a full audit trail — configured to match your internal controls.",
          },
          {
            icon: "Stats",
            title: "Reporting that reconciles",
            body: "Scheduled statement exports and per-entity breakdowns, formatted for your ledger instead of ours.",
          },
        ]}
      />

      <SplitSection
        muted
        eyebrow="Treasury"
        title="One position, every entity, every morning"
        body="Group accounts into a structure that mirrors how the business is actually organised, then see the consolidated position — and drill straight down into the transactions behind it."
        points={[
          ["Entity hierarchies", "Parent, subsidiary and project-level accounts, each with their own controls."],
          ["Cash sweeps", "Move surplus balances automatically on the schedule your policy requires."],
          ["Segregated permissions", "Who can initiate, who can approve, and who can only look — set per entity."],
        ]}
        image={IMG.treasury}
        imageAlt="Treasury reporting"
      />

      <StepList
        title="How onboarding works"
        body="Corporate relationships start with a conversation, not a web form."
        steps={[
          { title: "Discovery call", body: "We map your entities, payment flows and currency exposure, and tell you plainly what we can and can't do." },
          { title: "Structure and credit", body: "Your relationship director proposes an account structure and, where relevant, a credit facility with indicative terms." },
          { title: "Onboarding", body: "KYC across the group, controls configured to your policy, and a named team you can reach directly from day one." },
        ]}
      />

      <Faq
        items={[
          ["Who is corporate banking for?", "Typically businesses turning over $10M or more, groups with multiple entities, or companies with regular cross-border settlement."],
          ["Do we get a named contact?", "Yes — a relationship director plus a credit analyst who knows your file. You reach them directly, not through a general queue."],
          ["Can you support multiple legal entities?", "Yes. Entities are held in a hierarchy with separate controls and permissions, reported consolidated or individually."],
          ["What credit facilities do you offer?", "Revolving working capital lines, term debt, equipment and asset-backed lending. Terms are set against your cash cycle after a credit review."],
          ["How do you price FX?", "You see the rate and the margin before you confirm. Clients with regular volume are moved onto priority pricing."],
        ]}
      />

      <CtaBand
        title="Let's talk about your treasury"
        body="Tell us how the business is structured and where the money moves. We'll tell you what we'd do differently."
        primary={{ href: "/signup", label: "Request a call" }}
      />
    </MarketingShell>
  );
}
