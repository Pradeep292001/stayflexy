# Smartflexi Master Architecture Document

**Version:** v1.0.0 (Preserving Platform v15.0.0 Epoch)  
**Date:** 2026-06-14  
**Author:** Antigravity Global Architecture Authority  
**Purpose:** Single source of truth and comprehensive onboarding reference for the Smartflexi Enterprise Platform.

---

## 1. Platform Overview

### 1.1 Project Vision
Smartflexi is a generalized, high-concurrency, multi-tenant vertical cloud ecosystem platform. Initially built as an enterprise-grade hospitality SaaS platform, it has evolved into a self-organizing coordination network capable of orchestrating human workflows, autonomous agent loops, data streams, and distributed multi-region cloud infrastructures across six target verticals: Hospitality, Healthcare, Logistics, Retail, Education, and Real Estate.

### 1.2 Evolution History and Version Timeline
The platform has evolved through successive strategic eras:

| Stage | Version | Strategic Epoch Name | Core Focus & Milestones |
| :--- | :--- | :--- | :--- |
| **Stage 1** | v5.0.0 | Enterprise Smartflexi Clone | Hardening the core PMS/SaaS hospitality system (bookings, inventory, billing). |
| **Stage 2** | v6.0.0 | Global Hospitality Cloud Platform | Transitioning to an independent, globally scaling cloud platform. |
| **Stage 3** | v7.0.0 | Hospitality Super Platform | Serving as an operating system for hotels, resorts, hostels, and vacation rentals. |
| **Stage 4** | v8.0.0 | Autonomous Hospitality Cloud | Introducing autonomous AI agents, tool systems, and self-healing remediations. |
| **Stage 5** | v9.0.0 | Industry Intelligence Network | Enforcing data privacy benchmarks via Federated Intelligence. |
| **Stage 6** | v10.0.0 | Vertical Cloud Ecosystem Platform | Modularizing into six target industry packs (Healthcare, Logistics, Retail). |
| **Stage 7** | v11.0.0 | Autonomous Enterprise OS | Orchestrating human and agent actions under a unified compliance engine. |
| **Stage 8** | v12.0.0 | Digital Civilization Infrastructure | Designing global knowledge graphs and procedural memory structures. |
| **Stage 9** | v14.0.0 | Interplanetary Coordination Network | Deploying delay-tolerant vector clocks and causal conflict resolution. |
| **Stage 10**| v15.0.0 | Universal Autonomous Intelligence Fabric | Creating a scale-free mesh for self-organizing intelligence. |

---

## 2. System Architecture

Smartflexi employs a microservices architecture deployed on Kubernetes, decoupled by a Kafka event bus, and backed by a partitioned database layer.

### 2.1 High-Level Architecture Diagram
```mermaid
graph TD
    Ingress[Ingress API Gateway] --> Core[Auth / Organization / Hotel / Room Core]
    Ingress --> Broker[Ecosystem Event Broker]
    
    subgraph Services Stack
        Core --> Booking[Booking Service]
        Core --> Inventory[Inventory Service]
        Core --> Payment[Payment Service]
        Core --> ML[ML Service]
        Core --> Workflow[Workflow Service]
    end
    
    Broker --> Kafka[Kafka Message Broker]
    Kafka --> Analytics[Analytics Service]
    Kafka --> Notification[Notification Service]
    Kafka --> OTASync[OTA Service]
    
    subgraph Data Platform
        Postgres[(PostgreSQL RDS Partitioned)]
        Redis[(Redis Idempotency & Cache)]
    end
    
    Services Stack --> Postgres
    Services Stack --> Redis
```

