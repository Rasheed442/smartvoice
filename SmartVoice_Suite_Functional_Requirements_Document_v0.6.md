TELEMAGIC COMMUNICATIONS LIMITED \| SMARTVOICE SUITE

**SMARTVOICE SUITE**

**Functional Requirements Document**

Business capabilities, user journeys, business rules and acceptance criteria

| Document control | Value |
| :---- | :---- |
| Document ID | SVS-FRD-001 |
| Version / Status | 0.1 — Draft for stakeholder review |
| Prepared for | Telemagic Communications Limited / Telecom Operators |
| Prepared on | 30 October 2026 |
| Target release | Festive-period launch; exact launch date to be confirmed |
| Delivery constraint | Less than four weeks for development and launch readiness |
| Source baseline | SmartVoice Suite partner proposal (8 pages) and supplied journey/architecture diagrams |

| Important delivery principle The festive launch is a time-constrained MVP release. The target vision remains broader than the first release. Scope must be prioritised against operator integration readiness, end-to-end testability, customer safety, charging correctness and provisioning reliability. |
| :---- |

# **Document purpose and use**

This document establishes a shared baseline for the SmartVoice Suite initiative. It is a working baseline for review and approval; items marked proposed, assumed, TBD, or requiring confirmation are not treated as approved facts.

# **Contents**

1\. Introduction and scope

2\. Stakeholders, actors and channels

3\. Product overview

4\. End-to-end customer journeys

5\. Functional requirements

6\. Business rules and validations

7\. Notifications and conversational requirements

8\. Integration requirements

9\. Exception handling

10\. Non-functional requirements

11\. Acceptance criteria and UAT

12\. Open questions and traceability

# **1\. Introduction and scope**

This FRD defines the functional behaviour expected from SmartVoice Suite for its initial product set: NameTune, SmartBiz and BdayHype. It describes customer and administrator interactions, business rules, integration-triggering events and expected outcomes. It does not prescribe detailed code-level implementation.

## **1.1 Goals**

* Allow customers to discover and enter SmartVoice services through the relevant operator channels.

* Use SMS to hand off customers from USSD to WhatsApp where a richer interaction is required.

* Provide guided, stateful conversational journeys for the three initial products.

* Generate, manage and publish audio experiences through the SmartVoice synthesis and media pipeline.

* Execute subscription, charging and subscriber-profile fulfilment through approved operator interfaces.

* Provide administrators with controlled configuration and operational visibility.

## **1.2 In scope**

* USSD service discovery and selection using the proposed \*410\# entry point, subject to the relevant operator confirmation.

* SMS handoff containing a WhatsApp deep link.

* WhatsApp inbound/outbound messaging and guided conversation.

* NameTune, SmartBiz and BdayHype core journeys.

* Customer/profile association using MSISDN and verified channel context.

* Consent, pricing disclosure, subscription and charging orchestration.

* Audio generation/selection, validation, media ingestion and provisioning workflow.

* Operational status, audit trail, retries and customer notifications.

## **1.3 Out of scope unless approved**

* Core network switching changes or replacement of the operator CMS provider SDP.

* Unrestricted user-uploaded music or content for which rights are not established.

* Advanced campaign automation and full-featured enterprise CRM.

* Live activation for an additional operator is subject to commercial agreement, API specifications, sandbox access and production approval; multi-operator platform capability remains in the initial release.

* A general-purpose AI assistant outside the defined SmartVoice product journeys.

# **2\. Stakeholders, actors and channels**

| Actor | Description / responsibilities |
| :---- | :---- |
| Subscriber | Discovers, configures, purchases or manages SmartVoice services for their own line. |
| Celebrant/subscriber | Initiates, personalises, approves, authorises and manages BdayHype for their own mobile line. |
| Celebrant | Creates and receives the temporary birthday CRBT experience on their own line; previous/default profile is retained for expiry fallback. |
| MSME / business owner | Configures SmartBiz business identity, greetings, business hours and promotional messages. |
| Telemagic administrator | Configures tenants, products, prompts, service plans, operational settings and support access. |
| Operators | Provide USSD/SMS, charging, content management and subscriber profile/CRBT fulfilment capabilities. |
| AI service provider | Processes approved conversational prompts and returns language-generation results; not authoritative for transactions. |
| Support/operations | Investigates failed events, charges, media jobs, and provisioning attempts. |

