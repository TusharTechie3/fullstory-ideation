Updated todo list

# Breaking Orbit into pluggable, sellable components

## 1. Rules that make components plug-and-play

These rules make it possible to use any component alone, swap it, or sell it separately:

| Rule | What it means in practice |
|---|---|
| **Contract first** | Components talk only through published contracts: the **Orbit Protocol** (data format), REST/OpenAPI, and event topics. Never through another component's database or internal classes |
| **Owns its data** | Each component has its own storage (own schema or tables). No shared tables |
| **Ports and adapters** | The core logic is independent of infrastructure. Storage, queues and destinations are adapters, e.g. "events sink" = ClickHouse, BigQuery, Kafka or webhook |
| **Independent release** | Own version number, changelog, Docker image or SDK artifact, Helm sub-chart |
| **Config by environment** | Each component runs with just its config: no hard-coded links to other components, only URLs and keys |
| **Shared code is tiny** | Only the protocol library and the auth-token verifier are shared. Nothing else |
| **Licensed by entitlement** | A signed license key lists the enabled modules. Each component checks it, so you can sell any subset |

### Cost and complexity: build as modules, run as one, sell separately

Running 12 microservices for 5–10 clients would waste money and time. Instead:
- **Code:** separate Gradle/npm modules with strict boundaries and their own database schemas.
- **Run:** for small clients, all backend modules inside **one** deployable app (modular monolith). An internal event bus runs in memory.
- **Sell or scale:** the **same module** can run alone (its own Docker image) with the event bus switched to Kafka. No rewrite needed.

## 2. The components

```mermaid
flowchart TB
  P[[0. Orbit Protocol<br/>schemas + spec]]

  subgraph Edge["Capture (on device)"]
    SDKC[1. SDK Core<br/>session, queue, upload, consent, config]
    PRIV[2. Privacy Engine<br/>masking + PII scrubber]
    REP[3. Replay Capture]
    AUTO[4. Analytics Autocapture]
    MON[5. Network & Crash Monitor]
  end

  subgraph Backend
    COL[6. Collector / Ingest Gateway]
    RS[7. Replay Store]
    AE[8. Analytics Engine]
    SIG[9. Signals Engine<br/>sessions, frustration, forms]
    HM[10. Heatmaps]
    INS[11. Insight Engine]
    ALR[12. Alerts & Anomalies]
  end

  subgraph Platform
    IAM[13. Identity & Access<br/>SSO, RBAC, audit]
    PO[14. Privacy Ops<br/>consent records, deletion, retention]
    CFG[15. Project & Remote Config]
    LIC[16. License & Metering]
  end

  subgraph Experience
    PLY[17. Replay Player<br/>embeddable]
    DASH[18. Dashboard Shell<br/>+ feature plugins]
    INT[19. Integrations Hub<br/>Jira, Slack, Zendesk, exports]
  end

  P -.used by all.- SDKC & COL & AE
  REP & AUTO & MON --> PRIV --> SDKC --> COL
  COL --> RS & AE
  AE --> SIG --> HM & INS & ALR
  RS --> PLY
  AE & SIG & HM & INS --> DASH
  PLY --> DASH
  INS & ALR --> INT
```

## 3. Each component in detail

### 0. Orbit Protocol (foundation)
| | |
|---|---|
| **What** | Versioned specification of every event, replay frame, batch envelope and element fingerprint. JSON Schema plus generated libraries (Kotlin, Swift, TypeScript) |
| **Why independent** | It's the "plug": anything that speaks it fits. Third parties can write SDKs or consumers |
| **Sellable?** | No. Publish it openly. An open format builds trust with banks and drives adoption of your paid components |

### Capture layer (SDKs)

Each SDK is split into **modules a client can install separately**:

| # | Module | Does | Input → Output | Standalone sellable? |
|---|---|---|---|---|
| 1 | **SDK Core** | Session ID, consent gate, remote config, encrypted queue, batching, upload, retry | Protocol records → HTTPS | Base for the others |
| 2 | **Privacy Engine** | Mask/block decisions, password/OTP/card detection, PII scrubber (card, Aadhaar, PAN, phone, email, tokens) | Any string or UI node → safe version | **Yes.** "On-device PII redaction SDK": stops apps leaking PII into Sentry, Datadog, Firebase, logs. Its value doesn't depend on replay |
| 3 | **Replay Capture** | Semantics/View walk, snapshots, diffs, keyboard placeholder | Screen → replay frames | As part of the Replay product |
| 4 | **Analytics Autocapture** | Taps with element fingerprint, screen views, scroll depth, form focus/length/errors, `track()` / `identify()` | UI → analytics events | **Yes**, as "mobile autocapture" that can **export to other tools** (see exporters) |
| 5 | **Network & Crash Monitor** | OkHttp/URLSession metadata, crashes, ANRs, frozen frames | Runtime → quality events | Yes, as a lightweight privacy-safe app-quality monitor |

