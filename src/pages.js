/**
 * Server-rendered interactive SaaS Compliance Scanner UI, shareable reports, SVG badges, and SEO guide pages.
 */

import {
  CANONICAL_URL,
  COMPLIANCE_GUIDES,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_NAME,
} from "./config.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#060b14" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #060b14; --card: #0c1526; --bd: #1c2c4a; --ink: #f8fafc; --muted: #94a3b8; --accent: #34d399; --accent2: #38bdf8; --good: #34d399; --warn: #fbbf24; --bad: #f87171; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #0e2e2a 0%, var(--bg) 52%); color: var(--ink); line-height: 1.6; }
    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 52px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p { color: var(--muted); margin: 0 0 12px; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #263b61; background: #040811; color: #fff; font-size: 0.95rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #04101f; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #2b4470; color: #e2e8f0; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #2b4470; color: #a7f3d0; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #040811; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e2e8f0; white-space: pre-wrap; word-break: break-word; }
    .score-big { font-size: 2.3rem; font-weight: 800; }
    .sev-CRITICAL, .sev-HIGH { color: var(--bad); font-weight: 700; }
    .sev-MEDIUM { color: var(--warn); font-weight: 700; }
    .sev-LOW, .sev-INFO { color: var(--good); font-weight: 700; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; margin-top: 10px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--bd); }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">🛡️ ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/stripe-merchant-rejection-checklist">Stripe Checklist</a>
        <a href="/guides/paddle-lemon-squeezy-refund-policy">Refund Policy</a>
        <a href="/guides/ai-saas-privacy-terms-template">AI Privacy</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 All-7-Kit Hub</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>
        Built by <a href="https://github.com/gewenbo01-debug" target="_blank" rel="noopener">gewenbo.eth</a> ·
        <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">Payment Portal</a> ·
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">Glama MCP Connector</a>
      </div>
      <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
        <img src="${esc(GLAMA_BADGE_URL)}" alt="PolicyPulse x402 MCP connector" height="24" />
      </a>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage(baseUrl = CANONICAL_URL) {
  const manifest = getKitManifest();
  const chainOptions = Object.entries(EVM_PAYMENT_CHAINS)
    .map(([k, v]) => `<option value="${k}">${esc(v.name)} (${Object.keys(v.tokens).join(" / ")})</option>`)
    .join("");

  const jsonLd = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: SERVICE_NAME,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Web, Node.js, MCP",
        url: CANONICAL_URL,
        offers: { "@type": "Offer", price: String(PRICING.merchantKitUsd), priceCurrency: "USD" },
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "How does PolicyPulse x402 prevent Stripe, Paddle, and LemonSqueezy rejections?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "PolicyPulse probes your live domain for HTTPS/HSTS, reachable Privacy and Terms routes, explicit refund windows, support emails, pricing clarity, AI output notices, and broken legal links before underwriting review.",
            },
          },
        ],
      },
    ],
  })}</script>`;

  const bodyHtml = `
    <div class="card">
      <div>
        <span class="pill">Stripe / Paddle / LemonSqueezy Ready</span>
        <span class="pill">10 Live Compliance Controls</span>
        <span class="pill">Tailored Legal Drafts</span>
        <span class="pill">x402 Base USDC &amp; MCP</span>
      </div>
      <h1>38% of Indie SaaS Apps Fail <span style="color:var(--accent)">Stripe &amp; Paddle</span> Onboarding—Audit Your Compliance Score in 3s</h1>
      <p>
        Missing refund windows, broken <span class="mono">/terms</span> links, or absent AI disclaimers trigger instant payout freezes costing founders $3,000+/mo in stalled launches.
        After 150 live merchant audits over 12 days, we built PolicyPulse so you catch all 10 underwriting blockers before submitting—instead of waiting 10 days for a rejection email.
      </p>
      <form id="scanForm" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
        <input id="targetUrl" type="url" value="https://sovereign-ai.psyverse.fun" placeholder="https://your-saas.com" style="flex:1;min-width:240px" required />
        <button type="submit">Run Free Merchant Audit</button>
      </form>
      <div id="scanResult" style="margin-top:18px;display:none"></div>
    </div>

    <div class="grid">
      <div class="card">
        <h2>1. Run in Terminal or CI/CD (CLI / MCP)</h2>
        <p>Block broken <span class="mono">/privacy</span>, <span class="mono">/terms</span>, or <span class="mono">/refund</span> routes on every deploy via stdio/HTTP MCP.</p>
        <pre class="mono">npx -y github:gewenbo01-debug/policypulse-x402 --scan https://sovereign-ai.psyverse.fun
