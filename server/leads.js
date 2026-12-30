import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

/** Tope de solicitudes en espera, para que un robot no llene el disco. */
const MAX_WAITING = 500;
const TIMEOUT_MS = 8000;

/** `sent`, `invalid` (el CRM no acepta esos datos) o `retry` (no contestó). */
async function sendToCrm(cfg, lead) {
  const key = cfg.channelKey || cfg.channelHash || cfg.apiKey;
  if (!cfg.connected || !cfg.crmUrl || !key) return 'retry';
  const post = endpoint => fetch(`${cfg.crmUrl}/api/lumark-connect/v1/${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
      'x-channel-key': key,
      'x-channel-password': cfg.channelPassword || '',
      'x-site-origin': cfg.siteOrigin || ''
    },
    body: JSON.stringify(lead),
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  try {
    let response = await post('clients');
    if (response.status === 404) response = await post('contacts');
    if (response.ok) return 'sent';
    return response.status === 400 || response.status === 422 ? 'invalid' : 'retry';
  } catch {
    return 'retry';
  }
}

/**
 * Solicitudes del formulario. Lo que el CRM no recibe se guarda aquí y se vuelve
 * a mandar. Cada una lleva su `requestId`: si llegó pero la respuesta se perdió,
 * el CRM reconoce el segundo envío y no la duplica.
 */
export function createLeadInbox({ file, readConfig }) {
  let turn = Promise.resolve();
  // Una operación a la vez sobre el archivo: dos solicitudes juntas no se pisan.
  const inTurn = work => (turn = turn.catch(() => {}).then(work));

  async function read() {
    try {
      return JSON.parse(await fs.readFile(file, 'utf8'));
    } catch (error) {
      if (error.code === 'ENOENT') return [];
      throw error;
    }
  }
  async function write(rows) {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(`${file}.tmp`, JSON.stringify(rows, null, 2), { mode: 0o600 });
    await fs.rename(`${file}.tmp`, file);
  }

  return {
    /** `sent`, `saved` (queda en espera), `invalid` o `full`. Si no se pudo guardar, lanza. */
    async receive(data) {
      const lead = { ...data, requestId: data.requestId || randomUUID() };
      const result = await sendToCrm(await readConfig(), lead);
      if (result !== 'retry') return result;
      return inTurn(async () => {
        const rows = await read();
        if (rows.length >= MAX_WAITING) return 'full';
        await write([...rows, { lead, savedAt: new Date().toISOString() }]);
        return 'saved';
      });
    },

    /** Manda lo que está en espera. Se detiene en cuanto el CRM deja de contestar. */
    retry() {
      return inTurn(async () => {
        const rows = await read();
        const waiting = rows.filter(row => !row.rejected);
        if (!waiting.length) return 0;
        const cfg = await readConfig();
        let sent = 0;
        for (const row of waiting) {
          const result = await sendToCrm(cfg, row.lead);
          if (result === 'retry') break;
          if (result === 'sent') { rows.splice(rows.indexOf(row), 1); sent += 1; }
          else row.rejected = true;
          await write(rows);
        }
        return sent;
      });
    },

    async summary() {
      const rows = await read();
      const rejected = rows.filter(row => row.rejected).length;
      return { waiting: rows.length - rejected, rejected };
    }
  };
}
