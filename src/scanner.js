/**
 * SSRF-safe Merchant Onboarding & SaaS Compliance Scanner (live URL, offline HTML, and local repo dir).
 */

import fs from "node:fs";
import path from "node:path";
import { assertSafePublicUrl } from "./ssrf.js";

const UA = "PolicyPulse-x402/1.0 (+https://policypulse.psyverse.fun)";

function stripTags(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTitle(html) {
  const m = String(html || "").match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? stripTags(m[1]).slice(0, 140) : "";
}

function extractLegalLinks(html, baseUrl) {
  const links = [];
  const seen = new Set();
  const re = /<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(String(html || ""))) !== null) {
    const href = m[1].trim();
    const label = stripTags(m[2]).toLowerCase();
    if (!href || href.startsWith("javascript:")) continue;
    if (href.startsWith("mailto:")) {
      links.push({ kind: "mailto", href, label });
      continue;
    }
    const hay = `${href.toLowerCase()} ${label}`;
    if (!/(privacy|terms|tos|refund|cancel|pricing|contact|cookie|legal|security|policy)/.test(hay)) continue;
    try {
      const resolved = new URL(href, baseUrl);
      if (resolved.origin !== new URL(baseUrl).origin) continue;
      if (!seen.has(resolved.href)) {
        seen.add(resolved.href);
        links.push({ kind: "page", href: resolved.href, pathname: resolved.pathname.toLowerCase(), label });
      }
    } catch {
      // ignore malformed links
    }
  }
  return links;
}

async function fetchSafePage(url, fetcher = fetch, timeoutMs = 6500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetcher(url, {
      method: "GET",
      redirect: "follow",
      signal: ctrl.signal,
      headers: { "User-Agent": UA, Accept: "text/html,text/plain,application/json,*/*" },
    });
    const text = await res.text();
    return { ok: res.ok, status: res.status, finalUrl: res.url || url, headers: res.headers, text: text.slice(0, 220000) };
  } catch (err) {
    return { ok: false, status: 0, finalUrl: url, headers: new Headers(), text: "", error: err.message };
  } finally {
    clearTimeout(timer);
  }
}

export function generateComplianceTemplates(targetUrl, brandHint = "") {
  const host = new URL(targetUrl).hostname.replace(/^www\./, "");
  const brand = brandHint || host;
  const email = `support@${host}`;
  return {
    refundPolicyMd: `# Refund & Cancellation Policy — ${brand}\n\n- **Subscriptions:** Cancel anytime before renewal; full refund within **14 days** of initial purchase by emailing ${email}.\n- **Instant Digital Downloads / API Credits:** Defective files or duplicate charges are refunded 100% within 3 business days.\n- **Support:** ${email}`,
    privacySummaryMd: `# Privacy & Sub-Processor Summary — ${brand}\n\nWe collect only account email, billing transaction references, and diagnostic uptime logs. Payment processing is handled externally without storing raw card numbers or private keys. Request data export or deletion anytime via ${email}.`,
    aiDisclaimerSnippet: `<p><strong>Automated Output Notice:</strong> ${brand} provides automated analysis for decision support only and does not constitute legal, tax, or financial advice. Verify outputs before production deployment.</p>`,
  };
}

