// Servidor dos testes: entrega os arquivos do jogo e faz o papel do servidor MQTT da sala
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Aedes} from 'aedes';
import {WebSocketServer, createWebSocketStream} from 'ws';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tipos = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.wasm': 'application/wasm'};
const web = http.createServer(async (q, r) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(raiz, u === '/' ? 'index.html' : u);
  if (!f.startsWith(raiz + path.sep)) { r.writeHead(403).end(); return; }
  if (u === '/favicon.ico') { r.writeHead(204).end(); return; }
  try { const b = await readFile(f); r.writeHead(200, {'content-type': tipos[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store'}).end(b); } catch (e) { r.writeHead(404).end(); }
});
const broker = await Aedes.createBroker();
new WebSocketServer({server: web, path: '/mqtt'}).on('connection', (ws, req) => { const s = createWebSocketStream(ws); s.on('error', () => {}); broker.handle(s, req); });
web.listen(8765, '127.0.0.1');
