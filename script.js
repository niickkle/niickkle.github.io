const RankingURL  = "https://docs.google.com/spreadsheets/d/e/2PACX-1vRQIgD7ku8NF2OmyJEVrge6h4HeDA4wnQZWBZHLn-pNJzq5i1D4MF0Bc9qA_WWIBKx9dfNg3tiT-wBJ/pub?output=csv&sheet=Tabelle";
const TimeTrackURL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vRQIgD7ku8NF2OmyJEVrge6h4HeDA4wnQZWBZHLn-pNJzq5i1D4MF0Bc9qA_WWIBKx9dfNg3tiT-wBJ/pub?output=csv&sheet=MadRacing";

function bust(url) { return url + "&t=" + Date.now(); }

function parseCSV(text) {
    return text
        .trim()
        .split("\n")
        .map(r => r.trim())
        .filter(r => r && !/^,+\d*$/.test(r))
        .map(r => r.split(","));
}

function loadData() {
    fetch(bust(RankingURL))
        .then(r => r.text())
        .then(data => {
            const rows = parseCSV(data);

            [1, 2, 3].forEach(i => {
                document.getElementById(`name-${i}`).innerText  = rows[i][0];
                document.getElementById(`score-${i}`).innerText = rows[i][6];
                document.getElementById(`rank${i}-body`).innerHTML = `
                    <tr>
                        <td>${rows[i][5]}</td>
                        <td>${rows[i][4]}</td>
                        <td>${rows[i][3]}</td>
                        <td>${rows[i][2]}</td>
                        <td>${rows[i][1]}</td>
                    </tr>`;
            });

            let html = "";
            for (let i = 4; i < rows.length; i++) {
                html += `
                    <tr>
                        <td>${i}</td>
                        <td>${rows[i][0]}</td>
                        <td>${rows[i][6]}</td>
                        <td>${rows[i][5]}</td>
                        <td>${rows[i][4]}</td>
                        <td>${rows[i][3]}</td>
                        <td>${rows[i][2]}</td>
                        <td>${rows[i][1]}</td>
                    </tr>`;
            }
            document.getElementById("table-body").innerHTML = html;
        })
        .catch(e => console.log("Fehler Ranking:", e));

    fetch(bust(TimeTrackURL))
        .then(r => r.text())
        .then(data => {
            const rows = parseCSV(data);
            let html = "";
            for (let i = 1; i < rows.length; i++) {
                html += `
                    <tr>
                        <td>${i}</td>
                        <td>${rows[i][0]}</td>
                        <td>${rows[i][1]}</td>
                    </tr>`;
            }
            document.getElementById("time-track-body").innerHTML = html;
        })
        .catch(e => console.log("Fehler TimeTrack:", e));
}

loadData();
setInterval(loadData, 2000);
