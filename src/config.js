/**
 * Core configuration for PolicyPulse x402.
 */

export const SERVICE_ID = "policypulse-x402";
export const SERVICE_NAME = "PolicyPulse x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://policypulse.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/policypulse-x402";
export const GLAMA_CONNECTOR_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/policypulse-x402";
export const GLAMA_BADGE_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/policypulse-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888";

export const LICENSE_SIGNING_SECRET =
  process.env.POLICYPULSE_LICENSE_SECRET || "policypulse-x402-merchant-compliance-secret-2026";

export const PRICING = {
  deepAuditAtomic: "10000", // $0.01 USDC on Base
  merchantKitUsd: 19,
  merchantKitAtomic: 19_000_000,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    rpcUrl: "https://mainnet.base.org",
    tokens: {
      USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
    },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    rpcUrl: "https://mainnet.optimism.io",
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
};

export const COMPLIANCE_GUIDES = [
  {
    slug: "stripe-merchant-rejection-checklist",
    title: "Stripe & Paddle Merchant Rejection Checklist for Indie SaaS",
    description:
      "Prevent Stripe, Paddle, and LemonSqueezy onboarding rejections before launch: verify live refund windows, pricing clarity, support emails, and legal footer routes in 3s.",
    keyword: "stripe merchant rejection checklist",
    faqQ: "Why do Paddle and LemonSqueezy reject new SaaS apps during verification?",
    faqA: "Most rejections happen because /terms or /refund returns 404, pricing hides recurring billing intervals, or the site lacks an explicit refund window and verifiable support email.",
    bodyParagraphs: [
      "Merchant-of-Record reviewers inspect your live production domain—not your Figma prototype. If your footer links to a placeholder /terms route or omits your refund window, automated and human underwriting flags the account as high-chargeback risk.",
      "Use PolicyPulse x402 to probe HTTPS/HSTS, reachable Privacy/Terms/Refund pages, explicit billing intervals, support contacts, and broken legal links before submitting your payout review.",
    ],
  },
  {
    slug: "paddle-lemon-squeezy-refund-policy",
    title: "Paddle & LemonSqueezy Refund Policy Template for Digital Products",
    description:
      "Copy-paste 14-day and instant-digital-download refund clauses designed to pass Paddle, LemonSqueezy, and Stripe merchant underwriting.",
    keyword: "paddle refund policy template",
    faqQ: "Can digital downloads have a strict no-refund policy on Paddle or LemonSqueezy?",
    faqA: "Even when digital goods are non-refundable after download, Merchant-of-Record policies require clear EU/UK consumer disclosure, defective-file remedies, and a dedicated refund support email.",
    bodyParagraphs: [
      "Ambiguous wording like 'contact us for refunds' triggers repeated underwriting hold loops. Reviewers look for explicit timeframes (e.g., 14 days for unused subscriptions, defect/duplicate-charge exceptions for instant ZIP/API downloads) and a clear cancellation path.",
      "PolicyPulse checks whether your live domain exposes concrete refund-window terms and generates a customized Markdown refund policy block ready to drop into /refund.",
    ],
  },
  {
    slug: "ai-saas-privacy-terms-template",
    title: "AI SaaS Privacy Policy & Automated Output Disclaimer Guide",
    description:
      "Essential privacy, sub-processor, and non-guarantee AI output clauses for LLM wrappers, MCP servers, and autonomous AI agents.",
    keyword: "ai saas privacy policy template",
    faqQ: "Why do AI SaaS tools need an explicit Automated Output Disclaimer?",
    faqA: "Payment processors and enterprise buyers require clear language stating that AI-generated outputs are probabilistic, require human review, and do not constitute legal, financial, or medical advice.",
    bodyParagraphs: [
      "Modern AI apps send prompts to third-party inference providers and render probabilistic outputs. Without sub-processor disclosure and an AI output non-reliance clause, both GDPR audits and Stripe compliance reviews raise red flags.",
      "The PolicyPulse Merchant Kit ships modular Markdown templates covering GDPR/CCPA rights, LLM sub-processor transparency, and AI output disclaimers.",
    ],
  },
  {
    slug: "gdpr-cookie-disclosure-indie-saas",
    title: "Zero-Dependency GDPR Cookie Banner & Analytics Disclosure",
    description:
      "Add a lightweight, 2KB GDPR/CCPA cookie consent & analytics disclosure banner without bloating your Core Web Vitals or paying $29/mo CMP fees.",
    keyword: "lightweight gdpr cookie banner",
    faqQ: "Do cookie-free analytics still need a privacy disclosure?",
    faqA: "Yes. Even when you avoid invasive ad trackers, publishing an explicit analytics and essential-storage disclosure builds trust with EU visitors and merchant underwriters.",
    bodyParagraphs: [
      "Heavy third-party Consent Management Platforms inject 200KB+ of blocking scripts and charge monthly per domain. Indie founders only need an accessible consent/preference bar that persists local choices cleanly.",
      "PolicyPulse scans your site for cookie/tracking disclosures and includes a drop-in vanilla JS GDPR consent banner inside the $19 Merchant Kit.",
    ],
  },
  {
    slug: "merchant-compliance-for-ai-agents",
    title: "Pre-Deploy Compliance Gate for x402 APIs & Autonomous SaaS",
    description:
      "Run a zero-dependency CI/CD compliance gate before every Vercel or GitHub Pages deploy so /privacy, /terms, /refund, and security.txt never 404.",
    keyword: "saas compliance ci check",
    faqQ: "How can solo builders prevent broken legal links after refactors?",
    faqA: "Add a pre-deploy script in CI that verifies local legal routes, support mailto links, and refund keywords exist before deploying to production.",
    bodyParagraphs: [
      "One renamed Next.js route can silently turn /terms or /privacy into a 404 right when a Stripe periodic account review runs. Automating compliance assertions in CI eliminates silent payout freezes.",
      "Use npx policypulse-x402 --scan-dir . locally or integrate the included 06-compliance-gate-ci.mjs script into GitHub Actions.",
    ],
  },
];
