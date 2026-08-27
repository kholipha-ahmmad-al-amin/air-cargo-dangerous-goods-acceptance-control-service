# Operations Runbook

## Start the service

```bash
npm ci
PORT=65088 npm start
```

The process binds to `0.0.0.0`. Confirm `GET /health` returns `{"status":"ok"}` before accepting operational traffic.

## Headers and workflow

Every write request must include `x-actor-id`, `x-actor-role`, and a new `x-request-id`. The API returns the identifier as a response header. The controlled state order is `declared`, `document_checked`, `package_inspected`, `acceptance_authorized`, `accepted`, and `closed`. The required roles are acceptance coordinator, documentation specialist, inspector, supervisor, cargo operations agent, and acceptance coordinator again for closure.

## Error handling and persistence

Invalid requests return `422 invalid_input`, incorrect roles return `403 forbidden`, missing records return `404 not_found`, replayed requests return `409 conflict`, and out-of-order transitions return `409 invalid_state`. State is atomically persisted in `data/dangerous-goods-acceptances.json` through a temporary-file rename. `SIGINT` and `SIGTERM` close the listener gracefully.