export function analyzeHtmlCompliance(html, rawUrl = "https://example.com/") {
  const text = stripTags(html);
  const title = extractTitle(html);
  const links = extractLegalLinks(html, rawUrl);
  const mailtos = links.filter((l) => l.kind === "mailto").map((l) => l.href);
  const emailMatches = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
  const emails = [...new Set([...mailtos.map((m) => m.replace(/^mailto:/i, "")), ...emailMatches])];

  const hasPrivacyCue = links.some((l) => /privacy/.test(`${l.pathname} ${l.label}`)) || /\bprivacy policy\b/i.test(text);
  const hasTermsCue = links.some((l) => /(terms|tos)/.test(`${l.pathname} ${l.label}`)) || /\bterms of (service|use)\b/i.test(text);
  const hasRefundCue =
    links.some((l) => /(refund|cancel)/.test(`${l.pathname} ${l.label}`)) ||
    /\b(refund|money[- ]back|cancellation|non-refundable|14[- ]day|30[- ]day)\b/i.test(text);
  const hasPricingCue = /(\$|€|£|USD|USDC|USDT)\s*\d+|\d+\s*(USD|USDC|\/mo|per month|one-time)/i.test(text);
  const hasCookieCue = /\b(cookie|cookies|analytics|gdpr|ccpa|localstorage|opt-out)\b/i.test(text);
  const hasAiDisclaimer = /\b(ai[- ]generated|automated output|not legal advice|decision support|as[- ]is|no warranty|probabilistic)\b/i.test(text);
  const hasContactCue = emails.length > 0 || links.some((l) => /contact|support/.test(`${l.pathname} ${l.label}`));

  return {
    title,
    wordCount: text ? text.split(/\s+/).length : 0,
    emails,
    discoveredLegalLinks: links.filter((l) => l.kind === "page"),
    cues: {
      hasPrivacyCue,
      hasTermsCue,
      hasRefundCue,
      hasPricingCue,
      hasCookieCue,
      hasAiDisclaimer,
      hasContactCue,
    },
  };
}

function gradeFromScore(score) {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 65) return "C";
  if (score >= 50) return "D";
  return "F";
}

function verdictFromScore(score) {
  if (score >= 85) return "STRIPE_PADDLE_READY";
  if (score >= 60) return "REVIEW_RISK_MEDIUM";
  return "HIGH_REJECTION_RISK";
}