### 2.2 Domain Boundaries and Service Ownership
*   **Identity & Tenants Domain:** Scoped to `auth-service` and `organization-service`. Owns user accounts, corporate memberships, security policies, and tenant configurations.
*   **Property Operations Domain:** Scoped to `hotel-service`, `inventory-service`, `search-service`, and `ota-service`. Owns properties, room types, allocations, OTA channel links, and Search engine lookups.
*   **Transaction Domain:** Scoped to `booking-service` and `payment-service`. Owns booking status state machines, invoices, transactions, and refund ledgers.
*   **Automation Domain:** Scoped to `workflow-service`, `ml-service`, `pricing-engine-service`, and `revenue-management-service`. Owns pricing strategies, dynamic revenue optimization models, custom automation scripts, RAG, and AI agent registries.
*   **Ecosystem Domain:** Scoped to `developer-platform-service` and `public-api-service`. Owns sandbox setups, plugin registries, and third-party developer APIs.

---

## 3. Backend Architecture

### 3.1 auth-service
*   **Purpose:** Manages system-wide authentication and authorization.
*   **Responsibilities:** Account creation, JWT token generation, permission verification, and password hashing.
*   **APIs:** `POST /api/v1/auth/login`, `POST /api/v1/auth/register`, `POST /api/v1/auth/logout`.
*   **Events Produced:** `user.authenticated`, `user.registered`.
*   **Events Consumed:** None.
*   **Database Ownership:** PostgreSQL table: `users`, `sessions`.
*   **Dependencies:** `shared-auth`, `shared-database`, Redis (session cache).

### 3.2 organization-service
*   **Purpose:** Manages corporate structures and billing groups.
*   **Responsibilities:** Enforcing vertical isolation scopes and tenant boundaries.
*   **APIs:** `POST /organizations`, `GET /organizations/:id`, `PATCH /organizations/:id`.
*   **Events Produced:** `organization.created`, `tenant.flag_updated`.
*   **Events Consumed:** None.
*   **Database Ownership:** PostgreSQL table: `organizations`, `tenants`.
*   **Dependencies:** `shared-database`.

### 3.3 hotel-service
*   **Purpose:** Exposes property information and configurations.
*   **Responsibilities:** Tracking properties, time zones, geo-locations, and contact channels.
*   **APIs:** `POST /hotels`, `GET /hotels/:id`, `PATCH /hotels/:id`.
*   **Events Produced:** `hotel.created`, `hotel.updated`.
*   **Events Consumed:** None.
*   **Database Ownership:** PostgreSQL table: `hotels`.
*   **Dependencies:** `shared-database`.

### 3.4 inventory-service
*   **Purpose:** Tracks room availability and category allocations.
*   **Responsibilities:** Locking room categories, releasing locks on cancellation, and tracking dates.
*   **APIs:** `GET /inventory/availability`, `POST /inventory/lock`, `POST /inventory/release`.
*   **Events Produced:** `inventory.reserved`, `inventory.released`.
*   **Events Consumed:** `booking.created`, `booking.cancelled`.
*   **Database Ownership:** PostgreSQL table: `inventories`, `room_locks`.
*   **Dependencies:** Redis (distributed locks), `shared-database`, Kafka.

### 3.5 booking-service
*   **Purpose:** Directs booking creation and management workflows.
*   **Responsibilities:** Coordinating checkout times and managing guest check-ins.
*   **APIs:** `POST /bookings`, `GET /bookings/:id`, `PATCH /bookings/:id/cancel`.
*   **Events Produced:** `booking.created`, `booking.cancelled`, `booking.completed`.
*   **Events Consumed:** `payment.completed`, `payment.failed`, `inventory.reserved`.
*   **Database Ownership:** PostgreSQL table: `bookings`, `guests`.
*   **Dependencies:** `shared-database`, Kafka.

### 3.6 payment-service
*   **Purpose:** Charges transaction transactions and maintains invoice records.
*   **Responsibilities:** Enforcing idempotency keys and generating refund files.
*   **APIs:** `POST /payments/charge`, `POST /payments/refund`, `GET /invoices/:id`.
*   **Events Produced:** `payment.completed`, `payment.failed`.
*   **Events Consumed:** `booking.created`, `booking.cancelled`.
*   **Database Ownership:** PostgreSQL table: `invoices`, `transactions`.
*   **Dependencies:** Stripe/Adyen SDK, Redis (idempotency locks), `shared-database`, Kafka.

