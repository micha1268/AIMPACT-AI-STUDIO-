/**
 * AIMPACT public health endpoint.
 * Reports configuration presence only; never returns credentials.
 */
const PROVIDERS = [
  ["openrouter", "OPENROUTER_API_KEY"],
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

  return res.status(200).json({
    app: "AIMPACT AI STUDIO",
    version: "0.1.0",
    api: "online",
    router: "NOT_CONFIGURED",
    providers,
    note: "Configured means a server-side key exists; it does not prove provider availability."
  });
}
