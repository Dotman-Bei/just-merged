# Box ($1,500 cash)

Fetched 2026-12-26. Sources: catalog https://fly.io/sprites/ecosystem/ (Box entry) · judges thread https://x.com/flydotio/status/2135801102008205576 · Box docs https://developer.box.com/llms.txt · forum https://community.fly.io/t/29168

## What they reward
Stated condition: the agent uses the Box connector. No further criteria published (gap). Fly describes the connector's job as reading, downloading and uploading files.

## Is there a native connector? Yes
Runsheet question 1 is resolved: **Box is a built-in OAuth connector.** The one-hour token problem does not apply to it.

- Setup: Fly dashboard, Sprites, Connectors, Add connector, Continue with Box, approve, then grant Sprites access.
- Fly refreshes the token when the connection is used. The Box refresh token lasts **60 days** and is single use, so normal use through Jan 7 is safe. After idle expiry, reconnect with the same account; grants are kept.

**If a Custom API connector were used instead:** a Box developer token expires after **60 minutes** and cannot be refreshed by code (https://developer.box.com/guides/authentication/tokens/developer-tokens). Client-credentials tokens also last 60 minutes, with no refresh token (https://developer.box.com/guides/authentication/client-credentials). Fly documents no refresh for Custom API connectors. So **no, not unattended**; it would need an outside job replacing the token at least hourly. Use the native connector.

## What the connector allows
| Action | Status |
|---|---|
| List folders, read metadata, download files | yes; 64 MiB per response, use `Range` above that |
| Create folders | yes |
| Upload new file or new version | yes; 50 MiB including multipart overhead, no chunked upload |
| Read version history, `GET 2.0/files/{id}/versions` | yes since late November; Box may gate it to paid plans |
| Delete, change sharing, administer the account | **not forwarded** |
| Move or rename | the Hacksgiving winner reports these are blocked too |
| Search, Box AI (`/2.0/ai/ask`, extract), metadata, webhooks, comments | **not listed as supported. Untested (gap): check from a real Sprite before designing on them** |

## Paths
Base: `http://sprite.internal/v1/gateway/box/<connection_id>/`
```
GET  2.0/folders/0/items           list the root folder
GET  2.0/files/{id}/content        download
POST 2.0/folders                   create a folder
POST upload/files/content          upload a new file (multipart)
POST upload/files/{id}/content     upload a new version
```
**Gotcha, confirmed by a user on the forum:** uploads go to `upload/files/content`. The usual `2.0/files/content` returns `403`. In the multipart body, `attributes` must come before `file`.

## The main security fact
The grant is **read and write over the whole Box account** (`root_readwrite`), even for downloads, and cannot be limited to one folder. Therefore:
- Use a **dedicated Box account** with demo data only.
- Do not put the Box grant on the Sprite that serves strangers. Airlock (Grand Prize, Hacksgiving) and Auntie Acrylic (a current rival) both split this across two Sprites.
- Add an endpoint allowlist through the API.

## Account
Free developer account: https://account.box.com/signup/developer. Another Hacksgiving entry reports running Box live on free Box plans (https://github.com/OoJae/break-glass). **Gap:** Box's pricing page refused automated access (403), so free storage and API quotas are unverified.