**Exporters (pluggable output of SDK Core):** `OrbitCollectorExporter` (default), `SegmentExporter`, `MixpanelExporter`, `OtlpExporter`, `CustomExporter`. A client can use our autocapture and privacy engine while sending data to the tools they already use. That creates an entry point to sell the rest later.

Install examples:
```kotlin
implementation("com.orbit:sdk-core")
implementation("com.orbit:privacy")          // can be used alone
implementation("com.orbit:replay")           // optional
implementation("com.orbit:autocapture")      // optional
implementation("com.orbit:monitor")          // optional
```

### Backend

| # | Component | Responsibility | Inputs / Outputs | Storage (adapters) | Standalone sellable? |
|---|---|---|---|---|---|
| 6 | **Collector / Ingest Gateway** | Receive batches, authenticate key + app ID, validate schema, rate-limit, enrich (geo, clock skew, device class), server-side PII re-scrub, **route to sinks** | Protocol in → events/replay to sinks | Sinks: ClickHouse, S3, Kafka, webhook, BigQuery, Snowflake | **Yes.** Privacy-first event collector for regulated firms, a light, self-hostable alternative to Segment or RudderStack |
| 7 | **Replay Store** | Store and serve replay chunks, session index, signed URLs, retention | Replay frames in → chunk URLs out | S3, GCS, Azure Blob, MinIO | Part of the Replay product |
| 8 | **Analytics Engine** | Event store and query API: segments, funnels, paths, retention, breakdowns, element catalogue, retroactive element definitions | Events in → query API (REST + saved reports) | ClickHouse (adapter interface, so another warehouse can be added later) | **Yes.** Self-hosted product analytics |
| 9 | **Signals Engine** | Sessionization, screen views with durations, rage/dead/error taps, thrashing, form struggle, scroll depth | Events in → `sessions`, `screen_views`, `signals` | Own ClickHouse tables | **Yes**, as a "UX Signals API". Can also read events from a customer's existing warehouse |
| 10 | **Heatmaps** | Tap and scroll grid aggregation per screen and version; representative screen background | Events + snapshots → heatmap API | Own aggregate tables | As an add-on |
| 11 | **Insight Engine** | Drop-off driver analysis, feature adoption, regressions, impact estimates, insight cards, later AI summaries | Metrics + signals (through an **adapter**) → insight cards with evidence | Own tables | **Yes, the most valuable one.** With adapters for Mixpanel, Amplitude, GA4/BigQuery or Segment, it can sell to companies that don't use our SDK at all |
| 12 | **Alerts & Anomalies** | Baselines, anomaly detection, release comparison, notification rules | Metrics → alerts | Own tables | As an add-on |

### Platform services (shared, but replaceable)

| # | Component | Responsibility | Plug-and-play note | Sellable? |
|---|---|---|---|---|
| 13 | **Identity & Access** | Login, OIDC/SAML SSO, RBAC, API tokens, **audit log** | Others only verify a signed token (JWT). Swappable for the customer's Keycloak or Okta | No, platform piece |
| 14 | **Privacy Ops** | Consent records, data-subject requests (export/delete across **all** components through a standard deletion API each one implements), retention enforcement, compliance reports | Every component exposes `DELETE /subjects/{id}` and `GET /retention-status` | **Possibly**, as a fintech consent and deletion orchestrator |
| 15 | **Project & Remote Config** | Projects, keys, app-ID allowlists, sampling, masking rules, kill switch, served to SDKs | SDKs need only a config URL | No |
| 16 | **License & Metering** | Signed license key (enabled modules, limits), usage metering (sessions, events, GB) for billing | Each component checks entitlement locally (offline-capable, important for on-premise banks) | No, but it's what makes selling modules separately possible |

### Experience layer

| # | Component | Responsibility | Sellable? |
|---|---|---|---|
| 17 | **Replay Player** | Framework-agnostic web component `<orbit-player session-url="…">`: timeline, gestures, events, speed, skip idle | **Yes**, as an embed in Zendesk, Freshdesk, Jira or Intercom, so support agents watch the user's session from the ticket |
| 18 | **Dashboard Shell + plugins** | Shell provides login, navigation, project switcher and shared UI kit. Each feature (Replay, Analytics, Heatmaps, Insights, Alerts, Settings) is a **plugin** loaded only if licensed | Shows customers exactly the modules they bought |
| 19 | **Integrations Hub** | Outbound: Slack/Teams alerts, Jira issue with replay link, Zendesk app, webhooks, scheduled exports to S3/BigQuery/Snowflake | Add-on |

