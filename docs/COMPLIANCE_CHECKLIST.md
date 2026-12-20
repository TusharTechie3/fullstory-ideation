# Orbit — Legal & Compliance Checklist

> **Disclaimer:** This is an engineering-led checklist, not legal advice. Laws and regulator guidance change. Have a qualified privacy/technology lawyer (ideally one experienced in fintech in each country you sell into) review this list, your contracts and your privacy documents before launch.

## How to read this document

Every item has an **owner**:

| Tag | Meaning |
|---|---|
| **[PRODUCT]** | Built into the Orbit code/infrastructure — engineering (I) will implement this |
| **[COMPANY]** | Your company must do this (policies, contracts, certifications, registrations) — usually with a lawyer/auditor |
| **[CLIENT]** | The fintech client must do this in their own app/policies; Orbit gives them tools and documentation |

Status: `[ ]` not started · `[~]` in progress · `[x]` done

---

## 1. Roles & legal foundations

| # | Item | Owner | Status |
|---|---|---|---|
| 1.1 | Confirm role: client = **data controller / data fiduciary**, Orbit = **data processor / service provider** | COMPANY | [ ] |
| 1.2 | Incorporate entity, register business, get cyber/tech E&O + professional indemnity insurance | COMPANY | [ ] |
| 1.3 | Appoint a privacy/security owner (DPO where required, e.g. if GDPR thresholds apply) | COMPANY | [ ] |
| 1.4 | Maintain a **Record of Processing Activities (RoPA)** describing what Orbit processes, why, where, how long | COMPANY | [ ] |
| 1.5 | Product never decides the purpose of processing on its own — only processes per client instructions (config) | PRODUCT | [ ] |

## 2. Contracts & documents (needed before the first client goes live)

| # | Item | Owner | Status |
|---|---|---|---|
| 2.1 | **Master Services Agreement (MSA)** / Terms of Service | COMPANY | [ ] |
| 2.2 | **Data Processing Agreement (DPA)** — GDPR Art. 28 terms, DPDP processor terms, CCPA/CPRA service-provider terms | COMPANY | [ ] |
| 2.3 | **Standard Contractual Clauses (SCCs)** / transfer assessment if any EU personal data leaves the EU/EEA | COMPANY | [ ] |
| 2.4 | **Sub-processor list** (cloud provider, email provider, etc.) published + change-notification process | COMPANY | [ ] |
| 2.5 | **SLA** (availability, support, incident response times) | COMPANY | [ ] |
| 2.6 | Orbit's own **Privacy Policy** (for dashboard users) and **Cookie notice** for the dashboard/website | COMPANY | [ ] |
| 2.7 | **Security whitepaper** + pre-filled security questionnaire (CAIQ / SIG Lite) — fintechs will ask | COMPANY + PRODUCT | [ ] |
| 2.8 | **SDK data-collection disclosure document** listing every field collected, purpose, retention (feeds client privacy policies and app-store forms) | PRODUCT | [ ] |
| 2.9 | **Acceptable Use Policy**: clients may not use Orbit to record card data, credentials, health data, or children's apps; may not disable hard blocks | COMPANY | [ ] |
| 2.10 | Client contract clause: client is responsible for end-user notice and consent | COMPANY | [ ] |

## 3. Privacy by design (built into the product)

