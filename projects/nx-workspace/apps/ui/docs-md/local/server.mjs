import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

const env = (name, fallback) => process.env[name] || fallback;
// This file is projects/nx-workspace/apps/ui/docs-md/local/server.mjs.
const WORKSPACE_DIR = path.resolve(import.meta.dirname, '../../../..');
const PORT = Number(env('PORT', '3000'));
const NOTES_DIR = path.resolve(
  env('NOTES_DIR', path.join(WORKSPACE_DIR, '../../notes')),
);
// The container sets these; run from the repo they resolve inside it.
const CLIENT_DIR = path.resolve(
  env('CLIENT_DIR', path.join(WORKSPACE_DIR, 'dist/docs-md-local')),
);
const SNAPSHOT_DIR = path.join(os.tmpdir(), 'docs-md-editable-snapshot');
const SNAPSHOT_SCRIPT = path.resolve(
  env(
    'SNAPSHOT_SCRIPT',
    path.join(WORKSPACE_DIR, 'scripts/build-docs-snapshot.mjs'),
  ),
);
// The container listens on all interfaces; compose publishes it on 127.0.0.1.
const HOST = env('HOST', '127.0.0.1');
// Who may embed the app, as CSP `frame-ancestors` sources.
const FRAME_ANCESTORS = env('DOCS_MD_FRAME_ANCESTORS', "'self'");
// Same OpenAI model and vb-express LLM gateway as Hearth's whiteboard assistant.
const VB_EXPRESS_URL = env('VB_EXPRESS_URL', '').replace(/\/+$/, '');
const VB_EXPRESS_API_KEY = env('VB_EXPRESS_API_KEY', '');
const MODEL = env('DOCS_MD_MODEL', 'gpt-4o-mini');
const LLM_ENDPOINT = 'api/llm';
const AI_ENABLED = Boolean(VB_EXPRESS_URL && VB_EXPRESS_API_KEY);

const MD_EXT = '.md';
// The snapshot builder skips these, so a file created under one would never
// show up in the tree.
const IGNORED_FILENAMES = ['AGENTS.md', 'CONTEXT.md'];
const IGNORED_SEGMENTS = ['node_modules', 'dist'];
const JSON_BODY_LIMIT = 2 * 1024 * 1024;
const CONVERT_BODY_LIMIT = 8 * 1024 * 1024;
const SNAPSHOT_MIN_INTERVAL_MS = 1000;
// A page served from another origin must not be able to drive this server by
// rebinding its hostname to 127.0.0.1.
const ALLOWED_HOSTNAMES = new Set([
  'localhost',
  '127.0.0.1',
  '[::1]',
  ...env('DOCS_MD_ALLOWED_HOSTNAMES', '')
    .split(',')
    .map(hostname => hostname.trim())
    .filter(Boolean),
]);

const STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  INTERNAL: 500,
  BAD_GATEWAY: 502,
  UNAVAILABLE: 503,
};

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.md': 'text/markdown; charset=utf-8',
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const SNAPSHOT_CONFIG_PATH = path.join(
  os.tmpdir(),
  'docs-md-local-snapshot.json',
);

let lastSnapshotAt = 0;
let snapshotQueue = Promise.resolve();

const rebuildSnapshot = () => {
  snapshotQueue = snapshotQueue.then(async () => {
    await run(process.execPath, [SNAPSHOT_SCRIPT, SNAPSHOT_CONFIG_PATH]);
    lastSnapshotAt = Date.now();
  });
  return snapshotQueue;
};

const rebuildSnapshotIfStale = () =>
  Date.now() - lastSnapshotAt > SNAPSHOT_MIN_INTERVAL_MS
    ? rebuildSnapshot()
    : snapshotQueue;

const resolveInside = (root, relative) => {
  const resolved = path.resolve(root, relative);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    throw new HttpError(STATUS.FORBIDDEN, 'Path escapes the notes folder');
  }
  return resolved;
};