export async function runQuickComplianceScan(rawUrl, options = {}) {
  const { includeTemplates = true, fetcher = fetch, lookupFn } = options;
  const parsed = await assertSafePublicUrl(rawUrl, lookupFn);
  const origin = parsed.origin;

  const home = await fetchSafePage(parsed.href, fetcher, 7500);
  if (!home.ok && home.status === 0) {
    throw new Error(`Target unreachable: ${home.error || "network error"}`);
  }

  const analysis = analyzeHtmlCompliance(home.text, home.finalUrl || parsed.href);
  const hstsHeader = home.headers?.get?.("strict-transport-security") || "";
  const isHttps = (home.finalUrl || parsed.href).startsWith("https://");

  // Probe up to 6 discovered legal pages + standard fallback paths in parallel
  const candidateUrls = new Map();
  for (const l of analysis.discoveredLegalLinks.slice(0, 6)) {
    candidateUrls.set(l.href, l);
  }
  const probePaths = [
    { path: "/privacy", tag: "privacy" },
    { path: "/terms", tag: "terms" },
    { path: "/refund", tag: "refund" },
    { path: "/contact", tag: "contact" },
    { path: "/.well-known/security.txt", tag: "security" },
  ];
  for (const p of probePaths) {
    const full = `${origin}${p.path}`;
    if (!candidateUrls.has(full)) {
      candidateUrls.set(full, { href: full, pathname: p.path, label: p.tag, fallback: true });
    }
  }

  const probeEntries = [...candidateUrls.values()];
  const probed = await Promise.all(
    probeEntries.map(async (entry) => {
      const res = await fetchSafePage(entry.href, fetcher, 4500);
      return { ...entry, status: res.status, ok: res.ok, snippetText: stripTags(res.text).slice(0, 4000) };
    })
  );

  const reachable = probed.filter((p) => p.ok);
  const brokenDiscovered = probed.filter((p) => !p.fallback && !p.ok && p.status !== 0);
  const combinedText = [stripTags(home.text), ...reachable.map((r) => r.snippetText)].join(" ");

  const hasPrivacyPage = reachable.some((p) => /privacy/.test(`${p.pathname} ${p.label}`)) || analysis.cues.hasPrivacyCue;
  const hasTermsPage = reachable.some((p) => /(terms|tos)/.test(`${p.pathname} ${p.label}`)) || analysis.cues.hasTermsCue;
  const hasRefundTerms =
    reachable.some((p) => /(refund|cancel)/.test(`${p.pathname} ${p.label}`)) ||
    /\b(refund|money[- ]back|cancellation|14[- ]day|30[- ]day|non-refundable)\b/i.test(combinedText);
  const hasContactChannel =
    analysis.emails.length > 0 ||
    reachable.some((p) => /contact/.test(`${p.pathname} ${p.label}`)) ||
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(combinedText);
  const hasPricingClarity = /(\$|€|£|USD|USDC|USDT)\s*\d+|\d+\s*(USD|USDC|\/mo|per month|one-time)/i.test(combinedText);
  const hasCookieDisclosure = /\b(cookie|cookies|analytics|gdpr|ccpa|opt-out)\b/i.test(combinedText);
  const hasAiOrLiabilityNotice = /\b(ai[- ]generated|automated|not legal advice|as[- ]is|limitation of liability|no warranty)\b/i.test(combinedText);
  const hasSecurityTxt = reachable.some((p) => p.pathname.includes("security.txt")) || /security@/.test(combinedText);

  const controls = [
    { id: "https_and_hsts", label: "HTTPS + HSTS Enforcement", passed: isHttps && Boolean(hstsHeader), weight: 10, severity: "HIGH", detail: isHttps ? (hstsHeader ? "HTTPS and HSTS active." : "HTTPS active, but Strict-Transport-Security header missing.") : "Site is not using HTTPS." },
    { id: "privacy_policy", label: "Reachable Privacy Policy", passed: hasPrivacyPage, weight: 15, severity: "CRITICAL", detail: hasPrivacyPage ? "Privacy policy route or disclosure detected." : "No reachable /privacy route or Privacy Policy link found." },
    { id: "terms_of_service", label: "Reachable Terms of Service", passed: hasTermsPage, weight: 15, severity: "CRITICAL", detail: hasTermsPage ? "Terms of Service route or disclosure detected." : "No reachable /terms route or Terms of Service link found." },
    { id: "refund_cancellation", label: "Explicit Refund & Cancellation Terms", passed: hasRefundTerms, weight: 15, severity: "CRITICAL", detail: hasRefundTerms ? "Explicit refund/cancellation terms found." : "Missing explicit refund window or cancellation terms (top Paddle/LemonSqueezy rejection cause)." },
    { id: "business_contact", label: "Verifiable Support Email / Contact", passed: hasContactChannel, weight: 10, severity: "HIGH", detail: hasContactChannel ? `Support contact found (${analysis.emails[0] || "/contact"}).` : "No support email (mailto:) or /contact page detected." },
    { id: "pricing_clarity", label: "Transparent Pricing & Billing Units", passed: hasPricingClarity, weight: 10, severity: "MEDIUM", detail: hasPricingClarity ? "Explicit pricing/currency signals detected." : "No clear price/currency units detected in SSR HTML." },
    { id: "cookie_disclosure", label: "Cookie / Analytics Disclosure", passed: hasCookieDisclosure, weight: 8, severity: "MEDIUM", detail: hasCookieDisclosure ? "Cookie/analytics or GDPR/CCPA disclosure detected." : "Missing cookie/analytics privacy disclosure." },
    { id: "ai_liability_notice", label: "AI Output & Liability Disclaimer", passed: hasAiOrLiabilityNotice, weight: 7, severity: "MEDIUM", detail: hasAiOrLiabilityNotice ? "Automated output / AS-IS liability notice detected." : "Missing AI output or AS-IS liability disclaimer." },
    { id: "no_broken_legal_links", label: "Zero Broken Legal Footer Links", passed: brokenDiscovered.length === 0, weight: 5, severity: "HIGH", detail: brokenDiscovered.length === 0 ? "All discovered legal links resolve cleanly." : `Broken legal links returning error status: ${brokenDiscovered.map((b) => `${b.pathname}(${b.status})`).join(", ")}` },
    { id: "security_contact", label: "security.txt / Security Contact", passed: hasSecurityTxt, weight: 5, severity: "LOW", detail: hasSecurityTxt ? "security.txt or security contact detected." : "Missing /.well-known/security.txt." },
  ];

  const score = controls.reduce((acc, c) => acc + (c.passed ? c.weight : 0), 0);
  const findings = controls.filter((c) => !c.passed).map(({ id, label, severity, detail }) => ({ id, label, severity, detail }));

  const out = {
    mode: "merchant_compliance_scan",
    targetUrl: home.finalUrl || parsed.href,
    httpStatus: home.status,
    title: analysis.title,
    score,
    grade: gradeFromScore(score),
    merchantVerdict: verdictFromScore(score),
    checks: {
      controlsPassed: controls.filter((c) => c.passed).length,
      controlsTotal: controls.length,
      emailsFound: analysis.emails,
      brokenLegalLinks: brokenDiscovered.map((b) => ({ url: b.href, status: b.status })),
      ssrWords: analysis.wordCount,
    },
    controls,
    findings,
  };

  if (includeTemplates) {
    out.generatedFixes = generateComplianceTemplates(out.targetUrl, analysis.title.split("|")[0].trim());
  }
  return out;
}

