/**
 * Streamable HTTP & stdio MCP Server for PolicyPulse x402.
 */

import { PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import { analyzeHtmlCompliance, generateComplianceTemplates, runDeepComplianceAudit, runQuickComplianceScan } from "./scanner.js";
import { assertSafePublicUrl } from "./ssrf.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "scan_merchant_compliance",
    description:
      "Run a free live SSRF-safe Stripe/Paddle/LemonSqueezy onboarding & SaaS compliance scan on any public HTTPS URL: checks Privacy Policy, Terms of Service, explicit Refund window, support email, pricing clarity, cookie/AI disclosures, and broken legal links.",
    annotations: {
      title: "Live SaaS & Merchant Compliance Scanner",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        url: { type: "string", format: "uri", maxLength: 2048, description: "Public HTTPS SaaS or product URL to audit" },
      },
      required: ["url"],
    },
  },
  {
    name: "analyze_html_compliance",
    description:
      "Analyze raw HTML offline for Privacy, Terms, Refund, Pricing, Cookie, Contact email, and AI output disclosure signals, and generate tailored compliance Markdown snippets.",
    annotations: {
      title: "Offline HTML Merchant Compliance Analyzer",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        html: { type: "string", maxLength: 200000, description: "Raw HTML string to inspect" },
        url: { type: "string", format: "uri", maxLength: 2048, description: "Canonical origin URL (optional)" },
      },
      required: ["html"],
    },
  },
  {
    name: "deep_merchant_audit",
    description:
      "Deep Stripe/Paddle/LemonSqueezy merchant onboarding compliance audit ($0.01 Base USDC via x402): full 10-control probe, processor pass-likelihood breakdown, and prioritized remediation checklist.",
    annotations: {
      title: "Deep Merchant Compliance Audit (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        url: { type: "string", format: "uri", maxLength: 2048, description: "Public HTTPS URL to deep-audit" },
      },
      required: ["url"],
    },
  },
];

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function jsonRpcError(id, code, message, data = undefined) {
  const error = { code, message };
  if (data !== undefined) error.data = data;
  return { jsonrpc: "2.0", id: id ?? null, error };
}

export async function handleMcpRequest({ body, headers = {}, baseUrl }) {
  if (!body || typeof body !== "object") {
    return { status: 400, body: jsonRpcError(null, -32600, "Invalid JSON-RPC request") };
  }

  const { id, method, params = {} } = body;

  if (method === "initialize") {
    return {
      status: 200,
      body: jsonRpcResult(id, {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
      }),
    };
  }

  if (method === "notifications/initialized" || method === "ping") {
    return { status: 200, body: jsonRpcResult(id, {}) };
  }

  if (method === "tools/list") {
    return { status: 200, body: jsonRpcResult(id, { tools: TOOL_LIST }) };
  }

  if (method === "tools/call") {
    const toolName = params.name;
    const args = params.arguments || {};

    if (toolName === "scan_merchant_compliance") {
      try {
        const report = await runQuickComplianceScan(args.url);
        return {
          status: 200,
          body: jsonRpcResult(id, {
            content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
            structuredContent: report,
          }),
        };
      } catch (err) {
        return {
          status: 200,
          body: jsonRpcResult(id, {
            isError: true,
            content: [{ type: "text", text: err.message }],
          }),
        };
      }
    }

    if (toolName === "analyze_html_compliance") {
      if (!args.html || typeof args.html !== "string") {
        return {
          status: 200,
          body: jsonRpcResult(id, {
            isError: true,
            content: [{ type: "text", text: "Missing required argument: html" }],
          }),
        };
      }
      const target = args.url || "https://example.com/";
      const analysis = analyzeHtmlCompliance(args.html, target);
      const generatedFixes = generateComplianceTemplates(target, analysis.title);
      const out = { analysis, generatedFixes };
      return {
        status: 200,
        body: jsonRpcResult(id, {
          content: [{ type: "text", text: JSON.stringify(out, null, 2) }],
          structuredContent: out,
        }),
      };
    }

    if (toolName === "deep_merchant_audit") {
      const resourceUrl = `${baseUrl}/api/deep-audit`;
      const paymentPayload = extractPaymentHeader(headers, params._meta);
      if (!paymentPayload) {
        const reqBody = buildPaymentRequiredBody({
          amountAtomic: PRICING.deepAuditAtomic,
          resourceUrl,
          description: "Deep Stripe/Paddle/LemonSqueezy merchant compliance audit via x402 Base USDC",
        });
        return {
          status: 402,
          body: jsonRpcError(id, 402, "x402 Payment Required ($0.01 USDC on Base)", reqBody),
        };
      }

      const settled = await verifyAndSettleX402({
        paymentPayload,
        amountAtomic: PRICING.deepAuditAtomic,
        resourceUrl,
        description: "Deep Stripe/Paddle/LemonSqueezy merchant compliance audit via x402 Base USDC",
        preVerifyFn: async () => {
          if (!args.url) throw new Error("Missing required argument: url");
          await assertSafePublicUrl(args.url);
        },
      });
      if (!settled.ok) {
        return {
          status: settled.status,
          body: jsonRpcError(id, settled.status, settled.error, settled.paymentRequiredBody || settled),
        };
      }

      const report = await runDeepComplianceAudit(args.url);
      return {
        status: 200,
        body: jsonRpcResult(id, {
          content: [{ type: "text", text: JSON.stringify({ ...report, settlement: settled }, null, 2) }],
          structuredContent: { ...report, settlement: settled },
        }),
      };
    }

    return { status: 404, body: jsonRpcError(id, -32601, `Unknown tool: ${toolName}`) };
  }

  return { status: 404, body: jsonRpcError(id, -32601, `Method not found: ${method}`) };
}