| # | Item | Owner | Status |
|---|---|---|---|
| 3.1 | All text, inputs, images **masked on device by default** | PRODUCT | [ ] |
| 3.2 | **Hard blocks** that cannot be overridden: password, OTP, PIN, card number/CVV fields, `FLAG_SECURE` windows, iOS secure text entry, WebViews by default | PRODUCT | [ ] |
| 3.3 | Keystrokes / input values are **never** recorded — only "field changed" | PRODUCT | [ ] |
| 3.4 | Network capture is metadata only (method, templated path, status, timing); no headers, bodies, query strings | PRODUCT | [ ] |
| 3.5 | On-device **PII scrubber** (card numbers w/ Luhn, email, phone, Aadhaar, PAN, IBAN, SSN-like, tokens/JWT) for all strings; repeated server-side as defense in depth | PRODUCT | [ ] |
| 3.6 | **Consent API** (`consent(true/false)`), `optOut()`; with `requireConsent = true`, nothing is captured before consent | PRODUCT | [ ] |
| 3.7 | User ID **hashed on device** by default; no advertising IDs (IDFA/GAID); no fingerprinting | PRODUCT | [ ] |
| 3.8 | IP address used only for coarse geo (country) at ingest, then **discarded** (not stored) | PRODUCT | [ ] |
| 3.9 | **Data minimization**: collect only fields in the published schema; unknown fields dropped at ingest | PRODUCT | [ ] |
| 3.10 | Remote **kill switch** per project to stop all collection instantly | PRODUCT | [ ] |
| 3.11 | Default retention **30 days**, configurable; enforced by ClickHouse TTL + storage lifecycle rules | PRODUCT | [ ] |
| 3.12 | **Data subject request tooling**: find, export and delete all data for a user ID / device ID (API + dashboard); deletion completes within a defined SLA | PRODUCT | [ ] |
| 3.13 | Data export in machine-readable format (JSON/CSV) for access/portability requests | PRODUCT | [ ] |
| 3.14 | **DPIA template** for clients describing Orbit's processing and mitigations | COMPANY + PRODUCT | [ ] |
| 3.15 | Do not market to or process data from apps directed at children (COPPA / child-data rules under DPDP & GDPR) | COMPANY | [ ] |

## 4. Security controls

| # | Item | Owner | Status |
|---|---|---|---|
| 4.1 | TLS 1.2+ everywhere, HSTS; certificate pinning in SDKs | PRODUCT | [ ] |
| 4.2 | Encryption at rest for all stores; **per-client KMS key**; crypto-shredding on offboarding | PRODUCT | [ ] |
| 4.3 | Encrypted on-device queue (Android Keystore / iOS Keychain) | PRODUCT | [ ] |
| 4.4 | SSO (OIDC/SAML), MFA enforcement, session timeouts | PRODUCT | [ ] |
| 4.5 | RBAC incl. a role that can see analytics but **not** replays | PRODUCT | [ ] |
| 4.6 | **Audit log** of replay views, exports, config changes, role changes, deletions; tamper-evident export | PRODUCT | [ ] |
| 4.7 | No standing operator access to client data; break-glass with client approval + audit | PRODUCT + COMPANY | [ ] |
| 4.8 | Secrets in a secret manager; least-privilege IAM; private networking for databases | PRODUCT | [ ] |
| 4.9 | Secure SDLC: code review, SAST, dependency scanning, secret scanning, DAST, signed images, SBOM | PRODUCT | [ ] |
| 4.10 | OWASP ASVS Level 2 for dashboard/API; OWASP MASVS for SDKs | PRODUCT | [ ] |
| 4.11 | Annual **third-party penetration test** (+ after major releases); share summary with clients | COMPANY | [ ] |
| 4.12 | Backups encrypted, tested restores, retention ≤ data retention | PRODUCT | [ ] |
| 4.13 | Vulnerability disclosure policy (`security.txt`) | COMPANY | [ ] |
| 4.14 | Employee security: background checks, NDAs, security training, device management, access reviews quarterly | COMPANY | [ ] |

## 5. Incident & breach response

| # | Item | Owner | Status |
|---|---|---|---|
| 5.1 | Written **incident response plan** + runbooks + contact tree | COMPANY | [ ] |
| 5.2 | Notify affected clients **without undue delay** (contractually commit to a fixed window, e.g. ≤ 24 h) so they can meet their own deadlines | COMPANY | [ ] |
| 5.3 | GDPR: controller must notify supervisory authority within **72 hours** — processor must enable this | COMPANY | [ ] |
| 5.4 | India **CERT-In** directions: report specified cyber incidents within **6 hours**; keep ICT system logs for **180 days** within India | COMPANY + PRODUCT | [ ] |
| 5.5 | India DPDP: personal data breach intimation to the Data Protection Board and affected principals (by the data fiduciary — support client with facts quickly) | COMPANY | [ ] |
| 5.6 | Security logging & alerting sufficient to detect and investigate incidents (separate from client data) | PRODUCT | [ ] |
| 5.7 | Annual incident-response tabletop exercise | COMPANY | [ ] |

## 6. Regulation-specific checklist

### 6.1 India (if selling to Indian fintechs)

