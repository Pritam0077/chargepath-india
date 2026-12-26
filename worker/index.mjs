import { liveResponse } from './feed.mjs';

// The build embeds the existing static app as an allowlist, with no runtime dependencies.
const files = /*STATIC_FILES*/{};
const revision = /*RELEASE_SHA*/null;

export default {
  async fetch(request) {
    const path = new URL(request.url).pathname;
    if (!['GET', 'HEAD'].includes(request.method)) return new Response('Method not allowed', { status: 405 });
    if (path === '/api/live') return liveResponse();
    if (path === '/api/version') {
      return Response.json({ commit: revision }, { headers: { 'Cache-Control': 'no-store' } });
    }
    const file = files[path === '/' ? '/index.html' : path];
    if (!Array.isArray(file)) return new Response('Not found', { status: 404 });
    const [type, data] = file;
    const body = type === 'font/woff2' ? Uint8Array.from(atob(data), (c) => c.charCodeAt(0)) : data;
    return new Response(request.method === 'HEAD' ? null : body, {
      headers: {
        'Content-Type': type,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-cache',
      },
    });
  },
};
