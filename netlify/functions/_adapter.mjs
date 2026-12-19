// Adapter: run the original (req, res) handlers as Netlify Functions.
// Uses the classic handler signature so the same code works in Git-linked
// builds and in API digest deploys.
export function makeHandler(handler) {
  return async (event) => {
    const headers = {};
    for (const [k, v] of Object.entries(event.headers || {})) headers[k.toLowerCase()] = v;
    let body = {};
    if (event.body) {
      const text = event.isBase64Encoded
        ? Buffer.from(event.body, 'base64').toString('utf8')
        : event.body;
      try { body = JSON.parse(text); } catch { body = text; }
    }
    const req = {
      method: event.httpMethod || 'GET',
      headers,
      body,
      query: event.queryStringParameters || {},
      path: event.path || '',
    };
    let status = 200;
    const outHeaders = {};
    let outBody = '';
    const res = {
      status(code) { status = code; return res; },
      setHeader(k, v) { outHeaders[k] = v; return res; },
      json(obj) { outHeaders['Content-Type'] = 'application/json'; outBody = JSON.stringify(obj); return res; },
      send(data) { outBody = typeof data === 'string' ? data : String(data ?? ''); return res; },
    };
    await handler(req, res);
    return { statusCode: status, headers: outHeaders, body: outBody };
  };
}