| Channel | Purpose |
| :---- | :---- |
| USSD | Initial service discovery and selection; proposed code \*410\#. |
| SMS | Handoff link, notifications, missed-call lead follow-up and service status messages. |
| WhatsApp | Guided onboarding and subscriber text or voice input, clarification, preview, confirmation and support interactions. |
| Inbound voice / missed call | SmartBiz call reception/missed-call events and supported subscriber voice-input entry points; subject to channel/operator capabilities. |
| Operator APIs / CMS | Charging, content ingestion and CRBT/profile provisioning. |
| Admin interface | Internal configuration, monitoring and support; detailed UI scope to be confirmed. |

# **3\. Product overview**

## **3.1 NameTune**

**NameTune** enables a subscriber to create a personalised caller ringback experience. The proposal describes single-leg continuous audio, name/alias personalisation, cultural nuance handling, seasonal overlays and selectable style/music stems.

| Requirement ID | Priority | Functional requirement |
| :---- | :---- | :---- |
| NT-FR-001 | Must | The system shall allow a subscriber to initiate NameTune from the approved entry channel. |
| NT-FR-002 | Must | The system shall collect the subscriber's display name or street alias and validate the input against configured limits and content rules. |
| NT-FR-003 | Must | The system shall present only configured and licensed music/style options available for the tenant. |
| NT-FR-004 | Must | The system shall collect the subscriber's selected style and any required pronunciation or personalisation details. |
| NT-FR-005 | Must | The system shall present the applicable price, duration, and renewal terms before charging. |
| NT-FR-006 | Must | The system shall obtain and record explicit confirmation/opt-in before initiating a charge. |
| NT-FR-007 | Must | The system shall initiate audio generation or composition and track the job to completion or failure. |
| NT-FR-008 | Must | The system shall validate the generated media against the configured technical profile before ingestion. |
| NT-FR-009 | Must | The system shall submit accepted media and required metadata to the operator CMS using the approved interface. |
| NT-FR-010 | Must | The system shall request subscriber profile provisioning only after required media acceptance and successful commercial checks. |
| NT-FR-011 | Must | The system shall notify the subscriber of confirmed activation or a clear failure/pending state. |
| NT-FR-012 | Should | The system should support preview and re-generation within configured limits before final confirmation. |
| NT-FR-013 | Could | The system could support seasonal overlays, expanded presets, and richer personalisation after launch. |

## **3.2 SmartBiz**

SmartBiz provides an automated receptionist experience for MSMEs. The proposal describes a professional greeting, merchant-configured promotional audio, time-based routing/profile greetings and a missed-call SMS trigger after three unanswered rings (approximately nine seconds), including a WhatsApp/catalogue link.

| Requirement ID | Priority | Functional requirement |
| :---- | :---- | :---- |
| SB-FR-001 | Must | The system shall allow an authorised business owner to register or configure a business profile associated with an eligible operator line. |
| SB-FR-002 | Must | The system shall collect and validate business name, greeting details, and required business contact information. |
| SB-FR-003 | Must | The system shall allow selection or creation of a business greeting from approved audio options. |
| SB-FR-004 | Must | The system shall disclose the applicable plan price and duration and obtain explicit consent before charging. |
| SB-FR-005 | Must | The system shall activate the approved business greeting/profile through the operator provisioning interface. |
| SB-FR-006 | Must | The system shall support a configurable business-hours and out-of-hours greeting if the operator interface supports the required profile behaviour. |
| SB-FR-007 | Must | The system shall receive or derive an unanswered-call/missed-call event from an approved operator mechanism. |
| SB-FR-008 | Must | The system shall trigger an SMS follow-up to the caller when the configured missed-call rule is met. |
| SB-FR-009 | Must | The SMS shall contain approved business information and, where configured, a WhatsApp or catalogue link. |
| SB-FR-010 | Should | The system should allow the business owner to configure promotional messages and campaign windows. |
| SB-FR-011 | Could | The system could provide lead history, basic conversion analytics, and richer business self-service. |