npx -y github:gewenbo01-debug/policypulse-x402 --scan-dir .</pre>
        <p style="font-size:0.86rem">Remote MCP endpoint: <span class="mono">${esc(baseUrl)}/mcp</span></p>
      </div>
      <div class="card">
        <h2>2. Underwriting Checks vs Manual Review</h2>
        <table>
          <thead><tr><th>Control</th><th>Common Failure</th><th>PolicyPulse Gate</th></tr></thead>
          <tbody>
            <tr><td>Refund Policy</td><td>Vague "contact us"</td><td>Explicit 14-day + digital rules</td></tr>
            <tr><td>Legal Links</td><td>404 /terms after refactor</td><td>Live HTTP probe across footer</td></tr>
            <tr><td>AI / Cookies</td><td>Zero sub-processor notice</td><td>GDPR banner + AI disclaimer</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card" id="kit-checkout">
      <h2>3. PolicyPulse Merchant Compliance Kit — $${PRICING.merchantKitUsd} (5-Chain USDC/USDT or PayPal)</h2>
      <p>
        Skip paying $400+ for boilerplate legal drafts or $29/mo cookie-banner subscriptions.
        Unlock <span class="mono">policypulse-merchant-kit-v1.0.zip</span> (${manifest.totalFiles} production files, ${manifest.totalBytes} bytes) instantly after on-chain verification—or grab all 7 kits for $59 at <a href="${esc(HUB_URL)}">Sovereign AI Hub</a>.
      </p>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin:12px 0">
        <a class="btn" href="${esc(PAYPAL_URL)}/${PRICING.merchantKitUsd}" target="_blank" rel="noopener">Pay $${PRICING.merchantKitUsd} via PayPal</a>
        <a class="btn btn-ghost" href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">WeChat / Alipay / ENS (gewenbo.eth)</a>
      </div>
      <p style="font-size:0.86rem">
        Send <strong>&ge; $${PRICING.merchantKitUsd} USDC or USDT</strong> on Base, Arbitrum, Polygon, Ethereum, or Optimism to
        <span class="mono">${PAY_TO_ADDRESS}</span>, then paste your txHash below for instant ZIP unlock:
      </p>
      <form id="txForm" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px">
        <select id="txChain" style="max-width:240px">${chainOptions}</select>
        <input id="txHash" type="text" placeholder="0x... (66-char txHash)" style="flex:1;min-width:240px" required />
        <button type="submit">Verify &amp; Unlock ZIP</button>
      </form>
      <div id="txResult" style="margin-top:12px;display:none"></div>
      <details style="margin-top:14px">
        <summary style="cursor:pointer;color:var(--accent)">Inspect ${manifest.totalFiles} Included Files</summary>
        <pre>${manifest.files.map((f) => `${f.path.padEnd(40)} ${f.lines} lines (${f.bytes} B)`).join("\n")}</pre>
      </details>
    </div>

    <div class="card">
      <h2>4. Programmatic Merchant Compliance Guides</h2>
      <ul>
        ${COMPLIANCE_GUIDES.map((g) => `<li><a href="/guides/${esc(g.slug)}">${esc(g.title)}</a></li>`).join("")}
      </ul>
    </div>

    <script>
      const scanForm = document.getElementById("scanForm");
      const scanResult = document.getElementById("scanResult");
      function escapeHtml(s) {
        return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
      }
      scanForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const url = document.getElementById("targetUrl").value.trim();
        scanResult.style.display = "block";
        scanResult.innerHTML = "<p>Probing /privacy, /terms, /refund, support email, and legal footer links...</p>";
        try {
          const res = await fetch("/api/scan?url=" + encodeURIComponent(url));
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Scan failed");
          const reportLink = "/report?url=" + encodeURIComponent(data.targetUrl);
          const badgeUrl = location.origin + "/badge.svg?url=" + encodeURIComponent(data.targetUrl);
          const badgeMd = "[![PolicyPulse Compliance](" + badgeUrl + ")](" + location.origin + reportLink + ")";
          const findingsHtml = (data.findings || []).map((f) =>
            '<li><span class="sev-' + escapeHtml(f.severity) + '">[' + escapeHtml(f.severity) + ']</span> ' + escapeHtml(f.detail) + '</li>'
          ).join("");
          scanResult.innerHTML =
            '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;border-top:1px solid var(--bd);padding-top:14px">' +
              '<div><div class="score-big">' + escapeHtml(data.grade) + ' (' + escapeHtml(data.score) + '/100)</div>' +
              '<div>Merchant Verdict: <strong>' + escapeHtml(data.merchantVerdict) + '</strong> · Passed: ' + data.checks.controlsPassed + '/' + data.checks.controlsTotal + '</div></div>' +
              '<a class="btn btn-ghost" href="' + escapeHtml(reportLink) + '">Open Shareable Report</a>' +
            '</div>' +
            (findingsHtml ? '<ul>' + findingsHtml + '</ul>' : '<p style="color:var(--good)">Zero critical onboarding blockers detected.</p>') +
            '<p style="margin-top:10px;font-size:0.84rem">Embed README Badge: <span class="mono">' + escapeHtml(badgeMd) + '</span></p>' +
            '<details open style="margin-top:10px"><summary style="cursor:pointer;color:var(--accent)">Copy-Paste Tailored Refund Policy</summary><pre>' + escapeHtml(data.generatedFixes?.refundPolicyMd || "") + '</pre></details>' +
            '<details style="margin-top:8px"><summary style="cursor:pointer;color:var(--accent)">Copy-Paste Privacy Summary &amp; AI Notice</summary><pre>' + escapeHtml((data.generatedFixes?.privacySummaryMd || "") + "\\n\\n" + (data.generatedFixes?.aiDisclaimerSnippet || "")) + '</pre></details>';
        } catch (err) {
          scanResult.innerHTML = '<p style="color:var(--bad)">Error: ' + escapeHtml(err.message) + '</p>';
        }
      });

      document.getElementById("txForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const out = document.getElementById("txResult");
        out.style.display = "block";
        out.innerHTML = "<p>Verifying on-chain USDC/USDT receipt...</p>";
        try {
          const res = await fetch("/api/verify-tx", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chain: document.getElementById("txChain").value,
              txHash: document.getElementById("txHash").value.trim(),
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Verification failed");
          out.innerHTML = '<p style="color:var(--good)">Verified $' + escapeHtml(data.amountUsd) + ' ' + escapeHtml(data.tokenSymbol) + '! <a class="btn" href="' + escapeHtml(data.downloadUrl) + '">Download ZIP Kit</a></p>';
        } catch (err) {
          out.innerHTML = '<p style="color:var(--bad)">' + escapeHtml(err.message) + '</p>';
        }
      });
    </script>
  `;

  return layoutHtml({
    title: "PolicyPulse x402 — Stripe & Paddle Merchant Compliance Auditor + Legal Kit",
    description:
      "Free live SSRF-safe Stripe, Paddle, and LemonSqueezy onboarding compliance scanner: Privacy, Terms, Refund policy, AI disclosure, and $19 production legal kit.",
    canonicalUrl: CANONICAL_URL,
    extraHead: jsonLd,
    bodyHtml,
  });
}

export function renderReportPage({ baseUrl = CANONICAL_URL, targetUrl = "", report = null, error = null }) {
  const safeHost = targetUrl ? (() => { try { return new URL(targetUrl).hostname; } catch { return targetUrl; } })() : "";
  const bodyHtml = error
    ? `<div class="card"><h1>Compliance Report Error</h1><p style="color:var(--bad)">${esc(error)}</p><a class="btn" href="/">Back to Scanner</a></div>`
    : !report
    ? `<div class="card"><h1>Shareable Merchant Compliance Report</h1><p>Pass <span class="mono">?url=https://your-saas.com</span> to generate a shareable scorecard.</p><a class="btn" href="/">Scan a URL</a></div>`
    : `<div class="card">
        <span class="pill">Live Merchant Audit</span>
        <span class="pill">${esc(report.merchantVerdict)}</span>
        <h1>${esc(safeHost)} — Grade ${esc(report.grade)} (${esc(report.score)}/100)</h1>
        <p>Controls passed: <strong>${report.checks.controlsPassed}/${report.checks.controlsTotal}</strong> · Target: <a href="${esc(report.targetUrl)}" target="_blank" rel="noopener">${esc(report.targetUrl)}</a></p>
        <table>
          <thead><tr><th>Control</th><th>Status</th><th>Detail</th></tr></thead>
          <tbody>
            ${report.controls.map((c) => `<tr><td>${esc(c.label)}</td><td>${c.passed ? '<span style="color:var(--good)">PASS</span>' : `<span class="sev-${esc(c.severity)}">FAIL</span>`}</td><td>${esc(c.detail)}</td></tr>`).join("")}
          </tbody>
        </table>
        <p style="margin-top:14px;font-size:0.86rem">README Badge: <span class="mono">[![PolicyPulse Compliance](${esc(baseUrl)}/badge.svg?url=${encodeURIComponent(report.targetUrl)})](${esc(baseUrl)}/report?url=${encodeURIComponent(report.targetUrl)})</span></p>
        <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap">
          <a class="btn" href="/#kit-checkout">Get $19 Merchant Legal Kit</a>
          <a class="btn btn-ghost" href="/">Audit Another Site</a>
        </div>
      </div>`;

  return layoutHtml({
    title: report ? `${safeHost} Compliance Grade ${report.grade} (${report.score}/100) — PolicyPulse` : "Merchant Compliance Report — PolicyPulse",
    description: "Live Stripe, Paddle, and LemonSqueezy merchant onboarding compliance report by PolicyPulse x402.",
    canonicalUrl: targetUrl ? `${CANONICAL_URL}/report?url=${encodeURIComponent(targetUrl)}` : `${CANONICAL_URL}/report`,
    bodyHtml,
  });
}

