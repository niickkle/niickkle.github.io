function loadData() {
    const url = "https://sheets.googleapis.com/v4/spreadsheets/1l0F9MSCI_uNOsDhCHyKBocTcJRdmqy4Qz65VJUqCVUQ/values/Tabelle?key=AIzaSyASRwLzbSHZ0UWxXX-mVNqgQN2mqQLxTik";

    fetch(url)
        .then(r => r.json())
        .then(data => {
            const rows = (data.values || []).filter(row => row && row.slice(0, 3).some(cell => cell && cell.toString().trim() !== ""));

            console.log("Geladene Daten Ranking:", rows);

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

            // --- TIMETRACK (WIEDER DA) ---
            let timeHTML = "";
            for (let i = 1; i < rows.length; i++) {
                timeHTML += `
                    <tr>
                        <td>${i}</td>
                        <td>${rows[i][7]}</td>
                        <td>${rows[i][9]}</td>
                        <td>${rows[i][10]}</td>
                    </tr>`;
            }
            document.getElementById("time-track-body").innerHTML = timeHTML;
        })
        .catch(e => console.log("Fehler Ranking:", e));
}

loadData(); 
setInterval(loadData, 100000); 