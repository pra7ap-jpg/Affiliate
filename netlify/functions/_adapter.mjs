
// Adapter: run the original Vercel-style (req, res) handler on Netlify Functions v2.
export async function run(handler, request) {
  const url = new URL(request.url);
  const headers = {};
  request.headers.forEach((v, k) => { headers[k.toLowerCase()] = v; });
  let body = {};
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const text = await request.text();
    if (text) { try { body = JSON.parse(text); } catch { body = text; } }
  }
  const req = { method: request.method, headers, body, query: Object.fromEntries(url.searchParams) };
  let status = 200; const outHeaders = {}; let outBody = '';
  const res = {
    status(code) { status = code; return res; },
    setHeader(k, v) { outHeaders[k] = v; return res; },
    json(obj) { outHeaders['Content-Type'] = 'application/json'; outBody = JSON.stringify(obj); return res; },
    send(data) { outBody = typeof data === 'string' ? data : String(data ?? ''); return res; },
  };
  await handler(req, res);
  return new Response(outBody, { status, headers: outHeaders });
}
