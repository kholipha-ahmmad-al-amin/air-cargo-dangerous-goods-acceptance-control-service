import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.mjs';
import { DangerousGoodsAcceptanceService } from '../src/domain.mjs';
class MemoryStore { constructor() { this.snapshot = { acceptances: [], requestIds: [] }; } async load() { return structuredClone(this.snapshot); } async save(snapshot) { this.snapshot = structuredClone(snapshot); } }
const payload = { consignmentReference: 'CON-885-HTTP', shipperReference: 'SHP-885-HTTP', unNumber: 'UN1203', hazardClass: '3', packingInstruction: 'PKG-300', quantityKg: 25, radioactive: false, declarationReference: 'DGD-885-HTTP' };
const app = () => createApp(new DangerousGoodsAcceptanceService(new MemoryStore(), { idFactory: () => 'acceptance-http-885' }));
describe('HTTP contract', () => {
  it('creates an acceptance record with request correlation', async () => { const response = await request(app()).post('/acceptances').set('x-actor-id', 'coord-http').set('x-actor-role', 'dangerous_goods_acceptance_coordinator').set('x-request-id', 'request-885-http-create').send(payload).expect(201); expect(response.headers['x-request-id']).toBe('request-885-http-create'); expect(response.body.data).toMatchObject({ id: 'acceptance-http-885', status: 'declared' }); });
  it('returns structured invalid-input and forbidden errors', async () => { const invalid = await request(app()).post('/acceptances').send({}).expect(422); expect(invalid.body.error.code).toBe('invalid_input'); const denied = await request(app()).post('/acceptances').set('x-actor-id', 'docs-http').set('x-actor-role', 'dangerous_goods_documentation_specialist').set('x-request-id', 'request-885-http-denied').send(payload).expect(403); expect(denied.body.error.code).toBe('forbidden'); });
  it('returns a structured not-found response for unknown records', async () => { const response = await request(app()).get('/acceptances/missing-885').expect(404); expect(response.body.error.code).toBe('not_found'); });
});
