/* The sound of the street, made on the spot with the browser's own synthesis: nothing to download. Off until the visitor
   turns it on. What is heard depends on where the view stands: the hum of the avenue's traffic and a car going by now and
   then, the whine of a trolleybus that passes close, birds in the trees in the warm months and wind in winter, the river
   and the fountains when you come near them, the murmur of people on the pavement when you walk among them, and the bells
   of the churches and the town hall's clock on the hour. Everything is quiet and far from the ear when the view is high
   above the roofs, and comes close as the camera comes down. */

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sst = (a, b, v) => { const t = clamp((v - a)/(b - a), 0, 1); return t*t*(3 - 2*t); };

export function buildSound(){
  let ac = null, master = null, on = false, built = false, nodes = {}, env = null, lastT = 0, bellHour = -1, nextCar = 0, nextChirp = 0, nextStep = 0;
  const S = { on:false };

  function noiseBuffer(sec = 2){
    const n = Math.floor(ac.sampleRate*sec), b = ac.createBuffer(2, n, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++){ const d = b.getChannelData(ch); let last = 0; for (let i=0;i<n;i++){ const w = Math.random()*2 - 1; last = (last + .02*w)/1.02; d[i] = w*.5 + last*8; } }      // white with a little brown underneath
    return b;
  }
  const g = (v = 0) => { const n = ac.createGain(); n.gain.value = v; return n; };
  const filt = (type, f, Q = 1) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = Q; return n; };
  const noise = () => { const s = ac.createBufferSource(); s.buffer = nodes.nb; s.loop = true; s.start(); return s; };
  const set = (p, v, t = .25) => p.setTargetAtTime(v, ac.currentTime, t);

  function build(){
    master = g(0); const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; master.connect(comp); comp.connect(ac.destination);
    nodes.an = ac.createAnalyser(); nodes.an.fftSize = 1024; comp.connect(nodes.an);
    S.level = () => { const a = new Float32Array(nodes.an.fftSize); nodes.an.getFloatTimeDomainData(a); let m = 0; for (const v of a) m += v*v; return Math.sqrt(m/a.length); };      // how loud it is right now (for checking)
    nodes.nb = noiseBuffer();
    const bed = (type, f, Q, lp) => { const src = noise(), fl = filt(type, f, Q), gn = g(0); src.connect(fl); if (lp){ const l2 = filt('lowpass', lp, .7); fl.connect(l2); l2.connect(gn); } else fl.connect(gn); gn.connect(master); return gn; };
    nodes.hum = bed('lowpass', 220, .6);            // distant traffic: a low, even wash
    nodes.wind = bed('bandpass', 420, .4);           // wind in the bare trees
    nodes.water = bed('bandpass', 1500, .6, 4000);   // the river
    nodes.fount = bed('highpass', 1800, .7);         // a fountain
    nodes.murmur = bed('bandpass', 650, .9, 2400);   // people
    nodes.rain = bed('highpass', 3000, .5);          // rain on the roofs and the asphalt
    // two slow wanders in the traffic bed so it never sounds like a held note
    for (const [rate, depth, target] of [[.07, .05, nodes.hum], [.13, .07, nodes.wind]]){ const lfo = ac.createOscillator(), lg = g(depth); lfo.frequency.value = rate; lfo.connect(lg); lg.connect(target.gain); lfo.start(); }
    nodes.trolleys = []; built = true;
  }
  /* a car passing: a band of noise sweeping down in pitch and across the stereo field */
  function carBy(level, speed = 1){
    const src = noise(), bp = filt('bandpass', 1400, 1.2), gn = g(0), pan = new StereoPannerNode(ac, { pan:Math.random() < .5 ? -1 : 1 });
    src.connect(bp); bp.connect(gn); gn.connect(pan); pan.connect(master);
    const t = ac.currentTime, d = (2.2 + Math.random()*1.4)/speed;
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(level, t + d*.45); gn.gain.exponentialRampToValueAtTime(.0005, t + d);
    bp.frequency.setValueAtTime(1500, t); bp.frequency.exponentialRampToValueAtTime(500, t + d);
    pan.pan.linearRampToValueAtTime(-pan.pan.value, t + d);
    src.stop(t + d + .05);
  }
  /* a bird: a few short notes with a glide, somewhere to the side */
  function chirp(level){
    const o = ac.createOscillator(), gn = g(0), pan = new StereoPannerNode(ac, { pan:(Math.random()*2 - 1)*.8 }); o.type = 'sine'; o.connect(gn); gn.connect(pan); pan.connect(master);
    const t0 = ac.currentTime, n = 2 + Math.floor(Math.random()*4), base = 2400 + Math.random()*1800; let t = t0;
    for (let i=0;i<n;i++){ const f = base*(1 + (Math.random() - .5)*.25), dur = .06 + Math.random()*.08;
      o.frequency.setValueAtTime(f*1.25, t); o.frequency.exponentialRampToValueAtTime(f, t + dur); gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(level, t + .012); gn.gain.exponentialRampToValueAtTime(.0003, t + dur); t += dur + .05 + Math.random()*.1; }
    o.start(t0); o.stop(t + .1);
  }
  /* one footstep on the pavement */
  function step(level){
    const src = noise(), bp = filt('bandpass', 900 + Math.random()*500, 2.5), gn = g(0); src.connect(bp); bp.connect(gn); gn.connect(master);
    const t = ac.currentTime; gn.gain.setValueAtTime(level, t); gn.gain.exponentialRampToValueAtTime(.0005, t + .09); src.stop(t + .12);
  }
  /* a bell stroke: a few inharmonic partials dying away, as a cast bell does */
  function bell(f, level, pan = 0, at = 0){
    const t = ac.currentTime + at, out = g(1), pn = new StereoPannerNode(ac, { pan }); out.connect(pn); pn.connect(master);
    for (const [k, a, dec] of [[1, 1, 3.2], [2.0, .6, 2.2], [2.42, .45, 1.6], [3.0, .3, 1.2], [.5, .35, 4], [4.2, .14, .8]]){
      const o = ac.createOscillator(), gn = g(0); o.type = 'sine'; o.frequency.value = f*k; o.connect(gn); gn.connect(out);
      gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(level*a*.22, t + .01); gn.gain.exponentialRampToValueAtTime(.0002, t + dec); o.start(t); o.stop(t + dec + .1); }
  }
  /* the trolleybus whine: a sawtooth under a low-pass filter, pitch with speed, loudness and side with where it is */
  function trolleyVoice(){
    const o = ac.createOscillator(), o2 = ac.createOscillator(), lp = filt('lowpass', 700, 2), gn = g(0), pan = new StereoPannerNode(ac, { pan:0 });
    o.type = 'sawtooth'; o2.type = 'triangle'; o2.frequency.value = 55; o.connect(lp); o2.connect(lp); lp.connect(gn); gn.connect(pan); pan.connect(master); o.start(); o2.start();
    return { o, lp, gn, pan, used:false };
  }

  S.start = async () => {
    if (!ac){ ac = new (window.AudioContext || window.webkitAudioContext)(); }
    if (ac.state === 'suspended') try { await ac.resume(); } catch (_){ }
    if (!built) build();
    on = S.on = true; set(master.gain, .9, .8);
  };
  S.stop = () => { if (!ac || !on) return; on = S.on = false; set(master.gain, 0, .4); setTimeout(() => { if (!on && ac.state === 'running') ac.suspend().catch(() => {}); }, 1500); };
  S.pause = () => { if (ac && on && ac.state === 'running') ac.suspend().catch(() => {}); };
  S.resume = () => { if (ac && on && ac.state === 'suspended') ac.resume().catch(() => {}); };

  /* e: what the map tells us this moment:
     h            camera height above the ground (m)                    road      distance from the camera's ground point to the nearest big street (m)
     cars         traffic density 0..1 (how many cars are near)        trolleys  [{ dx, dy, d, speed }] the few nearest trolleybuses, dx/dy relative to the camera, x to the right
     trees        tree density near the camera 0..1                    people    people density near the camera 0..1
     water        distance to the river (m)                            fountain  distance to a running fountain (m)
     bells        [{ d, pan, town }] bell places within earshot        season    'winter' | 'spring' | 'summer' | 'autumn'
     hour, minute the clock in Minsk                                   wx        weather kind, wind speed (m/s)
     walking      on foot                                              moving    the walker is taking steps */
  S.tick = (e, now) => {
    if (!on || !built || ac.state !== 'running') return; env = e;
    const t = ac.currentTime, dt = lastT ? Math.min(.5, now - lastT) : .05; lastT = now;
    const day = e.hour >= 7 && e.hour < 22, night = !day, high = 1/Math.sqrt(1 + (e.h/45)**2);      // high: how near the ground the ear is
    const warm = e.season !== 'winter', wet = /rain|drizzle|storm|frain/.test(e.wx || ''), snow = /snow/.test(e.wx || '');
    // the traffic bed: louder near the big streets and lower down, quieter at night
    const near = 1/(1 + (e.road/90)**2);
    set(nodes.hum.gain, (.05 + .35*near)*high*(night ? .5 : 1)*(.4 + .6*e.cars) + .02*(1 - high), .4);
    if (now > nextCar){ const p = (.12 + .9*near*e.cars)*high*(night ? .5 : 1); if (Math.random() < p) carBy(.09*high*(.5 + .5*near), e.road < 25 ? 1.2 : 1); nextCar = now + 1.2 + Math.random()*3.5; }
    // wind: winter and autumn, more with the weather's wind speed, more up high
    set(nodes.wind.gain, (warm ? .03 : .11)*(.5 + .5*clamp((e.wind || 2)/7, 0, 1.5))*(.6 + .4*(1 - high)) + (snow ? .04 : 0), .6);
    set(nodes.rain.gain, wet ? .07 + .05*high : 0, .8);
    // the river and the fountains
    set(nodes.water.gain, .28*high/(1 + (e.water/28)**2), .4);
    set(nodes.fount.gain, (warm && e.fountain < 90) ? .3*high/(1 + (e.fountain/18)**2) : 0, .3);
    // people: a murmur among them, and the walker's own steps
    set(nodes.murmur.gain, .25*e.people*sst(60, 6, e.h)*(night ? .35 : 1), .4);
    if (e.walking && e.moving && now > nextStep){ step(.08 + Math.random()*.03); nextStep = now + (e.running ? .33 : .55); }
    // birds: in the trees, by day, in the warm months; a few sparrows even in winter
    if (now > nextChirp){ const b = e.trees*(warm ? 1 : .15)*(day ? 1 : (e.hour >= 5 && e.hour < 7 ? 1.3 : .02))*sst(220, 20, e.h);
      if (Math.random() < b*.8) chirp(.05 + .04*Math.random()); nextChirp = now + .4 + Math.random()*(2.5 - 2*clamp(b, 0, 1)); }
    // trolleybuses close by: a voice per vehicle, up to three
    const tv = nodes.trolleys; while (tv.length < 3) tv.push(trolleyVoice());
    const list = (e.trolleys || []).slice(0, 3);
    tv.forEach((v, i) => { const s = list[i]; if (!s){ set(v.gn.gain, 0, .2); return; }
      const lv = .28*high/(1 + (s.d/14)**2)*clamp(s.speed/6, .25, 1.2); set(v.gn.gain, lv, .12); set(v.o.frequency, 90 + 40*s.speed, .2); set(v.lp.frequency, 500 + 90*s.speed, .2);
      set(v.pan.pan, clamp(s.dx/Math.max(8, s.d), -1, 1), .15); });
    // bells on the hour: the town hall clock first, then the churches answer; within about 500 m
    if (e.minute === 0 && e.hour !== bellHour && e.bells?.length){ bellHour = e.hour; const n = e.hour % 12 || 12;
      for (const b of e.bells){ const lv = clamp(1.2/(1 + (b.d/120)**2), 0, 1)*high; if (lv < .02) continue;
        if (b.town){ [392, 494, 440, 294].forEach((f, i) => bell(f, lv*.6, b.pan, i*.9)); for (let i=0;i<n;i++) bell(220, lv*.8, b.pan, 4.5 + i*2.2); }
        else for (let i=0;i<n;i++) bell(b.f || 330, lv*.7, b.pan, 1.5 + i*(2.6 + Math.random()*.3)); } }
    if (e.minute !== 0) bellHour = -1;
  };
  return S;
}