| # | Item | Owner | Status |
|---|---|---|---|
| 6.1.1 | **DPDP Act 2023 + DPDP Rules**: processor contract, security safeguards, deletion on purpose completion, breach support; track phased compliance dates | COMPANY + PRODUCT | [ ] |
| 6.1.2 | **Data localization**: deploy Indian clients in an Indian region (e.g. Mumbai/Hyderabad); backups in India too | PRODUCT | [ ] |
| 6.1.3 | RBI expectations for regulated entities' **outsourcing / IT vendor risk** (clients will audit you: right-to-audit clause, BCP/DR, data access by RBI) | COMPANY | [ ] |
| 6.1.4 | RBI **payment system data** storage rules — Orbit must not collect payment data; keep everything in India anyway for these clients | PRODUCT + COMPANY | [ ] |
| 6.1.5 | RBI **Digital Lending** guidelines (for lending clients): data stored in India, collection only with explicit consent, minimal necessary data | PRODUCT + CLIENT | [ ] |
| 6.1.6 | CERT-In reporting & log retention (see 5.4) | COMPANY + PRODUCT | [ ] |

### 6.2 European Union / UK (if any EU/UK end users)

| # | Item | Owner | Status |
|---|---|---|---|
| 6.2.1 | GDPR Art. 28 DPA; Art. 30 records; Art. 32 security; support Art. 15–22 rights | COMPANY + PRODUCT | [ ] |
| 6.2.2 | EU data residency option (EU region deployment) | PRODUCT | [ ] |
| 6.2.3 | **ePrivacy / cookie rules**: session replay on web and device storage generally require consent → Web SDK consent mode + no cookies before consent | PRODUCT + CLIENT | [ ] |
| 6.2.4 | DORA (EU financial entities' ICT third-party risk): be ready for contractual requirements (exit plans, audit rights, incident reporting) | COMPANY | [ ] |
| 6.2.5 | UK GDPR + IDTA/Addendum for UK transfers | COMPANY | [ ] |

### 6.3 United States (if any US end users)

| # | Item | Owner | Status |
|---|---|---|---|
| 6.3.1 | CCPA/CPRA **service provider** contract terms; no selling/sharing of data | COMPANY | [ ] |
| 6.3.2 | **Wiretap / session-replay litigation risk** (e.g. California CIPA and similar state laws): require clear disclosure + consent before recording, mask by default — this is the main legal risk area for session replay vendors in the US | PRODUCT + CLIENT + COMPANY | [ ] |
| 6.3.3 | GLBA Safeguards Rule — clients are "financial institutions"; Orbit must meet vendor-oversight expectations | COMPANY | [ ] |
| 6.3.4 | State privacy laws (Virginia, Colorado, Texas, etc.) — covered mostly by DPA + deletion tooling | COMPANY | [ ] |

### 6.4 Payments — PCI DSS

| # | Item | Owner | Status |
|---|---|---|---|
| 6.4.1 | Keep Orbit **out of PCI DSS scope**: never capture PAN/CVV/PIN — hard blocks + Luhn scrubber + server-side re-scrub | PRODUCT | [ ] |
| 6.4.2 | Document the "no cardholder data" design for clients' QSAs | COMPANY + PRODUCT | [ ] |
| 6.4.3 | Advise clients to block their card-entry screens entirely (`orbitBlock()` / `excludeScreens`) | CLIENT | [ ] |

## 7. App store & platform requirements

| # | Item | Owner | Status |
|---|---|---|---|
| 7.1 | iOS SDK ships **`PrivacyInfo.xcprivacy`** privacy manifest, declares collected data types and any Required-Reason APIs used; SDK signature as required by Apple | PRODUCT | [ ] |
| 7.2 | Provide clients exact answers for Apple **App Privacy ("nutrition") labels** | PRODUCT | [ ] |
| 7.3 | Provide clients exact answers for Google Play **Data Safety** form | PRODUCT | [ ] |
| 7.4 | Register SDK in **Google Play SDK Index** (optional, builds trust) | COMPANY | [ ] |
| 7.5 | No IDFA → no App Tracking Transparency prompt required for Orbit itself (data not used for cross-app tracking) | PRODUCT | [ ] |
| 7.6 | Clients disclose session recording in their app privacy policy and in-app notice | CLIENT | [ ] |
| 7.7 | Follow Apple guideline that apps must not record user activity without clear disclosure/consent | CLIENT + PRODUCT (consent API) | [ ] |

## 8. Intellectual property & open source

| # | Item | Owner | Status |
|---|---|---|---|
| 8.1 | **Trademark search** for the product name in target countries before launch; register the mark | COMPANY | [ ] |
| 8.2 | Do not copy FullStory's (or any competitor's) code, UI, docs, or branding | PRODUCT | [ ] |
| 8.3 | **Patent freedom-to-operate** review — session replay vendors hold patents; have a patent attorney review the replay/capture approach | COMPANY | [ ] |
| 8.4 | Use only permissive OSS licenses (MIT, Apache-2.0, BSD); **no AGPL/SSPL/ELv2/BSL** code in shipped product | PRODUCT | [ ] |
| 8.5 | Automated **license scanning** in CI + **SBOM** (CycloneDX) per release; third-party notices file shipped with SDKs | PRODUCT | [ ] |
| 8.6 | Contributor/employee IP assignment agreements | COMPANY | [ ] |
| 8.7 | Choose and apply a license for your own SDKs (proprietary EULA or permissive) | COMPANY | [ ] |

