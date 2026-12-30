import { createHash, timingSafeEqual } from 'node:crypto';

const MIN_LENGTH = 12;
const digest = value => createHash('sha256').update(value).digest();

/** Un navegador dice desde qué página sale el cambio; otra página no puede ordenarlo. */
function fromAnotherSite(req) {
  if (req.method === 'GET' || req.method === 'HEAD') return false;
  const origin = req.get('origin');
  if (!origin) return !['same-origin', 'none', undefined].includes(req.get('sec-fetch-site'));
  try { return new URL(origin).host !== req.get('host'); } catch { return true; }
}

/**
 * Cierra el panel con la contraseña de PANEL_PASSWORD. El navegador la pide en
 * su propia ventana; el usuario puede ir vacío. Sin contraseña configurada (o si
 * es muy corta) el panel queda cerrado para todos, nunca abierto.
 */
export function panelAuth(password) {
  const expected = password.length >= MIN_LENGTH ? digest(password) : null;
  return (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!expected) {
      return res.status(503).json({ message: `El panel está cerrado: falta definir PANEL_PASSWORD (mínimo ${MIN_LENGTH} caracteres) en el servidor.` });
    }
    const [scheme, encoded = ''] = (req.get('authorization') || '').split(' ');
    const given = scheme.toLowerCase() === 'basic' ? Buffer.from(encoded, 'base64').toString('utf8').replace(/^[^:]*:/, '') : '';
    if (!timingSafeEqual(digest(given), expected)) {
      return res.status(401).set('WWW-Authenticate', 'Basic realm="Panel", charset="UTF-8"').json({ message: 'Escribe la contraseña del panel.' });
    }
    if (fromAnotherSite(req)) return res.status(403).json({ message: 'Este cambio solo se puede hacer desde el panel.' });
    next();
  };
}
