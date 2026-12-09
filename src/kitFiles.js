/**
 * Production Merchant-Approval & SaaS Compliance Kit files ($19 ZIP).
 */

export function buildMerchantKitFiles() {
  return [
    {
      name: "01-privacy-policy-gdpr-ccpa.md",
      content: `# Privacy Policy (GDPR / CCPA / SaaS Ready)

**Effective Date:** {{EFFECTIVE_DATE}}  
**Operator:** {{COMPANY_NAME}} (\`{{DOMAIN}}\`)  
**Contact:** {{SUPPORT_EMAIL}}

## 1. Data We Collect
- **Account & Billing Metadata:** Email address, wallet address or payment transaction reference (processed via {{PAYMENT_PROCESSOR}}). We never store raw credit card numbers or private keys.
- **Usage & Diagnostic Logs:** Request timestamps, HTTP status codes, and aggregate analytics strictly required for reliability and abuse prevention.

## 2. Sub-Processors & AI Inference
When you submit prompts or URLs for analysis, data may be processed by infrastructure providers (hosting, RPC nodes, and configured LLM inference endpoints) strictly to fulfill your request.

## 3. Data Retention & Your Rights (GDPR / CCPA)
You may request access, correction, or deletion of personal data at any time by emailing **{{SUPPORT_EMAIL}}**. We respond to verified requests within 30 days.
`,
    },
    {
      name: "02-terms-of-service-saas.md",
      content: `# Terms of Service

**Effective Date:** {{EFFECTIVE_DATE}}  
**Service:** {{PRODUCT_NAME}} (\`{{DOMAIN}}\`)  
**Support:** {{SUPPORT_EMAIL}}

## 1. Acceptance & Acceptable Use
By accessing {{PRODUCT_NAME}}, you agree not to use the service for unauthorized vulnerability scanning, denial-of-service attacks, spam generation, or unlawful surveillance.

## 2. Billing, Subscriptions & Cancellation
Paid plans and one-time digital kits are billed clearly in USD or USDC/USDT prior to delivery. Recurring subscriptions may be canceled anytime before the next billing date with zero hidden cancellation fees.

## 3. Limitation of Liability
The service is provided "AS IS" without warranty of uninterrupted uptime. Maximum aggregate liability is capped at the fees paid by you during the preceding 3 months.
`,
    },
    {
      name: "03-refund-cancellation-policy.md",
      content: `# Refund & Cancellation Policy (Stripe / Paddle / LemonSqueezy Ready)

**Product:** {{PRODUCT_NAME}} (\`{{DOMAIN}}\`)  
**Refund Contact:** {{SUPPORT_EMAIL}}

## 1. Subscriptions (Monthly / Annual SaaS)
- **14-Day Fair Refund Window:** Request a full refund within **14 calendar days** of your initial charge by emailing {{SUPPORT_EMAIL}} with your order ID or txHash.
- **Instant Cancellation:** Cancel anytime from your billing portal or via email; access continues through the end of the paid period.

## 2. Instant Digital Downloads & Per-Call API Credits
- Because source kits (\`.zip\`) and settled on-chain API calls are delivered immediately, completed downloads are generally non-refundable unless the package is defective, materially misdescribed, or billed twice in error.
- Duplicate or failed-delivery transactions are refunded **100%** within 3 business days.
`,
    },
    {
      name: "04-ai-output-disclosure-dpa.md",
      content: `# AI & Automated Output Disclosure + Sub-Processor Summary

1. **Probabilistic Outputs:** Automated audits, compliance checklists, and generated code snippets are decision-support tools and do not constitute formal legal, tax, or security certification.
2. **Human Review Required:** Customers must review generated policies and configuration changes before deploying to production.
3. **Zero Training Default:** Submitted target URLs and audit payloads are not sold to data brokers or used to train third-party advertising profiles.
`,
    },
    {
      name: "05-cookie-consent-banner.html",
      content: `<!-- Zero-Dependency GDPR Cookie & Analytics Disclosure Banner (< 2KB) -->
<div id="pp-cookie-banner" role="dialog" aria-label="Cookie preferences" style="display:none;position:fixed;bottom:16px;right:16px;max-width:380px;background:#0c1526;color:#f8fafc;border:1px solid #263b61;border-radius:12px;padding:16px;font-family:system-ui,sans-serif;font-size:13px;z-index:9999;box-shadow:0 12px 30px rgba(0,0,0,.45)">
  <p style="margin:0 0 10px;line-height:1.45;color:#cbd5e1">
    We use strictly necessary storage and privacy-safe aggregate analytics to keep this service reliable. See our <a href="/privacy" style="color:#34d399">Privacy Policy</a>.
  </p>
  <div style="display:flex;gap:8px;justify-content:flex-end">
    <button id="pp-cookie-essential" style="background:transparent;color:#cbd5e1;border:1px solid #334155;border-radius:8px;padding:6px 12px;cursor:pointer">Essential Only</button>
    <button id="pp-cookie-accept" style="background:#34d399;color:#04101f;font-weight:700;border:none;border-radius:8px;padding:6px 12px;cursor:pointer">Accept</button>
  </div>
</div>
<script>
(function(){
  var k="pp_consent_v1", b=document.getElementById("pp-cookie-banner");
  if(!b || localStorage.getItem(k)) return;
  b.style.display="block";
  function save(v){ localStorage.setItem(k, JSON.stringify({choice:v,ts:Date.now()})); b.remove(); }
  document.getElementById("pp-cookie-essential").onclick=function(){save("essential");};
  document.getElementById("pp-cookie-accept").onclick=function(){save("all");};
})();
</script>
`,
    },
    {
      name: "06-compliance-gate-ci.mjs",
      content: `#!/usr/bin/env node
/**
 * Pre-Deploy SaaS Compliance Gate — exits 1 if required merchant-approval disclosures are missing.
 * Usage: node 06-compliance-gate-ci.mjs https://your-saas.com
 */
const target = process.argv[2];
if (!target) {
  console.error("Usage: node 06-compliance-gate-ci.mjs <https://your-saas.com>");
  process.exit(2);
}

const checks = [
  { path: "/", mustMatch: /(privacy|terms|refund|@)/i, label: "Homepage legal & contact links" },
  { path: "/privacy", mustMatch: /(privacy|data|email|contact)/i, label: "Privacy policy" },
  { path: "/terms", mustMatch: /(terms|service|liability)/i, label: "Terms of service" },
  { path: "/refund", mustMatch: /(refund|cancel|days)/i, label: "Refund & cancellation policy" },
];

let failed = 0;
for (const c of checks) {
  const url = new URL(c.path, target).toString();
  try {
    const res = await fetch(url, { redirect: "follow" });
    const text = await res.text();
    const ok = res.ok && c.mustMatch.test(text);
    console.log(\`\${ok ? "PASS" : "FAIL"} [\${res.status}] \${c.label} (\${url})\`);
    if (!ok) failed++;
  } catch (err) {
    console.log(\`FAIL [ERR] \${c.label} (\${url}): \${err.message}\`);
    failed++;
  }
}
process.exit(failed > 0 ? 1 : 0);
`,
    },
  ];
}
