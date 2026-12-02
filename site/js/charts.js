// Shared SVG charts (no libraries) for the carousel and the web page. Every chart: role="img" + aria-label.
// Month names and number formats are Polish because the charts are shown to Polish residents.
export const MONTH_ABBR = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];
export const MONTHS = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień",
  "październik", "listopad", "grudzień"];
export const MONTHS_LOCATIVE = ["styczniu", "lutym", "marcu", "kwietniu", "maju", "czerwcu", "lipcu", "sierpniu",
  "wrześniu", "październiku", "listopadzie", "grudniu"];
const NBSP = "\u00a0";
/** Hover/tooltip text of one mark: data-tip for the page tooltip + <title> (native tooltip, ignored in images). */
const tip = (text) => ` data-tip="${text}"`;
const title = (text) => `<title>${text}</title>`;

/** "w maju 2026", "we wrześniu 2026" – Polish uses the preposition "we" before "wrz-". */
export const inMonth = (m, y = "") => `${m === 9 ? "we" : "w"} ${MONTHS_LOCATIVE[m - 1]}${y ? " " + y : ""}`;

/** Polish number format: no-break space as thousands separator (also for 4-digit numbers, for consistency), decimal comma. */
export function fmtNum(x, d = 0) {
  const [int, frac] = Math.abs(x).toFixed(d).split(".");
  return (x < 0 ? "−" : "") + int.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP) + (frac ? "," + frac : "");
}
export const fmtPct = (x, d = 1) => fmtNum(x, d) + "%";
/** Short form: "1,52 mln", "706,7 tys." */
export function fmtShort(x) {
  if (x >= 1e6) return fmtNum(x / 1e6, x >= 1e7 ? 1 : 2) + NBSP + "mln";
  if (x >= 1e4) return fmtNum(x / 1e3, 1) + NBSP + "tys.";
  return fmtNum(x);
}

/** Polish noun form after an integer: [1, 2–4 (except 12–14), 5+], e.g. ["bilet", "bilety", "biletów"]. */
export function plural(n, [one, few, many]) {
  n = Math.abs(Math.round(n));
  if (n === 1) return one;
  const last = n % 10, lastTwo = n % 100;
  return last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14) ? few : many;
}
/** Polish noun forms per unit id used in the data. */
export const UNIT_FORMS = {
  passes: ["przejazd", "przejazdy", "przejazdów"],
  tickets: ["bilet", "bilety", "biletów"],
  hours: ["godzina", "godziny", "godzin"],
};
/** "1 393 542 przejazdy", "2 608 godzin" (value rounded to an integer). */
export const countWithUnit = (x, unit) =>
  `${fmtNum(Math.round(x))}${NBSP}${plural(x, UNIT_FORMS[unit] || [unit, unit, unit])}`;

/** 12 monthly bars. opts: {w, h, max, color, colors{i: color}, label, highlight[], labels[], fontSize, ticks, muted, fmt, name,
 *  tipText(i, v)} – `colors` overrides the colour of single highlighted bars (e.g. the maximum and the minimum). */
export function monthBars(values, opts = {}) {
  const { w = 900, h = 300, max = Math.max(...values), color = "var(--data)", colors = {}, label = "", highlight = null,
          fontSize = 22, ticks = true, muted = "var(--data-muted)", fmt = fmtPct, name = "",
          tipText = (i, v) => `${name ? name + ", " : ""}${MONTHS[i]}: ${fmt(v)}` } = opts;
  const peak = values.indexOf(Math.max(...values));
  const labels = opts.labels ?? [peak];
  const L = 4, R = 4, T = labels.length ? fontSize * 1.7 : 6, B = ticks ? fontSize * 1.75 : 4;
  const iw = w - L - R, ih = h - T - B, bw = iw / 12;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">`;
  values.forEach((v, i) => {
    const bh = v > 0 ? Math.max(3, (v / max) * ih) : 0, x = L + i * bw + bw * 0.12, bwi = bw * 0.76, y = T + ih - bh;
    const r = Math.min(6, bwi / 2, bh / 2), cx = L + i * bw + bw / 2;
    const on = !highlight || highlight.includes(i);
    // bar with rounded top corners
    const t = tipText(i, v);
    if (bh > 0) s += `<path fill="${on ? (colors[i] ?? color) : muted}"${tip(t)} d="M${x},${T + ih}V${y + r}Q${x},${y} ${x + r},${y}H${x + bwi - r}Q${x + bwi},${y} ${x + bwi},${y + r}V${T + ih}Z">${title(t)}</path>`;
    if (ticks) s += `<text x="${cx}" y="${h - fontSize * 0.45}" text-anchor="middle" font-size="${fontSize}" fill="var(--ink-2)"${on && highlight ? ' font-weight="700"' : ""}>${MONTH_ABBR[i]}</text>`;
    if (labels.includes(i)) s += `<text x="${cx}" y="${y - fontSize * 0.45}" text-anchor="middle" font-size="${fontSize * 1.05}" font-weight="700" fill="var(--ink)">${fmt(v)}</text>`;
  });
  s += `<line x1="0" x2="${w}" y1="${T + ih}" y2="${T + ih}" stroke="var(--ink-3)" stroke-width="2"/>`;
  return s + "</svg>";
}