## 4. How they connect (contracts only)

| From → To | Contract |
|---|---|
| SDK modules → SDK Core | In-process interface `Recorder.emit(record)` using protocol types |
| SDK Core → Collector | `POST /v1/batch` (Orbit Protocol), or an exporter to a third-party tool |
| Collector → storage | Sink interface: `EventSink.write(events)`, `ReplaySink.put(chunk)` |
| Collector → others | Event topic `events.ingested` (in-memory bus in the monolith, Kafka when split) |
| Signals / Insights → data | `AnalyticsSource` adapter: Orbit Analytics Engine, BigQuery, Mixpanel export, etc. |
| Any UI plugin → backend | Component REST API (OpenAPI), JWT from Identity |
| Privacy Ops → every component | Standard `DELETE /subjects/{id}` and retention endpoints |
| Every component → License | Local check of signed license key; usage counters pushed to Metering |

## 5. Packages you could sell

| Package | Components | Buyer |
|---|---|---|
| **Orbit Suite** (main product) | All | Fintechs wanting a FullStory-style tool with strong privacy |
| **Orbit Replay** | 1, 2, 3, 6, 7, 17 (+13, 15, 16, 18) | Teams that need replay only |
| **Orbit Analytics** | 1, 2, 4, 6, 8, 9 (+ platform, dashboard) | Teams replacing Mixpanel/Amplitude with a self-hosted option |
| **Orbit Insights** | 11 (+9, 12) via adapters | Companies already on Mixpanel, Amplitude or GA4 who want "why" answers, no SDK change |
| **Orbit Privacy SDK** | 1, 2 (+ exporters) | Any regulated app worried about PII leaking into third-party SDKs and logs |
| **Orbit Player Embed** | 17 + Replay Store | Support teams; add-on for existing replay customers |
| **Orbit Collector** | 6 + sinks | Regulated firms wanting a self-hosted, privacy-first event pipeline |

## 6. Repository layout

```
orbit/
├── protocol/                  # 0  schemas + generated Kotlin/Swift/TS libs
├── sdk/
│   ├── android/{core,privacy,replay,autocapture,monitor,exporters}/
│   ├── ios/{Core,Privacy,Replay,Autocapture,Monitor,Exporters}/
│   └── web/{core,privacy,replay,autocapture}/
├── services/
│   ├── collector/             # 6
│   ├── replay-store/          # 7
│   ├── analytics-engine/      # 8
│   ├── signals-engine/        # 9
│   ├── heatmaps/              # 10
│   ├── insight-engine/        # 11
│   ├── alerts/                # 12
│   ├── identity/              # 13
│   ├── privacy-ops/           # 14
│   ├── config/                # 15
│   └── license/               # 16
├── platform-app/              # modular monolith wiring chosen services together
├── web/
│   ├── player/                # 17 web component (npm)
│   ├── dashboard-shell/       # 18
│   └── plugins/{replay,analytics,heatmaps,insights,alerts,settings}/
├── integrations/              # 19
└── deploy/{docker,helm/{orbit-suite,<component>},terraform}/
```

Each folder has its own build file, version, tests, Dockerfile (for services) and OpenAPI file.

## 7. Build order

The order follows dependencies, and each step produces something you can demo or sell:

| Step | Build | Result |
|---|---|---|
| 1 | **Protocol** v1 (from the PoC format) | The contract everything uses |
| 2 | **SDK Core + Privacy Engine** (split out of the PoC) | First sellable piece (Privacy SDK) |
| 3 | **Collector** with ClickHouse + S3 sinks | Data reaches a server |
| 4 | **Replay Store + Player** web component | Replay product works end to end |
| 5 | **Identity, Config, License** (minimal) | Multi-project, secure, licensable |
| 6 | **Dashboard Shell** + Replay plugin | First customer-facing product |
| 7 | **Autocapture + Analytics Engine** + analytics plugin | Funnels, most-tapped, screens |
| 8 | **Signals Engine + Heatmaps** | Frustration and heatmaps |
| 9 | **Insight Engine + Alerts** | "Why users drop off" |
| 10 | **Privacy Ops, Integrations, exporters, iOS/Web SDKs** | Full suite plus extra packages |

Should I add this component breakdown to `ARCHITECTURE.md`? Or I can start Step 1: turning the PoC's session format into the versioned Protocol schema, then splitting the PoC SDK into Core and Privacy modules.