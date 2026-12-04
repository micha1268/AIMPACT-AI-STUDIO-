# AIMPACT Supabase

This project is intentionally separate from Mind Effects.

## Project
- Supabase project ref: xicqrshwvovdzjqwwmrv
- Region: eu-west-1
- URL: https://xicqrshwvovdzjqwwmrv.supabase.co

## Security rules
- RLS is enabled on every table in the exposed public schema.
- User-owned records are scoped by auth.uid().
- Provider API credentials must be stored only in server-side secret storage (Vercel encrypted environment variables or Edge Function secrets), never in browser code or database preference rows.
- The publishable key is suitable for client initialization; it does not bypass RLS.
- Never expose Supabase service_role or secret keys to the browser.

## Schema
The initial migration creates profiles, missions, provider_preferences, mission_events, and usage_events. A follow-up migration fixes deletion behavior and adds covering indexes.

Apply future migrations through Supabase migration tooling and run security/performance advisors after schema changes.
