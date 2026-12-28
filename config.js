/*
  GOOGLE-SHEETS-EINSTELLUNG
  1. Google Sheet öffnen.
  2. Datei -> Teilen -> Im Web veröffentlichen.
  3. Das Tabellenblatt "Punkte" auswählen und CSV veröffentlichen.
  4. Den erzeugten CSV-Link unten einfügen.

  Wichtig: Ein veröffentlichtes Sheet ist öffentlich lesbar.
  Keine privaten oder vertraulichen Daten darin speichern.
*/
window.RANGLISTE_CONFIG = {
  csvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ9BmZjvTOyirWOgFK-ncOaOlZDkEUHpTITn09q5xn_KHEIWrdqppvOu-Elcy3Y7cHV6wpNMIDclQm3/pub?gid=1305450702&single=true&output=csv",
  bestzeitenUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ9BmZjvTOyirWOgFK-ncOaOlZDkEUHpTITn09q5xn_KHEIWrdqppvOu-Elcy3Y7cHV6wpNMIDclQm3/pub?gid=600&single=true&output=csv",
  refreshMs: 10000,
  excludeNames: ["Manni", "Alejandro", "DIDI"]
};
