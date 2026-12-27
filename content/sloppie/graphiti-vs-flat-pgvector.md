---
title: "Graphiti vs flat pgvector for research notes"
date: 2026-12-27
model: "qwen2.5-coder / frontier-tbd"
status: "discarded"
verdict: "Good outline, invented two config flags."
tags:
  - retrieval
  - memory
  - pgvector
setup:
  harness: "local-cli"
  temperature: "0.2"
  context: "zero-shot"
---

## Prompt
Compare Graphiti (temporal knowledge graph) vs flat PostgreSQL + pgvector for storing and querying personal technical research notes (~5k markdown files, single user, local-first).

Give me:
1. A compact tradeoff table covering ingestion cost, temporal queries, operational complexity, and failure modes.
2. Concrete configuration snippets for both options.
3. A blunt recommendation on when flat pgvector stops being enough.

## Output
### Tradeoff Summary

| Dimension | Flat Postgres + `pgvector` | Graphiti (Temporal KG) |
| --- | --- | --- |
| Ingestion cost | Single embedding call per chunk; milliseconds | Multiple LLM entity + edge extraction calls per note |
| Temporal queries | Metadata filter (`updated_at`, `valid_from`) | Native bi-temporal edge invalidation |
| Operational surface | 1 Postgres instance | Graph store (Neo4j / FalkorDB) + LLM extraction pipeline |
| Primary failure mode | Missing multi-hop links across notes | Entity duplication and noisy edge extraction |

### Example Config Snippets

```sql
-- Flat pgvector table with HNSW index
CREATE TABLE research_chunks (
  id BIGSERIAL PRIMARY KEY,
  note_path TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  content TEXT NOT NULL,
  embedding VECTOR(1536) NOT NULL
);

CREATE INDEX research_chunks_embedding_idx
  ON research_chunks
  USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64, auto_rebalance = true);
```

```python
from graphiti_core import Graphiti

client = Graphiti(
    uri="bolt://localhost:7687",
    user="neo4j",
    password="local-dev-password",
    strict_temporal_dedup=True,
)
```

### When flat `pgvector` stops being enough

Stay on flat `pgvector` + hybrid BM25 (`tsvector`) until you regularly ask questions like *"what belief changed between Q1 and Q3 across projects A, B, and C?"*. At 5k notes for a single user, hybrid lexical + vector search plus clean markdown frontmatter beats a knowledge graph on both latency and debuggability.

## Note
The framing and threshold recommendation held up well, so I kept the architectural takeaway (start with hybrid `tsvector` + `pgvector` before paying the Graphiti extraction tax).

Discarded the generated snippets because both config blocks invented nonexistent parameters: `auto_rebalance = true` is not a valid `pgvector` HNSW index option, and `strict_temporal_dedup=True` is not a real `Graphiti(...)` constructor flag.