## 9. Certifications & audits (roadmap)

| # | Item | Owner | Target |
|---|---|---|---|
| 9.1 | Policies set (InfoSec, access control, change mgmt, vendor mgmt, BCP/DR, data retention, incident response) | COMPANY | Before first client |
| 9.2 | **SOC 2 Type I** | COMPANY | ~6 months after launch |
| 9.3 | **SOC 2 Type II** and/or **ISO/IEC 27001** (ISO 27001 often preferred by Indian/EU banks) | COMPANY | ~12–18 months |
| 9.4 | ISO/IEC 27701 (privacy extension) | COMPANY | Optional, later |
| 9.5 | Use a compliance automation tool (e.g. Vanta/Drata/Sprinto) to collect evidence continuously | COMPANY | Early |

Product features that generate audit evidence automatically **[PRODUCT]**: access logs, change logs, deployment history, backup/restore logs, vulnerability scan reports, retention enforcement reports.

## 10. Client onboarding compliance pack

Deliver to every new client:

- [ ] Signed MSA + DPA (+ SCCs if needed)
- [ ] Sub-processor list
- [ ] Security whitepaper + completed questionnaire
- [ ] SDK data-collection disclosure (fields, purposes, retention)
- [ ] App Store privacy label + Play Data Safety answers
- [ ] Sample end-user privacy-policy wording and in-app consent text
- [ ] DPIA template pre-filled with Orbit's processing
- [ ] Masking verification guide ("how to check nothing sensitive is recorded" — test checklist per screen)
- [ ] Region and retention confirmation
- [ ] Pen-test summary / certification status

## 11. Client-side responsibilities (must be in contract & integration guide)

| # | Item | Owner |
|---|---|---|
| 11.1 | Update privacy policy to disclose session recording & analytics, purposes, retention, processor | CLIENT |
| 11.2 | Obtain consent where required **before** calling `Orbit.consent(true)` | CLIENT |
| 11.3 | Review every screen with masking preview before release; block card/KYC-document screens | CLIENT |
| 11.4 | Only unmask views that contain no personal or financial data | CLIENT |
| 11.5 | Do not send PII in `track()` properties or `identify()` traits | CLIENT |
| 11.6 | Forward data-subject requests to Orbit deletion API | CLIENT |
| 11.7 | Restrict dashboard access to staff who need it; use SSO + roles | CLIENT |

## 12. Pre-launch gate (must all be ✅ before first production client)

- [ ] Lawyer review of MSA, DPA, privacy policy, AUP
- [ ] Trademark clearance for product name
- [ ] Masking & hard-block automated tests passing on sample apps (Views, Compose, UIKit, SwiftUI, Web)
- [ ] Manual privacy review: record real sample sessions and confirm no PII/financial data visible or present in raw payloads
- [ ] Consent mode verified: zero network calls before consent
- [ ] Deletion API verified end-to-end (ClickHouse + object storage + backups policy)
- [ ] Retention TTL + lifecycle rules verified
- [ ] Encryption at rest/in transit verified; per-client KMS key
- [ ] Audit log verified for replay views
- [ ] Pen test completed, critical/high issues fixed
- [ ] Incident response plan + breach notification contacts in place
- [ ] iOS privacy manifest + store disclosure answers prepared
- [ ] OSS license scan clean, SBOM generated
