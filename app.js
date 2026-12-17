(() => {
  const config = window.RANGLISTE_CONFIG || {};
  const csvUrl = config.csvUrl || "";
  const refreshMs = Number(config.refreshMs) > 0 ? Number(config.refreshMs) : 10000;

  const top3El = document.getElementById("top3");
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

  function showError(message) {
    console.error("Ranglisten-Fehler:", message);
    if (bodyEl) {
      bodyEl.innerHTML = `<tr><td colspan="3">${message}</td></tr>`;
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
        return {
          name: (r[nameIndex] || "").trim(),
          total,
          originalIndex
        };
      })
      .sort((a, b) => b.total - a.total || a.originalIndex - b.originalIndex);

    // 1. TOP 3 PODIUM befüllen
    if (top3El) {
      const items = top3El.querySelectorAll("li");
      items.forEach((li, index) => {
        const paragraphs = li.querySelectorAll("p");
        const player = data[index];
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

    // 2. TABELLE AB PLATZ 4 befüllen
    if (bodyEl) {
      bodyEl.innerHTML = "";
      const rest = data.slice(3);

      if (!rest.length) {
        bodyEl.innerHTML = '<tr><td colspan="3">Keine weiteren Platzierungen.</td></tr>';
        return;
      }

      rest.forEach((player, i) => {
        const tr = document.createElement("tr");

        const rankTd = document.createElement("td");
        rankTd.textContent = String(i + 4);

        const nameTd = document.createElement("td");
        nameTd.textContent = player.name;

        const totalTd = document.createElement("td");
        totalTd.textContent = formatNumber(player.total);

        tr.appendChild(rankTd);
        tr.appendChild(nameTd);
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
      url.searchParams.set("_", Date.now().toString()); // Cache umgehen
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
