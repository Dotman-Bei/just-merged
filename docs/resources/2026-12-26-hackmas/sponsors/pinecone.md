# Pinecone (Apple AirPods Pro 3)

Fetched 2026-12-26. Sources: catalog https://fly.io/sprites/ecosystem/ (Pinecone entry) · https://docs.pinecone.io/llms.txt · forum https://community.fly.io/t/29170

## What they reward
Stated condition: the agent uses the Pinecone connector. No further criteria published (gap). Fly's post mentions new extensions; what those are is not explained there (gap).

## The connector
- Built in, uses your Pinecone API key. The key must be able to list and describe indexes and run the operations you need.
- Supports index listing and creation, vector operations, document operations, and hosted inference (embedding and rerank).
- **Index deletion is refused**, on purpose. Delete test indexes in the Pinecone console. Deleting individual vectors by id works (forum user report).
- Fly resolves the index host for you, so paths go through the index name:
```
Base: http://sprite.internal/v1/gateway/pinecone/<connection_id>/
GET  indexes
POST indexes
POST indexes/<name>/query
POST indexes/<name>/vectors/upsert
POST rerank
# slug from an entrant's README; confirm: sprite-env connectors find pinecone
```
- **Version header:** send `X-Pinecone-Api-Version: 2026-10` to create an index with a schema, describe document indexes, or read and write documents. Without it, requests use `2025-10`.
- The official SDKs were not confirmed to work through this path layout (gap). Plain `fetch` is the safe default.

## Current API model
The **Documents API** (https://docs.pinecone.io/guides/get-started/documents-api) replaces the older vector and record APIs for new indexes. A schema field can declare `embed`, so Pinecone embeds text on write and on query, and `full_text_search` for BM25. No separate embedding service is needed. Writes are indexed asynchronously; Pinecone's sample waits 10 seconds before searching.

## Free Starter plan
| Limit | Value |
|---|---|
| Projects / indexes per project | 1 / 5 |
| Region | AWS `us-east-1` only (also Virginia, like Sprites 2) |
| Storage | 2 GB |
| Namespaces per index | 100 |
| Read units / write units a month | 1,000,000 / 2,000,000 |
| Embedding tokens a month, per model | 5,000,000 (10,000,000 until 2026-12-31) |
| Rerank requests a month | 500 (`bge-reranker-v2-m3`, `pinecone-rerank-v0`) |

Sources: https://docs.pinecone.io/reference/api/database-limits/rate-limits and `/object-limits`

## Where it earned its place before
Airlock: remembers the user's corrections and cites them next time. ONE, 1.0 FM: catches the same story told twice. Both use it for a specific job, not as a generic chat memory.
