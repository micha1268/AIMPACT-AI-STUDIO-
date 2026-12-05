/**
 * AIMPACT public health endpoint.
 * Reports configuration presence only; never returns credentials.
 */
const PROVIDERS = [
  ["openrouter", "OPENROUTER_API_KEY"],
  ["litellm", "LITELLM_API_KEY"],
  ["gemini", "GEMINI_API_KEY"],
  ["anthropic", "ANTHROPIC_API_KEY"],
  ["deepseek", "DEEPSEEK_API_KEY"]
];

export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "METHOD_NOT_ALLOWED" });
  }

  const providers = Object.fromEntries(
    PROVIDERS.map(([id, envName]) => [id, {
      configured: Boolean(process.env[envName]),
      status: process.env[envName] ? "CONFIGURED_NOT_HEALTH_CHECKED" : "NOT_CONFIGURED"
    }])
  );

  if (providers.litellm.configured) {
    providers.litellm.baseUrlConfigured = Boolean(process.env.LITELLM_BASE_URL);
    providers.litellm.modelConfigured = Boolean(process.env.LITELLM_MODEL);
  }
  if (providers.openrouter.configured) {
    providers.openrouter.modelConfigured = Boolean(process.env.OPENROUTER_MODEL);
  }

  const supabaseConfigured = Boolean(
    process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY
  );

  return res.status(200).json({
    app: "AIMPACT AI STUDIO",
    version: "0.1.0",
    api: "online",
    backend: {
      supabase: {
        configured: supabaseConfigured,
        status: supabaseConfigured ? "CONFIGURED_NOT_CONNECTION_TESTED" : "NOT_CONFIGURED"
      }
    },
    router: "NOT_CONFIGURED",
    providers,
    note: "Configuration presence is not a live provider health check. Credentials are never returned."
  });
}
