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
  title: "Insurance — North Wind",
  description:
    "Home, auto, life and business cover arranged through North Wind — one place to hold your policies, one number to call when you need to claim.",
};

const IMG = {
  hero: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80",
  claims: "https://images.unsplash.com/photo-1556740738-b6a63e27c4df?auto=format&fit=crop&w=1200&q=80",
};

export default function InsurancePage() {
  return (
    <MarketingShell>
      <Breadcrumb trail={[{ label: "Insurance" }]} />

      <PageHero
        eyebrow="Insurance"
        icon="Umbrella"
        title="Cover that's actually there when you claim."
        body="Home, auto, life and business insurance arranged through North Wind — held alongside your accounts, with one number to call on the day something goes wrong."
        bullets={[
          "Compare cover from vetted insurers in one place",
          "Policies and documents sit alongside your accounts",
          "A named claims handler from first call to settlement",
        ]}
        image={IMG.hero}
        imageAlt="A family home"
        primary={{ href: "/signup", label: "Get a quote" }}
      />

      <StatBand
        items={[
          { value: "94%", label: "Claims paid in full" },
          { value: "8 days", label: "Average settlement" },
          { value: "12", label: "Insurers compared" },
          { value: "24/7", label: "Claims line" },
        ]}
      />

      <FeatureGrid
        title="What we can cover"
        body="Arranged with insurers we've worked with long enough to know how they behave at claim time."
        columns={4}
        items={[
          {
            icon: "Home",
            title: "Home",
            body: "Buildings and contents, with accidental damage and away-from-home cover as options. Tenants and landlords both catered for.",
          },
          {
            icon: "Send",
            title: "Auto",
            body: "Comprehensive cover for personal and light commercial vehicles, with a courtesy car and windscreen cover included as standard.",
          },
          {
            icon: "Shield",
            title: "Life & protection",
            body: "Term life, critical illness and income protection, sized against your actual commitments rather than a round number.",
          },
          {
            icon: "Building",
            title: "Business",
            body: "Public and employer's liability, commercial property, stock, and business interruption — including cover for farms.",
          },
        ]}
      />

      <SplitSection
        muted
        eyebrow="Claims"
        title="One call, one person, until it's settled"
        body="Most complaints about insurance aren't about price — they're about what happens after something goes wrong. You get a named handler who stays on your claim from the first call to the payment."
        points={[
          ["No re-explaining", "The person you speak to has your file open and knows where the claim stands."],
          ["Emergency support first", "Boarding-up, a courtesy car or temporary accommodation is arranged before the paperwork starts."],
          ["Paid to your account", "Settlement lands straight in your North Wind account, so you can see it the moment it clears."],
        ]}
        image={IMG.claims}
        imageAlt="Support at claim time"
      />

      <StepList
        title="Getting covered"
        steps={[
          { title: "Tell us what needs covering", body: "A few questions about the property, vehicle, family or business — no long forms." },
          { title: "Compare real quotes", body: "We come back with cover from up to twelve insurers, with the differences in the small print spelled out plainly." },
          { title: "Hold it in one place", body: "Your policy documents, renewal dates and claims line sit alongside your accounts, so nothing gets lost in a drawer." },
        ]}
      />

      <Faq
        items={[
          ["Does North Wind underwrite these policies?", "No. We arrange cover with established insurers and handle the relationship for you. The policy itself is issued and underwritten by the insurer named in your documents."],
          ["Do I have to bank with North Wind?", "No, though holding your policies alongside your accounts means renewals, documents and claim payments all sit in one place."],
          ["Can I insure a farm?", "Yes. Farm buildings, machinery, livestock and liability cover are all available — speak to us alongside any agricultural lending."],
          ["How do I make a claim?", "Call the 24/7 claims line or start it in-app. You're assigned a named handler who stays with the claim through to settlement."],
          ["What happens at renewal?", "We re-check the market before your renewal date and tell you if a better option exists. You're never rolled onto a worse price by default."],
        ]}
      />

      <CtaBand
        title="Get a quote in a few minutes"
        body="Tell us what needs covering and we'll come back with real options, clearly explained."
        primary={{ href: "/signup", label: "Get a quote" }}
      />
    </MarketingShell>
  );
}