### 3.7 ota-service
*   **Purpose:** Connects Smartflexi with Online Travel Agencies (e.g. Booking.com, Expedia).
*   **Responsibilities:** Synchronizing pricing and availability changes.
*   **APIs:** `POST /ota/sync-status`, `POST /ota/channels/register`.
*   **Events Produced:** `ota.sync.completed`.
*   **Events Consumed:** `inventory.reserved`, `inventory.released`, `booking.created`.
*   **Database Ownership:** PostgreSQL table: `channel_links`, `ota_logs`.
*   **Dependencies:** `shared-database`, Kafka.

### 3.8 analytics-service
*   **Purpose:** Generates KPIs and tracking dashboards.
*   **Responsibilities:** Tracking RevPAR (Revenue Per Available Room), ADR (Average Daily Rate), occupancy, and check-in volumes.
*   **APIs:** `GET /analytics/occupancy`, `GET /analytics/revpar`, `GET /analytics/adr`.
*   **Events Produced:** `analytics.updated`.
*   **Events Consumed:** `booking.created`, `payment.completed`, `inventory.reserved`.
*   **Database Ownership:** ClickHouse / TimescaleDB replica tables.
*   **Dependencies:** `shared-database`, Kafka.

### 3.9 notification-service
*   **Purpose:** Dispatches notification alerts (email, SMS, push notifications).
*   **Responsibilities:** Parsing template configurations and sending transactional confirmation emails.
*   **APIs:** `POST /notifications/send`.
*   **Events Produced:** `notification.sent`.
*   **Events Consumed:** `booking.created`, `booking.cancelled`, `payment.completed`.
*   **Database Ownership:** None.
*   **Dependencies:** SendGrid / Twilio SDK, Kafka.

### 3.10 workflow-service
*   **Purpose:** Orchestrates business automations.
*   **Responsibilities:** Triggering rule-based task schedules (e.g. housekeeping dispatch, automated check-out notifications).
*   **APIs:** `POST /workflows/register`, `POST /workflows/trigger`.
*   **Events Produced:** `workflow.started`, `workflow.completed`.
*   **Events Consumed:** `booking.created`, `booking.completed`.
*   **Database Ownership:** PostgreSQL table: `workflows`, `automation_rules`.
*   **Dependencies:** `shared-database`, Kafka.

### 3.11 revenue-management-service
*   **Purpose:** Optimizes rates based on market demand.
*   **Responsibilities:** Generating dynamic pricing recommendations.
*   **APIs:** `GET /revenue/optimize`, `POST /revenue/rules`.
*   **Events Produced:** `revenue.rates_updated`.
*   **Events Consumed:** `booking.created`, `analytics.updated`.
*   **Database Ownership:** PostgreSQL table: `pricing_strategies`, `demand_forecasts`.
*   **Dependencies:** `shared-database`.

### 3.12 pricing-engine-service
*   **Purpose:** Evaluates pricing rules and schedules.
*   **Responsibilities:** Computing seasonal prices and discount eligibility.
*   **APIs:** `POST /pricing/calculate`.
*   **Events Produced:** None.
*   **Events Consumed:** None.
*   **Database Ownership:** PostgreSQL table: `pricing_rules`.
*   **Dependencies:** `shared-database`.

### 3.13 search-service
*   **Purpose:** Powers search index queries.
*   **Responsibilities:** Indexing properties and rooms for fast lookups.
*   **APIs:** `GET /search/rooms`.
*   **Events Produced:** None.
*   **Events Consumed:** `hotel.created`, `room.created`, `inventory.released`.
*   **Database Ownership:** Elasticsearch / OpenSearch indexes.
*   **Dependencies:** Elasticsearch.

### 3.14 public-api-service
*   **Purpose:** Exposes public endpoints to third-party users.
*   **Responsibilities:** Validating API keys and enforcing rate limits.
*   **APIs:** Exposes proxies to booking, inventory, and hotel endpoints.
*   **Events Produced:** None.
*   **Events Consumed:** None.
*   **Database Ownership:** PostgreSQL table: `api_keys`.
*   **Dependencies:** Redis (rate limits), `shared-database`.

