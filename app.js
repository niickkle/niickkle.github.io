(() => {
  const config = window.RANGLISTE_CONFIG || {};
  const csvUrl = config.csvUrl || "";
  const refreshMs = Number(config.refreshMs) > 0 ? Number(config.refreshMs) : 10000;

  const statusEl = document.getElementById("status");
  const errorEl = document.getElementById("error");
  const headEl = document.getElementById("table-head");
  const bodyEl = document.getElementById("table-body");
  const updatedEl = document.getElementById("last-updated");
  const refreshButton = document.getElementById("refresh");

  function parseCSV(text) {
    const rows = [];
    let row = [], field = "", quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i], next = text[i + 1];
      if (ch === '"' && quoted && next === '"') { field += '"'; i++; }
      else if (ch === '"') { quoted = !quoted; }
      else if (ch === "," && !quoted) { row.push(field); field = ""; }
      else if ((ch === "\n" || ch === "\r") && !quoted) {
        if (ch === "\r" && next === "\n") i++;
        row.push(field); field = "";
        if (row.some(v => v.trim() !== "")) rows.push(row);
        row = [];
      } else field += ch;
    }
    row.push(field);
    if (row.some(v => v.trim() !== "")) rows.push(row);
    return rows;
  }

  function normalize(value) {
    return String(value || "").trim().toLocaleLowerCase("de");
  }

  function parseNumber(value) {
    const cleaned = String(value ?? "").trim().replace(/\s/g, "").replace(",", ".");
    if (cleaned === "") return 0;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : 0;
  }

  function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = false;
    statusEl.textContent = "Verbindung nicht möglich";
  }

  function render(rows) {
    if (!rows.length || rows.length < 2) {
      throw new Error("Das Tabellenblatt enthält noch keine Teilnehmerdaten.");
    }

    const headers = rows[0].map(v => String(v).trim());
    const nameIndex = headers.findIndex(h => normalize(h) === "name");
    if (nameIndex < 0) throw new Error('Die erste Zeile braucht eine Spalte mit der Überschrift "Name".');

    let totalIndex = headers.findIndex(h => ["gesamtpunktzahl", "gesamtpunkte", "gesamt"].includes(normalize(h)));
    const gameIndexes = headers
      .map((h, i) => ({ h, i }))
      .filter(x => /^spiel\s*\d+$/i.test(x.h.trim()))
      .map(x => x.i);

    const data = rows.slice(1)
      .filter(r => (r[nameIndex] || "").trim() !== "")
      .map((r, originalIndex) => {
        const total = totalIndex >= 0
          ? parseNumber(r[totalIndex])
          : gameIndexes.reduce((sum, i) => sum + parseNumber(r[i]), 0);
        return { row: r, total, originalIndex };
      })
      .sort((a, b) => b.total - a.total || a.originalIndex - b.originalIndex);

    // Alle Spielspalten plus Name und Gesamtpunktzahl anzeigen.
    const visibleIndexes = headers
      .map((h, i) => ({ h, i }))
      .filter(x => x.i === nameIndex || gameIndexes.includes(x.i));
    const totalHeader = totalIndex >= 0 ? headers[totalIndex] : "Gesamtpunktzahl";

    headEl.innerHTML = "";
    const headerRow = document.createElement("tr");
    ["Platz", ...visibleIndexes.map(x => x.h), totalHeader].forEach(label => {
      const th = document.createElement("th");
      th.textContent = label;
      headerRow.appendChild(th);
    });
    headEl.appendChild(headerRow);

    bodyEl.innerHTML = "";
    if (!data.length) {
      const tr = document.createElement("tr"), td = document.createElement("td");
      td.colSpan = visibleIndexes.length + 2;
      td.className = "empty";
      td.textContent = "Noch keine Teilnehmer eingetragen.";
      tr.appendChild(td); bodyEl.appendChild(tr);
      return;
    }

    data.forEach((item, index) => {
      const tr = document.createElement("tr");
      if (index === 0) tr.classList.add("first-place");
      const rank = document.createElement("td");
      rank.className = "rank";
      rank.textContent = index === 0 ? "🥇 1" : index === 1 ? "🥈 2" : index === 2 ? "🥉 3" : String(index + 1);
      tr.appendChild(rank);

      visibleIndexes.forEach(({i}) => {
        const td = document.createElement("td");
        td.textContent = item.row[i] ?? "";
        if (i === nameIndex) td.className = "player-name";
        tr.appendChild(td);
      });

      const totalTd = document.createElement("td");
      totalTd.className = "total";
      totalTd.textContent = formatNumber(item.total);
      tr.appendChild(totalTd);
      bodyEl.appendChild(tr);
    });
  }

  function formatNumber(value) {
    return new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 }).format(value);
  }

  async function loadData() {
    if (!csvUrl || csvUrl.includes("HIER_DEINEN")) {
      showError("Bitte zuerst den CSV-Link deines Google Sheets in config.js eintragen.");
      return;
    }
    refreshButton.disabled = true;
    statusEl.textContent = "Daten werden geladen …";
    errorEl.hidden = true;
    try {
      const url = new URL(csvUrl);
      url.searchParams.set("_", Date.now().toString()); // Cache umgehen
      const response = await fetch(url.toString(), { cache: "no-store" });
      if (!response.ok) throw new Error(`Google Sheets antwortet mit HTTP ${response.status}.`);
      const csv = await response.text();
      render(parseCSV(csv));
      statusEl.textContent = `${bodyEl.querySelectorAll("tr").length} Zeilen in der Rangliste`;
      updatedEl.textContent = `Zuletzt aktualisiert: ${new Date().toLocaleTimeString("de-DE")}`;
    } catch (error) {
      showError(`Daten konnten nicht geladen werden: ${error.message}`);
    } finally {
      refreshButton.disabled = false;
    }
  }

  refreshButton.addEventListener("click", loadData);
  loadData();
  window.setInterval(loadData, refreshMs);
})();
