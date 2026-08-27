import { describe, expect, it } from 'vitest';
import { DangerousGoodsAcceptanceService } from '../src/domain.mjs';

class MemoryStore { constructor() { this.snapshot = { acceptances: [], requestIds: [] }; } async load() { return structuredClone(this.snapshot); } async save(snapshot) { this.snapshot = structuredClone(snapshot); } }
const payload = { consignmentReference: 'CON-885-001', shipperReference: 'SHP-885-001', unNumber: 'UN1203', hazardClass: '3', packingInstruction: 'PKG-300', quantityKg: 650, radioactive: false, declarationReference: 'DGD-885-001' };
const actors = { coordinator: { id: 'coord-885', role: 'dangerous_goods_acceptance_coordinator' }, documents: { id: 'docs-885', role: 'dangerous_goods_documentation_specialist' }, inspector: { id: 'inspect-885', role: 'dangerous_goods_inspector' }, supervisor: { id: 'supervisor-885', role: 'dangerous_goods_supervisor' }, cargo: { id: 'cargo-885', role: 'cargo_operations_agent' } };

describe('DangerousGoodsAcceptanceService', () => {
  it('derives a high handling policy for a large shipment', async () => { const service = new DangerousGoodsAcceptanceService(new MemoryStore(), { idFactory: () => 'acceptance-885' }); const record = await service.create(payload, actors.coordinator, 'request-885-create'); expect(record.policy).toMatchObject({ handlingTier: 'high', specialHandlingRequired: true, targetAcceptanceHours: 6 }); });
  it('enforces the complete forward-only, role-gated acceptance lifecycle', async () => {
    const service = new DangerousGoodsAcceptanceService(new MemoryStore(), { idFactory: () => 'acceptance-885' }); await service.create(payload, actors.coordinator, 'request-885-create');
    await service.action('acceptance-885', 'checkDocumentation', { summary: 'Declaration checked.', documentCheckReference: 'DOC-885-001' }, actors.documents, 'request-885-docs');
    await service.action('acceptance-885', 'inspectPackage', { summary: 'Package inspected.', inspectionReference: 'INSP-885-001' }, actors.inspector, 'request-885-inspect');
    await service.action('acceptance-885', 'authorizeAcceptance', { summary: 'Acceptance authorized.', authorizationReference: 'AUTH-885-001' }, actors.supervisor, 'request-885-authorize');
    await service.action('acceptance-885', 'acceptCargo', { summary: 'Cargo received.', acceptanceReference: 'ACPT-885-001' }, actors.cargo, 'request-885-accept');
    const closed = await service.action('acceptance-885', 'closeAcceptance', { summary: 'Acceptance closeout complete.', closureReference: 'CLOSE-885-001' }, actors.coordinator, 'request-885-close'); expect(closed.status).toBe('closed'); expect(closed.events).toHaveLength(6);
  });
  it('rejects unauthorized commands and request-id replay', async () => { const service = new DangerousGoodsAcceptanceService(new MemoryStore(), { idFactory: () => 'acceptance-885' }); await service.create(payload, actors.coordinator, 'request-885-create'); await expect(service.action('acceptance-885', 'checkDocumentation', { summary: 'Declaration checked.', documentCheckReference: 'DOC-885-001' }, actors.coordinator, 'request-885-denied')).rejects.toMatchObject({ code: 'forbidden' }); await expect(service.create({ ...payload, consignmentReference: 'CON-885-002' }, actors.coordinator, 'request-885-create')).rejects.toMatchObject({ code: 'conflict' }); });
});