### 3.15 developer-platform-service
*   **Purpose:** Manages developer integrations and sandboxes.
*   **Responsibilities:** Providing isolated sandbox databases and registers extensions.
*   **APIs:** `POST /developer/sandbox/provision`, `POST /developer/plugins`.
*   **Events Produced:** `plugin.registered`, `plugin.updated`.
*   **Events Consumed:** None.
*   **Database Ownership:** PostgreSQL table: `plugins`, `sandboxes`.
*   **Dependencies:** `shared-database`.

---

## 4. Event-Driven Architecture

Smartflexi decouples microservices using an event-driven model backed by Apache Kafka.

### 4.1 Kafka Topics & Flow Map
*   **`booking.created`:** Produced by `booking-service` -> Consumed by `inventory-service`, `payment-service`, `notification-service`.
*   **`inventory.reserved`:** Produced by `inventory-service` -> Consumed by `booking-service`, `ota-service`.
*   **`payment.completed`:** Produced by `payment-service` -> Consumed by `booking-service`, `analytics-service`, `notification-service`.

### 4.2 Saga Flows & Orchestration
The booking workflow follows an asynchronous choreography Saga pattern:

```mermaid
sequenceDiagram
    participant B as Booking Service
    participant I as Inventory Service
    participant P as Payment Service
    participant N as Notification Service
    
    B->>I: Publish: booking.created
    activate I
    I-->>I: Lock Room Allocation
    I->>B: Publish: inventory.reserved
    deactivate I
    
    B->>P: Trigger: payment.completed
    activate P
    P-->>P: Process Transaction Charge
    P->>B: Publish: payment.completed
    deactivate P
    
    B->>N: Trigger Notification Confirm
    activate N
    N-->>N: Send Email
    deactivate N
```

*   **Compensating Transactions:** If `payment-service` fails, it publishes a `payment.failed` event. This triggers a compensating transaction in `inventory-service` (`inventory.released`) and cancels the pending booking in `booking-service`.

### 4.3 Retry Mechanisms & Dead-Letter Queues (DLQs)
*   **Retry Loop:** Failed messages are retried up to 3 times with exponential backoff.
*   **Dead-Letter Topic:** Persistent failures are routed to `.dlq` topics (e.g. `booking.created.dlq`) for manual SRE intervention.

### 4.4 Idempotency Strategy
*   All Kafka message handlers verify the incoming message ID against a Redis cache (`event:processed:<id>`) using an atomic check-and-set operation (`NX`) to prevent duplicate execution.

---

## 5. Database Architecture

### 5.1 PostgreSQL Partitioning
The PostgreSQL (v16) database is partitioned using a combination of **Hash Partitioning** (by `organizationId` for tenant isolation) and **Range Partitioning** (by `createdAt` for historical booking ledgers).

### 5.2 Prisma Splits & Indexing
Prisma schemas are split into individual files under `src/database/prisma/schema/*.prisma` to simplify version control:
*   **Indexes:** Core indices are defined on query path foreign keys:
    *   `bookings`: Index on `(hotelId, checkIn, checkOut)` to optimize room lookups.
    *   `inventories`: Index on `(hotelId, roomType, date)`.
*   **Read/Write Separation:** Write queries route directly to the primary PostgreSQL instance, while read queries are load-balanced across read replicas.

---

## 6. Redis Caching & Lock Infrastructure

Redis manages rate limits, session caches, and distributed lock locks:
*   **Distributed Locks:** Room locks in `inventory-service` are implemented using Redlock:
    ```typescript
    await redis.set(`lock:room:${hotelId}:${roomType}:${date}`, 'locked', 'NX', 'PX', 5000);
    ```
*   **Idempotency Keys:** Payment requests check Redis keys (`payment:idempotency:<key>`) to prevent duplicate transactions.
*   **TTL Strategy:** 
    *   Dynamic rate limiting metrics: 60-second sliding window.
    *   Room locks: 5-second TTL.
    *   Search index cache: 300-second TTL.

