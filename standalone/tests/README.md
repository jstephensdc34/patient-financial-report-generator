# Isolated database tests

`database_security.py` is a destructive **local synthetic fixture only**, never a production test. It refuses non-local database/API hosts.

Prerequisites: PostgreSQL with pgcrypto, PostgREST, Python requests, and psql. Set up a disposable database with roles anon/authenticated/service_role/authenticator; grant the first three to authenticator; create minimal auth.users/auth.uid and storage.buckets/storage.objects compatibility fixtures; enable storage.objects RLS/grants (including SELECT for anon). Apply setup_chiropractic.sql or setup_physical_therapy.sql, and set `PFRG_TEST_SETUP_FILE` to the same file name (default setup_chiropractic.sql). Use the same local-only JWT signing secret in PostgREST and `PFRG_TEST_JWT_SECRET`.

Set `PFRG_TEST_DSN` and `PFRG_TEST_API` if changing the default localhost ports (55439 and 55440), then run:

```text
python3 tests/database_security.py
```

Tests seed synthetic staff and patients, check exact header tokens without query filters, read/write column grants, 48-hour/90-day lifetimes, expiry/revocation, clinic-wide staff access with no anonymous access, creator attribution, retention purge cascades, settings constraints, public logo reads, matching plans, initials, immutable evidence, concurrent signing, covered-services staff CRUD with anonymous denial, historical coverage preservation, and rerun preservation. Synthetic rows remain in this disposable database for inspection. Expiry tests temporarily disable validation triggers on **the isolated fixture only** to simulate elapsed time.

Real external-provider auth, storage upload and hosting require separate release checks. Never infer HIPAA compliance from passing these tests.