## **3.3 BdayHype**

BdayHype allows a celebrant to purchase a temporary caller ringback experience for a celebrant. The proposal describes 24-hour and 72-hour passes, celebrant authorisation and airtime debit, temporary override of the celebrant's line and automatic fallback to the celebrant's default profile.

| Requirement ID | Priority | Functional requirement |
| :---- | :---- | :---- |
| BH-FR-001 | Must | The system shall allow a subscriber to initiate a BdayHype journey for their own eligible mobile line. |
| BH-FR-002 | Must | The system shall collect and validate the celebrant's own MSISDN, name, birthday details, and selected style/theme. |
| BH-FR-003 | Must | The system shall validate the subscriber's eligibility and CRBT capability with the relevant operator. |
| BH-FR-004 | Must | The system shall present the available validity options, including configured 24-hour and 72-hour plans, with price and duration before activation. |
| BH-FR-005 | Must | The system shall obtain the celebrant's explicit authorisation for the applicable charge on their own line or configured payment method. |
| BH-FR-006 | Must | The system shall record the celebrant, selected content, plan, price, consent, charge reference, and activation reference. |
| BH-FR-007 | Must | The system shall generate or assemble a personalised birthday hype audio using the celebrant's approved details and style. |
| BH-FR-008 | Must | The system shall allow the celebrant to preview the generated audio and request regeneration or approve it before activation. |
| BH-FR-009 | Must | The system shall activate the approved birthday audio as the celebrant's own temporary CRBT through the operator provisioning interface. |
| BH-FR-010 | Must | The system shall notify the celebrant of generation, charge and activation outcomes through the available channel. |
| BH-FR-011 | Must | The system shall track the selected validity period and expire the temporary BdayHype CRBT at the configured end time. |
| BH-FR-012 | Must | At expiry, the system shall apply the configured fallback behaviour, including restoration of the celebrant's previous/default CRBT where supported. |

# 

# **4\. End-to-end customer journeys**

## **4.1 USSD → SMS → WhatsApp journey**

![][image1]

