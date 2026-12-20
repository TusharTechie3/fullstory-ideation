# Orbit — Architecture

This document explains **how every part of Orbit works**, why each design decision was made, and how the system stays secure, compliant and cheap.

Contents
1. [System context](#1-system-context)
2. [Deployment topology](#2-deployment-topology)
3. [Data protocol (shared schema)](#3-data-protocol-shared-schema)
4. [Mobile SDK design](#4-mobile-sdk-design)
5. [Web SDK design](#5-web-sdk-design)
6. [Ingestion pipeline](#6-ingestion-pipeline)
7. [Storage design](#7-storage-design)
8. [Processing & analytics](#8-processing--analytics)
9. [Dashboard & replay player](#9-dashboard--replay-player)
10. [Security architecture](#10-security-architecture)
11. [Cost model & sizing](#11-cost-model--sizing)
12. [Reliability, observability, operations](#12-reliability-observability-operations)
13. [Scaling path](#13-scaling-path)
14. [Key decisions (ADR summary)](#14-key-decisions-adr-summary)

---

## 1. System context

```mermaid
flowchart TB
  EU[End user<br/>using client's app] -->|uses| APP[Client mobile / web app<br/>with Orbit SDK]
  APP -->|masked events + replay<br/>HTTPS| ORB[Orbit instance<br/>dedicated to the client]
  CU[Client team<br/>PM, support, engineers] -->|SSO login| ORB
  ORB -->|SSO| IDP[Client IdP<br/>Okta / Azure AD / Google]
  OPS[Orbit operators<br/>you] -->|deploy, monitor<br/>no default data access| ORB
```

Actors:
- **End user** – the fintech's customer. Their data is the data being protected.
- **Client** – the fintech company (data **controller**).
- **Orbit (you)** – the vendor operating the platform (data **processor**).

## 2. Deployment topology

### 2.1 One instance per client (single-tenant)

```mermaid
flowchart LR
  subgraph "Client A — ap-south-1 (Mumbai)"
    A1[Orbit app] --- A2[(Postgres)] & A3[(ClickHouse)] & A4[(S3 bucket A)]
    A5[KMS key A]
  end
  subgraph "Client B — eu-central-1"
    B1[Orbit app] --- B2[(Postgres)] & B3[(ClickHouse)] & B4[(S3 bucket B)]
    B5[KMS key B]
  end
  subgraph "Client C — BYOC (client's own AWS)"
    C1[Orbit app] --- C2[(Postgres)] & C3[(ClickHouse)] & C4[(S3 bucket C)]
  end
  CP[Control plane<br/>CI/CD, images, Terraform state,<br/>metrics only — no customer data] -.deploys.-> A1 & B1 & C1
```

Why single-tenant for 5–10 fintech clients:
- **Data isolation is physical**, not just a `WHERE tenant_id = ?` — the strongest answer in security questionnaires.
- **Data residency** is trivial: pick the region per client.
- **Deletion/offboarding** = destroy the stack + crypto-shred the KMS key.
- **Blast radius** of an incident is one client.
- Per-client cost stays low because the MVP runs on a small footprint (see §11).

Inside an instance, data is still partitioned by `project_id` (a client may have several apps: e.g. Android consumer app, iOS app, merchant web portal).

### 2.2 Runtime layout of an instance

| Size | Layout |
|---|---|
| **Small** (≤ ~50k sessions/month) | 1 VM: Docker Compose running Orbit app, Postgres, ClickHouse; object storage = cloud S3/GCS/Blob |
| **Medium** | Managed Postgres (RDS/Cloud SQL), ClickHouse on its own VM, Orbit app 2× behind a load balancer |
| **Large / BYOC** | Kubernetes (Helm): Orbit ingest pods (HPA), API pods, processor pod; ClickHouse cluster (or ClickHouse Cloud in-region); managed Postgres |

The **same container image** runs all sizes; profiles (`ingest`, `api`, `processor`) choose what each process does.

### 2.3 Network

```
Internet ──TLS──> Load balancer / WAF ──> ingest endpoint   (public, SDK traffic)
                                      └─> dashboard + API   (public behind SSO, optional IP allowlist / private link)
Private subnet: Postgres, ClickHouse (no public access)
Object storage: private bucket, VPC endpoint, signed URLs only
```

Separate hostnames: `ingest.<client>.orbit.example` and `app.<client>.orbit.example`, so ingest can be rate-limited and scaled independently and the dashboard can be IP-restricted.

## 3. Data protocol (shared schema)

A single versioned protocol in `schema/` is used by every SDK and validated by the backend. This is what makes Orbit "universal".

### 3.1 Upload batch

```json
{
  "v": 1,
  "projectKey": "pk_live_xxx",
  "sdk": { "name": "orbit-android", "version": "0.1.0" },
  "app": { "id": "com.client.bank", "version": "5.2.1", "build": "521" },
  "device": { "os": "android", "osVersion": "14", "model": "Pixel 7", "locale": "en-IN", "screen": [1080, 2400] },
  "deviceId": "d_9f2c…",          // random UUID per install; NOT advertising ID
  "sessionId": "s_01HF…",         // ULID, time-sortable
  "userId": "u_sha256…",          // optional, hashed on device unless client opts out
  "seq": 42,                      // batch sequence number within session (for ordering + dedupe)
  "events": [ … ],
  "replay": { "chunkId": "s_01HF…:42", "encoding": "orbit-wire/1", "frames": [ … ] }
}
```

### 3.2 Event types

| type | Key fields | Notes |
|---|---|---|
| `session_start` / `session_end` | reason | Session = activity with < 30 min inactivity (configurable) |
| `screen_view` | screen name (Activity/Fragment/ViewController/route) | Autocaptured |
| `tap` | x, y, target selector, target type | Text of target is **masked** unless unmasked |
| `scroll` / `swipe` | direction, distance | Throttled |
| `input_change` | target selector, **no value** | We record *that* a field changed, never what was typed |
| `network` | method, URL **(path templated, query stripped)**, status, duration, size | No headers, no bodies |
| `error` / `crash` / `anr` | type, message (scrubbed), stack | Messages pass through PII scrubber |
| `custom` | name, properties | From `Orbit.track()`; property values pass through PII scrubber |
| `identify` | hashed userId, traits allowlist | |
| `app_state` | foreground/background | |

Every event has `ts` (ms since epoch, device clock) and `eid` (unique id, used for dedupe). The server also stamps `received_at` and corrects device clock skew per batch.

### 3.3 Replay encoding: `orbit-wire/1` (mobile)

Replay is **not video**. It is a structured description of what was on screen:

- **Full snapshot** – the visible view tree flattened into nodes:
  ```json
  { "t": "full", "ts": 1731300000000, "w": 1080, "h": 2400, "nodes": [
      { "id": 1, "type": "container", "x": 0, "y": 0, "w": 1080, "h": 2400, "bg": "#FFFFFF" },
      { "id": 7, "type": "text", "x": 48, "y": 300, "w": 600, "h": 64, "mask": true, "len": 14, "fg": "#111111", "size": 16 },
      { "id": 9, "type": "input", "x": 48, "y": 420, "w": 984, "h": 120, "mask": true },
      { "id": 12, "type": "image", "x": 48, "y": 600, "w": 984, "h": 400, "placeholder": true },
      { "id": 15, "type": "button", "x": 48, "y": 1100, "w": 984, "h": 140, "bg": "#0A58CA", "label": "Pay", "mask": false }
  ]}
  ```
- **Incremental diff** – only changed nodes (`add`, `remove`, `update` of bounds/colors/visibility).
- **Interaction overlay** – taps/scrolls are rendered from the events stream.

Masked text keeps only its **length and style**, so the player can draw grey bars of the right size — the replay looks realistic but contains no content.

Why this format:
- 10–50× smaller than video; very cheap to store and transfer.
- Masking is structural (we never have pixels of sensitive content).
- Searchable (we know a "Pay" button exists, for dead-tap detection).

An optional **screenshot mode** (higher fidelity, uses pixel capture with masked regions painted over before encoding) can be added later but is **off by default** and not recommended for fintech.

## 4. Mobile SDK design

### 4.1 Internal structure (same on Android and iOS)

```mermaid
flowchart LR
  subgraph SDK
    CFG[Remote Config<br/>+ kill switch]
    CON[Consent Manager]
    CAP[Capturers<br/>screen, touch, network,<br/>errors, view tree]
    MSK[Masking Engine]
    SES[Session Manager]
    Q[Encrypted disk queue]
    UP[Uploader<br/>batch, gzip, retry, pin]
  end
  CFG --> CON --> CAP --> MSK --> SES --> Q --> UP -->|HTTPS| ING[(Ingest)]
```

Rules that hold for every component:
- **Nothing runs before consent** (when `requireConsent = true`).
- **Masking happens before persistence** — unmasked data never touches disk or network.
- **The SDK must never crash the host app** — all capture code is wrapped; any internal exception disables the SDK for the session and reports a minimal diagnostic.
- **Main-thread budget**: view-tree capture is throttled and diffed; heavy work (serialization, compression, I/O) runs on a background thread.

### 4.2 Android specifics

| Concern | Approach |
|---|---|
| Screen views | `Application.ActivityLifecycleCallbacks`, `FragmentManager.FragmentLifecycleCallbacks`, Compose Navigation listener |
| Touches | Wrap each `Window.Callback` to observe `dispatchTouchEvent` (observe only, never consume) |
| View tree (Views) | `ViewTreeObserver.OnDrawListener`/`OnGlobalLayoutListener` marks tree dirty; capture at most every ~500 ms (configurable) by walking `View` hierarchy |
| View tree (Compose) | Walk the semantics tree (`SemanticsOwner`) for bounds, roles, text; `Modifier.orbitUnmask()` / `orbitBlock()` for control |
| Secure screens | Windows with `FLAG_SECURE` → whole screen rendered as a blocked rectangle |
| Password/OTP fields | `inputType` password/number-password, `autofillHints` (password, OTP, credit card) → always blocked, cannot be unmasked |
| Network | OkHttp `Interceptor` (opt-in, one line) — logs method, templated path, status, timing; never headers/bodies |
| Crashes / ANR | Chained `UncaughtExceptionHandler` (calls previous handler, so Crashlytics etc. still work); main-thread watchdog for ANR |
| Storage | App-private files dir, AES-GCM with key in Android Keystore |
| Upload | `WorkManager` for background flush with network constraints |
| Size target | < 300 KB AAR, no heavy transitive deps (Kotlin stdlib + optional OkHttp) |

### 4.3 iOS specifics

| Concern | Approach |
|---|---|
| Screen views | Swizzle `UIViewController.viewDidAppear` (safe, guarded swizzling); SwiftUI via `.orbitScreen("Name")` modifier |
| Touches | Observe `UIApplication.sendEvent(_:)` (swizzled, pass-through) |
| View tree (UIKit) | Walk `UIWindow` → `UIView` hierarchy, throttled by `CADisplayLink` + dirty flags |
| View tree (SwiftUI) | Use the accessibility tree of hosting views for bounds/roles/text; `.orbitUnmask()` / `.orbitBlock()` modifiers |
| Secure fields | `isSecureTextEntry`, `textContentType` in {password, oneTimeCode, creditCardNumber, …} → always blocked |
| Network | `URLProtocol` subclass or `URLSessionTaskMetrics` delegate hook (opt-in) — metadata only |
| Crashes | Recommend coexisting with existing crash reporter; capture `NSException` + signal handlers chained safely |
| Storage | App container, `FileProtectionType.complete` + AES-GCM key in Keychain |
| Upload | `URLSession` background configuration |
| Distribution | Swift Package Manager + CocoaPods; ships `PrivacyInfo.xcprivacy` manifest |

### 4.4 Masking engine (both platforms)

Priority order (first match wins):
1. **Hard block** (never overridable): secure windows, password/OTP/card fields, WebViews (blocked by default; web content inside apps needs the Web SDK).
2. **Client block rules**: `orbitBlock()`, remote-config selectors (e.g. `id:accountNumber`).
3. **Client unmask rules**: `orbitUnmask()`, remote-config selectors (e.g. `screen:Onboarding/*`, `class:PrimaryButton`).
4. **Default**: mask all text, inputs, images.

Additional **PII scrubber** applied to every string that leaves the device (event names, property values, error messages, URLs): regex detectors for card numbers (Luhn-validated), emails, phone numbers, Aadhaar/PAN/IBAN/SSN-like patterns, JWTs/tokens → replaced with `[REDACTED]`.

### 4.5 Session & sampling logic

```
on app start / foreground:
  if remoteConfig.killSwitch → do nothing
  if requireConsent and !consented → do nothing
  if last activity < 30 min ago → resume session, else new session
  recordReplay = random() < sampleRate  OR  forceRecord(user/trigger)
  always capture lightweight events (cheap) unless eventsSampleRate says otherwise
on trigger event (e.g. "payment_failed") when not recording:
  flush rolling in-memory buffer (last ~30 s of replay) and start recording
```

This "**record on error / trigger**" mode gives high value at a fraction of the cost of 100% recording.

### 4.6 Upload protocol

- Flush when: 100 events OR 10 s elapsed OR app goes to background.
- Payload gzip-compressed; target ≤ 256 KB per request.
- `POST /v1/batch` with headers `X-Orbit-Key`, `X-Orbit-App` (bundle/package id), `Content-Encoding: gzip`.
- Retries: exponential backoff with jitter, max queue size on disk (e.g. 10 MB, oldest dropped first).
- TLS 1.2+ with **certificate/public-key pinning** to the client's ingest domain (pins delivered with SDK config, with a backup pin).
- Optional **app attestation** (Play Integrity / App Attest) for clients who want to block forged traffic.

## 5. Web SDK design

- Built on **rrweb** (MIT) for DOM snapshot + mutation recording.
- Defaults: `maskAllInputs: true`, `maskTextSelector: '*'` (mask all text), `blockSelector: '[data-orbit-block], iframe'`, `inlineImages: false`, mousemove sampling 50 ms, scroll sampling 150 ms.
- Unmask with `data-orbit-unmask` attribute.
- Same event envelope as mobile; replay encoding `rrweb/2`.
- Uses `navigator.sendBeacon` on page hide; `fetch` with `keepalive` otherwise.
- No cookies by default (session id in `sessionStorage`, device id in `localStorage` only after consent) — reduces cookie-consent burden.
- CSP-friendly: no `eval`, no inline scripts.

## 6. Ingestion pipeline

```mermaid
sequenceDiagram
  participant SDK
  participant LB as LB / WAF
  participant ING as Ingest (Spring Boot)
  participant CH as ClickHouse
  participant S3 as Object storage

  SDK->>LB: POST /v1/batch (gzip, TLS)
  LB->>ING: forward (rate limit per IP/key)
  ING->>ING: decompress (size cap), validate schema,<br/>check projectKey + app id allowlist,<br/>server-side PII scrub (defense in depth),<br/>clock-skew correction
  par
    ING->>CH: async insert events (batched)
  and
    ING->>S3: PUT replay chunk<br/>/{project}/{yyyy}/{mm}/{dd}/{session}/{seq}.json.zst
  end
  ING-->>SDK: 202 Accepted (or 429 / 413 / 401)
```

Design points:
- **Stateless** ingest; scales horizontally. Java 21 **virtual threads** give high concurrency on small instances.
- **Validation is strict**: unknown fields dropped, max sizes enforced (decompression-bomb protection), JSON schema validated.
- **Project key is public** (it ships inside the app), so it is treated as an *identifier*, not a secret. Protection comes from: app-id allowlist, rate limiting, payload validation, optional attestation, and the fact that keys can only **write**, never read.
- **Idempotency**: `(sessionId, seq)` and `eid` allow dedupe; ClickHouse `ReplacingMergeTree` collapses duplicates from retries.
- **No Kafka in MVP**: ClickHouse `async_insert=1, wait_for_async_insert=1` batches server-side, SDK retries provide durability. When sustained volume exceeds what a single ingest path handles comfortably, insert **Redpanda/Kafka** between ingest and storage (see §13) without SDK changes.

## 7. Storage design

### 7.1 Where each type of data lives

| Data | Store | Why |
|---|---|---|
| Events (all types) | ClickHouse `events` | Columnar, 10×+ compression, fast aggregations for funnels/retention |
| Session summaries | ClickHouse `sessions` | Fast filtering/search of sessions |
| Replay chunks | Object storage (S3/GCS/Azure Blob/MinIO) | Cheapest $/GB, lifecycle rules |
| Tenants, projects, users, roles, masking rules, remote config, saved funnels | PostgreSQL | Relational, transactional |
| Audit log | PostgreSQL (append-only table) + periodic export to WORM bucket | Tamper-evidence |

### 7.2 ClickHouse tables (simplified)

```sql
CREATE TABLE events
(
  project_id     LowCardinality(String),
  event_date     Date DEFAULT toDate(ts),
  ts             DateTime64(3, 'UTC'),
  session_id     String,
  device_id      String,
  user_id        String,
  eid            String,
  type           LowCardinality(String),
  name           LowCardinality(String),
  screen         LowCardinality(String),
  platform       LowCardinality(String),
  app_version    LowCardinality(String),
  os_version     LowCardinality(String),
  country        LowCardinality(String),
  props          Map(String, String) CODEC(ZSTD(3)),
  received_at    DateTime64(3, 'UTC')
)
ENGINE = ReplacingMergeTree(received_at)
PARTITION BY toYYYYMM(event_date)
ORDER BY (project_id, event_date, session_id, ts, eid)
TTL event_date + INTERVAL 30 DAY DELETE;

CREATE TABLE sessions
(
  project_id LowCardinality(String),
  session_id String,
  started_at DateTime64(3, 'UTC'),
  ended_at   DateTime64(3, 'UTC'),
  duration_ms UInt32,
  user_id String, device_id String,
  platform LowCardinality(String), app_version LowCardinality(String),
  screens Array(LowCardinality(String)),
  event_count UInt32, error_count UInt16, crash Bool,
  rage_taps UInt16, dead_taps UInt16,
  has_replay Bool, replay_bytes UInt32
)
ENGINE = ReplacingMergeTree(ended_at)
ORDER BY (project_id, toDate(started_at), session_id)
TTL toDate(started_at) + INTERVAL 30 DAY DELETE;
```

Retention per project is applied by the processor via `ALTER TABLE … MODIFY TTL` per client instance (each client has its own instance, so per-instance TTL = per-client retention).

### 7.3 Object storage layout

```
s3://orbit-<client>-replay/
  <project_id>/<yyyy>/<mm>/<dd>/<session_id>/<seq>.json.zst
```
- Bucket: private, SSE-KMS with the client's key, versioning off (cost), block public access.
- **Lifecycle rule**: delete after N days (= retention). Optional transition to infrequent-access tier after 7 days.
- Player fetches chunks via **short-lived pre-signed URLs** (≤ 5 min) issued by the API after an authorization check and audit log write.

### 7.4 PostgreSQL schema (core tables)

`organizations`, `projects` (keys, app-id allowlist, retention, sampling), `users`, `roles`, `memberships`, `masking_rules`, `remote_config`, `saved_queries`, `audit_log`, `deletion_requests`, `api_tokens`.

## 8. Processing & analytics

### 8.1 Processor jobs

| Job | Schedule | What it does |
|---|---|---|
| Sessionizer | every 1 min | Finds sessions idle > 30 min, builds `sessions` row from events |
| Frustration detector | with sessionizer | **Rage tap**: ≥ 3 taps within 1 s within 30 dp radius. **Dead tap**: tap on a non-interactive or unresponsive element with no UI diff/screen change within 500 ms. **Error tap**: tap followed by `error`/failed `network` within 1 s |
| Deletion worker | every 5 min | Processes "delete user X" requests: `ALTER TABLE … DELETE WHERE user_id = …` (lightweight delete) + delete S3 prefixes |
| Retention enforcer | daily | Verifies TTLs and lifecycle rules; alerts on drift |
| Usage metering | hourly | Sessions/events/bytes per project → billing + quotas |

### 8.2 Analytics queries (ClickHouse native functions)

- **Funnels**: `windowFunnel(window)(ts, name = 'A', name = 'B', name = 'C')` grouped by user/session.
- **Retention**: `retention(cond_day0, cond_day1, …)`.
- **Paths**: `groupArray(screen)` ordered by `ts` per session, then aggregate top-N sequences.
- **Session search**: UI filters compiled to **parameterized** SQL (never string-concatenated) with an allowlisted set of fields and operators.

## 9. Dashboard & replay player

- React + TypeScript + Vite; component library with accessible defaults.
- Pages: Sessions (search + filters), Session detail (player + event timeline + network + errors), Funnels, Retention, Settings (projects, keys, masking rules, sampling, retention, members, SSO), Audit log.
- **Mobile player**: renders `orbit-wire/1` frames onto an HTML canvas / absolutely-positioned DOM boxes inside a device frame; masked text drawn as grey bars; taps drawn as ripples; timeline scrubbing jumps to the nearest full snapshot then replays diffs.
- **Web player**: `rrweb-player`.
- **Inactivity skipping** and 1×/2×/4× speed.
- Replay chunks fetched lazily (only the part being watched) → lower egress.

## 10. Security architecture

| Layer | Control |
|---|---|
| Device | On-device masking, hard blocks, encrypted queue, consent gating, kill switch |
| Transport | TLS 1.2+ only, HSTS, certificate pinning in SDKs |
| Edge | WAF, per-IP + per-key rate limits, request size limits |
| Ingest | Strict schema validation, decompression caps, server-side PII scrub, write-only keys |
| Data at rest | Postgres/ClickHouse disk encryption, S3 SSE-KMS, **per-client KMS key** (crypto-shred on offboarding) |
| Identity | OIDC/SAML SSO, enforced MFA (via IdP or TOTP), session timeout, SCIM later |
| Authorization | RBAC: `Owner`, `Admin`, `Analyst` (analytics + replay), `Viewer` (analytics only, **no replay**), `Auditor` (audit log only) |
| Accountability | Audit log for: replay viewed, data exported, masking/retention/sampling changed, member/role changes, deletion requests |
| Operator access | You (Orbit staff) have **no standing access** to client data; break-glass access requires client approval, is time-boxed and audited |
| Secrets | Cloud secret manager / Vault; no secrets in images or repo |
| Supply chain | Dependency + license scanning, SBOM per release, signed container images, pinned base images |
| App security | OWASP ASVS L2 target, parameterized queries only, CSRF protection, strict CSP on dashboard, secure cookies (`HttpOnly`, `Secure`, `SameSite=Strict`) |
| Testing | SAST in CI, DAST before release, annual third-party penetration test |

## 11. Cost model & sizing

> Numbers are **engineering estimates** for planning; validate with load tests on real apps.

### 11.1 Data volume per session (targets)

| Item | Estimate |
|---|---|
| Events per 5-min mobile session | ~100–300 |
| Events stored in ClickHouse (compressed) | ~20–60 bytes/event → **~5–15 KB/session** |
| Replay (`orbit-wire/1`, zstd) | **~50–300 KB/session** depending on UI complexity |
| Equivalent video | several MB/session |

### 11.2 Example: a client with 200k sessions/month, 30% replay sampling, 30-day retention

| Store | Volume held |
|---|---|
| ClickHouse events | 200k × ~10 KB ≈ **~2 GB** |
| Replay objects | 60k × ~150 KB ≈ **~9 GB** |
| Postgres | < 1 GB |

This fits on a **single small VM (e.g. 4 vCPU / 16 GB RAM)** + a few GB of object storage — i.e. a low monthly infrastructure cost per client. Bandwidth (ingest is free on most clouds; egress only for replays actually watched) stays small.

### 11.3 Cost levers available to each client (via remote config)

- `replaySampleRate` (0–1), `eventsSampleRate`
- `recordOnTriggers`: list of event names that force recording (with 30 s look-back buffer)
- `recordScreens` / `excludeScreens`
- `retentionDays` (7 / 30 / 90)
- `wifiOnlyReplayUpload`
- `maxSessionReplayMinutes`

### 11.4 Why these choices are cheap

- ClickHouse on one node is far cheaper than a hosted analytics warehouse for this workload.
- Object storage is the cheapest durable store; lifecycle deletion means no manual cleanup.
- No Kafka/Elastic/Redis in the MVP — fewer always-on services.
- Modular monolith → one JVM per client instead of 4–6 microservices.
- Wireframe replay → cheap storage, cheap bandwidth, cheap rendering (in the browser).

## 12. Reliability, observability, operations

- **Health**: `/actuator/health` (liveness/readiness), Spring Boot Actuator + Micrometer → Prometheus; Grafana dashboards; OpenTelemetry traces.
- **Operational metrics only** flow to your central control plane (request rates, errors, disk usage) — **never** event or replay content.
- **Backups**: Postgres daily snapshot + PITR; ClickHouse `BACKUP … TO S3` daily; object storage is itself durable. Backups encrypted, same region, retention ≤ data retention.
- **SLOs (target)**: ingest availability 99.9%, dashboard 99.5%, replay available ≤ 2 min after session end.
- **Deploys**: GitHub Actions → build, test, scan, sign image → Terraform + Helm per client (staged rollout: internal → 1 client → all).
- **Incident response**: runbooks, on-call, breach-notification workflow (see compliance checklist for timelines).
- **SDK safety**: remote kill switch, staged SDK rollouts by clients, SDK health beacons (crash-free rate of SDK code).

## 13. Scaling path

| Trigger | Change |
|---|---|
| Ingest CPU > 60% sustained | Add ingest replicas (stateless) |
| Spiky traffic / need replayable pipeline | Introduce **Redpanda/Kafka** between ingest and storage |
| ClickHouse > ~1 TB or slow queries | Move to ClickHouse cluster (2 shards × 2 replicas) or ClickHouse Cloud in-region |
| Many small clients | Offer a shared multi-tenant "standard" tier (row-level `org_id` isolation + per-org keys) while keeping dedicated tier for regulated clients |
| Heavy analytics | Materialized views for daily aggregates (DAU, funnels) |

## 14. Key decisions (ADR summary)

| # | Decision | Alternatives considered | Reason |
|---|---|---|---|
| 1 | Single-tenant per client | Multi-tenant SaaS | Fintech isolation, residency, audit simplicity; manageable at 5–10 clients |
| 2 | Wireframe replay, not video | Video/screenshot capture | Privacy (no pixels), 10–50× cheaper, searchable |
| 3 | Mask everything by default on device | Server-side masking | Sensitive data must never leave device |
| 4 | Kotlin + Spring Boot backend | Go, Node | Team preference, mature security ecosystem (Spring Security, SAML/OIDC) |
| 5 | ClickHouse for events | Postgres/Timescale, BigQuery, Elastic | Best cost/performance for event analytics; native funnel/retention functions |
| 6 | Object storage for replays | ClickHouse blobs, Postgres | Cheapest, lifecycle rules, scalable |
| 7 | No Kafka in MVP | Kafka from day one | Lower cost/ops; SDK retries give durability; easy to add later |
| 8 | Modular monolith | Microservices | Lower cost and complexity; split by profile later |
| 9 | rrweb for web replay | Build our own | Mature, MIT licensed |
| 10 | Random install ID, no ad IDs | IDFA/GAID | Avoids cross-app tracking classification, ATT prompt, extra consent |
