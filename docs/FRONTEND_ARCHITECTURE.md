# Smartflexi Enterprise Frontend & PMS UI Architecture (v4.0.0)

This document certifies the frontend architecture design, folder layouts, state/API strategies, and integration guidelines for the Smartflexi Enterprise Admin Web and Property Management System (PMS) portals.

---

## 1. Frontend Monorepo Architecture

The Smartflexi frontend layer is designed as a modular monorepo using npm workspaces and Next.js App Router, sharing reusable components, hooks, and styles via a shared design system workspace.

```mermaid
graph TD
    A[Root Workspace: package.json] --> B[apps/shared-design-system]
    A --> C[apps/admin-web]
    A --> D[apps/staff-portal]
    A --> E[apps/housekeeping-portal]
    A --> F[apps/corporate-portal]
    
    C -->|depends on| B
    D -->|depends on| B
    E -->|depends on| B
    F -->|depends on| B
```

*   **Loose Coupling:** Each micro-frontend portal runs independently, permitting separate team ownership and isolated deployments.
*   **Unified Brand Guidelines:** Reusable atoms, tokens, and layouts are managed inside `@smartflexi/shared-design-system` to enforce consistency.

---

## 2. Directory Folder Structure

Each workspace follows Next.js App Router directories, using TypeScript strict mode.

```
Smartflexi/
├── apps/
│   ├── shared-design-system/         # Design system package
│   │   ├── src/
│   │   │   ├── components/           # Button.tsx, Card.tsx, Input.tsx
│   │   │   ├── store.ts              # Global theme Zustand store
│   │   │   └── index.ts              # Exports entry point
│   │   ├── tailwind.config.js        # Shared Tailwind preset
│   │   └── package.json
│   │
│   ├── admin-web/                    # Portal for Hotel Operators & Managers (Port 4001)
│   │   ├── src/
│   │   │   ├── app/                  # Next.js App Router routes & layouts
│   │   │   ├── components/           # Dashboard layout & widgets
│   │   │   └── hooks/                # Custom TanStack query hooks
│   │   └── package.json
│   │
│   ├── staff-portal/                 # Portal for Front Desk & Check-in (Port 4002)
│   ├── housekeeping-portal/          # Portal for Cleaning & Room Status (Port 4003)
│   └── corporate-portal/             # Portal for Corporate Bookings (Port 4004)
```

---

## 3. State Management Strategy

Smartflexi decouples transient client-side UI states from persistent server cache states.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          SMARTFLEXI FRONTEND STATE                       │
├────────────────────────────────────┬────────────────────────────────────┤
│           Transient UI             │          Persistent Server         │
│         (Zustand Stores)           │          (TanStack Query)          │
├────────────────────────────────────┼────────────────────────────────────┤
│ • Dark/Light Mode Theme            │ • Reservation lists & status       │
│ • Selected Organization/Tenant ID  │ • Room occupancy status & metrics  │
│ • Active Hotel/Property ID         │ • Cleaning tasks queue             │
│ • Sidebar expand/collapse state    │ • Forecast models & target values  │
└────────────────────────────────────┴────────────────────────────────────┘
```

1.  **Zustand (Client UI State):** Extremely lightweight, reactive, and hook-friendly. Provides instant state synchronization for organization switching and hotel switching.
2.  **TanStack Query (Server Cache State):** Automates background revalidation, cache eviction, loading/error flags, and request deduplication when polling or updating reservations.
3.  **React Hook Form + Zod (Form State):** Enforces client-side validation logic (e.g. check-in date validation, price constraints) before firing API payloads.

---

## 4. API Layer Strategy

The API client layer utilizes axios/fetch wrapped with security, tenant, and tracing interceptors:

*   **Tenant Headers:** Every outgoing request is intercepted and injected with `X-Organization-Id` and `X-Hotel-Id` based on the active Zustand context.
*   **Correlation Tracing:** Gateway correlation IDs (`X-Correlation-Id`) are generated on the client and sent to track requests end-to-end through Jaeger in the backend.
*   **Real-time Updates:** Integrated with `socket.io-client` connecting to the API Gateway's WebSocket endpoints to stream real-time events (e.g. `room.cleaned`, `occupancy.updated`).

---

## 5. Routing Strategy

Next.js App Router features nested layouts for clean interface segregation:

*   **Dynamic Route Scoping:** Routes are prefixed with tenant identifiers, e.g., `/[orgId]/[hotelId]/dashboard`, permitting bookmarkable browser states and native history navigation.
*   **Authentication Guards:** Next.js Middleware intercepts routes under `/dashboard/*` to verify JWT presence, token expiration, and role permissions.
*   **Role-Based Redirection:** Authenticated users are automatically routed to their respective dashboards based on JWT claims (e.g., housekeeping users redirected to `housekeeping-portal`).

---

## 6. Component Hierarchy

Standard admin interfaces follow a clean layout hierarchy:

```
RootLayout (Providers: QueryClient, Auth, Theme)
 └── AppShell (Sidebar & Collapsible Navigation)
      ├── TopNav (Org/Hotel Selector, User profile dropdown, Theme Toggle)
      └── MainContentArea (Scrollable dynamic wrapper)
           └── DashboardGrid (Responsive Grid Layout)
                ├── MetricCard (Summary statistics & trends)
                ├── InteractiveChart (Data visualizations)
                └── RealTimeLog (WebSocket event ticker)
```

---

## 7. Design System Strategy

*   **Tailwind CSS + Tailwind CSS Preset:** Color palettes (HSL variables), spacing, borders, shadows, and animations are shared via `@smartflexi/shared-design-system/tailwind.config`.
*   **Shadcn UI + Radix Primitives:** Built-in accessibility (WAI-ARIA compliance, screen reader support, keyboard navigation) comes pre-configured via Radix UI primitives.
*   **Multi-tenant Branding:** CSS variables (like `--primary` and `--radius`) are configured dynamically at root layouts based on organization metadata to apply custom white-labeled themes.

---

## 8. Testing Strategy

*   **Unit & Component Testing:** Jest + React Testing Library verify hooks, form validation logic, and component behaviors under user interactions.
*   **E2E Testing:** Playwright suites simulate checkout workflows, organization-switching behavior, and real-time cleaning updates.

---

## 9. Deployment Strategy

*   **Docker Multi-stage Builds:** Standardized Dockerfiles for each portal package compile static Next.js artifacts and serve them via an optimized Node.js process or Nginx server.
*   **Subdomain routing via Ingress:** 
    *   `admin.smartflexi.com` -> `admin-web` service pod
    *   `desk.smartflexi.com` -> `staff-portal` service pod
    *   `housekeeping.smartflexi.com` -> `housekeeping-portal` service pod
    *   `corporate.smartflexi.com` -> `corporate-portal` service pod

---

## 10. Architecture Certification: ✅ CERTIFIED

The enterprise dynamic admin portal and PMS web UI architecture is certified for production development and integration. All designs conform to strict TypeScript interfaces, responsive accessibility rules, and monorepo configurations.

**Signed:** integration-governance-agent  
**Date:** 2026-06-13  
**Version:** 4.0.0
