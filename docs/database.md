# PostgreSQL relationships

```mermaid
erDiagram
 USER ||--o{ SESSION : authenticates
 USER ||--o{ RESET : requests
 USER ||--o{ ENTRY : records
 CATEGORY ||--o{ ENTRY : classifies
 USER ||--o{ BUDGET : sets
 CATEGORY ||--o{ BUDGET : limits
 USER ||--o{ GOAL : defines
 GOAL ||--o{ CONTRIBUTION : receives
 USER ||--o{ HOLDING : owns
 ASSET ||--o{ HOLDING : values
 USER ||--o{ TRADE : places
 ASSET ||--o{ TRADE : fills
 USER ||--o{ WATCH : follows
 ASSET ||--o{ WATCH : references
```

The unique budget key combines user, category and calendar month. A holding and a watch are each unique per user and symbol. A fill request is unique per user and requestId. Session and reset rows are associated with the account. Reset tokens are stored by digest. A session version change invalidates previous JWTs.

Cash and cost basis use NUMERIC(24,8). Fractional positions and order quantities use NUMERIC(30,12). Personal ledger entries, budget limits and goal contributions use NUMERIC(18,2). User/date indexes support ledger and trade history. Foreign keys enforce valid references; user deletion cascades to personally owned records.

The finora schema is private to Express. The local PostgreSQL migration and seed use the same Prisma schema that the Supabase deployment consumes.
