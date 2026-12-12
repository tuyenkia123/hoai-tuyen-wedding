import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {mkdir, readFile, rename, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer as createViteServer} from 'vite';

const root = path.dirname(fileURLToPath(import.meta.url));
const dataDirectory = process.env.WEDDING_DATA_DIR || path.join(root, 'data');
const databaseFile = path.join(dataDirectory, 'wedding-data.json');
const port = Number(process.env.PORT) || 5173;
const production = process.env.NODE_ENV === 'production';
const emptyDatabase = {wishes: [], rsvps: []};
let writeQueue = Promise.resolve();

async function readDatabase() {
  try {
    const data = JSON.parse(await readFile(databaseFile, 'utf8'));
    return {
      wishes: Array.isArray(data.wishes) ? data.wishes : [],
      rsvps: Array.isArray(data.rsvps) ? data.rsvps : [],
    };
  } catch (error) {
    if (error.code !== 'ENOENT') console.error('Không đọc được dữ liệu cưới:', error);
    return structuredClone(emptyDatabase);
  }
}

function updateDatabase(change) {
  writeQueue = writeQueue.then(async () => {
    const database = await readDatabase();
    const result = change(database);
    await mkdir(dataDirectory, {recursive: true});
    const temporaryFile = `${databaseFile}.tmp`;
    await writeFile(temporaryFile, JSON.stringify(database, null, 2));
    await rename(temporaryFile, databaseFile);
    return result;
  });
  return writeQueue;
}

function sendJson(response, status, value) {
  response.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'});
  response.end(JSON.stringify(value));
}

async function readBody(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 1_000_000) throw new Error('Dữ liệu quá lớn.');
  }
  return JSON.parse(body || '{}');
}

function text(value, maxLength) {
  return String(value || '').trim().slice(0, maxLength);
}

async function handleApi(request, response, url) {
  const collection = url.pathname === '/api/wishes' ? 'wishes' : url.pathname === '/api/rsvps' ? 'rsvps' : null;
  if (collection && request.method === 'GET') {
    const database = await readDatabase();
    sendJson(response, 200, database[collection]);
    return true;
  }

  if (collection && request.method === 'POST') {
    const body = await readBody(request);
    const date = text(body.date, 100) || new Date().toLocaleString('vi-VN', {timeZone: 'Asia/Ho_Chi_Minh'});
    let entry;
    if (collection === 'wishes') {
      entry = {id: randomUUID(), name: text(body.name, 500), message: text(body.message, 10_000), date};
      if (!entry.name || !entry.message) throw new Error('Thiếu tên hoặc lời chúc.');
    } else {
      const attending = body.attendance === 'yes';
      entry = {id: randomUUID(), name: text(body.name, 500), attendance: attending ? 'yes' : 'no', side: attending ? text(body.side, 100) : '', guests: attending ? Math.max(1, Number.parseInt(body.guests, 10) || 1) : 0, date};
      if (!entry.name) throw new Error('Thiếu tên người xác nhận.');
    }
    await updateDatabase(database => database[collection].push(entry));
    sendJson(response, 201, entry);
    return true;
  }

  const deleteMatch = url.pathname.match(/^\/api\/(wishes|rsvps)\/([^/]+)$/);
  if (deleteMatch && request.method === 'DELETE') {
    const [, target, encodedId] = deleteMatch;
    const id = decodeURIComponent(encodedId);
    const removed = await updateDatabase(database => {
      const oldLength = database[target].length;
      database[target] = database[target].filter(item => item.id !== id);
      return database[target].length !== oldLength;
    });
    if (!removed) return sendJson(response, 404, {error: 'Không tìm thấy dữ liệu cần xóa.'}), true;
    response.writeHead(204, {'Cache-Control': 'no-store'});
    response.end();
    return true;
  }
  return false;
}

const mimeTypes = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg'};

async function serveProduction(response, url) {
  const requested = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
  const safePath = path.resolve(root, 'dist', requested);
  const distRoot = path.resolve(root, 'dist');
  let filePath = safePath.startsWith(distRoot) ? safePath : path.join(distRoot, 'index.html');
  let content;
  try {
    content = await readFile(filePath);
  } catch {
    filePath = path.join(distRoot, 'index.html');
    content = await readFile(filePath);
  }
  const extension = path.extname(filePath);
  const cacheControl = extension === '.html'
    ? 'no-store, max-age=0'
    : filePath.includes(`${path.sep}assets${path.sep}`)
      ? 'public, max-age=31536000, immutable'
      : 'no-cache';
  response.writeHead(200, {
    'Content-Type': mimeTypes[extension] || 'application/octet-stream',
    'Cache-Control': cacheControl,
  });
  response.end(content);
}

const vite = production ? null : await createViteServer({server: {middlewareMode: true}, appType: 'spa'});
const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  try {
    if (url.pathname.startsWith('/api/') && await handleApi(request, response, url)) return;
    if (url.pathname.startsWith('/api/')) return sendJson(response, 404, {error: 'API không tồn tại.'});
    if (vite) return vite.middlewares(request, response, error => {
      if (error) sendJson(response, 500, {error: 'Không tải được trang.'});
    });
    await serveProduction(response, url);
  } catch (error) {
    console.error(error);
    sendJson(response, 400, {error: error.message || 'Có lỗi xảy ra.'});
  }
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Thiệp cưới đang chạy tại http://localhost:${port}`);
});
