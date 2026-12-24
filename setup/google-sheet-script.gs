/* ==========================================================================
   Saves answers from agrawalco.in/landing-a into this Google Sheet.

   ONE-TIME SETUP (about 3 minutes):
   1. Open the Google Sheet "Website Leads – landing-a".
   2. Menu: Extensions → Apps Script.
   3. Delete everything in the editor, paste this whole file, click Save.
   4. Click Deploy → New deployment.
        - Gear icon → choose "Web app"
        - Execute as: Me
        - Who has access: Anyone
      Click Deploy. Allow access when Google asks (Advanced → Go to project).
   5. Copy the "Web app URL" (it ends in /exec).
   6. On GitHub, open landing-a-settings.js and paste it into  sheetUrl: ""
   Done. Each visitor gets one row, updated after every answer.

   If you edit this script later: Deploy → Manage deployments → pencil icon →
   Version: "New version" → Deploy. The URL stays the same.
   ========================================================================== */

const SHEET_NAME = "Leads";
const FIXED = ["Lead ID", "First seen", "Last updated"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents);
    const fields = data.fields || {};
    const id = String(fields["Lead ID"] || "").slice(0, 40);
    if (!id) return reply("missing id");

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME, 0);

    // Header row: add any new column the form sends
    let headers = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0] : [];
    const keys = FIXED.concat(Object.keys(fields).slice(0, 60));
    let changed = false;
    keys.forEach(function (k) { if (headers.indexOf(k) === -1) { headers.push(k); changed = true; } });
    if (changed) {
      sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
      sh.setFrozenRows(1);
    }

    // Find this visitor's row, or add one
    const last = sh.getLastRow();
    let row = -1;
    if (last > 1) {
      const hit = sh.getRange(2, 1, last - 1, 1).createTextFinder(id).matchEntireCell(true).findNext();
      if (hit) row = hit.getRow();
    }
    const now = new Date();
    let values;
    if (row === -1) {
      row = last + 1;
      values = headers.map(function () { return ""; });
      values[headers.indexOf("First seen")] = now;
    } else {
      values = sh.getRange(row, 1, 1, headers.length).getValues()[0];
    }
    values[headers.indexOf("Lead ID")] = id;
    values[headers.indexOf("Last updated")] = now;

    Object.keys(fields).forEach(function (k) {
      const col = headers.indexOf(k);
      if (col === -1 || FIXED.indexOf(k) !== -1) return;
      let v = fields[k];
      if (v === null || v === undefined || v === "") return;
      v = String(v).slice(0, 2000);
      if (/^[=+\-@]/.test(v)) v = "'" + v; // stop text being read as a formula
      values[col] = v;
    });

    sh.getRange(row, 1, 1, headers.length).setValues([values]);
    return reply("ok");
  } catch (err) {
    return reply("error");
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return reply("Lead form endpoint is running.");
}

function reply(text) {
  return ContentService.createTextOutput(text);
}