export async function runDeepComplianceAudit(rawUrl, options = {}) {
  const baseReport = await runQuickComplianceScan(rawUrl, { ...options, includeTemplates: true });
  const score = baseReport.score;
  const estimatePass = (penalty) => `${Math.max(15, Math.min(98, score - penalty))}%`;

  return {
    ...baseReport,
    mode: "deep_merchant_compliance_audit",
    processorApprovalReadiness: {
      stripe: { readiness: score >= 80 ? "PASS_LIKELY" : "REVIEW_HOLD_RISK", estimatedPass: estimatePass(0) },
      paddle: { readiness: score >= 85 && baseReport.controls.find((c) => c.id === "refund_cancellation")?.passed ? "PASS_LIKELY" : "UNDERWRITING_HOLD_RISK", estimatedPass: estimatePass(5) },
      lemonsqueezy: { readiness: score >= 85 ? "PASS_LIKELY" : "REVIEW_RISK", estimatedPass: estimatePass(4) },
    },
    remediationPriority: baseReport.findings.map((f, idx) => ({
      priority: idx + 1,
      control: f.id,
      severity: f.severity,
      action: f.detail,
    })),
  };
}

export function scanLocalComplianceDirectory(dirPath = ".") {
  const abs = path.resolve(dirPath);
  const files = [];
  function walk(cur, depth = 0) {
    if (depth > 3 || !fs.existsSync(cur)) return;
    for (const ent of fs.readdirSync(cur, { withFileTypes: true })) {
      if (ent.name === "node_modules" || ent.name === ".git" || ent.name === ".next") continue;
      const full = path.join(cur, ent.name);
      if (ent.isDirectory()) walk(full, depth + 1);
      else if (/\.(html|md|tsx|jsx|js|mjs|ts|txt)$/i.test(ent.name)) files.push(full);
    }
  }
  walk(abs);
  const joined = files.slice(0, 60).map((f) => fs.readFileSync(f, "utf8")).join("\n");
  const lowerNames = files.map((f) => f.toLowerCase()).join("\n");
  const hasPrivacy = /privacy/i.test(lowerNames) || /privacy policy/i.test(joined);
  const hasTerms = /(terms|tos)/i.test(lowerNames) || /terms of service/i.test(joined);
  const hasRefund = /refund/i.test(lowerNames) || /refund policy|14[- ]day/i.test(joined);
  const hasContact = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(joined);

  return {
    mode: "local_compliance_dir_scan",
    directory: abs,
    scannedFiles: files.length,
    checks: { hasPrivacy, hasTerms, hasRefund, hasContact },
    passedAll: hasPrivacy && hasTerms && hasRefund && hasContact,
  };
}
