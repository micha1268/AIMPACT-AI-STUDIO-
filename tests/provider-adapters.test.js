import test from "node:test";
import assert from "node:assert/strict";
import { createOpenAICompatibleAdapter, createOpenRouterAdapter, createLiteLLMAdapter } from "../api/_lib/openai-compatible-adapters.js";
import { ProviderError } from "../src/core/provider-router.js";

function fakeResponse({ status = 200, payload = {} } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => "test-request-id" },
    async json() { return payload; }
  };
}

test("OpenRouter adapter sends server key and configured model to OpenRouter endpoint", async () => {
  let request;
  const adapter = createOpenRouterAdapter({
    OPENROUTER_API_KEY: "test-secret",
    OPENROUTER_MODEL: "openai/gpt-test"
  }, {
    fetchImpl: async (url, init) => {
      request = { url, init };
      return fakeResponse({ payload: { choices: [{ message: { content: "hello" } }], usage: { total_tokens: 2 } } });
    }
  });
  const result = await adapter.invoke({ prompt: "test" });
  assert.equal(request.url, "https://openrouter.ai/api/v1/chat/completions");
  assert.equal(request.init.headers.Authorization, "Bearer test-secret");
  assert.equal(JSON.parse(request.init.body).model, "openai/gpt-test");
  assert.equal(result.text, "hello");
  assert.equal(result.providerRequestId, "test-request-id");
});

test("LiteLLM adapter uses the configured proxy URL and model", async () => {
  let request;
  const adapter = createLiteLLMAdapter({
    LITELLM_API_KEY: "proxy-secret",
    LITELLM_BASE_URL: "https://llm.example.test/v1",
    LITELLM_MODEL: "team/default"
  }, {
    fetchImpl: async (url, init) => {
      request = { url, init };
      return fakeResponse({ payload: { choices: [{ message: { content: "proxy answer" } }] } });
    }
  });
  const result = await adapter.invoke({ messages: [{ role: "user", content: "hi" }] });
  assert.equal(request.url, "https://llm.example.test/v1/chat/completions");
  assert.equal(JSON.parse(request.init.body).model, "team/default");
  assert.equal(result.text, "proxy answer");
});

test("missing credentials fail closed before any network request", () => {
  assert.throws(() => createOpenRouterAdapter({ OPENROUTER_MODEL: "model" }), error => error.code === "NOT_CONFIGURED");
  assert.throws(() => createLiteLLMAdapter({ LITELLM_API_KEY: "key" }), error => error.code === "MODEL_NOT_CONFIGURED");
});

test("429 responses are classified as retryable rate limits", async () => {
  const adapter = createOpenAICompatibleAdapter({
    id: "test", apiKey: "key", baseUrl: "https://llm.example.test/v1", model: "model",
    fetchImpl: async () => fakeResponse({ status: 429, payload: { error: { message: "slow down" } } })
  });
  await assert.rejects(adapter.invoke({ prompt: "test" }), error =>
    error instanceof ProviderError && error.code === "RATE_LIMITED" && error.retryable === true
  );
});
