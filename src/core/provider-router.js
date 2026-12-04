/**
 * Provider-agnostic routing core.
 * Adapters are injected by the trusted backend; browser code must never hold API keys.
 */
export class ProviderError extends Error {
  constructor(message, { code = "PROVIDER_ERROR", retryable = false, status = null } = {}) {
    super(message);
    this.name = "ProviderError";
    this.code = code;
    this.retryable = retryable;
    this.status = status;
  }
}

const RETRYABLE_CODES = new Set(["RATE_LIMITED", "TIMEOUT", "TEMPORARY_UNAVAILABLE"]);

export function isRetryable(error) {
  if (error instanceof ProviderError) {
    return error.retryable || RETRYABLE_CODES.has(error.code);
  }
  return false;
}

export function rankProviders(providers, task) {
  return providers
    .filter((provider) =>
      provider.enabled === true &&
      provider.healthy === true &&
      typeof provider.invoke === "function" &&
      (!task.capability || provider.capabilities?.includes(task.capability)) &&
      (!task.allowedProviders || task.allowedProviders.includes(provider.id))
    )
    .sort((a, b) => {
      const aCost = Number.isFinite(a.estimatedCost) ? a.estimatedCost : Number.MAX_SAFE_INTEGER;
      const bCost = Number.isFinite(b.estimatedCost) ? b.estimatedCost : Number.MAX_SAFE_INTEGER;
      const aLatency = Number.isFinite(a.latencyMs) ? a.latencyMs : Number.MAX_SAFE_INTEGER;
      const bLatency = Number.isFinite(b.latencyMs) ? b.latencyMs : Number.MAX_SAFE_INTEGER;
      if (task.priority === "low_cost" && aCost !== bCost) return aCost - bCost;
      if (task.priority === "low_latency" && aLatency !== bLatency) return aLatency - bLatency;
      return a.priority - b.priority;
    });
}

/**
 * Executes a task with safe provider fallback.
 * maxAttempts is bounded; only retryable provider failures trigger fallback.
 * budgetRemaining is a caller-provided estimate guard, not a billing guarantee.
 */
export async function routeTask({
  task,
  providers,
  maxAttempts = 2,
  budgetRemaining = 0,
  onAttempt = () => {}
}) {
  if (!task || typeof task !== "object") throw new TypeError("A task object is required.");
  if (!Array.isArray(providers)) throw new TypeError("providers must be an array.");
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1) throw new TypeError("maxAttempts must be a positive integer.");

  const candidates = rankProviders(providers, task).slice(0, maxAttempts);
  if (candidates.length === 0) {
    throw new ProviderError("No eligible healthy provider is configured.", { code: "NO_PROVIDER" });
  }

  const failures = [];
  for (const provider of candidates) {
    const estimate = Number.isFinite(provider.estimatedCost) ? provider.estimatedCost : 0;
    if (estimate > budgetRemaining) {
      failures.push({ provider: provider.id, code: "BUDGET_GUARD" });
      continue;
    }
    onAttempt({ provider: provider.id, model: provider.model ?? null });
    try {
      const result = await provider.invoke(task);
      return {
        provider: provider.id,
        model: provider.model ?? null,
        result,
        attempts: failures.length + 1,
        fallbackUsed: failures.length > 0
      };
    } catch (error) {
      failures.push({ provider: provider.id, code: error?.code ?? "UNKNOWN" });
      if (!isRetryable(error)) throw error;
    }
  }

  throw new ProviderError("All eligible provider attempts failed or exceeded the budget guard.", {
    code: failures.some((failure) => failure.code === "BUDGET_GUARD") ? "BUDGET_OR_PROVIDER_FAILURE" : "ALL_PROVIDERS_FAILED",
    retryable: false
  });
}
