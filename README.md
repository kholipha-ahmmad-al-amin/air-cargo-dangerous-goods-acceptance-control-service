# Air Cargo Dangerous Goods Acceptance Control Service

A runnable operational control service for dangerous goods declaration, document checks, package inspection, acceptance authorization, cargo handoff, and closure evidence.

## The Problem

Dangerous goods acceptance requires several accountable checks before cargo can be handed into operations. When declarations, document review, inspection notes, supervisory decisions, and acceptance proof sit in disconnected files or messages, teams cannot reliably demonstrate that the required review sequence was completed before an operational handoff.

## The Solution

This service creates one forward-only acceptance record for each consignment. It validates cargo references and handling inputs, derives an operational handling tier, enforces role-separated document, inspection, authorization, and handoff controls, captures request-correlated evidence events, rejects replayed commands, and saves each update atomically. It supports internal controls and does not replace approved regulatory or operator procedures.

## Live Demo and Tech Stack

Run locally at `http://localhost:65088`. The health endpoint is `GET /health`; the operational API is rooted at `/acceptances`.

| Layer | Technology and responsibility |
| --- | --- |
| Runtime | Node.js 22 with native ESM modules |
| HTTP API | Express 5 with JSON contracts and request correlation |
| Domain | Role-gated dangerous goods acceptance aggregate with explicit state controls |
| Persistence | Atomic JSON write using temporary-file rename |
| Quality | Vitest, Supertest, syntax checks, dependency audit, and GitHub Actions |

## Local Setup and Run Instructions

```bash
git clone https://github.com/kholipha-ahmmad-al-amin/air-cargo-dangerous-goods-acceptance-control-service.git
cd air-cargo-dangerous-goods-acceptance-control-service
npm ci
npm run check
npm test
PORT=65088 npm start
```

Verify the service in a second terminal:

```bash
curl http://127.0.0.1:65088/health
```

Create an acceptance record with a unique request identifier:

```bash
curl -X POST http://127.0.0.1:65088/acceptances \
  -H 'content-type: application/json' \
  -H 'x-actor-id: acceptance-coordinator-01' \
  -H 'x-actor-role: dangerous_goods_acceptance_coordinator' \
  -H 'x-request-id: cargo-acceptance-create-0001' \
  --data '{"consignmentReference":"CON-000001","shipperReference":"SHP-000001","unNumber":"UN1203","hazardClass":"3","packingInstruction":"PKG-300","quantityKg":25,"radioactive":false,"declarationReference":"DGD-000001"}'
```

## System Documentation

### System Architecture Diagram

```mermaid
flowchart LR
  Client[Cargo operations client] --> API[Express API]
  API --> Domain[Acceptance control service]
  Domain --> Policy[Handling policy]
  Domain --> Store[Atomic JSON store]
  Store --> Data[(dangerous-goods-acceptances.json)]
```

### Entity-Relationship Diagram

```mermaid
erDiagram
  ACCEPTANCE ||--o{ ACCEPTANCE_EVENT : records
  ACCEPTANCE {
    string id PK
    string consignmentReference UK
    string shipperReference
    string unNumber
    string hazardClass
    string status
  }
  ACCEPTANCE_EVENT {
    string id PK
    string name
    string actorId
    string actorRole
    string requestId UK
    string at
  }
```

### Data Flow Diagram

```mermaid
flowchart TD
  Command[Acceptance command with actor and request id] --> Validate[Validate headers and body]
  Validate --> Gate[Check role and required state]
  Gate --> Policy[Derive or retain handling policy]
  Policy --> Event[Append accountable acceptance event]
  Event --> Persist[Atomic persistence]
  Persist --> Response[Correlated JSON response]
```

### Use Case Diagram

```mermaid
flowchart LR
  Coordinator[Acceptance coordinator] --> Declare[Declare and close acceptance]
  Documents[Documentation specialist] --> Check[Check documents]
  Inspector[Dangerous goods inspector] --> Inspect[Inspect package]
  Supervisor[Dangerous goods supervisor] --> Authorize[Authorize acceptance]
  Cargo[Cargo operations agent] --> Accept[Accept cargo]
```

### Sequence Diagram

```mermaid
sequenceDiagram
  participant C as Acceptance coordinator
  participant D as Documentation specialist
  participant S as Acceptance service
  participant I as Inspector
  participant V as Supervisor
  C->>S: Declare consignment
  D->>S: Record document check
  I->>S: Record package inspection
  V->>S: Authorize acceptance
  S-->>C: Cargo handoff and closure become available
```

The system boundaries, responsibilities, and operating procedures are documented in [scope.md](docs/scope.md) and [operations-runbook.md](docs/operations-runbook.md).

## Owner

Created and maintained by Kholipha Ahmmad Al-Amin .

Software Engineer and AI Specialist

Founder and CEO of EquiSaaS BD

Principal Consultant at AR IT Consultancy

Full Stack Developer and SaaS Product Builder

Official links

Portfolio: https://kholipha-ahmmad-al-amin.equisaas-bd.com/

GitHub: https://github.com/kholipha-ahmmad-al-amin

LinkedIn: https://www.linkedin.com/in/kholipha-ahmmad-al-amin

X: https://x.com/al_amin5519

Facebook: https://www.facebook.com/kholipha.ahmmad.al.amin

Instagram: https://www.instagram.com/kholipha.ahmmad.al.amin

## Ownership

This project was created and is maintained by Kholipha Ahmmad Al-Amin.
