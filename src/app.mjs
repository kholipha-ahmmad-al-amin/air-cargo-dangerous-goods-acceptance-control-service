import express from 'express';
import { randomUUID } from 'node:crypto';
import { DomainError, notFound } from './errors.mjs';
import { actorFromHeaders, requestIdFromHeaders } from './validation.mjs';

export function createApp(service) {
  const app = express();
  app.disable('x-powered-by'); app.use(express.json({ limit: '64kb' }));
  app.use((request, response, next) => { request.requestId = request.header('x-request-id') || randomUUID(); response.setHeader('x-request-id', request.requestId); next(); });
  app.get('/health', (_request, response) => response.status(200).json({ status: 'ok' }));
  app.post('/acceptances', async (request, response, next) => { try { const record = await service.create(request.body, actorFromHeaders(request.headers), requestIdFromHeaders({ 'x-request-id': request.requestId })); response.status(201).json({ data: record }); } catch (error) { next(error); } });
  app.get('/acceptances/:id', async (request, response, next) => { try { response.status(200).json({ data: await service.get(request.params.id) }); } catch (error) { next(error); } });
  app.post('/acceptances/:id/:action', async (request, response, next) => { try { const record = await service.action(request.params.id, request.params.action, request.body, actorFromHeaders(request.headers), requestIdFromHeaders({ 'x-request-id': request.requestId })); response.status(200).json({ data: record }); } catch (error) { next(error); } });
  app.use((_request, _response, next) => next(notFound('Route was not found.')));
  app.use((error, request, response, _next) => { if (error instanceof DomainError) return response.status(error.status).json({ error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) }, requestId: request.requestId }); return response.status(500).json({ error: { code: 'internal_error', message: 'An unexpected error occurred.' }, requestId: request.requestId }); });
  return app;
}
