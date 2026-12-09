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
  title: "Personal Banking — North Wind",
  description:
    "Everyday checking, savings that actually earn, multi-currency wallets and cards you control — with real people to talk to.",
};

const IMG = {
  hero: "https://images.unsplash.com/photo-1511895426328-dc8714191300?auto=format&fit=crop&w=1400&q=80",
  saving: "/people/pay-phone.jpg",
};

export default function PersonalBankingPage() {
  return (
    <MarketingShell>
      <Breadcrumb trail={[{ label: "Banking" }, { label: "Personal Banking" }]} />

      <PageHero
        eyebrow="Personal Banking"
        icon="Wallet"
        title="Everyday banking, without the everyday annoyances."
        body="One account for spending, saving and sending — in dollars or five other currencies. No minimum balance, no monthly fee, no jargon."
        bullets={[
          "No monthly maintenance fee and no minimum balance",
          "FDIC insured up to $250,000 per depositor",
          "Instant virtual cards you can freeze in a tap",
        ]}
        image={IMG.hero}
        imageAlt="A family managing their money together"
      />

      <StatBand
        items={[
          { value: "$0", label: "Monthly fee" },
          { value: "3.85%", label: "APY on savings" },
          { value: "6", label: "Currencies held" },
          { value: "24/7", label: "Human support" },
        ]}
      />

      <FeatureGrid
        title="Built for how you actually spend"
        body="The essentials done properly, and nothing you didn't ask for."
        items={[
          {
            icon: "Wallet",
            title: "Everyday checking",
            body: "Direct deposit, bill pay and instant transfers between your own accounts. Your paycheck lands as soon as it clears.",
          },
          {
            icon: "Growth",
            title: "Savings that earn",
            body: "3.85% APY on balances, compounded daily. Move money in and out whenever you like — no notice period, no penalty.",
          },
          {
            icon: "Card",
            title: "Cards you control",
            body: "Issue a virtual card in seconds, set its own spending limit, and freeze or replace it instantly if something looks wrong.",
          },
          {
            icon: "Globe",
            title: "Six currencies, one account",
            body: "Hold and spend USD, EUR, GBP, CAD, AUD and JPY at clear rates — useful whether you travel or get paid from abroad.",
          },
          {
            icon: "Shield",
            title: "PIN-confirmed transfers",
            body: "Every payment you send is confirmed with your private PIN, and we flag anything that looks out of character.",
          },
          {
            icon: "Chat",
            title: "A person, not a phone tree",
            body: "Message an advisor in-app and get a real reply from a real name — usually within a few minutes during business hours.",
          },
        ]}
      />

      <SplitSection
        muted
        eyebrow="Saving"
        title="Put money aside without thinking about it"
        body="Set a target, pick a day, and we'll move the money for you. Watch it grow in the app, and pull it back the moment you need it."
        points={[
          ["Automatic transfers", "Choose an amount and a schedule — weekly, fortnightly or on payday."],
          ["Daily compounding", "Interest is calculated daily and paid monthly, so it adds up sooner."],
          ["No lock-in", "Withdraw any time. No notice, no fee, no lost interest on what you've already earned."],
        ]}
        image={IMG.saving}
        imageAlt="Saving towards a home"
      />

      <StepList
        title="Open an account in about five minutes"
        body="Most members are up and running the same day."
        steps={[
          { title: "Apply online", body: "Tell us who you are and upload one form of ID. No branch visit, no paperwork to print." },
          { title: "Get approved", body: "Our team reviews your application — usually within 24 to 48 hours — and we'll message you the moment it's done." },
          { title: "Move your money in", body: "Set up direct deposit or transfer funds from another bank, then start spending and saving." },
        ]}
      />

      <Faq
        items={[
          ["Is there a monthly fee?", "No. Personal checking and savings have no monthly maintenance fee and no minimum balance requirement."],
          ["Are my deposits insured?", "Yes — eligible deposits are FDIC insured up to $250,000 per depositor, per ownership category."],
          ["Can I hold more than one currency?", "Yes. You can open wallets in USD, EUR, GBP, CAD, AUD and JPY, and move between them at clear, published rates."],
          ["How do I reach a human?", "Message us from the app and an advisor replies in the same thread. You'll see who you're talking to by name."],
          ["What happens if I lose my card?", "Freeze it instantly in the app, then order a replacement. A virtual card is available straight away so you're never stuck."],
        ]}
      />

      <CtaBand
        title="Open your North Wind personal account"
        body="It takes about five minutes. No branch visit, no paperwork, no pressure."
      />
    </MarketingShell>
  );
}
