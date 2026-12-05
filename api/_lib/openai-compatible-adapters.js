/**
 * Server-only OpenAI-compatible provider adapters.
 * Never import this module from browser/client bundles.
 * Secrets are read exclusively from server environment variables.
 */
import { ProviderError } from "../../src/core/provider-router.js";

const DEFAULT_TIMEOUT_MS = 45000;

function endpoint(baseUrl) {
  const clean = String(baseUrl || "").replace(/\/+$/, "");
  if (!clean) throw new ProviderError("Provider base URL is not configured.", { code: "NOT_CONFIGURED" });
  return clean.endsWith("/chat/completions") ? clean : `${clean}/chat/completions`;
}

function classifyStatus(status) {
  if (status === 401 || status === 403) return { code: "AUTH_FAILED", retryable: false };
  if (status === 429) return { code: "RATE_LIMITED", retryable: true };
  if (status === 408 || status === 504) return { code: "TIMEOUT", retryable: true };
  if (status >= 500) return { code: "TEMPORARY_UNAVAILABLE", retryable: true };
  return { code: "PROVIDER_REJECTED", retryable: false };
}

export function createOpenAICompatibleAdapter({
  id,
  apiKey,
  baseUrl,
  model,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  extraHeaders = {}
}) {
  if (!apiKey) throw new ProviderError(`${id} API key is not configured.`, { code: "NOT_CONFIGURED" });
  if (!model) throw new ProviderError(`${id} model is not configured.`, { code: "MODEL_NOT_CONFIGURED" });
  if (typeof fetchImpl !== "function") throw new TypeError("A fetch implementation is required.");

  return {
    id,
    model,
    enabled: true,
    healthy: true,
    capabilities: ["text"],
    priority: 10,
    async invoke(task) {
      const messages = Array.isArray(task.messages)
        ? task.messages
        : [{ role: "user", content: String(task.prompt ?? task.task ?? "") }];
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetchImpl(endpoint(baseUrl), {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            ...extraHeaders
          },
          body: JSON.stringify({ model, messages, temperature: task.temperature }),
          signal: controller.signal
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          const classification = classifyStatus(response.status);
          throw new ProviderError(payload?.error?.message || `${id} request failed (HTTP ${response.status}).`, {
            ...classification,
            status: response.status
          });
        }
        const answer = payload?.choices?.[0]?.message?.content;
        if (typeof answer !== "string") {
          throw new ProviderError(`${id} returned an unexpected response shape.`, { code: "INVALID_RESPONSE" });
        }
        return {
          text: answer,
          usage: payload.usage ?? null,
          providerRequestId: response.headers?.get?.("x-request-id") ?? null
        };
      } catch (error) {
        if (error instanceof ProviderError) throw error;
        if (error?.name === "AbortError") {
          throw new ProviderError(`${id} request timed out.`, { code: "TIMEOUT", retryable: true });
        }
        throw new ProviderError(`${id} network request failed.`, { code: "TEMPORARY_UNAVAILABLE", retryable: true });
      } finally {
        clearTimeout(timer);
      }
    }
  };
}

export function createOpenRouterAdapter(env = process.env, options = {}) {
  return createOpenAICompatibleAdapter({
    id: "openrouter",
    apiKey: env.OPENROUTER_API_KEY,
    baseUrl: "https://openrouter.ai/api/v1",
    model: env.OPENROUTER_MODEL,
    extraHeaders: {
      "HTTP-Referer": env.OPENROUTER_SITE_URL || "https://aimpact-ai-studio.vercel.app",
      "X-Title": "AIMPACT AI STUDIO"
    },
    ...options
  });
}

export function createLiteLLMAdapter(env = process.env, options = {}) {
  return createOpenAICompatibleAdapter({
    id: "litellm",
    apiKey: env.LITELLM_API_KEY,
    baseUrl: env.LITELLM_BASE_URL,
    model: env.LITELLM_MODEL,
    ...options
  });
}
