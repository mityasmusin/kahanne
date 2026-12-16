/* The site is static files. This small Worker answers only for the music: Safari plays audio only from a server that can
   send a file in parts (HTTP Range requests, answered with 206 Partial Content), and plain static files on Workers always
   send the whole file. Every other request goes straight to the files. */
export default {
  async fetch(req, env){
    const url = new URL(req.url);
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
