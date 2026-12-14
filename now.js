/* Minsk right now: the city's own clock, where the sun and the moon stand over it, and its weather.
   Everything here is plain arithmetic and one small request; how the map then looks is decided in index.html. */
export const MINSK = { lat:53.9023, lon:27.5619, utc:3 };     // Minsk keeps UTC+3 all year round

const RAD = Math.PI/180, norm = d => ((d % 360) + 360) % 360;

/* the wall clock in Minsk at a given moment */
export function minskClock(date = new Date()){
  const d = new Date(date.getTime() + MINSK.utc*3600e3);
  const h = d.getUTCHours(), m = d.getUTCMinutes();
  return { h, m, hours:h + m/60, month:d.getUTCMonth() + 1, day:d.getUTCDate(), text:String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') };
}

/* where a point of the sky given in ecliptic coordinates stands over Minsk: height above the horizon and compass bearing (degrees) */
function overMinsk(lonE, latE, d){
  const e = (23.439 - 3.6e-7*d)*RAD, l = lonE*RAD, b = latE*RAD;
  const ra = Math.atan2(Math.sin(l)*Math.cos(e) - Math.tan(b)*Math.sin(e), Math.cos(l));
  const dec = Math.asin(Math.sin(b)*Math.cos(e) + Math.cos(b)*Math.sin(e)*Math.sin(l));
  const lst = norm(280.46061837 + 360.98564736629*d + MINSK.lon)*RAD, ha = lst - ra, la = MINSK.lat*RAD;
  const el = Math.asin(Math.sin(la)*Math.sin(dec) + Math.cos(la)*Math.cos(dec)*Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec)*Math.cos(la) - Math.sin(la)*Math.cos(ha));
  return { el:el/RAD, az:norm(az/RAD) };
}

/* the sun and the moon over Minsk. Good to a fraction of a degree for the sun and a degree or two for the moon,
   which is far finer than anyone can tell from a painted sky. frac: lit part of the moon's disc (0 new, 1 full) */
export function heavens(date = new Date()){
  const d = date.getTime()/86400000 - 10957.5;                 // days since noon, 1 January 2000 (UTC)
  const g = (357.529 + .98560028*d)*RAD;
  const sunLon = norm(280.459 + .98564736*d + 1.915*Math.sin(g) + .020*Math.sin(2*g));
  const M = (134.963 + 13.064993*d)*RAD, F = (93.272 + 13.229350*d)*RAD, D2 = 2*(297.850 + 12.190749*d)*RAD;
  const moonLon = norm(218.316 + 13.176396*d + 6.289*Math.sin(M) + 1.274*Math.sin(D2 - M) + .658*Math.sin(D2) - .186*Math.sin(g));
  const moonLat = 5.128*Math.sin(F);
  const elong = norm(moonLon - sunLon);
  return { sun:overMinsk(sunLon, 0, d), moon:{ ...overMinsk(moonLon, moonLat, d), frac:(1 - Math.cos(elong*RAD))/2, waxing:elong < 180 } };
}

/* the season by the calendar; a snowy November or March still counts as winter */
export function seasonOf(month, snowDepth = 0){
  if (month === 12 || month <= 2) return 'winter';
  if ((month === 11 || month === 3) && snowDepth >= .03) return 'winter';
  return month <= 5 ? 'spring' : month <= 8 ? 'summer' : 'autumn';
}

/* weather codes (WMO) gathered into the few kinds of weather the map can show or name */
export function weatherKind(code){
  if (code === 0) return 'clear';
  if (code === 1) return 'fair';
  if (code === 2) return 'cloudy';
  if (code === 3) return 'overcast';
  if (code === 45 || code === 48) return 'fog';
  if (code === 56 || code === 57 || code === 66 || code === 67) return 'frain';
  if (code >= 51 && code <= 55) return 'drizzle';
  if ((code >= 61 && code <= 65) || (code >= 80 && code <= 82)) return 'rain';
  if (code === 71 || code === 77 || code === 85) return 'snow1';
  if (code === 73) return 'snow';
  if (code === 75 || code === 86) return 'snow3';
  if (code >= 95) return 'storm';
  return 'cloudy';
}

/* the weather in Minsk at this moment, from Open-Meteo (free, no key). Kept for ten minutes, so turning pages or reloading
   does not ask again. Resolves to null when it cannot be had - the map then simply goes without. */
const WX_URL = `https://api.open-meteo.com/v1/forecast?latitude=${MINSK.lat}&longitude=${MINSK.lon}&current=temperature_2m,weather_code,cloud_cover,snowfall,rain,showers,snow_depth,wind_speed_10m&wind_speed_unit=ms&timezone=Europe%2FMinsk`;
export async function weatherNow(maxAge = 6e5){
  try { const c = JSON.parse(localStorage.getItem('wxMinsk') || 'null'); if (c && Date.now() - c.at < maxAge && Date.now() >= c.at) return c; } catch (_){ }
  let timer = 0;
  try {
    const ctl = new AbortController(); timer = setTimeout(() => ctl.abort(), 7000);
    const r = await fetch(WX_URL, { signal:ctl.signal }); if (!r.ok) return null;
    const c = (await r.json()).current; if (!c || typeof c.weather_code !== 'number') return null;
    const w = { at:Date.now(), t:c.temperature_2m, code:c.weather_code, kind:weatherKind(c.weather_code), cloud:c.cloud_cover ?? 50,
      snow:c.snowfall || 0, rain:(c.rain || 0) + (c.showers || 0), depth:c.snow_depth || 0, wind:c.wind_speed_10m || 0 };
    try { localStorage.setItem('wxMinsk', JSON.stringify(w)); } catch (_){ }
    return w;
  } catch (_){ return null; } finally { clearTimeout(timer); }
}