---

## 7. API Gateway & Ingress Routing

The API Gateway is configured using Kubernetes Ingress rules and manages ingress traffic routing:
*   **Routing Pathing:**
    *   `/api/v1/auth/*` -> `auth-service:3001`
    *   `/api/v1/organizations/*` -> `organization-service:3002`
    *   `/api/v1/bookings/*` -> `booking-service:3005`
*   **Authentication Propagation:** The gateway validates incoming JWT tokens and injects verified tenant details into headers (`X-Tenant-Id`, `X-User-Roles`) before routing requests to downstream microservices.
*   **Rate Limiting:** Sliding-window rate limit checks are enforced at the gateway layer using Redis bucket tracking.

---

## 8. Frontend Portal Architecture

The frontend client applications are built using Next.js (App Router) and React (v19):
*   **Folder Structure:**
    ```text
    apps/admin-web/
    ├── src/
    │   ├── app/           # App Router pages & routes
    │   ├── components/    # Reusable shared components
    │   ├── hooks/         # Custom React hooks
    │   ├── store/         # Zustand global state stores
    │   └── infrastructure/# API clients & WebSocket connection handlers
    ```
*   **State Management:**
    *   **Zustand:** Manages UI states, current active hotel context, and auth session variables.
    *   **TanStack Query:** Manages server cache states, background data pre-fetching, and mutation invalidation hooks.
*   **WebSocket Architecture:** Exposes a persistent socket loop back to `api-gateway` to stream real-time events (e.g. `booking.created` alerts) directly to the UI without requiring page refreshes.

---

## 9. AI Native Platform Architecture

The AI layer is structured around the `MLService` agent ecosystem:
*   **Universal Agent Platform:** Registers planners, executors, reviewers, governance, and learning agents. Routes tasks based on capabilities and scale scopes.
*   **Universal Memory System:** Implements semantic context indexing, episodic run history logs, and procedural memory recipes to resolve system failures.
*   **RAG Architecture:** Indexes SOP documentation and incident records to guide agent self-healing workflows.
*   **Evaluation Framework:** Evaluates accuracy and safety to optimize prompts dynamically based on performance metrics.

---

## 10. Observability Strategy

The platform implements open telemetry instrumentation across all layers:
*   **OpenTelemetry:** Collects distributed trace maps across service hops (HTTP and Kafka) and sends them to Tempo.
*   **Prometheus & Grafana:** Monitors system metrics, connection pool depths, and event processing latencies.
*   **Loki:** Aggregates logs from all container namespaces.

---

## 11. Kubernetes Deployment Topology

Downstream microservices are managed in Kubernetes (AWS EKS):
*   **Namespaces:** Isolated under the `smartflexi` namespace.
*   **Horizontal Pod Autoscaler (HPA):** Configured to scale pod replicas (up to 10) when CPU utilization exceeds 75%.
*   **Ingress Controller:** Employs NGINX Ingress to handle path routing and TLS termination.

---

## 12. Security Model

*   **JWT & Authentication:** Cryptographically signs tokens using asymmetric RS256 keys. Exposes token revocations using Redis blacklist lookups.
*   **Role-Based Access Control (RBAC):** Validates user scopes (e.g. `READ_REVENUE`, `WRITE_BOOKINGS`) at both the Gateway and individual service layers.
*   **Service-to-Service Authentication:** downstream calls require authenticated mTLS certificates managed by Istio service meshes.

---

## 13. Multi-Region Replication & Failover

*   **Database Replication:** PostgreSQL database uses multi-region active-passive replication.
*   **Replication Broker:** The `MultiRegionReplicationBroker` replicates critical event packets across global regions (e.g. `us-east-1`, `eu-west-1`).
*   **GeoDNS Routing:** Route 53 routes client traffic to the nearest regional gateway based on latency, falling back to healthy nodes during failures.

---

## 14. CI/CD Pipeline

