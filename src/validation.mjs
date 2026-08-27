import { invalidInput } from './errors.mjs';

export const ROLES = Object.freeze({
  dangerous_goods_acceptance_coordinator: 'dangerous_goods_acceptance_coordinator',
  dangerous_goods_documentation_specialist: 'dangerous_goods_documentation_specialist',
  dangerous_goods_inspector: 'dangerous_goods_inspector',
  dangerous_goods_supervisor: 'dangerous_goods_supervisor',
  cargo_operations_agent: 'cargo_operations_agent'
});

const HAZARD_CLASSES = new Set(['1', '2', '3', '4', '5', '6', '8', '9']);
const REF = /^[A-Z0-9][A-Z0-9_-]{5,95}$/;
const TOKEN = /^[A-Za-z0-9._-]{3,128}$/;

function text(value, field, min = 1, max = 300, pattern) {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max) throw invalidInput(`${field} must be a string between ${min} and ${max} characters.`, { field });
  const normalized = value.trim();
  if (pattern && !pattern.test(normalized)) throw invalidInput(`${field} has an invalid format.`, { field });
  return normalized;
}

function positiveInteger(value, field) {
  if (!Number.isSafeInteger(value) || value <= 0 || value > 100000) throw invalidInput(`${field} must be a positive integer within supported bounds.`, { field });
  return value;
}

export function actorFromHeaders(headers) {
  const id = text(headers['x-actor-id'], 'x-actor-id', 3, 64, TOKEN);
  const role = text(headers['x-actor-role'], 'x-actor-role', 3, 64);
  if (!Object.hasOwn(ROLES, role)) throw invalidInput('x-actor-role is not recognized.', { field: 'x-actor-role' });
  return { id, role };
}

export function requestIdFromHeaders(headers) {
  return text(headers['x-request-id'], 'x-request-id', 8, 128, TOKEN);
}

export function validateCreate(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw invalidInput('Request body must be a JSON object.');
  const hazardClass = text(payload.hazardClass, 'hazardClass', 1, 1);
  if (!HAZARD_CLASSES.has(hazardClass)) throw invalidInput('hazardClass is not supported.', { field: 'hazardClass' });
  if (typeof payload.radioactive !== 'boolean') throw invalidInput('radioactive must be a boolean.', { field: 'radioactive' });
  return {
    consignmentReference: text(payload.consignmentReference, 'consignmentReference', 6, 96, REF),
    shipperReference: text(payload.shipperReference, 'shipperReference', 6, 96, REF),
    unNumber: text(payload.unNumber, 'unNumber', 6, 6, /^UN\d{4}$/),
    hazardClass,
    packingInstruction: text(payload.packingInstruction, 'packingInstruction', 3, 40, REF),
    quantityKg: positiveInteger(payload.quantityKg, 'quantityKg'),
    radioactive: payload.radioactive,
    declarationReference: text(payload.declarationReference, 'declarationReference', 6, 96, REF)
  };
}

export function validateAction(action, payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw invalidInput('Request body must be a JSON object.');
  const summary = text(payload.summary, 'summary', 3, 400);
  const field = { checkDocumentation: 'documentCheckReference', inspectPackage: 'inspectionReference', authorizeAcceptance: 'authorizationReference', acceptCargo: 'acceptanceReference', closeAcceptance: 'closureReference' }[action];
  if (!field) throw invalidInput('action is not supported.', { field: 'action' });
  return { summary, [field]: text(payload[field], field, 6, 96, REF) };
}
