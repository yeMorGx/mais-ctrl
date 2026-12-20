import { Link } from "react-router-dom";
import { B, LegalPage, Pending, UL, type LegalSection } from "@/components/legal/LegalPage";

const sections: LegalSection[] = [
  {
    id: "controller",
    title: "Who looks after your data",
    body: (
      <>
        <p>The party responsible for the data processed by MaisCtrl (the "controller") is <Pending>full legal name or company name and tax ID</Pending>.</p>
        <p>For any privacy question, contact <Pending>privacy email that someone reads</Pending> or use the <Link to="/support" className="underline underline-offset-2">support page</Link>.</p>
      </>
    ),
  },
  {
    id: "data",
    title: "What data we collect",
    body: (
      <>
        <p><B>What you give us:</B></p>
        <UL>
          <li>sign-up details: name, email and password (stored encrypted);</li>
          <li>onboarding questions: what you want to organize, the subscriptions you picked, how you pay, whether you split bills and when you want to be alerted. If you answer, we also store your <B>income range</B> and whether you usually save or invest (you can choose "Prefer not to say"). These answers stay in your account, protected the same way as the rest of your data;</li>
          <li>what you add in the dashboard: subscriptions, cards and statements, installments, loans, debts, categories and due dates;</li>
          <li>+Share and +Couple: the email addresses of people you invite and the data you choose to share with them;</li>
          <li>conversations with Ctrl AI, messages to support and feedback survey answers;</li>
          <li>affiliates: payment details for commissions, such as a bank transfer key.</li>
        </UL>
        <p><B>If you connect a bank through open banking:</B> the institution name, accounts, balances and transactions the bank sends. The connection only happens if you authorize it, and you can disconnect at any time.</p>
        <p><B>Payments:</B> Premium is paid through Stripe. We only receive the subscription status (active, cancelled, trial) and the plan. <B>We never receive your card number.</B></p>
        <p><B>Collected automatically:</B> technical access data (such as IP address, browser and time), needed to keep your account secure, and the page you were on when you sent feedback.</p>
      </>
    ),
  },
  {
    id: "use",
    title: "What we use it for",
    body: (
      <UL>
        <li><B>Running the app:</B> showing your dashboard, adding up amounts, drawing charts and sending due date alerts (to perform our contract with you).</li>
        <li><B>Ctrl AI:</B> when you ask a question, we send the AI provider what it needs to answer, such as balances, up to 50 recent transactions, subscriptions and loans (to perform our contract).</li>
        <li><B>Premium billing</B> and meeting legal and tax obligations.</li>
        <li><B>Security:</B> preventing fraud and unauthorized access (legitimate interest).</li>
        <li><B>Communication:</B> emails about your account, such as confirmations, password resets and billing alerts. Product news only with your permission, and you can opt out at any time.</li>
        <li><B>Improving the product</B> based on feedback and reported errors (legitimate interest).</li>
      </UL>
    ),
  },
  {
    id: "sharing",
    title: "Who we share it with",
    body: (
      <>
        <p><B>We do not sell your data.</B> We only share it with the providers that run the service, and only what is needed:</p>
        <UL>
          <li><B>Supabase:</B> database, login and server functions;</li>
          <li><B>Vercel:</B> website hosting;</li>
          <li><B>Stripe:</B> Premium payments;</li>
          <li><B>Pluggy:</B> open banking connections, if you use them;</li>
          <li><B>Resend:</B> email delivery;</li>
          <li><B>Twilio:</B> message notifications;</li>
          <li><B>Ctrl AI provider:</B> <Pending>name of the AI company</Pending>;</li>
          <li><B>Google Fonts and Simple Icons:</B> load fonts and brand logos in your browser. They receive technical access data, such as your IP address, but not your financial data.</li>
        </UL>
        <p>With people you invite to +Share or +Couple, we only share what you choose to split. We may also provide data to authorities when the law requires it.</p>
      </>
    ),
  },
  {
    id: "international",
    title: "Data stored outside your country",
    body: (
      <p>Some of these providers store or process data on servers outside your country, including in the United States. In those cases we use providers that offer appropriate data protection safeguards. <Pending>transfer and cross-border terms to be confirmed by counsel</Pending></p>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and browser storage",
    body: (
      <>
        <UL>
          <li><B>Session:</B> we keep your account access in your browser, so you do not have to sign in every time.</li>
          <li><B>Preferences:</B> things like theme and banners you already closed.</li>
          <li><B>Affiliate referral:</B> if you arrived through an affiliate link, we store the <code>maisctrl_ref</code> code for 30 days so the referral can be credited.</li>
        </UL>
        <p>We do not currently use advertising cookies or third-party tracking cookies.</p>
      </>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>We use encrypted connections (HTTPS), encrypted passwords and database rules so that each person can only access their own data. No system is 100% immune to failures. If an incident happens that could pose a serious risk or harm to you, we will notify you and the relevant authorities as required by law. <Pending>breach notification process to be confirmed by counsel</Pending></p>
    ),
  },
  {
    id: "retention",
    title: "How long we keep it",
    body: (
      <p>We keep your data for as long as your account exists. When you ask for deletion, we erase your account data, except what the law requires us to keep longer, such as payment records for tax purposes and access logs for the period required by law. <Pending>retention periods to be confirmed by counsel</Pending></p>
    ),
  },
  {
    id: "rights",
    title: "Your rights",
    body: (
      <>
        <p>Depending on where you live, you can at any time:</p>
        <UL>
          <li>confirm whether we process your data and ask for a copy;</li>
          <li>correct wrong or outdated data;</li>
          <li>ask us to delete your account and data;</li>
          <li>disconnect banks through open banking and revoke permissions;</li>
          <li>know who we share your data with;</li>
          <li>file a complaint with your local privacy regulator.</li>
        </UL>
        <p>To do this, contact us through the <Link to="/support" className="underline underline-offset-2">support page</Link>. We reply within 15 days. <Pending>rights and response times by jurisdiction to be confirmed by counsel</Pending></p>
      </>
    ),
  },
  {
    id: "minors",
    title: "Minors",
    body: <p>MaisCtrl is for people 18 and older. If we learn that an account belongs to a minor, we will close it.</p>,
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: <p>If we change something important, we will tell you by email or in the dashboard before the change takes effect. The date at the top shows the last update.</p>,
  },
];

const Privacy = () => (
  <LegalPage
    kicker="Privacy Policy"
    title="What we do with your data"
    updated="December 16, 2026"
    summary={[
      "We use your data to run the app: dashboard, due date alerts and Ctrl AI.",
      "We do not sell your data and do not use advertising cookies.",
      "We never receive your card number. Premium payments are handled by Stripe.",
      "We only connect your bank through open banking if you authorize it, and you can disconnect at any time.",
      "You can ask for a copy of your data or for your account to be deleted at any time.",
    ]}
    sections={sections}
    other={{ to: "/terms", label: "Terms of Service" }}
  />
);

export default Privacy;