We employ GitHub Actions to automate our deployment workflows:
```text
[ Git Commit/Push ]
       │
       ▼
[ Lint & Prettier Check ]
       │
       ▼
[ Unit & Integration Test Suites ]
       │
       ▼
[ Docker Multi-Stage Image Build ]
       │
       ▼
[ Push to Amazon ECR Repository ]
       │
       ▼
[ Helm Upgrade Deploy to EKS Namespace ]
```

---

## 15. Disaster Recovery Runbook

### 15.1 Database Failure Procedure
1.  **Detect:** Prometheus triggers alerts when database latency spikes or connection pool queries fail.
2.  **Redirect:** The DNS router redirects write traffic to the read replica cluster.
3.  **Promote:** AWS RDS promotes the passive read replica in the standby zone to primary.
4.  **Recover:** SRE operators run recovery scripts to restore the failed primary instance as a replica node.

### 15.2 Chaos Remediation
When container crashes occur, Kubernetes self-healing probes automatically restart pods. The event broker buffers pending messages in delay-tolerant Kafka queues to prevent data loss.

---

## 16. Complete Repository Tree

```text
C:\Smartflexi/
├── apps/
│   ├── admin-web/                 # Admin client control panel app
│   ├── corporate-portal/          # B2B corporate client reservation app
│   ├── housekeeping-portal/       # Housekeeping task portal
│   ├── staff-portal/              # Hotel staff check-in app
│   └── shared-design-system/      # Shared React components & CSS styling
├── services/
│   ├── auth-service/              # Authentication backend
│   ├── organization-service/      # Tenant & corporate management
│   ├── hotel-service/             # Property configuration service
│   ├── inventory-service/         # Room lock & availability service
│   ├── booking-service/           # Booking state machine engine
│   ├── payment-service/           # Idempotent invoice & charging service
│   ├── ota-service/               # OTA sync channel manager
│   ├── analytics-service/         # Analytical metric aggregator
│   ├── notification-service/      # Email & SMS dispatcher
│   ├── workflow-service/          # Cron task & automation executor
│   ├── ml-service/                # RAG, model registries, agent OS, and interplanetary networks
│   ├── public-api-service/        # Third-party developer API Gateway
│   └── developer-platform-service/# Extension registry & sandbox provider
├── packages/
│   ├── shared-auth/               # Shared JWT validators
│   ├── shared-config/             # Shared Env load configs
│   ├── shared-database/           # Common Prisma client wrapper
│   ├── shared-errors/             # Unified HTTP error boundaries
│   ├── shared-events/             # Common Kafka pub/sub client helper
│   ├── shared-logger/             # Pino logging wrapper
│   ├── shared-observability/      # OpenTelemetry tracers
│   ├── shared-types/              # Common domain interface entities
│   └── shared-validation/         # Zod contract validators
├── infrastructure/
│   ├── kubernetes/                # K8s YAML deployment manifests
│   ├── terraform/                 # Terraform AWS provision files
│   ├── deployment/                # Production Helm charts
│   └── monitoring/                # Prometheus & Grafana dashboard manifests
├── src/
│   └── database/
│       ├── prisma/                # Multi-file split schemas
│       │   ├── schema/
│       │   └── schema.prisma
│       └── seeders/               # Test data seeds script
├── docker-compose.yml             # Base container local compose
├── package.json                   # Monorepo packages root
└── tsconfig.json                  # Root TSConfig
```

---

## 17. Core Architectural Design Decisions (ADRs)

*   **Sagas over Orchestrated 2PC:** Choreographed Kafka Sagas were chosen instead of Two-Phase Commits to maximize transaction throughput and prevent locks across distributed databases.
*   **Split Prisma Schemas:** Prisma split schema configuration simplifies multi-team development in a monorepo by avoiding conflicts in a single schema file.
*   **Sliding Window Rate Limiter:** Employs Redis sliding window logs to prevent API gateway resource starvation under heavy load.
*   **Vector Clocks for Syncing:** Utilizes causal Vector Clocks in interplanetary coordination scenarios to handle eventual consistency conflict resolutions without centralized server locks.
