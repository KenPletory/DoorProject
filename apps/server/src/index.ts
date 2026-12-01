import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { networkInterfaces } from 'node:os';
import { createServer } from './server';

const database = resolve(process.env.DATABASE_PATH ?? 'data/la-porte.sqlite');
mkdirSync(dirname(database), { recursive: true });
const lan = process.argv.includes('--lan');
const port = Number(process.env.PORT ?? 3001);
const addresses = Object.values(networkInterfaces()).flat().flatMap(info =>
  info?.family === 'IPv4' && !info.internal ? [`http://${info.address}:${port}`] : []
);
const origins = (process.env.ALLOWED_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173,null').split(',').map(s => s.trim());
const publicUrl = process.env.PUBLIC_SERVER_URL || process.env.RENDER_EXTERNAL_URL;
if (publicUrl) origins.push(new URL(publicUrl).origin);
if (lan) origins.push('null', ...addresses);
const clientRoot = resolve('../client/dist');
const server = await createServer({ database, origins, logger: true, ...(existsSync(clientRoot) ? { clientRoot } : {}) });
await server.app.listen({ port, host: lan ? '0.0.0.0' : process.env.HOST ?? '127.0.0.1' });
if (lan) for (const address of addresses) process.stdout.write(`La Porte — adresse à partager / address to share: ${address}\n`);
let closing = false;
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    if (closing) return;
    closing = true;
    void server.close().then(() => process.exit(0));
  });
}
