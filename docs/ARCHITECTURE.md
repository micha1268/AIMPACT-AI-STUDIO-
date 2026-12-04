# Architecture

## Request flow
Web workspace -> authenticated backend -> mission orchestrator -> provider router -> provider adapter -> normalized result -> persistent task log.

## Provider routing
- Register provider, models, capabilities, health state, and server-side secret reference.
- Select by task capability, availability, latency, and configured budget.
- Fallback only for retryable rate limits, timeouts, and temporary outages.
- Do not blindly retry authentication failures, invalid requests, or policy refusals.
- Respect Retry-After; use exponential backoff with jitter.
- Persist task state and idempotency keys to prevent duplicate side effects.

## Security
- Never put API keys in HTML, browser JavaScript, local storage, or Git.
- Store credentials only in backend secret storage.
- Apply authentication, authorization, rate limits, and spending ceilings.
- Redact secrets and sensitive payloads from logs.
- Require explicit approval before enabling paid providers.

## Usage ledger
Record provider, model, input/output tokens where available, request count, latency, status, estimated cost, and fallback reason. Distinguish provider-reported usage from estimates.

## Truthful status
A provider is CONNECTED only after secure credential setup and a successful server-side health check. A provider shown in the UI is merely planned until verified.