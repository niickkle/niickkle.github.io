(() => {
  const config = window.RANGLISTE_CONFIG || {};
  const csvUrl = config.csvUrl || "";
  const refreshMs = Number(config.refreshMs) > 0 ? Number(config.refreshMs) : 10000;

  const top3TableEl = document.getElementById("top3-table");
  const top3BodyEl = document.getElementById("top3-body");
  const top3BreakdownEl = document.getElementById("top3-breakdown");
  const tableEl = document.getElementById("ranking-table");
  const bodyEl = document.getElementById("ranking-body");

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

  function formatNumber(value) {
    return new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 }).format(value);
  }

  function formatRankLabel(rankNumber) {
    if (rankNumber === 1) return "🥇 1";
    if (rankNumber === 2) return "🥈 2";
    if (rankNumber === 3) return "🥉 3";
    return String(rankNumber);
  }

  function showError(message) {
    console.error("Ranglisten-Fehler:", message);
    const colCount = tableEl ? tableEl.querySelectorAll("thead th").length || 3 : 3;
    if (top3BodyEl) {
      top3BodyEl.innerHTML = `<tr><td colspan="${colCount}">${message}</td></tr>`;
    }
    if (top3BreakdownEl) {
      top3BreakdownEl.innerHTML = "";
    }
    if (bodyEl) {
      bodyEl.innerHTML = `<tr><td colspan="${colCount}">${message}</td></tr>`;
    }
  }

  function renderTableHeader(tableElement, gameCols, totalLabel) {
    if (!tableElement) return;
    const theadRow = tableElement.querySelector("thead tr");
    if (!theadRow) return;

    theadRow.innerHTML = "";
    ["Platz", "Name", ...gameCols.map(g => g.label), totalLabel].forEach(title => {
      const th = document.createElement("th");
      th.textContent = title;
      theadRow.appendChild(th);
    });
  }

  function renderPlayerRows(tbodyElement, players, startRank, gameCols) {
    if (!tbodyElement) return;
    tbodyElement.innerHTML = "";
    const totalCols = 3 + gameCols.length;

    if (!players.length) {
      tbodyElement.innerHTML = `<tr><td colspan="${totalCols}">Keine Einträge vorhanden.</td></tr>`;
      return;
    }

    players.forEach((player, idx) => {
      const rankNumber = startRank + idx;
      const tr = document.createElement("tr");
      tr.dataset.rank = String(rankNumber);

      if (rankNumber >= 4) {
        tr.classList.add("rank-after-top3");
      }

      const rankTd = document.createElement("td");
      rankTd.textContent = formatRankLabel(rankNumber);
      tr.appendChild(rankTd);

      const nameTd = document.createElement("td");
      nameTd.textContent = player.name;
      tr.appendChild(nameTd);

      player.games.forEach(g => {
        const gameTd = document.createElement("td");
        gameTd.textContent = g.raw || "0";
        tr.appendChild(gameTd);
      });

      const totalTd = document.createElement("td");
      totalTd.textContent = formatNumber(player.total);
      tr.appendChild(totalTd);

      tbodyElement.appendChild(tr);
    });
  }

  // Eigene Tabelle für die Einzelspiele der Top 3 (Nachvollziehbarkeit der Gesamtpunkte)
  function renderTop3BreakdownTable(containerEl, top3Players, gameCols, totalLabel) {
    if (!containerEl) return;
    containerEl.innerHTML = "";

    if (!top3Players.length || !gameCols.length) return;

    const table = document.createElement("table");
    table.className = "top3-games-table";

    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    ["Platz", "Spieler", ...gameCols.map(g => g.label), totalLabel].forEach(heading => {
      const th = document.createElement("th");
      th.textContent = heading;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    top3Players.forEach((player, idx) => {
      const tr = document.createElement("tr");

      const rankTd = document.createElement("td");
      rankTd.textContent = formatRankLabel(idx + 1);
      tr.appendChild(rankTd);

      const nameTd = document.createElement("td");
      nameTd.textContent = player.name;
      tr.appendChild(nameTd);

      player.games.forEach(g => {
        const td = document.createElement("td");
        td.textContent = g.raw || "0";
        tr.appendChild(td);
      });

      const totalTd = document.createElement("td");
      totalTd.textContent = formatNumber(player.total);
      tr.appendChild(totalTd);

      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    containerEl.appendChild(table);
  }

  function render(rows) {
    if (!rows.length || rows.length < 2) {
      throw new Error("Das Tabellenblatt enthält noch keine Teilnehmerdaten.");
    }

    const headers = rows[0].map(v => String(v).trim());
    const nameIndex = headers.findIndex(h => normalize(h) === "name");
    if (nameIndex < 0) {
      throw new Error('Die erste Zeile braucht eine Spalte mit der Überschrift "Name".');
    }

    const totalIndex = headers.findIndex(h =>
      ["gesamtpunktzahl", "gesamtpunkte", "gesamt"].includes(normalize(h))
    );

    const gameCols = headers
      .map((label, index) => ({ label, index }))
      .filter(col => /^spiel\s*\d+$/i.test(col.label.trim()));

    const data = rows.slice(1)
      .filter(r => (r[nameIndex] || "").trim() !== "")
      .map((r, originalIndex) => {
        const games = gameCols.map(col => ({
          label: col.label,
          raw: (r[col.index] ?? "").trim(),
          num: parseNumber(r[col.index])
        }));

        const total = totalIndex >= 0
          ? parseNumber(r[totalIndex])
          : games.reduce((sum, g) => sum + g.num, 0);

        return {
          name: (r[nameIndex] || "").trim(),
          games,
          total,
          originalIndex
        };
      })
      .sort((a, b) => b.total - a.total || a.originalIndex - b.originalIndex);

    const totalLabel = totalIndex >= 0 ? headers[totalIndex] : "Gesamtpunkte";
    const top3Players = data.slice(0, 3);

    // Kopfzeilen für Tabellen setzen
    renderTableHeader(top3TableEl, gameCols, totalLabel);
    renderTableHeader(tableEl, gameCols, totalLabel);

    // Platz 1 - 3 in obere Tabelle
    renderPlayerRows(top3BodyEl, top3Players, 1, gameCols);

    // Einzelspiel-Tabelle für Platz 1 - 3
    renderTop3BreakdownTable(top3BreakdownEl, top3Players, gameCols, totalLabel);

    // Platz 4 bis unendlich in untere Tabelle
    renderPlayerRows(bodyEl, data.slice(3), 4, gameCols);
  }

  async function loadData() {
    if (!csvUrl || csvUrl.includes("HIER_DEINEN")) {
      showError("Bitte zuerst den CSV-Link deines Google Sheets in config.js eintragen.");
      return;
    }

    try {
      const url = new URL(csvUrl);
      url.searchParams.set("_", Date.now().toString());
      const response = await fetch(url.toString(), { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`Google Sheets antwortet mit HTTP ${response.status}.`);
      }
      const csv = await response.text();
      render(parseCSV(csv));
    } catch (error) {
      showError(`Daten konnten nicht geladen werden: ${error.message}`);
    }
  }

  loadData();
  window.setInterval(loadData, refreshMs);
})();
