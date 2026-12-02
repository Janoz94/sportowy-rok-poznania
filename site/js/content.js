// Single source of the story content. Two renderers use it:
//   - templates/page.html   – accessible web page, saved as static site/index.html (semantic HTML, chart descriptions, data tables)
//   - templates/slides.html – 1080×1350 slides, screenshotted to PNG + printed to a tagged PDF for Facebook (tools/build.py)
// Every number comes from site/data/sport_year.json (built by the analysis pipeline). Copy is Polish (content for residents).
//
// A slide = {id, alt, source, blocks[]}. Block types:
//   photo {file, height, pos}         – decorative photo (slide: top band; page: image without alt)
//   kicker {text} | title {text}      – section label and heading
//   big {html, style}                 – big number
//   lead {html, pageHtml?, style} | note {html, style} | pill {text}
//   chart {svg(page), caption?, slideCaption?, table?, style} – svg(page) returns the SVG sized for the slide or the page;
//                                     the caption is always shown on the page, on the slide only with slideCaption
//   rows {items[{title, note, svg(page)}], table} – several small charts (slide 2)
//   tiles {items[{value, who?, text, sub}], big?, style}
//   calendar {items[{month, text, tie, now}]}
// `style` is applied on slides only (fine-tuning of the fixed 1080×1350 layout).
import { monthBars, hBars, mirrorBars, stackBar, fmtNum, fmtPct, fmtShort, countWithUnit, plural, UNIT_FORMS, inMonth,
         MONTHS, MONTH_ABBR } from "./charts.js";

export const SOURCE_MONTHLY = "Źródło: Badam (POSiR, MOS, liczniki rowerowe)";
export const SOURCE_ANNUAL = "Źródło: Badam – Sport w Poznaniu 2025";
export const AUTHOR = {
  name: "Jan Rutkowski",
  github: "https://github.com/Janoz94",
  linkedin: "https://www.linkedin.com/in/rutkowski-jan/",
  repo: "https://github.com/Janoz94/sportowy-rok-poznania",
};

const ym = (p) => p.split("-").map(Number);                                         // "2026-05" → [2026, 5]
const monthName = (p) => { const [y, m] = ym(p); return `${MONTHS[m - 1]} ${y}`; };   // "maj 2026"
const inMonthOf = (p) => { const [y, m] = ym(p); return inMonth(m, y); };           // "w maju 2026"
const capitalise = (s) => s[0].toUpperCase() + s.slice(1);

/** Data table helper: {caption, head[], rows[][]}. */
const table = (caption, head, rows) => ({ caption, head, rows });
const monthsTable = (caption, columns) => table(caption, ["Miesiąc", ...columns.map((c) => c.name)],
  MONTHS.map((m, i) => [m, ...columns.map((c) => (c.fmt ?? fmtPct)(c.values[i]))]));

