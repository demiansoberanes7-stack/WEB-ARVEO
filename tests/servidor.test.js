import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

const PASSWORD = 'clave-de-prueba-1';
const BASE = 'http://127.0.0.1:4171';
const crm = { status: 201, leads: [] };
let crmServer, site, dataDir;

const start = async (env) => {
  const child = spawn('node', ['server/server.js'], { env: { ...process.env, PORT: new URL(BASE).port, DATA_DIR: dataDir, ...env }, stdio: 'ignore' });
  for (let n = 0; n < 50; n++) {
    if (await fetch(`${BASE}/api/redes`).then(r => r.ok, () => false)) return child;
    await new Promise(done => setTimeout(done, 100));
  }
  throw new Error('El servidor no arrancó');
};
const stop = child => new Promise(done => { child.once('exit', done); child.kill(); });
const auth = (password = PASSWORD) => ({ authorization: `Basic ${Buffer.from(`:${password}`).toString('base64')}` });
const post = (url, body, headers = {}) => fetch(BASE + url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body ?? {}) });
const lead = extra => post('/api/contacto', { nombre: 'Prueba', telefono: '6641234567', correo: 'a@b.mx', mensaje: 'Busco casa', ...extra });
const waiting = () => readFile(path.join(dataDir, '.leads-pendientes.json'), 'utf8').then(JSON.parse, () => []);

before(async () => {
  dataDir = await mkdtemp(path.join(tmpdir(), 'arveo-'));
  crmServer = createServer((req, res) => {
    let body = '';
    req.on('data', chunk => { body += chunk; }).on('end', () => {
      if (req.method === 'POST') crm.leads.push(JSON.parse(body));
      res.writeHead(req.method === 'POST' ? crm.status : 200, { 'content-type': 'application/json' }).end(JSON.stringify({ instances: [], items: [] }));
    });
  }).listen(4172);
  site = await start({ PANEL_PASSWORD: PASSWORD });
});
after(async () => { await stop(site); crmServer.close(); });

test('sin contraseña nadie cambia el sitio ni ve la conexión', async () => {
  for (const url of ['/api/servicios', '/api/redes', '/api/asesores', '/api/integracion/config', '/api/integracion/connect', '/api/integracion/sync', '/api/integracion/disconnect']) {
    assert.equal((await post(url, { servicios: [], redes: [], asesores: [] })).status, 401, url);
    assert.equal((await post(url, {}, auth('otra-clave-larga'))).status, 401, url);
  }
  for (const url of ['/integracion', '/integracion.html', '/api/integracion']) assert.equal((await fetch(BASE + url)).status, 401, url);
});

test('con contraseña el panel guarda, y lo público sigue abierto', async () => {
  assert.equal((await fetch(`${BASE}/integracion.html`, { headers: auth() })).status, 200);
  assert.equal((await post('/api/redes', { redes: [{ nombre: 'Prueba', url: 'https://x.mx' }] }, auth())).status, 200);
  assert.equal((await (await fetch(`${BASE}/api/redes`)).json()).data[0].nombre, 'Prueba');
  for (const url of ['/', '/servicios.html', '/propiedades.html', '/origen.js', '/api/servicios', '/api/asesores']) assert.equal((await fetch(BASE + url)).status, 200, url);
});

test('otra página no puede ordenar cambios aunque el navegador ya tenga la contraseña', async () => {
  assert.equal((await post('/api/integracion/disconnect', {}, { ...auth(), origin: 'https://otra.mx' })).status, 403);
  assert.equal((await post('/api/integracion/disconnect', {}, { ...auth(), origin: BASE })).status, 200);
});

test('el código y los datos del servidor no se descargan', async () => {
  for (const url of ['/server/server.js', '/%73erver/server.js', '/data/properties-cache.json', '/package.json', '/server/.leads-pendientes.json']) assert.equal((await fetch(BASE + url)).status, 404, url);
});

test('una solicitud que el CRM no recibe se guarda y se manda al conectar, una sola vez', async () => {
  const answer = await lead();
  assert.equal(answer.status, 200);
  assert.equal((await waiting()).length, 1);
  assert.equal((await stat(path.join(dataDir, '.leads-pendientes.json'))).mode & 0o777, 0o600);
  assert.equal((await (await fetch(`${BASE}/api/integracion`, { headers: auth() })).json()).leads.waiting, 1);
  await post('/api/integracion/connect', { channelKey: 'k', channelPassword: 'p', crmUrl: 'http://127.0.0.1:4172' }, auth());
  for (let n = 0; n < 30 && (await waiting()).length; n++) await new Promise(done => setTimeout(done, 50));
  assert.equal((await waiting()).length, 0);
  assert.equal(crm.leads.length, 1);
  assert.equal(crm.leads[0].notes, 'Busco casa');
  assert.ok(crm.leads[0].requestId);
});

test('si el CRM falla se conservan todas, también las que llegan juntas', async () => {
  crm.status = 500;
  await Promise.all(Array.from({ length: 8 }, (_, n) => lead({ nombre: `Junta ${n}` })));
  assert.equal(new Set((await waiting()).map(row => row.lead.name)).size, 8);
  crm.status = 201; crm.leads = [];
  await stop(site);
  site = await start({ PANEL_PASSWORD: PASSWORD });
  for (let n = 0; n < 50 && (await waiting()).length; n++) await new Promise(done => setTimeout(done, 50));
  assert.equal(crm.leads.length, 8, 'al volver a arrancar se mandan');
});

test('datos que el CRM no acepta: se avisa al visitante, no se da las gracias', async () => {
  crm.status = 422;
  const answer = await lead();
  assert.equal(answer.status, 422);
  assert.equal((await waiting()).length, 0);
  crm.status = 201;
});

test('sin PANEL_PASSWORD, o muy corta, el panel queda cerrado', async () => {
  for (const PANEL_PASSWORD of ['', 'corta']) {
    await stop(site);
    site = await start({ PANEL_PASSWORD });
    assert.equal((await post('/api/redes', { redes: [] }, auth(PANEL_PASSWORD))).status, 503);
    assert.equal((await fetch(`${BASE}/`)).status, 200);
  }
});