const resolveNote = relative => {
  if (typeof relative !== 'string' || !relative.endsWith(MD_EXT)) {
    throw new HttpError(STATUS.BAD_REQUEST, `Path must end with ${MD_EXT}`);
  }
  const segments = relative.split('/');
  const hasHiddenSegment = segments.some(
    segment =>
      !segment || segment.startsWith('.') || IGNORED_SEGMENTS.includes(segment),
  );
  if (hasHiddenSegment || IGNORED_FILENAMES.includes(segments.at(-1))) {
    throw new HttpError(STATUS.BAD_REQUEST, `Path not allowed: ${relative}`);
  }
  return resolveInside(NOTES_DIR, relative);
};

const exists = async file =>
  fs.access(file).then(
    () => true,
    () => false,
  );

const pruneEmptyDirs = async start => {
  let dir = start;
  while (dir !== NOTES_DIR && dir.startsWith(NOTES_DIR + path.sep)) {
    const entries = await fs.readdir(dir);
    if (entries.length) return;
    await fs.rmdir(dir);
    dir = path.dirname(dir);
  }
};

const readBody = (req, limit) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > limit) {
        reject(new HttpError(STATUS.PAYLOAD_TOO_LARGE, 'Request too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });

const readJson = async (req, limit = JSON_BODY_LIMIT) => {
  // Only a JSON content type forces a CORS preflight, which this server never
  // approves; a plain form post from another site is rejected here.
  if (!req.headers['content-type']?.startsWith('application/json')) {
    throw new HttpError(STATUS.BAD_REQUEST, 'Expected application/json');
  }
  try {
    return JSON.parse(await readBody(req, limit));
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(STATUS.BAD_REQUEST, 'Invalid JSON');
  }
};

const sendJson = (res, status, body) => {
  res.writeHead(status, {
    'Content-Type': CONTENT_TYPES['.json'],
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(body));
};

// --- CRUD -------------------------------------------------------------------

const writeNote = async (relative, content, { createOnly = false } = {}) => {
  const file = resolveNote(relative);
  if (createOnly && (await exists(file))) {
    throw new HttpError(STATUS.CONFLICT, `Already exists: ${relative}`);
  }
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, content, 'utf8');
  await rebuildSnapshot();
};

const deleteNotes = async paths => {
  if (!Array.isArray(paths) || !paths.length) {
    throw new HttpError(STATUS.BAD_REQUEST, 'No paths given');
  }
  const files = paths.map(resolveNote);
  for (const file of files) {
    await fs.rm(file, { force: true });
    await pruneEmptyDirs(path.dirname(file));
  }
  await rebuildSnapshot();
};

const isHiddenSegment = segment =>
  !segment || segment.startsWith('.') || IGNORED_SEGMENTS.includes(segment);

// Every file under `directory` that is not a listed note: another file type,
// a hidden entry or an ignored name. Deleting the folder would destroy these
// without the tree ever having shown them.
const findUnlistedEntry = async directory => {
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (isHiddenSegment(entry.name)) return entryPath;
    if (entry.isDirectory()) {
      const nested = await findUnlistedEntry(entryPath);
      if (nested) return nested;
    } else if (
      !entry.name.endsWith(MD_EXT) ||
      IGNORED_FILENAMES.includes(entry.name)
    ) {
      return entryPath;
    }
  }
  return null;
};

const deleteDirectory = async relative => {
  const segments = typeof relative === 'string' ? relative.split('/') : [];
  if (!segments.length || segments.some(isHiddenSegment)) {
    throw new HttpError(STATUS.BAD_REQUEST, `Path not allowed: ${relative}`);
  }
  const directory = resolveInside(NOTES_DIR, relative);
  const stat = await fs.stat(directory).catch(() => null);
  if (!stat?.isDirectory()) {
    throw new HttpError(STATUS.NOT_FOUND, `Not a folder: ${relative}`);
  }
  const unlisted = await findUnlistedEntry(directory);
  if (unlisted) {
    throw new HttpError(
      STATUS.CONFLICT,
      `Folder holds files that are not notes (${path.relative(NOTES_DIR, unlisted)}); remove them first.`,
    );
  }
  await fs.rm(directory, { recursive: true });
  await pruneEmptyDirs(path.dirname(directory));
  await rebuildSnapshot();
};

const renameNote = async (from, to) => {
  const source = resolveNote(from);
  const target = resolveNote(to);
  if (!(await exists(source))) {
    throw new HttpError(STATUS.NOT_FOUND, `Not found: ${from}`);
  }
  if (await exists(target)) {
    throw new HttpError(STATUS.CONFLICT, `Already exists: ${to}`);
  }
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.rename(source, target);
  await pruneEmptyDirs(path.dirname(source));
  await rebuildSnapshot();
};

// --- AI ---------------------------------------------------------------------

// The prompt, schema and prompt layout mirror Hearth's whiteboard assistant
// (apps/hearth/src/app/api/whiteboard/assistant/route.ts); keep them in sync.
const SYSTEM_PROMPT =
  'You are an editing assistant for a Markdown notes document. ' +
  'You receive the current document and the conversation so far. Answer ' +
  'questions about the document conversationally. When the user asks for a ' +
  'change (rewrite, organize, fix spelling, add content, etc.), put the ' +
  'COMPLETE updated document in updatedDocument and briefly describe what ' +
  'you changed in reply. Preserve all content the user did not ask you to ' +
  'change, including its formatting. When no edit is requested, set ' +
  'updatedDocument to null. Never wrap the document in code fences.';

const ASSISTANT_SCHEMA = {
  name: 'whiteboard_assistant_turn',
  schema: {
    type: 'object',
    properties: {
      reply: { type: 'string' },
      updatedDocument: { type: ['string', 'null'] },
    },
    required: ['reply', 'updatedDocument'],
    additionalProperties: false,
  },
};

const CONVERT_SYSTEM_PROMPT =
  'Convert the supplied file to clean Markdown. Preserve headings, lists and ' +
  'tables; start with a single # title. Reply with only the Markdown.';
const MAX_DOCUMENT_LENGTH = 100_000;
const AI_UNAVAILABLE = 'AI is off: set VB_EXPRESS_URL and VB_EXPRESS_API_KEY.';

const toPrompt = (document, messages) =>
  `Current document:\n<<<DOCUMENT\n${document}\nDOCUMENT>>>\n\nConversation:\n` +
  messages
    .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
    .join('\n\n');

// vb-express forwards to llm-service, which calls OpenAI.
const callGateway = async body => {
  if (!AI_ENABLED) throw new HttpError(STATUS.UNAVAILABLE, AI_UNAVAILABLE);
  const response = await fetch(`${VB_EXPRESS_URL}/${LLM_ENDPOINT}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': VB_EXPRESS_API_KEY,
    },
    body: JSON.stringify({ model: MODEL, ...body }),
  }).catch(() => null);
  if (!response?.ok) {
    throw new HttpError(
      STATUS.BAD_GATEWAY,
      `The LLM gateway is unavailable (${response?.status ?? 'unreachable'}).`,
    );
  }
  return (await response.json()).outputs?.[0];
};

const askAi = async ({ document, messages }) => {
  const isValid =
    typeof document === 'string' &&
    document.length <= MAX_DOCUMENT_LENGTH &&
    Array.isArray(messages) &&
    messages.length > 0 &&
    messages.every(
      m =>
        ['user', 'assistant'].includes(m?.role) &&
        typeof m.content === 'string' &&
        m.content,
    );
  if (!isValid) throw new HttpError(STATUS.BAD_REQUEST, 'Invalid request');
  const turn = await callGateway({
    systemPrompt: SYSTEM_PROMPT,
    userPrompt: toPrompt(document, messages),
    jsonSchema: ASSISTANT_SCHEMA,
  });
  if (typeof turn?.reply !== 'string') {
    throw new HttpError(STATUS.BAD_GATEWAY, 'The assistant sent no reply.');
  }
  return {
    reply: turn.reply,
    updatedDocument:
      typeof turn.updatedDocument === 'string' &&
      turn.updatedDocument !== document
        ? turn.updatedDocument
        : null,
  };
};

// RFC 4180-style parser: quoted fields may hold commas, quotes and newlines.
const parseDelimited = (text, delimiter) => {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === delimiter) {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += char;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter(r => r.some(cell => cell.trim()));
};

// Backslashes first: an escaped pipe after an unescaped backslash (`x\|`)
// would otherwise read as a literal backslash plus a column break.
const escapeCell = cell =>
  cell
    .trim()
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/\n/g, '<br>');

const delimitedToMarkdown = (text, delimiter, title) => {
  const rows = parseDelimited(text, delimiter);
  if (!rows.length) return `# ${title}\n`;
  const width = Math.max(...rows.map(r => r.length));
  const line = cells =>
    `| ${Array.from({ length: width }, (_, i) => escapeCell(cells[i] ?? '')).join(' | ')} |`;
  const [header, ...body] = rows;
  return [
    `# ${title}`,
    '',
    line(header),
    `| ${Array.from({ length: width }, () => '---').join(' | ')} |`,
    ...body.map(line),
    '',
  ].join('\n');
};

const DELIMITERS = { '.csv': ',', '.tsv': '\t' };
// The gateway takes text and images, not PDFs, so only text formats convert.
const TEXT_EXTS = new Set(['.txt', '.html', '.json', '.xml']);

const convertToMarkdown = async ({ filename, dataBase64, targetPath }) => {
  if (typeof filename !== 'string' || typeof dataBase64 !== 'string') {
    throw new HttpError(STATUS.BAD_REQUEST, 'filename and dataBase64 required');
  }
  const target = resolveNote(targetPath);
  if (await exists(target)) {
    throw new HttpError(STATUS.CONFLICT, `Already exists: ${targetPath}`);
  }
  const ext = path.extname(filename).toLowerCase();
  const title = path.basename(filename, path.extname(filename));
  const delimiter = DELIMITERS[ext];
  let markdown;
  if (delimiter) {
    markdown = delimitedToMarkdown(
      Buffer.from(dataBase64, 'base64').toString('utf8'),
      delimiter,
      title,
    );
  } else if (TEXT_EXTS.has(ext)) {
    markdown = await callGateway({
      systemPrompt: CONVERT_SYSTEM_PROMPT,
      userPrompt: `File: ${filename}\n\n${Buffer.from(dataBase64, 'base64').toString('utf8')}`,
    });
    if (typeof markdown !== 'string') {
      throw new HttpError(STATUS.BAD_GATEWAY, 'The assistant sent no reply.');
    }
  } else {
    throw new HttpError(
      STATUS.BAD_REQUEST,
      `Cannot convert ${ext || filename}`,
    );
  }
  await writeNote(targetPath, markdown.trimEnd() + '\n', { createOnly: true });
  return { path: targetPath };
};

// --- Routing ----------------------------------------------------------------

const handleApi = async (req, res, pathname) => {
  const route = `${req.method} ${pathname}`;
  switch (route) {
    case 'GET /api/capabilities':
      return sendJson(res, STATUS.OK, { ai: AI_ENABLED });
    case 'PUT /api/file': {
      const { path: notePath, content } = await readJson(req);
      if (typeof content !== 'string') {
        throw new HttpError(STATUS.BAD_REQUEST, 'content must be a string');
      }
      await writeNote(notePath, content);
      return sendJson(res, STATUS.OK, { ok: true });
    }
    case 'POST /api/file': {
      const { path: notePath, content = '' } = await readJson(req);
      await writeNote(notePath, content, { createOnly: true });
      return sendJson(res, STATUS.OK, { ok: true });
    }
    case 'POST /api/delete': {
      await deleteNotes((await readJson(req)).paths);
      return sendJson(res, STATUS.OK, { ok: true });
    }
    case 'POST /api/delete-directory': {
      await deleteDirectory((await readJson(req)).path);
      return sendJson(res, STATUS.OK, { ok: true });
    }
    case 'POST /api/rename': {
      const { from, to } = await readJson(req);
      await renameNote(from, to);
      return sendJson(res, STATUS.OK, { ok: true });
    }
    case 'POST /api/ai': {
      return sendJson(res, STATUS.OK, await askAi(await readJson(req)));
    }
    case 'POST /api/convert': {
      const body = await readJson(req, CONVERT_BODY_LIMIT);
      return sendJson(res, STATUS.OK, await convertToMarkdown(body));
    }
    default:
      throw new HttpError(STATUS.NOT_FOUND, 'Unknown endpoint');
  }
};

const SNAPSHOT_FILES = new Set([
  '/structure.json',
  '/graph.json',
  '/search-index.json',
]);
const NOTES_PREFIX = '/notes/';

const serveFile = async (res, file) => {
  const body = await fs.readFile(file);
  res.writeHead(STATUS.OK, {
    'Content-Type':
      CONTENT_TYPES[path.extname(file)] ?? 'application/octet-stream',
    'Cache-Control': 'no-store',
    'Content-Security-Policy': `frame-ancestors ${FRAME_ANCESTORS}`,
  });
  res.end(body);
};

const handleStatic = async (res, pathname) => {
  if (SNAPSHOT_FILES.has(pathname) || pathname.startsWith(NOTES_PREFIX)) {
    await rebuildSnapshotIfStale();
    return serveFile(res, resolveInside(SNAPSHOT_DIR, `.${pathname}`));
  }
  const requested = resolveInside(CLIENT_DIR, `.${pathname}`);
  const isFile = await fs.stat(requested).then(
    stat => stat.isFile(),
    () => false,
  );
  // The app is a single page: unknown paths fall back to index.html.
  return serveFile(
    res,
    isFile ? requested : path.join(CLIENT_DIR, 'index.html'),
  );
};

const server = http.createServer(async (req, res) => {
  try {
    const hostname = new URL(`http://${req.headers.host}`).hostname;
    if (!ALLOWED_HOSTNAMES.has(hostname)) {
      throw new HttpError(STATUS.FORBIDDEN, 'Host not allowed');
    }
    const { pathname } = new URL(req.url, 'http://localhost');
    const decoded = decodeURIComponent(pathname);
    if (decoded.startsWith('/api/')) return await handleApi(req, res, decoded);
    if (req.method !== 'GET') {
      throw new HttpError(STATUS.NOT_FOUND, 'Not found');
    }
    return await handleStatic(res, decoded);
  } catch (err) {
    const status =
      err instanceof HttpError
        ? err.status
        : err?.code === 'ENOENT'
          ? STATUS.NOT_FOUND
          : STATUS.INTERNAL;
    if (status === STATUS.INTERNAL) console.error(err);
    sendJson(res, status, { error: err.message });
  }
});

await fs.writeFile(
  SNAPSHOT_CONFIG_PATH,
  JSON.stringify({
    root: NOTES_DIR,
    outDir: SNAPSHOT_DIR,
    sources: ['.'],
    ignoreFilenames: IGNORED_FILENAMES,
  }),
);
await rebuildSnapshot();

server.listen(PORT, HOST, () => {
  console.log(
    `Docs MD (editable) on :${PORT}, notes ${NOTES_DIR}, AI ${AI_ENABLED ? `on (${MODEL})` : 'off'}`,
  );
});
