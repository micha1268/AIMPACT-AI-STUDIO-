# AIMPACT AI STUDIO

Independent AI workspace for business productivity, agent orchestration, and reliable project execution.

## Status
- Repository foundation initialized.
- Server-only OpenRouter and LiteLLM adapters are implemented; they are not considered connected until credentials and model configuration are added server-side and a live request succeeds.
- No secrets belong in browser code or committed files.
- Free-tier-first development. No paid service without explicit approval.

## Provider configuration (Vercel server environment only)
- OpenRouter: `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`.
- LiteLLM Proxy: `LITELLM_BASE_URL`, `LITELLM_API_KEY`, `LITELLM_MODEL`.
- Set values as encrypted Vercel environment variables for Production/Preview/Development as appropriate. Never paste credentials into GitHub, frontend code, issue reports, or chat.
- LiteLLM's base URL must be the proxy's OpenAI-compatible API base (usually ending in `/v1`); the adapter appends `/chat/completions`.
- Provider health currently reports configuration presence only, not a successful provider request.

## Current modules
- Responsive workspace dashboard
- Provider-agnostic router with bounded retry/fallback
- Server-side OpenAI-compatible adapters for OpenRouter and LiteLLM
- Unit tests and GitHub Actions checks
- Supabase schema and RLS baseline

## Planned next modules
- Authenticated mission execution API
- Supabase-backed mission queue and event writes
- Real provider health checks, usage accounting, token budgets, and circuit breakers
- Agent orchestration and business workflow integrations

See `docs/ARCHITECTURE.md`, `docs/ROADMAP.md`, and `supabase/README.md`.
