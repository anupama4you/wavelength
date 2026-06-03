/**
 * Local CORS proxy for Wavelength web development.
 * Run with: node proxy.js
 * Tries each Piped instance in order until one succeeds.
 */
const https = require('https');
const http = require('http');

const BACKENDS = [
  'pipedapi.adminforge.de',
  'api.piped.projectsegfau.lt',
  'pipedapi.kavin.rocks',
  'pipedapi.reallyaweso.me',
];

const PORT = 3001;

function tryBackend(backends, path, res, index = 0) {
  if (index >= backends.length) {
    res.writeHead(502);
    res.end(JSON.stringify({ error: 'All Piped backends failed' }));
    return;
  }

  const host = backends[index];

  const options = {
    hostname: host,
    path,
    method: 'GET',
    headers: {
      'User-Agent': 'WavelengthApp/1.0',
      Accept: 'application/json',
    },
    timeout: 8000,
  };

  const proxyReq = https.request(options, (proxyRes) => {
    const status = proxyRes.statusCode ?? 500;

    // Cloudflare / server errors — try next backend
    if (status >= 500) {
      console.warn(`[${host}] returned ${status}, trying next...`);
      proxyRes.resume();
      tryBackend(backends, path, res, index + 1);
      return;
    }

    res.writeHead(status, {
      'Content-Type': proxyRes.headers['content-type'] ?? 'application/json',
      'Access-Control-Allow-Origin': '*',
    });
    proxyRes.pipe(res);
    console.log(`[${host}] ${status} ${path}`);
  });

  proxyReq.on('timeout', () => {
    proxyReq.destroy();
    console.warn(`[${host}] timeout, trying next...`);
    tryBackend(backends, path, res, index + 1);
  });

  proxyReq.on('error', (e) => {
    console.warn(`[${host}] error: ${e.message}, trying next...`);
    tryBackend(backends, path, res, index + 1);
  });

  proxyReq.end();
}

http
  .createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    tryBackend(BACKENDS, req.url, res);
  })
  .listen(PORT, () => {
    console.log(`\n✓ Wavelength proxy on http://localhost:${PORT}`);
    console.log(`  Backends: ${BACKENDS.join(', ')}\n`);
  });
