import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

/** Huella de cada script escrito dentro de las páginas: solo esos corren, ninguno inyectado. */
function inlineHashes(root) {
  const hashes = new Set();
  for (const name of readdirSync(root).filter(item => item.endsWith('.html'))) {
    const html = readFileSync(path.join(root, name), 'utf8');
    for (const [, attributes, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (/\bsrc\s*=/.test(attributes) || !code.trim()) continue;
      // El navegador calcula la huella con saltos de línea simples.
      hashes.add(`'sha256-${createHash('sha256').update(code.replace(/\r\n?/g, '\n')).digest('base64')}'`);
    }
  }
  return [...hashes];
}

/** Lo que las páginas usan de fuera; el resto sigue bloqueado. */
export function contentSecurityPolicy(root) {
  const analytics = ['https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://*.googletagmanager.com'];
  return {
    directives: {
      'script-src': ["'self'", 'https://*.googletagmanager.com', ...inlineHashes(root)],
      // Las fotos de propiedades llegan del CRM y de los enlaces que se capturan en el panel.
      'img-src': ["'self'", 'data:', 'https:'],
      'connect-src': ["'self'", ...analytics],
      'frame-src': ["'self'", 'https://www.googletagmanager.com', 'https://ver.door.mx', 'https://www.openstreetmap.org']
    }
  };
}
