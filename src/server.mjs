import { resolve } from 'node:path';
import { createApp } from './app.mjs';
import { DangerousGoodsAcceptanceService } from './domain.mjs';
import { AtomicStore } from './store.mjs';

function resolvePort(value) { const port = Number.parseInt(value ?? '65088', 10); if (!Number.isInteger(port) || port < 1 || port > 65535 || String(port) !== String(value ?? '65088')) throw new Error('PORT must be an integer between 1 and 65535.'); return port; }
const app = createApp(new DangerousGoodsAcceptanceService(new AtomicStore(resolve(process.cwd(), 'data', 'dangerous-goods-acceptances.json'))));
const server = app.listen(resolvePort(process.env.PORT), '0.0.0.0', () => console.log('Air cargo dangerous goods acceptance control service is listening.'));
const shutdown = (signal) => { console.log(`Received ${signal}; closing HTTP server.`); server.close((error) => process.exit(error ? 1 : 0)); };
process.on('SIGINT', () => shutdown('SIGINT')); process.on('SIGTERM', () => shutdown('SIGTERM'));
