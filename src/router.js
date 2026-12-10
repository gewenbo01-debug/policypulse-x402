/**
 * Unified HTTP router for local Node server and Vercel serverless deployment.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { COMPLIANCE_GUIDES, PRICING, SERVICE_ID, SERVICE_VERSION } from "./config.js";
import {
  buildLlmsTxt,
  buildMcpDiscovery,
  buildOpenApiSpec,
  buildRobotsTxt,
  buildSitemapXml,
  buildX402Discovery,
} from "./discovery.js";
import { handleMcpRequest } from "./mcp.js";
import { renderBadgeSvg, renderGuidePage, renderHomePage, renderReportPage } from "./pages.js";
import { analyzeHtmlCompliance, generateComplianceTemplates, runDeepComplianceAudit, runQuickComplianceScan } from "./scanner.js";
import { assertSafePublicUrl } from "./ssrf.js";
import {
  buildZipBuffer,
  getKitManifest,
  verifyKitToken,
  verifyOnChainStablecoinOrder,
} from "./txVerifier.js";
import {
  buildPaymentRequiredBody,
  encodeBase64Json,
  extractPaymentHeader,
  verifyAndSettleX402,
} from "./x402.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ICON_PATH = path.resolve(__dirname, "../public/icon.svg");
const OG_IMAGE_PATH = path.resolve(__dirname, "../public/og.png");

function getBaseUrl(req) {
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "policypulse.psyverse.fun";
  return `${proto}://${host}`;
}

function send(res, status, contentType, body, extraHeaders = {}, isHead = false) {
  res.writeHead(status, {
    "Content-Type": contentType,
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS, HEAD",
    "Access-Control-Allow-Headers": "Content-Type, PAYMENT-SIGNATURE, X-PAYMENT, Authorization",
    "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
    ...extraHeaders,
  });
  res.end(isHead ? "" : body);
}

function sendJson(res, status, data, extraHeaders = {}, isHead = false) {
  send(res, status, "application/json; charset=utf-8", JSON.stringify(data, null, 2), extraHeaders, isHead);
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

export async function routeRequest(req, res) {
  const rawMethod = (req.method || "GET").toUpperCase();
  const isHead = rawMethod === "HEAD";
  const method = isHead ? "GET" : rawMethod;

  if (rawMethod === "OPTIONS") {
    return send(res, 204, "text/plain", "");
  }

  const baseUrl = getBaseUrl(req);
  const parsedUrl = new URL(req.url || "/", baseUrl);
  const pathname = parsedUrl.pathname;
  const query = Object.fromEntries(parsedUrl.searchParams.entries());

  if (pathname === "/" && method === "GET") {
    return send(res, 200, "text/html; charset=utf-8", renderHomePage(baseUrl), {}, isHead);
  }

  if (pathname === "/icon.svg" && method === "GET") {
    const svg = fs.existsSync(ICON_PATH)
      ? fs.readFileSync(ICON_PATH, "utf8")
      : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#34d399"/></svg>';
    return send(res, 200, "image/svg+xml; charset=utf-8", svg, {}, isHead);
  }

  if (pathname === "/og.png" && method === "GET" && fs.existsSync(OG_IMAGE_PATH)) {
    return send(res, 200, "image/png", fs.readFileSync(OG_IMAGE_PATH), {}, isHead);
  }

  if (pathname.startsWith("/guides/") && method === "GET") {
    const slug = pathname.replace("/guides/", "").replace(/\/+$/, "");
    const guide = COMPLIANCE_GUIDES.find((g) => g.slug === slug);
    if (!guide) {
      return sendJson(res, 404, { error: "Guide not found" }, {}, isHead);
    }
    return send(res, 200, "text/html; charset=utf-8", renderGuidePage(guide), {}, isHead);
  }

  if (pathname === "/api/health" && method === "GET") {
    return sendJson(
      res,
      200,
      { ok: true, service: SERVICE_ID, version: SERVICE_VERSION, timestamp: new Date().toISOString() },
      {},
      isHead
    );
  }

  if ((pathname === "/.well-known/x402.json" || pathname === "/.well-known/x402") && method === "GET") {
    return sendJson(res, 200, buildX402Discovery(baseUrl), {}, isHead);
  }

  if (pathname === "/.well-known/mcp.json" && method === "GET") {
    return sendJson(res, 200, buildMcpDiscovery(baseUrl), {}, isHead);
  }

  if (pathname === "/badge.svg" && method === "GET") {
    if (!query.url) {
      return send(
        res,
        200,
        "image/svg+xml; charset=utf-8",
        renderBadgeSvg({ grade: "AUDIT", score: null, targetHost: "policypulse" }),
        { "Cache-Control": "public, max-age=300" },
        isHead
      );
    }
    try {
      const report = await runQuickComplianceScan(query.url, { includeTemplates: false });
      return send(
        res,
        200,
        "image/svg+xml; charset=utf-8",
        renderBadgeSvg({ grade: report.grade, score: report.score, targetHost: new URL(report.targetUrl).hostname }),
        { "Cache-Control": "public, max-age=300" },
        isHead
      );
    } catch {
      return send(
        res,
        200,
        "image/svg+xml; charset=utf-8",
        renderBadgeSvg({ error: true }),
        { "Cache-Control": "public, max-age=60" },
        isHead
      );
    }
  }

  if (pathname === "/report" && method === "GET") {
    if (!query.url) {
      return send(
        res,
        200,
        "text/html; charset=utf-8",
        renderReportPage({ baseUrl, targetUrl: "", report: null, error: null }),
        {},
        isHead
      );
    }
    try {
      const report = await runQuickComplianceScan(query.url);
      return send(
        res,
        200,
        "text/html; charset=utf-8",
        renderReportPage({ baseUrl, targetUrl: report.targetUrl, report, error: null }),
        {},
        isHead
      );
    } catch (err) {
      return send(
        res,
        400,
        "text/html; charset=utf-8",
        renderReportPage({ baseUrl, targetUrl: query.url, report: null, error: err.message }),
        {},
        isHead
      );
    }
  }

  if (pathname === "/openapi.json" && method === "GET") {
    return sendJson(res, 200, buildOpenApiSpec(baseUrl), {}, isHead);
  }

  if (pathname === "/llms.txt" && method === "GET") {
    return send(res, 200, "text/plain; charset=utf-8", buildLlmsTxt(baseUrl), {}, isHead);
  }

  if (pathname === "/sitemap.xml" && method === "GET") {
    return send(res, 200, "application/xml; charset=utf-8", buildSitemapXml(baseUrl), {}, isHead);
  }

  if (pathname === "/robots.txt" && method === "GET") {
    return send(res, 200, "text/plain; charset=utf-8", buildRobotsTxt(baseUrl), {}, isHead);
  }

  if (pathname === "/api/kit-manifest" && method === "GET") {
    return sendJson(res, 200, getKitManifest(), {}, isHead);
  }

  if (pathname === "/api/scan" && method === "GET") {
    const targetUrl = query.url;
    if (!targetUrl) {
      return sendJson(res, 400, { error: "Missing required query parameter: url" }, {}, isHead);
    }
    try {
      const report = await runQuickComplianceScan(targetUrl);
      return sendJson(res, 200, report, {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/analyze-html" && method === "POST") {
    try {
      const body = await readJsonBody(req);
      if (!body.html || typeof body.html !== "string") {
        return sendJson(res, 400, { error: "Missing required field: html" });
      }
      const target = body.url || "https://example.com/";
      const analysis = analyzeHtmlCompliance(body.html, target);
      return sendJson(res, 200, { analysis, generatedFixes: generateComplianceTemplates(target, analysis.title) });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === "/api/deep-audit" && (method === "GET" || rawMethod === "POST")) {
    const resourceUrl = `${baseUrl}/api/deep-audit`;
    let paymentPayload = null;
    try {
      paymentPayload = extractPaymentHeader(req.headers);
    } catch {
      return sendJson(res, 400, { error: "Malformed payment header JSON/Base64" });
    }

    if (!paymentPayload) {
      const body402 = buildPaymentRequiredBody({
        amountAtomic: PRICING.deepAuditAtomic,
        resourceUrl,
        description: "Deep Stripe/Paddle/LemonSqueezy merchant compliance audit ($0.01 Base USDC via x402)",
      });
      return sendJson(res, 402, body402, { "PAYMENT-REQUIRED": encodeBase64Json(body402) }, isHead);
    }

    const bodyParams = rawMethod === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
    const params = { ...query, ...bodyParams };

    const settled = await verifyAndSettleX402({
      paymentPayload,
      amountAtomic: PRICING.deepAuditAtomic,
      resourceUrl,
      description: "Deep Stripe/Paddle/LemonSqueezy merchant compliance audit ($0.01 Base USDC via x402)",
      preVerifyFn: async () => {
        if (!params.url) throw new Error("Missing required parameter: url");
        await assertSafePublicUrl(params.url);
      },
    });

    if (!settled.ok) {
      const extra = settled.paymentRequiredBody
        ? { "PAYMENT-REQUIRED": encodeBase64Json(settled.paymentRequiredBody) }
        : {};
      return sendJson(res, settled.status, settled.paymentRequiredBody || settled, extra, isHead);
    }

    const report = await runDeepComplianceAudit(params.url);
    const receiptB64 = encodeBase64Json(settled.settlement);
    return sendJson(
      res,
      200,
      { ...report, settlement: { payer: settled.payer, transaction: settled.transaction, network: settled.network } },
      { "PAYMENT-RESPONSE": receiptB64, "X-PAYMENT-RESPONSE": receiptB64 },
      isHead
    );
  }

  if (pathname === "/api/verify-tx" && method === "POST") {
    try {
      const body = await readJsonBody(req);
      const out = await verifyOnChainStablecoinOrder({
        chain: body.chain || "base",
        txHash: body.txHash,
        minUsd: PRICING.merchantKitUsd,
      });
      return sendJson(res, out.status, out);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === "/api/download-kit" && method === "GET") {
    const check = verifyKitToken(query.token);
    if (!check.valid) {
      return sendJson(res, 401, { error: `Invalid or missing kit token: ${check.reason}` }, {}, isHead);
    }
    const zipBuf = buildZipBuffer();
    return send(
      res,
      200,
      "application/zip",
      zipBuf,
      { "Content-Disposition": 'attachment; filename="policypulse-merchant-kit-v1.0.zip"' },
      isHead
    );
  }

  if (pathname === "/mcp" && method === "POST") {
    try {
      const body = await readJsonBody(req);
      const out = await handleMcpRequest({ body, headers: req.headers, baseUrl });
      return sendJson(res, out.status, out.body);
    } catch (err) {
      return sendJson(res, 400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } });
    }
  }

  return sendJson(res, 404, { error: "Not found", path: pathname }, {}, isHead);
}
