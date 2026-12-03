/* Shared data loading for the thesis widgets.
   Entries come from data/seed.json plus the Thesis log Google Sheet (published as CSV). */
(function () {
  "use strict";

  // Exact question titles in the Google Form (= column headers in the Sheet).
  var F = {
    type: "Entry type", title: "Title", date: "Date", notes: "Notes", link: "Link",
    end: "End date", layer: "Timeline layer",
    section: "Thesis section", status: "Status", version: "Version", thumb: "Thumbnail image link",
    focus: "Focus",
    tool: "AI tool", purpose: "What I used it for", checked: "How I checked the output",
    authors: "Authors", year: "Year", rtype: "Resource type", container: "Journal, publisher or website",
    locator: "Volume, issue and pages", doi: "DOI", desc: "Description in brackets",
    ties: "Ties into thesis sections", tiesNote: "How it ties in",
    attendees: "Attendees", decisions: "Decisions", next: "Next steps",
    timestamp: "Timestamp", precision: "Date precision", watch: "Watch link"
  };

  var SECTIONS = [
    "Thesis outline", "Introduction", "Information science and ontology background",
    "Upper-level ontology of ecclesiastical geography", "Canon law definitions and jurisdictional data",
    "Statehood and sovereignty", "Holy See statistics and geopolitical entities",
    "Related work: CDCF, Ontokit, Catholic semantic canon", "Conclusion", "Doctoral literature review"
  ];

  function parseCSV(text) {
    var rows = [], row = [], field = "", i = 0, q = false, c;
    while (i < text.length) {
      c = text[i];
      if (q) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else { q = false; }
        } else { field += c; }
      } else if (c === '"') { q = true; }
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field); rows.push(row); row = []; field = "";
      } else { field += c; }
      i++;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  // Accepts 2026-12-03, 12/3/2026 (Sheet set to en_US) and "12/3/2026 11:20:33".
  function parseDate(s) {
    if (!s) return null;
    s = String(s).trim();
    var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) return new Date(+m[3], +m[1] - 1, +m[2]);
    var d = new Date(s);
    return isNaN(d) ? null : d;
  }

  function normalize(raw, source) {
    var e = {};
    Object.keys(F).forEach(function (k) { e[k] = raw[k] !== undefined ? raw[k] : ""; });
    if (typeof e.ties === "string") {
      // Checkbox answers arrive joined with ", " and some section names contain commas,
      // so match the known sections first and split whatever is left.
      var rest = e.ties, found = [];
      SECTIONS.forEach(function (sec) { if (rest.indexOf(sec) !== -1) { found.push(sec); rest = rest.split(sec).join(""); } });
      rest.split(",").forEach(function (x) { x = x.trim(); if (x) found.push(x); });
      e.ties = found;
    }
    e.date = parseDate(e.date);
    e.end = parseDate(e.end);
    e.timestamp = parseDate(e.timestamp) || e.date;
    e.source = source;
    return e;
  }

  function rowsToEntries(rows) {
    if (!rows.length) return [];
    var header = rows[0].map(function (h) { return h.trim(); });
    var keyFor = {};
    Object.keys(F).forEach(function (k) { keyFor[F[k]] = k; });
    var out = [];
    for (var r = 1; r < rows.length; r++) {
      var raw = {}, any = false;
      header.forEach(function (h, i) {
        var k = keyFor[h];
        if (k && rows[r][i] !== undefined && rows[r][i] !== "") { raw[k] = rows[r][i]; any = true; }
      });
      if (any && raw.type && raw.title) out.push(normalize(raw, "sheet"));
    }
    return out;
  }

  function load() {
    var cfg = window.THESIS_CONFIG || {};
    var base = document.querySelector('meta[name="data-base"]');
    var seedUrl = (base ? base.content : "") + "data/seed.json";
    var seedP = fetch(seedUrl).then(function (r) { return r.json(); })
      .then(function (j) { return j.entries.map(function (x) { return normalize(x, "seed"); }); })
      .catch(function () { return []; });
    function csv(url) {
      return url
        ? fetch(url, { cache: "no-store" })
            .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
            .then(function (t) { return { entries: rowsToEntries(parseCSV(t)), ok: true }; })
            .catch(function () { return { entries: [], ok: false }; })
        : Promise.resolve({ entries: [], ok: null });
    }
    // Form responses, plus the "Calendar" tab that the calendar sync script fills.
    return Promise.all([seedP, csv(cfg.sheetCsvUrl), csv(cfg.calendarCsvUrl)]).then(function (res) {
      var ok = res[1].ok === false || res[2].ok === false ? false : (res[1].ok || res[2].ok);
      return { entries: res[0].concat(res[1].entries, res[2].entries), sheetOk: ok };
    });
  }

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function fmtDate(d) { return d ? d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear() : ""; }
  function fmtMonth(d) { return d ? MONTHS[d.getMonth()] + " " + d.getFullYear() : ""; }
  function fmtRange(a, b) {
    if (!a) return "";
    if (!b || +b === +a) return fmtDate(a);
    if (a.getDate() === 1 && b.getDate() >= 28) {
      return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()
        ? fmtMonth(a) : fmtMonth(a) + " – " + fmtMonth(b);
    }
    return fmtDate(a) + " – " + fmtDate(b);
  }
  function safeUrl(u) { return /^https:\/\//i.test(String(u || "").trim()) ? String(u).trim() : ""; }
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "class") n.className = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function today() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }

  function sourceNote(container, sheetOk) {
    if (sheetOk === false) {
      container.appendChild(el("p", { class: "note warn", text: "Couldn't reach the Thesis log Sheet just now, so only the starting entries are shown." }));
    }
  }

  function download(filename, text, mime) {
    try {
      var blob = new Blob([text], { type: mime || "text/plain" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      return true;
    } catch (e) { return false; }
  }

  window.Thesis = {
    F: F, SECTIONS: SECTIONS, load: load, parseCSV: parseCSV, parseDate: parseDate, fmtDate: fmtDate, fmtMonth: fmtMonth,
    fmtRange: fmtRange, safeUrl: safeUrl, el: el, today: today, sourceNote: sourceNote, download: download
  };
})();
