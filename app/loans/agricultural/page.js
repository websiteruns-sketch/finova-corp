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
  title: "Agricultural Loans — Finova Corp",
  description:
    "Operating lines, machinery finance and farmland lending repaid around harvest — from a bank that has financed family farms since 1989.",
};

const IMG = {
  hero: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1400&q=80",
  livestock: "https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1200&q=80",
  crop: "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1200&q=80",
};

export default function AgriculturalLoansPage() {
  return (
    <MarketingShell>
      <Breadcrumb trail={[{ label: "Loans" }, { label: "Agricultural Loans" }]} />

      <PageHero
        eyebrow="Agricultural Loans"
        icon="Leaf"
        title="Lending that repays when the crop does."
        body="Operating lines for the growing season, finance for machinery and livestock, and long-term farmland lending — structured around harvest, not a calendar month."
        bullets={[
          "Repayments timed to harvest or livestock sales",
          "Terms to 25 years on farmland",
          "Advisors who have financed family farms since 1989",
        ]}
        image={IMG.hero}
        imageAlt="A wheat field at sunset"
        primary={{ href: "/signup", label: "Talk to an ag lender" }}
      />

      <StatBand
        items={[
          { value: "1989", label: "Lending to farms since" },
          { value: "$3M", label: "Maximum facility" },
          { value: "25 yrs", label: "Farmland terms to" },
          { value: "Annual", label: "Repayment option" },
        ]}
      />

      <FeatureGrid
        title="Finance for every part of the operation"
        body="Row crop, livestock, dairy or mixed — the structure changes, the approach doesn't."
        items={[
          {
            icon: "Leaf",
            title: "Operating lines",
            body: "Draw for seed, fertiliser, fuel and labour through the season, then clear the balance after harvest. Interest only on what you've drawn.",
          },
          {
            icon: "Settings",
            title: "Machinery and equipment",
            body: "Tractors, combines, irrigation and grain handling financed over the working life of the kit, secured on the machine itself.",
          },
          {
            icon: "Home",
            title: "Farmland and buildings",
            body: "Purchase land, buy out a family share or fund new sheds and storage, with terms stretching to 25 years.",
          },
          {
            icon: "Wallet",
            title: "Livestock finance",
            body: "Fund breeding stock or feeder cattle with repayment scheduled around your sale dates rather than a fixed monthly cycle.",
          },
          {
            icon: "Clock",
            title: "Annual and seasonal terms",
            body: "Pay annually after harvest, twice a year, or monthly — whichever matches the way money actually comes into the farm.",
          },
          {
            icon: "Shield",
            title: "A bad year, handled early",
            body: "Drought, disease or a collapsed price: call us before the payment date. Restructuring early is nearly always the cheaper path.",
          },
        ]}
      />

      <PlanCards
        title="Indicative terms"
        body="Final pricing follows a farm visit and a credit review."
        items={[
          {
            name: "Operating line",
            for: "$25,000 – $500,000",
            rate: "7.9%",
            rateNote: "variable, from",
            features: [
              "Drawn through the growing season",
              "Cleared after harvest",
              "Interest only on the drawn balance",
              "Reviewed each year",
            ],
          },
          {
            name: "Machinery & livestock",
            for: "$20,000 – $1M",
            rate: "6.9%",
            rateNote: "fixed, from",
            featured: true,
            features: [
              "2 to 8 year terms",
              "Secured on the asset",
              "Annual or seasonal repayment",
              "Fixed rate for the full term",
              "Named agricultural lender",
            ],
          },
          {
            name: "Farmland",
            for: "$100,000 – $3M",
            rate: "6.2%",
            rateNote: "from",
            features: [
              "Terms up to 25 years",
              "Purchase, refinance or family buy-out",
              "Interest-only periods considered",
              "Fixed or variable rate",
            ],
          },
        ]}
        footnote="All agricultural lending is subject to status, affordability and a credit assessment, and is normally secured on land, stock or machinery. Rates shown are indicative starting points — final terms follow a farm visit and review of your accounts."
      />

      <SplitSection
        muted
        eyebrow="How we assess"
        title="We come out to the farm"
        body="Yield history, soil type, stocking rates and machinery condition tell us more than a credit score does. So an agricultural lender visits before we make a decision."
        points={[
          ["A lender who knows the sector", "Not a generalist working from a template — someone who understands your enterprise mix."],
          ["Assessed on the whole operation", "Land, stock, machinery and contracts all count towards what we can support."],
          ["Succession planning", "Passing the farm on takes years. We'll structure lending that survives the handover."],
        ]}
        image={IMG.livestock}
        imageAlt="Cattle grazing at sunset"
      />

      <SplitSection
        reverse
        eyebrow="Through the season"
        title="Money that follows the growing year"
        body="Costs land in spring and revenue arrives after harvest. A facility that ignores that gap costs you more than it needs to."
        points={[
          ["Draw when you plant", "Seed, fertiliser, fuel and contract labour funded when the bills actually arrive."],
          ["Repay when you sell", "Clear the line after harvest or after your sale dates, in one payment if that suits."],
          ["Carry-over considered", "If a season goes against you, we'll look at carrying a balance rather than forcing a sale."],
        ]}
        image={IMG.crop}
        imageAlt="Young crop seedlings"
      />

      <StepList
        title="How to get started"
        steps={[
          { title: "Call an ag lender", body: "Tell us the enterprise, the acreage and what you're funding. We'll say straight away whether it's something we can do." },
          { title: "Farm visit", body: "A lender walks the operation with you and reviews your accounts, yields and existing borrowing." },
          { title: "Terms and drawdown", body: "You get a written structure with the repayment timing set out. Once security is registered, funds are released." },
        ]}
      />

      <Faq
        items={[
          ["Do you lend to tenant farmers?", "Yes. Operating lines, machinery and livestock finance are all available without owning the land — security is taken over stock or equipment instead."],
          ["Can repayments wait until after harvest?", "Yes, that's the normal structure for an operating line. Machinery and land lending can also be set to annual or twice-yearly repayment."],
          ["What if the season goes badly?", "Contact your lender before the payment falls due. We can often carry a balance or reschedule — but only if we hear early."],
          ["Do you finance diversification?", "Yes — farm shops, storage let to third parties, renewables and agri-tourism are all things we've funded, assessed on the projected income."],
          ["Is there a minimum acreage?", "No. We assess the whole operation. Small intensive units and large row-crop farms are both well within what we lend against."],
        ]}
      />

      <CtaBand
        title="Talk to an agricultural lender"
        body="Tell us about the operation and what the season needs. We'll come out and see it."
        primary={{ href: "/signup", label: "Request a farm visit" }}
      />
    </MarketingShell>
  );
}