export function buildContent(D) {
  const P = D.profile, A = D.activities, LABEL = D.labels;
  const CTX = Object.fromEntries(D.context.map((k) => [k.id, k]));
  const PERIOD = D.meta.profile_period.replace("średnia ", "śr. ");                // "śr. 2023–2025"
  const dataStartYear = (a) => A[a].series[0].period.slice(0, 4);
  const lastRecord = (a) => A[a].series.filter((r) => r.all_time_record).at(-1);
  const sumShares = (a, idx) => idx.reduce((s, i) => s + P[a][i], 0);

  // "Typical month" = mean of that calendar month over the profile years (e.g. July = mean of July 2023–2025);
  // the shares (%) are computed from the same means, so the two numbers in a tooltip always agree.
  const MEAN = D.month_mean;
  const YEARS = D.meta.profile_period.replace("średnia ", "");                       // "2023–2025"
  const SHARE_OF = { bikes: "rocznych przejazdów", indoor_pools: "rocznej liczby biletów", summer_pools: "biletów sezonu",
                     ice_rinks: "rocznej liczby biletów", tennis_courts: "rocznej liczby godzin" };
  const typicalValue = (a, i) => {
    const v = MEAN[a][i], unit = A[a].unit;
    return v >= 1e4 ? `${fmtShort(v)} ${UNIT_FORMS[unit][2]}` : countWithUnit(v, unit);
  };
  /** Tooltip of a monthly bar: what / share / typical absolute value / basis (one fact per line). */
  const monthTip = (a) => (i) => [
    `${capitalise(MONTHS[i])} · ${LABEL[a].toLowerCase()}`,
    `${fmtPct(P[a][i])} ${SHARE_OF[a]}`,
    `Typowy ${MONTHS[i]}: ok. ${typicalValue(a, i)}`,
    `(średnia z lat ${YEARS}${a === "bikes" ? ", 31 stałych liczników" : ""})`,
  ].join("\n");
  // slide 3 compares the maximum (June) with the minimum (January): different colours,
  // so the two highlighted bars do not read as "two peaks" or "two lows"
  const JUNE_JANUARY = { 5: "var(--data-strong)", 0: "var(--ink-2)" };
  const typicalColumn = (a) => ({ name: `${LABEL[a]} – typowy miesiąc (śr. ${YEARS})`, values: MEAN[a],
                                  fmt: (v) => fmtNum(Math.round(v)) });

  const poolsRecord = lastRecord("indoor_pools");
  const bikesJune = P.bikes[5], bikesJanuary = P.bikes[0];
  const summerPoolsPeak = sumShares("summer_pools", [6, 7]), iceWinter = sumShares("ice_rinks", [11, 0]);
  const grunwald = D.new_facilities.find((n) => n.facility.includes("Grunwald"));
  const OTHER = D.other_indoor_pools, last = D.meta.last_month, BIKES = D.bikes_best_month_of_year;
  // No YoY in the hook: May 2025 was an unusually weak base (−21% vs May 2024), so a YoY growth would flatter 2026.
  const bikesBestText = "najlepszy miesiąc od początku roku";
  const otherPoolsText = Math.abs(OTHER.yoy_pct) < 1 ? "sprzedały praktycznie tyle samo biletów r/r"
    : `sprzedały o ${fmtPct(Math.abs(OTHER.yoy_pct), 0)} ${OTHER.yoy_pct > 0 ? "więcej" : "mniej"} biletów r/r`;
  const otherPoolsPeriod = `${OTHER.period_label} ${OTHER.year}, gdy w obu latach działały wszystkie pływalnie`;

  // Calendar: in every month, the sport that has the largest share of its own annual traffic then ("rhythm, not popularity")
  const CALENDAR_WORD = { bikes: "rower", indoor_pools: "pływalnia", summer_pools: "basen", ice_rinks: "łyżwy" };
  // a difference < 0.5 pp counts as a tie (both sports shown) – the winner would otherwise depend on the averaging method
  const calendar = MONTHS.map((_, i) => Object.keys(CALENDAR_WORD).sort((a, b) => P[b][i] - P[a][i])
    .filter((a, k, arr) => k === 0 || (k === 1 && P[arr[0]][i] - P[a][i] < 0.5)));
  const calendarText = (i) => calendar[i].map((a) => CALENDAR_WORD[a]).join(" i ");

  const poolItems = D.facility_ranking.indoor_pools.map((r, i) => ({
    label: r.facility.replace("Pływalnia ", "") + (i === 0 ? " (nowa)" : ""), value: r.value,
    tip: `${r.facility}${i === 0 ? " (nowa)" : ""}\n${countWithUnit(r.value, "tickets")} ${inMonthOf(last)}`,
    strong: r.facility === grunwald.facility, color: r.facility === grunwald.facility ? "var(--data-strong)" : "var(--data)" }));

  const slides = [
    // 1. Hook
    {
      id: "rowery-maj",
      alt: `Zdjęcie: rowerzystka na drodze rowerowej w Poznaniu. Napis: Poznań ćwiczy cały rok. Zmienia tylko dyscyplinę. ${capitalise(inMonthOf(BIKES.period))} liczniki zarejestrowały ${countWithUnit(BIKES.value, "passes")} rowerem – ${bikesBestText}.`,
      blocks: [
        { type: "photo", file: "rower.jpg", height: 560, pos: "center 62%" },
        { type: "kicker", text: "Sportowy rok Poznania" },
        { type: "title", text: "Poznań ćwiczy cały rok. Zmienia tylko dyscyplinę." },
        { type: "big", html: fmtNum(BIKES.value), style: "margin-top:44px;font-size:118px" },
        { type: "lead", style: "margin-top:12px",
          html: `<b>${plural(BIKES.value, UNIT_FORMS.passes)} rowerem ${inMonthOf(BIKES.period)}</b> – ${bikesBestText}. Przesuń i zobacz, co dalej.`,
          pageHtml: `<b>${plural(BIKES.value, UNIT_FORMS.passes)} rowerem ${inMonthOf(BIKES.period)}</b> – ${bikesBestText}.` },
      ],
    },
    // 2. Sports pass the baton
    {
      id: "rytm-roku",
      alt: `Cztery wykresy udziału miesięcy w rocznym ruchu (${D.meta.profile_period}). Rowery: od maja do września ${fmtPct(sumShares("bikes", [4, 5, 6, 7, 8]), 0)} rocznego ruchu, najwięcej w czerwcu (${fmtPct(bikesJune)}). Baseny letnie: lipiec i sierpień razem ${fmtPct(summerPoolsPeak, 0)}. Pływalnie kryte: szczyt w październiku (${fmtPct(P.indoor_pools[9])}). Lodowiska: grudzień i styczeń razem ${fmtPct(iceWinter, 0)}.`,
      blocks: [
        { type: "kicker", text: "Rytm roku" },
        { type: "title", text: "Sporty w Poznaniu podają sobie pałeczkę" },
        { type: "note", style: "font-size:28px", html: `Jaka część rocznego ruchu przypada na każdy miesiąc (${PERIOD}, wspólna skala).` },
        { type: "rows",
          // highlighted bars = exactly the months named in the note
          items: [["bikes", "szczyt w czerwcu i lipcu", [5, 6]],
                  ["summer_pools", `lipiec + sierpień = ${fmtPct(summerPoolsPeak, 0)} sezonu`, [6, 7]],
                  ["indoor_pools", "szczyt w październiku", [9]],
                  ["ice_rinks", `grudzień + styczeń = ${fmtPct(iceWinter, 0)} sezonu`, [11, 0], true]]
            .map(([a, note, highlight, lastRow = false]) => ({
              title: LABEL[a], note,
              svg: (page) => monthBars(P[a], page
                ? { w: 560, h: 170, max: 45, fontSize: 17, highlight, ticks: true, tipText: monthTip(a), label: `${LABEL[a]}: udział miesięcy w rocznym ruchu` }
                : { w: 920, h: lastRow ? 172 : 132, max: 45, fontSize: 24, highlight, ticks: lastRow, tipText: monthTip(a), label: `${LABEL[a]}: udział miesięcy w rocznym ruchu` }),
            })),
          table: monthsTable(`Rytm roku czterech sportów – udział miesiąca w rocznym ruchu (${D.meta.profile_period})`,
            ["bikes", "summer_pools", "indoor_pools", "ice_rinks"].map((a) => ({ name: LABEL[a], values: P[a] }))) },
      ],
    },
    // 3. Bikes
    {
      id: "rowery",
      alt: `Wykres słupkowy: udział miesięcy w rocznym ruchu rowerowym (${D.meta.profile_period}). Najwięcej w czerwcu (${fmtPct(bikesJune)}), najmniej w styczniu (${fmtPct(bikesJanuary)}). ${capitalise(monthName(BIKES.period))}: ${countWithUnit(BIKES.value, "passes")}, ${bikesBestText}.`,
      blocks: [
        { type: "kicker", text: "Rowery" },
        { type: "title", text: `W czerwcu ${fmtNum(bikesJune / bikesJanuary)} razy więcej przejazdów rowerem niż w styczniu` },
        { type: "lead", html: `Udział miesiąca w rocznym ruchu na licznikach (${PERIOD}).` },
        { type: "chart", caption: "Udział miesięcy w rocznym ruchu rowerowym",
          svg: (page) => monthBars(P.bikes, page
            ? { w: 560, h: 280, max: 14, fontSize: 17, highlight: [0, 5], labels: [0, 5], colors: JUNE_JANUARY, tipText: monthTip("bikes"), label: "Udział miesięcy w rocznym ruchu rowerowym" }
            : { w: 920, h: 470, max: 14, fontSize: 28, highlight: [0, 5], labels: [0, 5], colors: JUNE_JANUARY, label: "Udział miesięcy w rocznym ruchu rowerowym" }),
          table: monthsTable(`Rowery – udział miesiąca w rocznym ruchu (${D.meta.profile_period}, 31 stałych liczników)`,
            [{ name: "Udział", values: P.bikes }, { ...typicalColumn("bikes"), name: "Typowy miesiąc – przejazdy" }]) },
        { type: "pill", text: `${capitalise(monthName(BIKES.period))}: ${countWithUnit(BIKES.value, "passes")} – szczyt roku` },
        { type: "note", html: `Licznik rejestruje przejazdy, nie osoby. Udziały: ${D.meta.profile_period}, stałe liczniki. ${capitalise(monthName(BIKES.period))}: suma ${BIKES.n_counters} liczników.` },
      ],
    },
    // 4. Summer pools
    {
      id: "baseny-letnie",
      alt: `Zdjęcie: brzeg Warty latem. Pasek pokazuje podział sezonu basenów letnich: czerwiec ${fmtPct(P.summer_pools[5], 0)}, lipiec ${fmtPct(P.summer_pools[6], 0)}, sierpień ${fmtPct(P.summer_pools[7], 0)} biletów (${D.meta.profile_period}).`,
      blocks: [
        { type: "photo", file: "warta.jpg", height: 400, pos: "center 70%" },
        { type: "kicker", text: "Baseny letnie" },
        { type: "title", text: "Lipiec i sierpień to prawie cały sezon basenów letnich" },
        { type: "big", html: `${fmtNum(summerPoolsPeak, 0)}<small>% biletów</small>`, style: "margin-top:34px" },
        { type: "chart", caption: "Podział biletów sezonu basenów letnich na miesiące",
          svg: (page) => {
            const s = P.summer_pools;
            const parts = [[5, "cze"], [6, "lip", true], [7, "sie", true], [8, "wrz"]]
              .map(([i, label, on = false]) => ({ label, value: s[i], on, tip: monthTip("summer_pools")(i) }));
            return stackBar(parts, page ? { w: 560, barH: 64, fontSize: 18, label: "Podział biletów sezonu basenów letnich na miesiące" }
                                        : { w: 920, barH: 100, fontSize: 30, label: "Podział biletów sezonu basenów letnich na miesiące" });
          },
          table: table(`Baseny letnie – udział miesiąca w sezonie (${D.meta.profile_period})`, ["Miesiąc", "Udział", "Typowy miesiąc – bilety"],
            [5, 6, 7, 8].map((i) => [MONTHS[i], fmtPct(P.summer_pools[i]), fmtNum(Math.round(MEAN.summer_pools[i]))])) },
        { type: "lead", style: "margin-top:0", html: `Na czerwiec i wrzesień zostaje tylko ${fmtNum(100 - summerPoolsPeak, 0)}% sezonowych wejść.` },
      ],
    },
    // 5. Indoor pools
    {
      id: "plywalnie",
      alt: `Zdjęcie: jesienny Poznań. Wykres udziału miesięcy w ruchu na krytych pływalniach (${D.meta.profile_period}). Szczyt w październiku (${fmtPct(P.indoor_pools[9])}). Rekord: ${monthName(poolsRecord.period)} – ${countWithUnit(poolsRecord.value, "tickets")}.`,
      blocks: [
        { type: "photo", file: "ck-zamek-jesien-2025.jpg", height: 330, pos: "center 35%" },
        { type: "kicker", text: "Pływalnie kryte" },
        { type: "title", text: "Na pływalniach szczyt przypada w październiku" },
        { type: "chart", style: "margin-top:22px", caption: "Udział miesięcy w rocznym ruchu na krytych pływalniach",
          svg: (page) => monthBars(P.indoor_pools, page
            ? { w: 560, h: 250, max: 13, fontSize: 17, highlight: [9], tipText: monthTip("indoor_pools"), label: "Udział miesięcy w rocznym ruchu na krytych pływalniach" }
            : { w: 920, h: 380, max: 13, fontSize: 28, highlight: [9], label: "Udział miesięcy w rocznym ruchu na krytych pływalniach" }),
          table: monthsTable(`Pływalnie kryte – udział miesiąca w rocznej liczbie biletów (${D.meta.profile_period})`,
            [{ name: "Udział", values: P.indoor_pools }, { ...typicalColumn("indoor_pools"), name: "Typowy miesiąc – bilety" }]) },
        { type: "pill", text: `Rekord: ${monthName(poolsRecord.period)} – ${countWithUnit(poolsRecord.value, "tickets")}` },
        { type: "note", html: `Latem część pływalni nie działa – w lipcu zwykle większość. Udział miesiąca w rocznej liczbie biletów, ${PERIOD}.` },
      ],
    },
    // 6. New pool in Grunwald
    {
      id: "nowa-plywalnia",
      alt: `Wykres słupkowy biletów na krytych pływalniach ${inMonthOf(last)}: ${D.facility_ranking.indoor_pools.map((r) => `${r.facility} ${fmtNum(r.value)}`).join(", ")}. Pozostałe kryte pływalnie ${otherPoolsText} (${otherPoolsPeriod}).`,
      blocks: [
        { type: "kicker", text: `Nowe miejsce · ${monthName(last)}` },
        { type: "title", text: "Nowa pływalnia na Grunwaldzie – we wrześniu najwięcej biletów" },
        { type: "lead", html: `Kryte pływalnie, liczba biletów ${inMonthOf(last)}.` },
        { type: "chart", caption: `Bilety na krytych pływalniach ${inMonthOf(last)}`,
          svg: (page) => hBars(poolItems, page ? { w: 560, rowH: 66, fontSize: 21, label: "Bilety na krytych pływalniach" }
                                               : { w: 920, rowH: 96, fontSize: 34, label: "Bilety na krytych pływalniach" }),
          table: table(`Bilety na krytych pływalniach – ${monthName(last)}`, ["Pływalnia", "Bilety"],
            D.facility_ranking.indoor_pools.map((r) => [r.facility, fmtNum(r.value)])) },
        { type: "lead", style: "margin-top:14px", html: `Działa od maja ${grunwald.start.slice(0, 4)}. Pozostałe kryte pływalnie <b>${otherPoolsText}</b> (${OTHER.period_label}).` },
        { type: "note", html: `Rataje i Chwiałka: wrzesień po wakacyjnej przerwie. Porównanie r/r: ${otherPoolsPeriod}.` },
      ],
    },
    // 7. Ice rinks
    {
      id: "lodowiska",
      alt: `Wykres lustrzany udziału miesięcy (${D.meta.profile_period}): u góry rowery – wysoko od maja do września, u dołu lodowiska z maksimum w grudniu i styczniu (razem ${fmtPct(iceWinter, 0)} sezonu).`,
      blocks: [
        { type: "kicker", text: "Lodowiska" },
        { type: "title", text: "Zimą Poznań przesiada się z roweru na łyżwy" },
        { type: "lead", html: `Grudzień i styczeń to <b>${fmtPct(iceWinter, 0)}</b> sezonu lodowisk.` },
        { type: "chart", caption: "Udział miesięcy w rocznym ruchu: rowery (u góry) i lodowiska (u dołu)",
          svg: (page) => mirrorBars(P.bikes, P.ice_rinks, page
            ? { w: 560, h: 360, max: 28, fontSize: 16, labelTop: "Rowery ↑", labelBottom: "Lodowiska ↓", tipTop: monthTip("bikes"), tipBottom: monthTip("ice_rinks"), label: "Udział miesięcy w rocznym ruchu: rowery i lodowiska" }
            : { w: 920, h: 700, max: 28, fontSize: 26, labelTop: "Rowery ↑", labelBottom: "Lodowiska ↓", tipTop: monthTip("bikes"), tipBottom: monthTip("ice_rinks"), label: "Udział miesięcy w rocznym ruchu: rowery i lodowiska" }),
          table: monthsTable(`Rowery i lodowiska – udział miesiąca w rocznym ruchu (${D.meta.profile_period})`,
            [{ name: `${LABEL.bikes} – udział`, values: P.bikes }, { ...typicalColumn("bikes"), name: `${LABEL.bikes} – typowy miesiąc` },
             { name: `${LABEL.ice_rinks} – udział`, values: P.ice_rinks }, { ...typicalColumn("ice_rinks"), name: `${LABEL.ice_rinks} – typowy miesiąc` }]) },
        { type: "note", html: `Udział miesiąca w rocznym ruchu, ${PERIOD}.` },
      ],
    },
    // 8. Year 2025 in big numbers
    {
      id: "rok-2025", source: SOURCE_ANNUAL,
      alt: `Zdjęcie: Jezioro Maltańskie. W 2025 roku: ${fmtShort(CTX.termy.value)} ${CTX.termy.label} (${CTX.termy.note}), ${fmtShort(CTX.lech.value)} ${CTX.lech.label} (${CTX.lech.note}), ${fmtNum(CTX.half_marathon.value)} biegaczy Poznań Półmaratonu.`,
      blocks: [
        { type: "photo", file: "jezioro-maltanskie-wiosna-2026-6.jpg", height: 290, pos: "center 55%" },
        { type: "kicker", text: "Rok 2025" },
        { type: "title", text: "Sportowy Poznań w trzech wielkich liczbach" },
        { type: "tiles", items: [
          { value: fmtShort(CTX.termy.value), text: CTX.termy.label, sub: CTX.termy.note },
          { value: fmtShort(CTX.lech.value), text: CTX.lech.label, sub: `${CTX.lech.note}; suma widzów, nie osób` },
          { value: fmtNum(CTX.half_marathon.value), text: "biegaczy 17. Poznań Półmaratonu", sub: "największa impreza biegowa w mieście" },
        ] },
      ],
    },
    // 9. From pupil to senior
    {
      id: "pokolenia", source: SOURCE_ANNUAL,
      alt: `Sport od ucznia po seniora: ${fmtNum(CTX.youth_centres.value)} uczestników 112 Młodzieżowych Centrów Sportu (2025), ${fmtNum(CTX.sport_classes.value)} uczniów klas sportowych i mistrzostwa sportowego – ok. 6 na 100 uczniów (stan na 30.09.2025), ${fmtNum(CTX.senior_trainer.value)} uczestników zajęć Trenera Senioralnego (2025) – ok. 3 razy więcej niż w 2015 r.`,
      blocks: [
        { type: "kicker", text: "Od ucznia po seniora" },
        { type: "title", text: "Sport w Poznaniu w każdym wieku" },
        { type: "lead", html: "Zajęcia organizowane lub wspierane przez miasto." },
        { type: "tiles", big: true, style: "margin-top:48px", items: [
          { value: fmtNum(CTX.youth_centres.value), who: "Dzieci i młodzież", text: "uczestników 112 Młodzieżowych Centrów Sportu", sub: "2025" },
          { value: fmtNum(CTX.sport_classes.value), who: "Uczniowie", text: "w klasach sportowych i mistrzostwa sportowego – ok. 6 na 100 uczniów", sub: "stan na 30.09.2025" },
          { value: fmtNum(CTX.senior_trainer.value), who: "Seniorzy", text: "uczestników zajęć Trenera Senioralnego", sub: "2025 – ok. 3 razy więcej niż w 2015 r." },
        ] },
      ],
    },
    // 10. Call to action + sport calendar
    {
      id: "kalendarz",
      alt: `Zdjęcie: panorama Poznania. Kalendarz sportów: ${MONTHS.map((m, i) => `${m} – ${calendarText(i)}`).join(", ")}. Napis: Jaki sport wybierzesz w tym miesiącu? Więcej na badam.poznan.pl.`,
      blocks: [
        { type: "photo", file: "panorama-poznania.jpg", height: 380, pos: "center" },
        { type: "kicker", text: "Kalendarz sportów Poznania" },
        { type: "title", text: "Jaki sport wybierzesz w tym miesiącu?" },
        { type: "calendar", items: MONTHS.map((m, i) => ({ month: m, abbr: m.slice(0, 3), text: calendarText(i),
                                                         tie: calendar[i].length > 1, now: i === new Date().getMonth() })) },
        { type: "note", html: `Sport w szczycie swojego sezonu: ten, który w danym miesiącu ma największą część swojego rocznego ruchu (${PERIOD}). To rytm, nie popularność.` },
        { type: "lead", style: "margin-top:16px", html: "Wykresy i dane: <b>link w poście</b> i na <b>badam.poznan.pl</b>",
          pageHtml: `Dane źródłowe: <a href="https://badam.poznan.pl">badam.poznan.pl</a> (dane do: ${D.meta.last_month_name}).` },
      ],
    },
  ];

  return { slides, monthly: activityOfMonth(D, { A, LABEL, last, dataStartYear }), months: MONTHS, monthAbbr: MONTH_ABBR };
}

