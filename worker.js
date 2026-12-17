/* The site is static files. This small Worker answers only for two addresses:
   - /kahanne.mp3, the music: Safari plays audio only from a server that can send a file in parts (HTTP Range requests,
     answered with 206 Partial Content), and plain static files on Workers always send the whole file.
   - /hit, the visit counter: the page calls it once per page load, and the Worker writes one row to the D1 database
     kahanne-visits with the country and city Cloudflare already knows for the request. No IP address is stored.
     Unlike Cloudflare Web Analytics this is not sampled, and ad blockers do not stop a request to the site's own address.
   Every other request goes straight to the files. */

async function hit(req, env, ctx){
  if (req.method !== 'POST' || !env.VISITS) return new Response(null, { status:204 });
  let d = {};
  try { d = JSON.parse(await req.text() || '{}'); } catch {}
  const cut = (v, n) => (typeof v === 'string' && v) ? v.slice(0, n) : null;
  const cf = req.cf || {}, now = new Date().toISOString();
  ctx.waitUntil(env.VISITS.prepare(
    'INSERT INTO visits (ts, day, host, country, city, region, referrer, lang, mobile, visitor, me) VALUES (?,?,?,?,?,?,?,?,?,?,?)'
  ).bind(
    now, now.slice(0, 10), new URL(req.url).hostname, cf.country || null, cf.city || null, cf.region || null,
    cut(d.ref, 200), cut(d.lang, 20), d.mobile ? 1 : 0, cut(d.v, 40), d.me ? 1 : 0
  ).run().catch(() => {}));
  return new Response(null, { status:204, headers:{ 'Cache-Control':'no-store' } });
}

export default {
  async fetch(req, env, ctx){
    const url = new URL(req.url);
    if (url.pathname === '/hit') return hit(req, env, ctx);
    if (url.pathname !== '/kahanne.mp3') return env.ASSETS.fetch(req);
    const whole = await env.ASSETS.fetch(new Request(url.toString(), { method:'GET' }));
    if (whole.status !== 200) return whole;
    const body = await whole.arrayBuffer(), size = body.byteLength;
    const head = { 'Content-Type':'audio/mpeg', 'Accept-Ranges':'bytes', 'Cache-Control':'public, max-age=86400' };
    const m = /^bytes=(\d*)-(\d*)$/.exec((req.headers.get('Range') || '').trim());
    if (!m || (m[1] === '' && m[2] === '')) return new Response(req.method === 'HEAD' ? null : body, { status:200, headers:{ ...head, 'Content-Length':String(size) } });
    let a, b;
    if (m[1] === ''){ a = Math.max(0, size - Number(m[2])); b = size - 1; }      // the last n bytes
    else { a = Number(m[1]); b = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
    if (a >= size || a > b) return new Response(null, { status:416, headers:{ ...head, 'Content-Range':`bytes */${size}` } });
    return new Response(req.method === 'HEAD' ? null : body.slice(a, b + 1), { status:206, headers:{ ...head, 'Content-Range':`bytes ${a}-${b}/${size}`, 'Content-Length':String(b - a + 1) } });
  }
};
