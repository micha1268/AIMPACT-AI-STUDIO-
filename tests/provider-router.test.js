import test from "node:test";
import assert from "node:assert/strict";
import { ProviderError, rankProviders, routeTask } from "../src/core/provider-router.js";

const ok = (id, extra = {}) => ({
  id, enabled: true, healthy: true, capabilities: ["text"], priority: 1,
  estimatedCost: 0, latencyMs: 100, invoke: async () => id, ...extra
});

test("filters disabled, unhealthy and unsupported providers", () => {
  const providers = [
    ok("good"),
    ok("off", { enabled: false }),
    ok("down", { healthy: false }),
    ok("image-only", { capabilities: ["image"] })
  ];
  assert.deepEqual(rankProviders(providers, { capability: "text" }).map(p => p.id), ["good"]);
});

test("uses the next provider after a retryable rate limit", async () => {
  const providers = [
    ok("first", { invoke: async () => { throw new ProviderError("limit", { code: "RATE_LIMITED" }); } }),
    ok("second", { priority: 2, invoke: async () => "success" })
  ];
  const routed = await routeTask({ task: { capability: "text" }, providers, maxAttempts: 2 });
  assert.equal(routed.provider, "second");
  assert.equal(routed.fallbackUsed, true);
  assert.equal(routed.result, "success");
});

test("does not fallback after a non-retryable authentication error", async () => {
  let secondCalled = false;
  const providers = [
    ok("first", { invoke: async () => { throw new ProviderError("bad key", { code: "AUTH_FAILED" }); } }),
    ok("second", { priority: 2, invoke: async () => { secondCalled = true; return "wrong"; } })
  ];
  await assert.rejects(routeTask({ task: { capability: "text" }, providers, maxAttempts: 2 }), /bad key/);
  assert.equal(secondCalled, false);
});

test("does not select providers beyond the estimated budget", async () => {
  const providers = [ok("paid", { estimatedCost: 0.02 })];
  await assert.rejects(
    routeTask({ task: { capability: "text" }, providers, budgetRemaining: 0.01 }),
    error => error.code === "BUDGET_OR_PROVIDER_FAILURE"
  );
});

test("returns a clear error when no provider is healthy", async () => {
  await assert.rejects(
    routeTask({ task: { capability: "text" }, providers: [ok("offline", { healthy: false })] }),
    error => error.code === "NO_PROVIDER"
  );
});
