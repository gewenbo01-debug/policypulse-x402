import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { routeRequest } from "../src/router.js";
import { analyzeHtmlCompliance, runQuickComplianceScan } from "../src/scanner.js";
import { assertSafePublicUrl } from "../src/ssrf.js";
import { buildZipBuffer, issueKitToken, matchStablecoinTransferFromReceipt, verifyKitToken } from "../src/txVerifier.js";
import { EVM_PAYMENT_CHAINS, PAY_TO_ADDRESS } from "../src/config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

async function testSsrfGuard() {
  await assert.rejects(() => assertSafePublicUrl("http://127.0.0.1/admin"), /Blocked/);
  await assert.rejects(() => assertSafePublicUrl("http://169.254.169.254/latest/meta-data/"), /Blocked/);
  await assert.rejects(() => assertSafePublicUrl("http://localhost:3000"), /Blocked/);
  const ok = await assertSafePublicUrl("https://example.com", async () => [{ address: "93.184.216.34", family: 4 }]);
  assert.equal(ok.hostname, "example.com");
}

function testHtmlComplianceAnalyzer() {
  const sampleHtml = `
    <html><head><title>Acme SaaS</title></head><body>
      <h1>Acme AI — $19/mo</h1>
      <p>14-day refund policy. Automated output notice: AI-generated results are as-is. We use cookies and analytics.</p>
      <footer>
        <a href="/privacy">Privacy Policy</a>
        <a href="/terms">Terms of Service</a>
        <a href="/refund">Refund Policy</a>
        <a href="mailto:support@acme.test">support@acme.test</a>
      </footer>
    </body></html>
  `;
  const res = analyzeHtmlCompliance(sampleHtml, "https://acme.test/");
  assert.equal(res.cues.hasPrivacyCue, true);
  assert.equal(res.cues.hasTermsCue, true);
  assert.equal(res.cues.hasRefundCue, true);
  assert.equal(res.cues.hasPricingCue, true);
  assert.equal(res.cues.hasCookieCue, true);
  assert.equal(res.cues.hasAiDisclaimer, true);
  assert.deepEqual(res.emails, ["support@acme.test"]);
}

async function testQuickScanMocked() {
  const mockHtmlMap = {
    "https://goodsaas.test/": `<html><head><title>GoodSaaS</title></head><body><p>$29/mo one-time or recurring. 14-day refund policy. Cookies & GDPR notice. AI-generated outputs are provided as-is. <a href="/privacy">Privacy</a> <a href="/terms">Terms</a> <a href="/refund">Refund</a> <a href="mailto:hi@goodsaas.test">Contact</a></p></body></html>`,
    "https://goodsaas.test/privacy": "Privacy policy GDPR data retention hi@goodsaas.test",
    "https://goodsaas.test/terms": "Terms of service limitation of liability",
    "https://goodsaas.test/refund": "14-day refund and cancellation policy",
    "https://goodsaas.test/contact": "Contact hi@goodsaas.test",
    "https://goodsaas.test/.well-known/security.txt": "Contact: mailto:security@goodsaas.test",
  };
  const mockFetch = async (url) => {
    const body = mockHtmlMap[url];
    return {
      ok: Boolean(body),
      status: body ? 200 : 404,
      url,
      headers: new Headers({ "strict-transport-security": "max-age=31536000" }),
      text: async () => body || "Not found",
    };
  };
  const report = await runQuickComplianceScan("https://goodsaas.test/", {
    fetcher: mockFetch,
    lookupFn: async () => [{ address: "93.184.216.34", family: 4 }],
  });
  assert.equal(report.score, 100);
  assert.equal(report.grade, "A");
  assert.equal(report.merchantVerdict, "STRIPE_PADDLE_READY");
}

function testZipAndStablecoinMatch() {
  const zip = buildZipBuffer();
  assert.equal(zip.slice(0, 4).toString("hex"), "504b0304");

  const token = issueKitToken({
    payer: "0x1111111111111111111111111111111111111111",
    chain: "arbitrum",
    tokenSymbol: "USDT",
    txHash: "0x" + "a".repeat(64),
    amountUsd: 19,
  });
  const verified = verifyKitToken(token);
  assert.equal(verified.valid, true);
  assert.equal(verified.payload.sku, "POLICYPULSE-KIT-V1");

  const padAddr = "0x000000000000000000000000" + PAY_TO_ADDRESS.slice(2).toLowerCase();
  const receipt = {
    status: "0x1",
    logs: [
      {
        address: EVM_PAYMENT_CHAINS.arbitrum.tokens.USDT.address,
        topics: [
          "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
          "0x0000000000000000000000001111111111111111111111111111111111111111",
          padAddr,
        ],
        data: "0x" + (19_000_000n).toString(16).padStart(64, "0"),
      },
    ],
  };
  const matched = matchStablecoinTransferFromReceipt(receipt, EVM_PAYMENT_CHAINS.arbitrum, 19);
  assert.equal(matched?.tokenSymbol, "USDT");
  assert.equal(matched?.amountUsd, 19);
}

async function testHttpAndMcpRoutes() {
  const server = http.createServer((req, res) => routeRequest(req, res));
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;

  try {
    for (const p of ["/", "/api/health", "/.well-known/x402.json", "/.well-known/mcp.json", "/openapi.json", "/llms.txt", "/sitemap.xml", "/robots.txt", "/badge.svg", "/guides/stripe-merchant-rejection-checklist"]) {
      const r = await fetch(`${base}${p}`);
      assert.equal(r.status, 200, `Expected 200 on ${p}`);
      const h = await fetch(`${base}${p}`, { method: "HEAD" });
      assert.equal(h.status, 200, `Expected HEAD 200 on ${p}`);
    }

    const r402 = await fetch(`${base}/api/deep-audit`);
    assert.equal(r402.status, 402);
    assert.ok(r402.headers.get("payment-required"));

    const mcpList = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
    }).then((r) => r.json());
    assert.equal(mcpList.result.tools.length, 3);
    assert.equal(mcpList.result.tools[0].annotations.readOnlyHint, true);
  } finally {
    server.close();
  }
}

async function testStdioCli() {
  const out = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["bin/cli.mjs", "--stdio"], { cwd: PROJECT_ROOT });
    let stdout = "";
    child.stdout.on("data", (d) => {
      stdout += d.toString();
      if (stdout.includes('"tools"')) {
        child.kill();
        resolve(stdout);
      }
    });
    child.on("error", reject);
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }) + "\n");
    setTimeout(() => {
      child.kill();
      reject(new Error("stdio CLI timeout"));
    }, 4000);
  });
  assert.ok(out.includes("scan_merchant_compliance"));
}

await testSsrfGuard();
testHtmlComplianceAnalyzer();
await testQuickScanMocked();
testZipAndStablecoinMatch();
await testHttpAndMcpRoutes();
await testStdioCli();
console.log("All PolicyPulse x402 tests passed (6/6).");
