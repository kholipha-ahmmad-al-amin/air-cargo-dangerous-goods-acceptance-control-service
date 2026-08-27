import { randomUUID } from 'node:crypto';
import { conflict, forbidden, invalidState, notFound } from './errors.mjs';
import { deriveHandlingPolicy } from './policy.mjs';
import { ROLES, validateAction, validateCreate } from './validation.mjs';

const WORKFLOW = Object.freeze({
  checkDocumentation: { from: 'declared', to: 'document_checked', role: ROLES.dangerous_goods_documentation_specialist, event: 'documentation_checked' },
  inspectPackage: { from: 'document_checked', to: 'package_inspected', role: ROLES.dangerous_goods_inspector, event: 'package_inspected' },
  authorizeAcceptance: { from: 'package_inspected', to: 'acceptance_authorized', role: ROLES.dangerous_goods_supervisor, event: 'acceptance_authorized' },
  acceptCargo: { from: 'acceptance_authorized', to: 'accepted', role: ROLES.cargo_operations_agent, event: 'cargo_accepted' },
  closeAcceptance: { from: 'accepted', to: 'closed', role: ROLES.dangerous_goods_acceptance_coordinator, event: 'acceptance_closed' }
});

const event = (name, actor, requestId, at, details = {}) => ({ id: randomUUID(), name, actorId: actor.id, actorRole: actor.role, requestId, at, details });

export class DangerousGoodsAcceptanceService {
  constructor(store, { clock = () => new Date().toISOString(), idFactory = randomUUID } = {}) { this.store = store; this.clock = clock; this.idFactory = idFactory; }
  async create(payload, actor, requestId) {
    if (actor.role !== ROLES.dangerous_goods_acceptance_coordinator) throw forbidden('Only a dangerous_goods_acceptance_coordinator can register a declaration.');
    const input = validateCreate(payload); const snapshot = await this.store.load(); this.assertFresh(snapshot, requestId);
    if (snapshot.acceptances.some((item) => item.consignmentReference === input.consignmentReference)) throw conflict('consignmentReference already exists.');
    const at = this.clock();
    const record = { id: this.idFactory(), ...input, policy: deriveHandlingPolicy(input), status: 'declared', createdAt: at, updatedAt: at, createdBy: actor.id, events: [event('cargo_declared', actor, requestId, at, { declarationReference: input.declarationReference })] };
    snapshot.acceptances.push(record); snapshot.requestIds.push(requestId); await this.store.save(snapshot); return record;
  }
  async action(id, actionName, payload, actor, requestId) {
    const transition = WORKFLOW[actionName];
    if (!transition) throw notFound('Action endpoint was not found.');
    if (actor.role !== transition.role) throw forbidden(`Only a ${transition.role} can execute ${actionName}.`);
    const input = validateAction(actionName, payload); const snapshot = await this.store.load(); this.assertFresh(snapshot, requestId);
    const record = snapshot.acceptances.find((item) => item.id === id);
    if (!record) throw notFound('Dangerous goods acceptance record was not found.');
    if (record.status !== transition.from) throw invalidState(`Action ${actionName} requires status ${transition.from}; current status is ${record.status}.`);
    const at = this.clock(); record.status = transition.to; record.updatedAt = at; record.events.push(event(transition.event, actor, requestId, at, input)); snapshot.requestIds.push(requestId); await this.store.save(snapshot); return record;
  }
  async get(id) { const snapshot = await this.store.load(); const record = snapshot.acceptances.find((item) => item.id === id); if (!record) throw notFound('Dangerous goods acceptance record was not found.'); return record; }
  assertFresh(snapshot, requestId) { if (snapshot.requestIds.includes(requestId)) throw conflict('x-request-id has already been processed.'); }
}
