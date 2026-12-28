(() => {
  const config = window.RANGLISTE_CONFIG || {};
  const csvUrl = config.csvUrl || "";
  const refreshMs = Number(config.refreshMs) > 0 ? Number(config.refreshMs) : 10000;

  const top3El = document.getElementById("top3");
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

  // Zeigt, von wann die angezeigten Werte sind
  let lastUpdate = "";
  const statusEl = document.createElement("p");
  statusEl.className = "data-status";
  document.querySelector(".global-ranking")?.appendChild(statusEl);

  function showError(message) {
    console.error("Ranglisten-Fehler:", message);
    const colCount = tableEl ? tableEl.querySelectorAll("thead th").length || 3 : 3;
    if (bodyEl) {
      bodyEl.innerHTML = `<tr><td colspan="${colCount}">${message}</td></tr>`;
    }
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
      .filter(col => col.label !== "" && col.index !== nameIndex && col.index !== totalIndex);

    const data = rows.slice(1)
      .filter(r => (r[nameIndex] || "").trim() !== "")
      .filter(r => !(config.excludeNames || []).map(normalize).includes(normalize(r[nameIndex])))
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
      .filter(player => player.total > 0)
      .sort((a, b) => b.total - a.total || a.originalIndex - b.originalIndex);

    // 1. TOP 3 PODIUM (ursprüngliche <li>-Struktur)
    if (top3El) {
      const items = top3El.querySelectorAll("li");
      items.forEach((li, index) => {
        const paragraphs = li.querySelectorAll("p");
        const player = data[index];

        // Kleine Tabelle: Spielname oben, Punkte darunter
        li.querySelector(".game-points")?.remove();
        if (player && player.games.length) {
          const box = document.createElement("div");
          box.className = "game-points";
          player.games.forEach(g => {
            const cell = document.createElement("div");
            const head = document.createElement("span");
            const value = document.createElement("strong");
            head.textContent = g.label;
            value.textContent = g.raw || "–";
            cell.append(head, value);
            box.appendChild(cell);
          });
          li.appendChild(box);
        }
        if (paragraphs.length >= 2) {
          if (player) {
            paragraphs[0].textContent = player.name;
            paragraphs[1].textContent = `${formatNumber(player.total)} Punkte`;
          } else {
            paragraphs[0].textContent = "–";
            paragraphs[1].textContent = "0 Punkte";
          }
        }
      });
    }

    // 2. TABELLE AB PLATZ 4 (inkl. einzelne Spiele + Gesamtpunkte)
    if (tableEl && bodyEl) {
      const theadRow = tableEl.querySelector("thead tr");
      const totalLabel = totalIndex >= 0 ? headers[totalIndex] : "Gesamtpunkte";

      if (theadRow) {
        theadRow.innerHTML = "";
        ["Platz", "Name", ...gameCols.map(g => g.label), totalLabel].forEach(title => {
          const th = document.createElement("th");
          th.textContent = title;
          theadRow.appendChild(th);
        });
      }

      bodyEl.innerHTML = "";
      const rest = data.slice(3);
      const totalCols = 3 + gameCols.length;

      if (!rest.length) {
        bodyEl.innerHTML = `<tr><td colspan="${totalCols}">Keine weiteren Platzierungen.</td></tr>`;
        return;
      }

      rest.forEach((player, i) => {
        const tr = document.createElement("tr");

        const rankTd = document.createElement("td");
        rankTd.textContent = String(i + 4);
        tr.appendChild(rankTd);

        const nameTd = document.createElement("td");
        nameTd.textContent = player.name;
        tr.appendChild(nameTd);

        player.games.forEach(g => {
          const gameTd = document.createElement("td");
          gameTd.textContent = g.raw || "–";
          tr.appendChild(gameTd);
        });

        const totalTd = document.createElement("td");
        totalTd.textContent = formatNumber(player.total);
        tr.appendChild(totalTd);

        bodyEl.appendChild(tr);
      });
    }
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
      lastUpdate = new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
      statusEl.textContent = `Stand: ${lastUpdate} Uhr`;
    } catch (error) {
      // Nach einem Aussetzer bleiben die letzten Werte stehen
      if (lastUpdate) {
        console.warn("Ranglisten-Aussetzer:", error.message);
        statusEl.textContent = `Stand: ${lastUpdate} Uhr (gerade keine Verbindung)`;
      } else {
        showError(`Daten konnten nicht geladen werden: ${error.message}`);
      }
    }
  }

  // Bestzeiten: Spalten A/B = Roadrunner (Name, Zeit), C/D = D4W, E/F = Hookies Drift
  const timesUrl = config.bestzeitenUrl || "";
  const timeTables = [["best-roadrunner", 0], ["best-d4w", 2], ["best-drift", 4]];
  let timesLoaded = false;

  function timeMessage(body, message) {
    body.innerHTML = "";
    const td = body.insertRow().insertCell();
    td.colSpan = 3;
    td.textContent = message;
  }

  function renderTimes(rows) {
    timeTables.forEach(([id, col]) => {
      const body = document.getElementById(id);
      if (!body) return;
      const list = rows.slice(1)
        .map(r => ({ name: (r[col] || "").trim(), time: parseNumber(r[col + 1]) }))
        .filter(e => e.name !== "" && e.time > 0)
        .sort((a, b) => a.time - b.time)
        .slice(0, 10);
      if (!list.length) { timeMessage(body, "Noch keine Zeiten."); return; }
      body.innerHTML = "";
      list.forEach((entry, i) => {
        const tr = body.insertRow();
        const time = entry.time.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        [i + 1, entry.name, `${time} s`].forEach(value => { tr.insertCell().textContent = value; });
      });
    });
  }

  async function loadTimes() {
    if (!timesUrl) return;
    try {
      const url = new URL(timesUrl);
      url.searchParams.set("_", Date.now().toString());
      const response = await fetch(url.toString(), { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const rows = parseCSV(await response.text());
      if (normalize(rows[0]?.[0]) !== "roadrunner name") throw new Error("Unerwartete Daten");
      renderTimes(rows);
      timesLoaded = true;
    } catch (error) {
      // Nach einem Aussetzer bleiben die letzten Zeiten stehen
      console.warn("Bestzeiten:", error.message);
      if (!timesLoaded) {
        timeTables.forEach(([id]) => {
          const body = document.getElementById(id);
          if (body) timeMessage(body, "Bestzeiten gerade nicht verfügbar.");
        });
      }
    }
  }

  loadTimes();
  window.setInterval(loadTimes, refreshMs);

  loadData();
  window.setInterval(loadData, refreshMs);
})();
