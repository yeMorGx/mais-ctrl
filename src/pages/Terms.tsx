import { Link } from "react-router-dom";
import { B, LegalPage, Pending, UL, type LegalSection } from "@/components/legal/LegalPage";

const sections: LegalSection[] = [
  {
    id: "who-we-are",
    title: "Who provides the service",
    body: (
      <>
        <p>MaisCtrl (also written +Ctrl) is provided by <Pending>full legal name or company name and tax ID of the operator</Pending>, referred to here as "we".</p>
        <p>By creating an account or using MaisCtrl on the website or the Android app, you agree to these terms and to the <Link to="/privacy" className="underline underline-offset-2">Privacy Policy</Link>. If you do not agree, do not use the service.</p>
      </>
    ),
  },
  {
    id: "the-service",
    title: "What MaisCtrl does",
    body: (
      <>
        <p>MaisCtrl is a personal finance organizer. With it you can:</p>
        <UL>
          <li>track subscriptions, cards, bills, installments, loans and debts;</li>
          <li>get alerts before due dates;</li>
          <li>see charts and totals for the month and the year;</li>
          <li>split a subscription with other people (+Share) and manage shared finances as a couple (+Couple);</li>
          <li>connect bank accounts through open banking, if you choose;</li>
          <li>chat with Ctrl AI about your numbers.</li>
        </UL>
        <p><B>MaisCtrl is not a bank, does not move money and does not make payments for you.</B> It shows and organizes information. Paying, cancelling or signing up is still done by you, directly with each company.</p>
      </>
    ),
  },
  {
    id: "your-account",
    title: "Your account",
    body: (
      <UL>
        <li>You must be 18 or older.</li>
        <li>Use real details when you sign up and keep your email up to date, because that is how we recover access.</li>
        <li>Your password is personal. If you think someone accessed your account, change the password and contact support.</li>
        <li>You are responsible for what is done in your account.</li>
      </UL>
    ),
  },
  {
    id: "plans-billing",
    title: "Plans, billing and cancellation",
    body: (
      <>
        <UL>
          <li><B>Free:</B> up to 5 subscriptions, no charge and no card required.</li>
          <li><B>Premium monthly:</B> $9.99 per month.</li>
          <li><B>Premium yearly:</B> $59.99 per year, with a 3-day free trial.</li>
        </UL>
        <p>Payments are processed by Stripe. We do not see or store your card number.</p>
        <p><B>Renewal.</B> Premium renews automatically at the end of each period (month or year), at the same price, until you cancel. If the price changes, we will email you before the next renewal.</p>
        <p><B>Free trial.</B> On the yearly plan, the charge happens at the end of the 3 days. If you cancel before then, nothing is charged.</p>
        <p><B>Cancellation.</B> You can cancel at any time from the subscription area of the dashboard. Premium stays active until the end of the period you already paid for, and then the account returns to the free plan without deleting your data.</p>
      </>
    ),
  },
  {
    id: "refunds",
    title: "Right to cancel and refunds",
    body: (
      <>
        <p>Refund terms are set by the <Pending>refund policy to be confirmed by counsel</Pending>. Until then, to ask for a refund, contact us through the <Link to="/support" className="underline underline-offset-2">support page</Link>.</p>
        <p>Refunds are paid back to the original payment method. How long it takes to appear on your statement depends on your bank or card issuer.</p>
        <p>After a cancellation, it applies to future charges and does not refund the period already in progress.</p>
      </>
    ),
  },
  {
    id: "information",
    title: "About the numbers and Ctrl AI",
    body: (
      <UL>
        <li>The amounts shown come from what you enter and, if you connect an account, from data sent by your bank. If something is wrong at the source, it will be wrong here too.</li>
        <li>Due date alerts depend on correct dates and on your device or email receiving the message. Keep track of your bills through other means too.</li>
        <li>Ctrl AI answers based on your data and can be wrong. Its answers are informational and are <B>not investment advice</B> or financial consulting.</li>
      </UL>
    ),
  },
  {
    id: "prohibited-use",
    title: "What you may not do",
    body: (
      <UL>
        <li>use MaisCtrl for anything illegal or to deceive other people;</li>
        <li>try to access other people's accounts or data;</li>
        <li>interfere with the service, overload our servers or exploit bugs;</li>
        <li>use +Share or +Couple invites to send messages to people who did not ask for them;</li>
        <li>copy or resell the service.</li>
      </UL>
    ),
  },
  {
    id: "affiliates",
    title: "Affiliate program",
    body: (
      <p>If you take part in the affiliate program, commissions follow the rules shown in the affiliate area of the dashboard. We may refuse or cancel commissions from fake referrals, self-referrals or refunded purchases.</p>
    ),
  },
  {
    id: "availability",
    title: "Availability and liability",
    body: (
      <>
        <p>We work to keep MaisCtrl online and your data secure, but the service may be unavailable during maintenance or because of failures at our providers (hosting, banks, open banking).</p>
        <p>Nothing in these terms limits rights you have under the law as a consumer. <Pending>liability limits to be reviewed by counsel</Pending></p>
      </>
    ),
  },
  {
    id: "ending",
    title: "Ending your account",
    body: (
      <p>You can stop using MaisCtrl and ask for your account to be deleted at any time (see how in the <Link to="/privacy#rights" className="underline underline-offset-2">Privacy Policy</Link>). We may suspend accounts that break these terms, notifying you by email when possible.</p>
    ),
  },
  {
    id: "changes",
    title: "Changes to these terms",
    body: (
      <p>If we change something important, we will tell you by email or in the dashboard before the change takes effect. The date at the top of this page shows the last update.</p>
    ),
  },
  {
    id: "law-contact",
    title: "Governing law and contact",
    body: (
      <>
        <p><Pending>governing law and venue to be confirmed by counsel</Pending></p>
        <p>Questions: <Link to="/support" className="underline underline-offset-2">support page</Link> or <Pending>contact email</Pending>.</p>
      </>
    ),
  },
];

const Terms = () => (
  <LegalPage
    kicker="Terms of Service"
    title="The rules for using MaisCtrl"
    updated="December 16, 2026"
    summary={[
      "The free plan covers up to 5 subscriptions. Premium is $9.99 a month or $59.99 a year.",
      "Premium renews automatically, and you can cancel anytime from the dashboard.",
      "Changed your mind within 7 days of paying? We refund the full amount.",
      "MaisCtrl organizes information. It is not a bank and does not pay your bills.",
      "Ctrl AI can be wrong and does not give investment advice.",
    ]}
    sections={sections}
    other={{ to: "/privacy", label: "Privacy Policy" }}
  />
);

export default Terms;
