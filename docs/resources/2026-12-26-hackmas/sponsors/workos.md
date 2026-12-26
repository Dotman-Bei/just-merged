# WorkOS (M5Stack StopWatch), light

Fetched 2026-12-26. Sources: judges thread https://x.com/flydotio/status/2135801102008205576 · https://workos.com/docs/llms.txt · https://workos.com/auth.md · https://workos.com/pricing.md

## Qualifying risk
The thread says partner prizes need the partner's connector, but **the public connector catalog has no WorkOS entry**. Whether a Custom API connector or plain AuthKit use counts is **unknown (gap)**. Do not let this prize shape the product. Ask Fly if it matters.

## Technical fit
- The REST API at `https://api.workos.com` uses `Authorization: Bearer <key>` with a static key, so it fits a Custom API connector: `base_api_url` `https://api.workos.com`, `auth_method` `header`.
- **AuthKit** covers email and password, social login, passkeys, MFA, magic auth and SSO. The first 1 million monthly active users are free, and staging environments are free.
- `npx workos@latest install` provisions an environment and adds AuthKit without an account; `npx workos@latest env claim` attaches it to the user's account later. Creating one is an account-creation step, so it needs the user's go.
- **Pipes** stores and refreshes users' third-party OAuth tokens (https://workos.com/docs/pipes). It overlaps with Sprites connectors.
- **Agent Auth** gives agents scoped, revocable identities. Agent Blueprints are in early access; AuthKit for MCP is generally available (https://workos.com/docs/agent-auth).

## Natural role if used
Owner sign-in: visitors get the public demo, and only the owner reaches the private side. A Sprite's private URL already gives organization admins a sign-in wall for free, so WorkOS must add something beyond that, such as several household or team members.