1. Subscriber dials the approved USSD short code (\*410\# as proposed).

2. The USSD menu displays available SmartVoice products.

3. Subscriber selects a product.

4. Platform creates a short-lived, single-use, or otherwise protected handoff reference linked to the subscriber context.

5. The platform sends an SMS with an approved WhatsApp deep link.

6. Subscriber opens WhatsApp, and the platform correlates the incoming conversation with the selected product and handoff context.

7. The conversation orchestrator starts the relevant product workflow and collects required information.

8. The platform presents a summary, applicable price, duration, and terms.

9. Subscriber confirms; backend records consent and initiates the appropriate transaction.

10. The platform executes audio/media and operator fulfilment steps, then communicates the verified outcome.

## **4.2 WhatsApp AI conversation requirements**

| ID | Requirement |
| :---- | :---- |
| CONV-FR-001 | The system shall verify inbound webhook authenticity before accepting events. |
| CONV-FR-002 | The system shall acknowledge inbound webhook events within the provider's required response window and process them asynchronously. |
| CONV-FR-003 | The system shall deduplicate provider retries using a stable event identifier where available. |
| CONV-FR-004 | The system shall associate messages with the correct tenant, customer/MSISDN, conversation, and active product workflow. |
| CONV-FR-005 | The system shall retain workflow state so a customer can resume an interrupted journey within configured expiry rules. |
| CONV-FR-006 | The system shall use tenant/product-specific prompts, policies, and knowledge context. |
| CONV-FR-007 | The system shall restrict AI tool calls to explicitly registered backend operations with validated input schemas. |
| CONV-FR-008 | The system shall not treat generated AI text as proof of payment, subscription activation, or network provisioning. |
| CONV-FR-009 | The system shall provide safe fallback responses when the AI provider is unavailable or returns an invalid response. |
| CONV-FR-010 | The system shall format responses to comply with WhatsApp message and template constraints. |

# **5\. Functional requirements**

## **5.1 Tenant, product and configuration management**

| ID | Priority | Requirement |
| :---- | :---- | :---- |
| TEN-FR-001 | Must | The system shall maintain an operator/tenant record with status and a unique identifier. |
| TEN-FR-002 | Must | The system shall enable or disable products and channels per tenant. |
| TEN-FR-003 | Must | The system shall maintain tenant-specific service plans, prices, durations, and renewal settings. |
| TEN-FR-004 | Must | The system shall maintain tenant-specific integration credentials/configuration securely. |
| TEN-FR-005 | Must | The system shall isolate customer, conversation, asset, and transaction data by tenant. |
| TEN-FR-006 | Should | The system should allow controlled configuration of prompts, policies and knowledge sources per tenant/product. |

## **5.2 Subscription, charging and entitlement**

| ID | Requirement |
| :---- | :---- |
| CHG-FR-001 | The system shall disclose price, billing frequency, duration and auto-renewal terms before customer confirmation. |
| CHG-FR-002 | The system shall store consent evidence, including customer identifier, product/plan, timestamp, channel, and terms version. |
| CHG-FR-003 | The system shall create a unique transaction reference and idempotency key for each charge attempt. |
| CHG-FR-004 | The system shall distinguish pending, successful, failed, reversed, and unknown charging outcomes. |
| CHG-FR-005 | The system shall not activate a paid entitlement until the required successful charging result is confirmed, unless an approved alternative commercial rule exists. |
| CHG-FR-006 | The system shall support reconciliation of internal transactions against operator charging records. |
| CHG-FR-007 | The system shall prevent duplicate charges caused by webhook retries, worker retries, or repeated customer confirmation. |

## **5.3 Media and content management**

| ID | Requirement |
| :---- | :---- |
| MED-FR-001 | The system shall maintain a media job for each requested generated or selected audio asset. |
| MED-FR-002 | The system shall validate audio duration, format, sample rate, channel count and other operator-specified constraints. |
| MED-FR-003 | The system shall associate each media asset with tenant, product, customer/celebrant context, source job, and version. |
| MED-FR-004 | The system shall generate or validate the required metadata\_ingest.xml according to the operator-approved schema. |
| MED-FR-005 | The system shall submit the media and metadata to the approved CMS endpoint or secure SFTP location. |
| MED-FR-006 | The system shall record ingestion acknowledgements, rejection reasons, and resulting operator asset identifiers. |
| MED-FR-007 | The system shall prevent provisioning against a media asset that has not reached the required accepted/ready state. |

## **5.4 Provisioning and profile lifecycle**

| ID | Requirement |
| :---- | :---- |
| PROV-FR-001 | The system shall request CRBT/profile provisioning through the approved operator CMS provider operator service-delivery and provisioning platform interface. |
| PROV-FR-002 | The system shall persist each provisioning request and its correlation/reference identifier. |
| PROV-FR-003 | The system shall track submitted, pending, active, failed, expired, and restored states as applicable. |
| PROV-FR-004 | The system shall support status callbacks or polling according to the operator interface contract. |
| PROV-FR-005 | The system shall preserve and restore the previous/default profile for temporary BdayHype overrides. |
| PROV-FR-006 | The system shall reconcile expected service state with operator-reported state. |

# **6\. Business rules and validations**

| Rule ID | Business rule |
| :---- | :---- |
| BR-001 | A customer-facing price and service duration must be displayed before a charge is requested. |
| BR-002 | A BdayHype charge must be tied to explicit, recorded authorisation by the celebrant for their own line or configured payment method. |
| BR-003 | The celebrant's own MSISDN must be validated against the relevant operator's eligibility and CRBT rules before fulfilment. |
| BR-004 | An AI-generated response cannot change price, billing terms, entitlement or provisioning status. |
| BR-005 | A single customer action must not cause multiple successful charges or duplicate profile activation. |
| BR-006 | Only approved and licensed music, voice, and other media assets may be used. |
| BR-007 | A temporary BdayHype activation must not permanently replace or delete the celebrant's previous/default CRBT profile. |
| BR-008 | The platform must retain an auditable relationship between consent, charge, media asset, and provisioning operation. |
| BR-009 | A service is active only when the authoritative operator response confirms activation, not merely when a request is submitted. |
| BR-010 | Auto-renewal must only be enabled and executed where the plan terms and customer consent explicitly allow it. |

# **7\. Notifications and conversational requirements**

* USSD selection confirmation and SMS handoff message.

* WhatsApp welcome and resume message with the selected product context.

* Data collection prompts with clear validation and correction paths.

* A summary/preview step before any billable action.

* Explicit confirmation wording that identifies the amount, duration, and service.

* Payment pending, success, failure, and unknown-outcome messages that do not misrepresent transaction status.

* Audio generation and media ingestion status where the process is not immediate.

* Provisioning success, pending, or failure notifications.

* SmartBiz missed-call follow-up SMS with approved business content and link.

* BdayHype purchase confirmation and, where approved, celebrant notification.

# **8\. Integration requirements**

| System / interface | Functional purpose | Items to confirm |
| :---- | :---- | :---- |
| Operator USSD gateway | Present menu and capture product selection. | Session protocol, menu limits, timeout, callback/API contract, short-code approval. |
| Operator SMS gateway | Send WhatsApp handoff and notifications. | API, sender ID, delivery receipts, throughput, templates/content rules. |
| WhatsApp Cloud API | Receive and send conversational messages. | WABA ownership, webhook setup, templates, opt-in, rate limits and policy constraints. |
| SDP ParlayX / REST Charging API | Airtime charging and subscription debits. | Authentication, charge/query/reversal operations, idempotency, response codes, timeout semantics. |
| operator content management system (CMS) | Ingest generated audio and metadata. | SFTP/REST contract, file naming, metadata schema, acknowledgement, rejection and asset ID. |
| Operator CMS provider operator service-delivery and provisioning platform | Bind or override subscriber CRBT profile. | Provision/query/deactivate/restore operations, profile precedence, expiry and callback/polling. |
| Missed-call event source | Trigger SmartBiz follow-up after unanswered calls. | Event availability, ring threshold, caller/callee identifiers, delivery latency and duplicate events. |
| AI/LLM provider | Natural language interpretation and response generation. | API contract, data processing terms, latency, quotas, retention and fallback. |
| Audio synthesis provider/engine | Generate speech/music composite audio. | Voice rights, model licensing, output format, capacity, latency, unit cost and moderation. |

# **9\. Exception handling**

| Scenario | Expected functional behaviour |
| :---- | :---- |
| Duplicate webhook | Acknowledge safely; do not repeat the business action. Return or reuse the original processing result. |
| Out-of-order message | Use conversation/workflow versioning and reject or safely reconcile stale actions. |
| AI provider timeout | Use deterministic fallback prompts; preserve state; do not lose the event. |
| Charging timeout / unknown result | Mark outcome unknown/pending; query or reconcile before retrying a new debit. |
| Charging failure | Do not activate paid service; communicate failure and provide a safe retry path. |
| Audio generation failure | Retain job and reason; allow bounded retry or alternative approved audio; do not provision missing media. |
| CMS ingestion rejection | Capture rejection reason; alert operations; correct media/metadata before resubmission. |
| Provisioning failure | Mark failure; avoid claiming activation; follow approved compensation/refund policy. |
| BdayHype expiry job failure | Alert operations and retry restoration; preserve original profile reference and escalate if restoration remains unresolved. |
| WhatsApp delivery failure | Record provider response; retry according to policy; use approved alternate notification only if available. |

# **10\. Non-functional requirements**

| Category | Requirement/target to confirm |
| :---- | :---- |
| Availability | Define launch SLO and support window with the relevant operator; no numerical target is assumed in this baseline. |
| Performance | Webhook acknowledgement must meet WhatsApp/provider requirements; expensive AI/media work must be asynchronous. |
| Scalability | Support configurable worker concurrency, queue back-pressure and provider rate limits for festive traffic. |
| Reliability | Durable event processing, idempotency, retries, dead-letter handling and replay controls. |
| Security | TLS, secrets management, webhook signature validation, least privilege, admin RBAC and tenant isolation. |
| Privacy | Collect only required customer data; confirm retention, deletion, data residency and processor requirements with the relevant operator. |
| Auditability | Record actor, tenant, timestamp, action, consent, transaction references and provisioning outcomes. |
| Maintainability | Product workflows and operator adapters must be independently configurable/testable. |
| Observability | Structured logs, metrics, traces/correlation IDs, queue depth and failure alerts. |
| Accessibility/usability | Conversational wording should be concise, understandable and usable on common mobile devices. |

# **11\. Acceptance criteria and UAT**

The following are minimum end-to-end acceptance scenarios. Detailed test data, test MSISDNs, expected operator response codes, and screenshots/log evidence must be agreed with the relevant operator before UAT.

| Test ID | Scenario | Pass condition |
| :---- | :---- | :---- |
| UAT-001 | USSD service discovery and product selection | Subscriber can enter the menu, select an enabled product, and receive the correct handoff SMS. |
| UAT-002 | WhatsApp handoff and context correlation | WhatsApp session is associated with the correct subscriber and selected product without exposing another customer's context. |
| UAT-003 | NameTune successful activation | Customer confirms terms; one charge is recorded; valid media is accepted by CMS; operator confirms profile activation; customer is notified. |
| UAT-004 | NameTune failed charge | No paid entitlement or profile activation occurs; customer receives accurate failure information. |
| UAT-005 | SmartBiz onboarding | Business profile and greeting are saved, charged where applicable, and provisioned successfully. |
| UAT-006 | SmartBiz missed-call trigger | A qualifying unanswered call triggers one approved follow-up SMS with the correct business link/content. |
| UAT-007 | Celebrant approves generated audio and authorises the charge; the audio is activated as the celebrant's own temporary CRBT, and the previous/default profile remains recoverable. | Celebrant approves generated audio and authorises the charge; the audio is activated as the celebrant's own temporary CRBT, and the previous/default profile remains recoverable. |
| UAT-008 | At expiry, the celebrant's temporary birthday experience ends, and the configured previous/default profile fallback is applied; outcome is recorded. | At expiry, the temporary experience is removed, and the prior/default profile is restored; outcome is recorded. |
| UAT-009 | Duplicate inbound event | Repeated webhook does not cause duplicate messages, charges, or provisioning. |
| UAT-010 | Operator timeout / unknown result | System does not blindly repeat a charge or report success; it queries/reconciles and communicates pending state. |
| UAT-011 | AI provider unavailable | Customer receives a safe fallback and can resume; no business transaction is falsely completed. |
| UAT-012 | Tenant boundary | A user/session in one tenant cannot access another tenant's customer, prompt, asset or transaction data. |

# **12\. Open questions and traceability**

| Open item | Required clarification |
| :---- | :---- |
| Launch product set | Confirm whether all three products are required on day one or may be phased. |
| USSD code and menu | Confirm \*410\#, menu labels, session limits, and operator approval. |
| Pricing and renewal | Confirm final prices, validity, auto-renewal, cancellation and refund rules. Proposal examples are not treated as final tariffs. |
| Audio specifications | Confirm exact WAV profile; proposal mentions 30-second linear PCM WAV, 8/16 kHz mono, and metadata\_ingest.xml. |
| Missed-call event | Confirm whether the relevant operator supplies a missed-call event/API or whether another network capability is required. |
| Provisioning semantics | Confirm temporary override, profile preservation and expiry/fallback operations. |
| Consent and privacy | Confirm approved opt-in language, data retention and regulatory requirements. |
| WhatsApp setup | Confirm account ownership, templates, approved message categories and opt-in model. |

Traceability: requirement IDs in this FRD should be mapped to technical components, API contracts, database entities/migrations, test cases and release evidence in the Technical Specification and delivery tracker.

[image1]: <data:image/png;base64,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>