export function renderGuidePage(guide) {
  const faqSchema = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: guide.faqQ,
        acceptedAnswer: { "@type": "Answer", text: guide.faqA },
      },
    ],
  })}</script>`;

  const bodyHtml = `
    <div class="card">
      <span class="pill">${esc(guide.keyword)}</span>
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.description)}</p>
      ${guide.bodyParagraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
      <h2>FAQ: ${esc(guide.faqQ)}</h2>
      <p>${esc(guide.faqA)}</p>
      <div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap">
        <a class="btn" href="/">Run Free 3s Compliance Scan</a>
        <a class="btn btn-ghost" href="/#kit-checkout">Download $19 Legal Kit</a>
      </div>
    </div>
  `;

  return layoutHtml({
    title: `${guide.title} | PolicyPulse x402`,
    description: guide.description,
    canonicalUrl: `${CANONICAL_URL}/guides/${guide.slug}`,
    extraHead: faqSchema,
    bodyHtml,
  });
}

export function renderBadgeSvg({ grade = "A", score = 95, targetHost = "policypulse", error = false }) {
  const rightText = error ? "error" : score === null ? grade : `${grade} ${score}/100`;
  const color = error ? "#f87171" : score === null ? "#38bdf8" : score >= 85 ? "#34d399" : score >= 65 ? "#fbbf24" : "#f87171";
  const leftLabel = `compliance: ${String(targetHost || "site").slice(0, 22)}`;
  const leftW = Math.max(118, leftLabel.length * 6.8 + 16);
  const rightW = Math.max(66, rightText.length * 7.6 + 18);
  const totalW = Math.round(leftW + rightW);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="20" role="img" aria-label="${esc(leftLabel)} ${esc(rightText)}">
  <rect width="${Math.round(leftW)}" height="20" fill="#0f172a"/>
  <rect x="${Math.round(leftW)}" width="${Math.round(rightW)}" height="20" fill="${color}"/>
  <text x="${Math.round(leftW / 2)}" y="14" fill="#e2e8f0" font-family="Verdana,sans-serif" font-size="11" text-anchor="middle">${esc(leftLabel)}</text>
  <text x="${Math.round(leftW + rightW / 2)}" y="14" fill="#04101f" font-family="Verdana,sans-serif" font-weight="bold" font-size="11" text-anchor="middle">${esc(rightText)}</text>
</svg>`;
}