/** Horizontal comparison bars [{label, value, color, strong, tip?}] – label above the bar, value at its end. */
export function hBars(items, opts = {}) {
  const { w = 900, rowH = 96, fontSize = 30, max = Math.max(...items.map((d) => d.value)), fmt = fmtNum } = opts;
  const h = items.length * rowH, barH = rowH * 0.36, maxW = w * 0.72;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${opts.label || ""}">`;
  items.forEach((d, i) => {
    const y = i * rowH, bw = Math.max(4, (d.value / max) * maxW), by = y + fontSize * 1.25;
    s += `<text x="0" y="${y + fontSize * 0.95}" font-size="${fontSize * 0.9}" fill="var(--ink)"${d.strong ? ' font-weight="700"' : ""}>${d.label}</text>`;
    const t = d.tip ?? `${d.label}: ${fmt(d.value)}`;
    s += `<rect x="0" y="${by}" width="${bw}" height="${barH}" rx="6" fill="${d.color || "var(--data)"}"${tip(t)}>${title(t)}</rect>`;
    s += `<text x="${bw + 16}" y="${by + barH * 0.8}" font-size="${fontSize}" font-weight="700" fill="var(--ink)">${fmt(d.value)}</text>`;
  });
  return s + "</svg>";
}

/** Two mirrored series around a shared month axis: `top` grows up, `bottom` grows down. */
export function mirrorBars(top, bottom, opts = {}) {
  const { w = 920, h = 560, fontSize = 24, max = Math.max(...top, ...bottom), label = "",
          colorTop = "var(--data)", colorBottom = "var(--data-strong)", labelTop = "", labelBottom = "",
          nameTop = "", nameBottom = "", tipTop = null, tipBottom = null } = opts;
  const mid = h / 2, axisH = fontSize * 1.9, half = mid - axisH / 2 - fontSize * 1.6, bw = w / 12;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">`;
  const bar = (v, i, up, color, name, tipText) => {
    const bh = v > 0 ? Math.max(3, (v / max) * half) : 0, x = i * bw + bw * 0.14, bwi = bw * 0.72;
    if (!bh) return "";
    const y0 = up ? mid - axisH / 2 : mid + axisH / 2, y1 = up ? y0 - bh : y0 + bh;
    const t = tipText ? tipText(i, v) : `${name}, ${MONTHS[i]}: ${fmtPct(v)}`;
    return `<rect x="${x}" y="${Math.min(y0, y1)}" width="${bwi}" height="${bh}" rx="5" fill="${color}"${tip(t)}>${title(t)}</rect>`;
  };
  top.forEach((v, i) => { s += bar(v, i, true, colorTop, nameTop, tipTop); });
  bottom.forEach((v, i) => { s += bar(v, i, false, colorBottom, nameBottom, tipBottom); });
  MONTH_ABBR.forEach((m, i) => {
    s += `<text x="${i * bw + bw / 2}" y="${mid + fontSize * 0.36}" text-anchor="middle" font-size="${fontSize}" fill="var(--ink-2)">${m}</text>`;
  });
  s += `<text x="0" y="${fontSize}" font-size="${fontSize * 1.1}" font-weight="700" fill="var(--ink)">${labelTop}</text>`;
  s += `<text x="0" y="${h - 6}" font-size="${fontSize * 1.1}" font-weight="700" fill="var(--ink)">${labelBottom}</text>`;
  return s + "</svg>";
}

/** Horizontal 100% bar split into segments [{label, name?, value, on, tip?}] with captions below. */
export function stackBar(parts, opts = {}) {
  const { w = 920, barH = 120, fontSize = 30, label = "" } = opts;
  const total = parts.reduce((a, p) => a + p.value, 0), h = barH + fontSize * 3.6;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">`, x = 0;
  parts.forEach((p) => {
    const pw = (p.value / total) * w;
    const t = p.tip ?? `${p.name ?? p.label}: ${fmtPct(p.value)}`;
    s += `<rect x="${x}" y="0" width="${Math.max(0, pw - 4)}" height="${barH}" fill="${p.on ? "var(--data)" : "var(--data-muted)"}"${tip(t)}>${title(t)}</rect>`;
    if (pw > 70) { // captions only for segments wide enough to hold them
      const cx = x + pw / 2;
      s += `<text x="${cx}" y="${barH + fontSize * 1.3}" text-anchor="middle" font-size="${fontSize}" font-weight="700" fill="var(--ink)">${p.label}</text>`;
      s += `<text x="${cx}" y="${barH + fontSize * 2.6}" text-anchor="middle" font-size="${fontSize}" fill="var(--ink-2)">${fmtPct(p.value, 0)}</text>`;
    }
    x += pw;
  });
  return s + "</svg>";
}