// --- monthly "Activity of the month" (separate Facebook image; a section on the page) -------------------
// Polish locative phrase per activity: "na kortach" = "on the courts"
const ON_ACTIVITY = { bikes: "na rowerach", indoor_pools: "na krytych pływalniach", summer_pools: "na basenach letnich",
                      ice_rinks: "na lodowiskach", tennis_courts: "na kortach" };

function activityOfMonth(D, { A, LABEL, last, dataStartYear }) {
  const a = D.activity_of_month, [y, m] = ym(last), act = a.activity, label = LABEL[act];
  const sameMonth = A[act].series.filter((r) => ym(r.period)[1] === m);           // the same month in every year
  const prev = sameMonth.find((r) => ym(r.period)[0] === y - 1);
  let headline, lead;
  if (a.month_record && a.yoy_comparable) {
    headline = `Najlepszy ${MONTHS[m - 1]} ${ON_ACTIVITY[act]} w danych od ${dataStartYear(act)} r.`;
    lead = `To o <b>${fmtPct(a.yoy_pct)} więcej</b> niż ${inMonthOf(prev.period)} (${countWithUnit(prev.value, a.unit)}).`;
  } else if (a.yoy_comparable && a.yoy_pct >= 0) {
    headline = `${label}: więcej niż rok temu`;
    lead = `O <b>${fmtPct(a.yoy_pct)} więcej</b> niż ${inMonthOf(prev.period)}.`;
  } else if (a.yoy_comparable) {
    headline = `${label}: nieco spokojniejszy ${MONTHS[m - 1]}`;
    lead = `O ${fmtPct(-a.yoy_pct)} mniej niż rok wcześniej.${act === "bikes" ? " Na wynik miesiąca mocno wpływa pogoda." : ""}`;
  } else {
    headline = `${label} ${inMonthOf(last)}`;
    lead = "Porównanie z poprzednim rokiem pokażemy, gdy wszystkie obiekty będą działały pełny rok.";
  }
  const bars = sameMonth.map((r) => ({ label: String(ym(r.period)[0]), value: r.value,
    color: r.period === last ? "var(--data-strong)" : "var(--data)", strong: r.period === last,
    tip: `${capitalise(MONTHS[m - 1])} ${ym(r.period)[0]} · ${label.toLowerCase()}\n${countWithUnit(r.value, a.unit)}${a.unit === "hours" ? " (udostępnione)" : ""}` }));
  const monthCap = capitalise(MONTHS[m - 1]);
  const unitWord = countWithUnit(a.value, a.unit).split(" ").at(-1);
  return {
    id: "aktywnosc-miesiaca",
    name: `aktywnosc_miesiaca_${last}`,                                            // output file name (Polish deliverable)
    alt: `Aktywność miesiąca, ${monthName(last)}: ${label.toLowerCase()}. ${countWithUnit(a.value, a.unit)}${a.yoy_comparable ? `, o ${fmtPct(a.yoy_pct)} więcej niż rok wcześniej` : ""}. ${monthCap} w kolejnych latach: ${sameMonth.map((r) => `${ym(r.period)[0]} – ${fmtNum(Math.round(r.value))}`).join(", ")}.`,
    blocks: [
      { type: "kicker", text: `Aktywność miesiąca · ${monthName(last)}` },
      { type: "title", text: headline },
      { type: "big", html: `${fmtNum(Math.round(a.value))}<small> ${unitWord}</small>`, style: "margin-top:48px" },
      { type: "lead", html: `${label}${a.unit === "hours" ? " (udostępnione godziny)" : ""}. ${lead}` },
      { type: "chart", style: "margin-top:44px", caption: `${monthCap} w kolejnych latach`, slideCaption: true,
        svg: (page) => hBars(bars, page
          ? { w: 560, rowH: 66, fontSize: 21, fmt: (v) => fmtNum(Math.round(v)), label: `${label}: ${MONTHS[m - 1]} w kolejnych latach` }
          : { w: 920, rowH: 104, fontSize: 34, fmt: (v) => fmtNum(Math.round(v)), label: `${label}: ${MONTHS[m - 1]} w kolejnych latach` }),
        table: table(`${label} – ${MONTHS[m - 1]} w kolejnych latach`, ["Rok", capitalise(UNIT_FORMS[a.unit]?.[2] ?? a.unit)],
          sameMonth.map((r) => [String(ym(r.period)[0]), fmtNum(r.value, r.value % 1 ? 1 : 0)])) },
      ...(a.leader ? [{ type: "pill", text: `Najwięcej: ${a.leader.facility} – ${countWithUnit(a.leader.value, a.unit)}` }] : []),
    ],
  };
}
