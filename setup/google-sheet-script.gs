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
   (If Google asks for a new permission, e.g. to send email, click Allow.)
   ========================================================================== */

/* ---- PHONE ALERTS FOR NEW LEADS ----------------------------------------------
   You get an alert when someone fills in their contact details (a new lead),
   and another when they finish the questions (Qualified / Not a fit).

   EMAIL: true  → emails the Google account that owns this script.
                  Turn on Gmail notifications on your iPhone to see it at once.
   NTFY_TOPIC   → instant push to the free "ntfy" iPhone app.
                  1. Install "ntfy" from the App Store.
                  2. Tap +, type a long secret name (e.g. raco-leads-7Hq29xLm), Subscribe.
                  3. Paste the same name below, between the quote marks.
                  Keep the name secret: anyone who knows it can read the alerts.
                  Leave it "" to switch push off. */
const EMAIL_ALERTS = true;
const NTFY_TOPIC = "";

const SHEET_NAME = "Leads";
const FIXED = ["Lead ID", "First seen", "Last updated"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.type === "review") return saveReview(data.review || {});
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
    const isNew = row === -1;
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

    const prevStatus = String(sh.getLastRow() >= row && !isNew ? sh.getRange(row, headers.indexOf("Status") + 1).getValue() : "");
    sh.getRange(row, 1, 1, headers.length).setValues([values]);

    // Alerts: new lead, and when they finish
    const status = String(fields["Status"] || "");
    const finished = status && status.indexOf("In progress") !== 0;
    if (isNew) alert("New lead", fields, ss);
    else if (finished && prevStatus.indexOf("In progress") === 0) alert(status, fields, ss);

    return reply("ok");
  } catch (err) {
    return reply("error");
  } finally {
    lock.releaseLock();
  }
}

function alert(kind, f, ss) {
  const name = f["Name"] || "Someone";
  const who = [f["Agency"], f["City"]].filter(Boolean).join(", ");
  const phone = String(f["Phone"] || "");
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10) digits = "91" + digits;
  const grade = f["Grade"] ? " (" + f["Grade"] + ")" : "";
  const title = kind + grade + ": " + name + (who ? " – " + who : "");
  const wa = digits ? "https://wa.me/" + digits : "";
  const lines = [title, "Phone: " + (phone || "-"), "Email: " + (f["Email"] || "-")];
  if (f["From ad"]) lines.push("From ad: " + f["From ad"]);
  lines.push("Lead ID: " + f["Lead ID"], "", "Sheet: " + ss.getUrl());

  if (EMAIL_ALERTS) {
    try {
      const html = "<p><b>" + esc(title) + "</b></p><p>Phone: " + esc(phone || "-") + "<br>Email: " + esc(f["Email"] || "-") + "</p>" +
        (digits ? "<p><a href=\"" + wa + "\">Chat on WhatsApp</a> &nbsp;·&nbsp; <a href=\"tel:+" + digits + "\">Call</a></p>" : "") +
        "<p><a href=\"" + ss.getUrl() + "\">Open the leads sheet</a></p>";
      MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), subject: title, body: lines.join("\n"), htmlBody: html });
    } catch (e) {}
  }
  if (NTFY_TOPIC) sendPush(title, lines.slice(1).join("\n"), wa);
}

// Push to the ntfy app. Returns what ntfy replied, e.g. "200 ..." = sent.
function sendPush(title, message, link) {
  const topic = String(NTFY_TOPIC).trim().replace(/^(https?:\/\/)?ntfy\.sh\//i, "");  // "ntfy.sh/name" also works
  const headers = {
    "Title": "=?UTF-8?B?" + Utilities.base64Encode(title, Utilities.Charset.UTF_8) + "?=",
    "Priority": "high",
    "Tags": "telephone_receiver"
  };
  if (link) { headers["Click"] = link; headers["Actions"] = "view, WhatsApp, " + link; }
  try {
    const res = UrlFetchApp.fetch("https://ntfy.sh/" + encodeURIComponent(topic), {
      method: "post", payload: Utilities.newBlob(message, "text/plain; charset=utf-8").getBytes(),
      headers: headers, muteHttpExceptions: true });
    const out = res.getResponseCode() + " " + res.getContentText().slice(0, 200);
    console.log("ntfy topic '" + topic + "' replied: " + out);
    return out;
  } catch (e) {
    console.log("ntfy could not be reached: " + e);
    return "error " + e;
  }
}

// "Add a review" on the website → "Reviews" tab + email
function saveReview(r) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName("Reviews") || ss.insertSheet("Reviews");
  const headers = ["Date", "Rating", "Name", "Business", "Show on website?", "Review", "Page"];
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
    sh.setFrozenRows(1);
  }
  const clean = function (v, max) {
    v = String(v === undefined || v === null ? "" : v).slice(0, max || 300);
    return /^[=+\-@]/.test(v) ? "'" + v : v;
  };
  const rating = Math.max(1, Math.min(5, Number(r.rating) || 5));
  sh.appendRow([new Date(), rating, clean(r.name), clean(r.business), clean(r.publish), clean(r.review, 3000), clean(r.page)]);

  if (EMAIL_ALERTS) {
    try {
      const stars = "★".repeat(rating) + "☆".repeat(5 - rating);
      const title = "New review " + stars + " from " + (r.name || "someone");
      const html = "<p><b>" + esc(title) + "</b></p>" +
        "<p>" + esc(r.business || "") + "</p>" +
        "<blockquote>" + esc(r.review || "").replace(/\n/g, "<br>") + "</blockquote>" +
        "<p>Show on website: " + esc(r.publish || "-") + "</p>" +
        "<p><a href=\"" + ss.getUrl() + "\">Open the Reviews tab</a></p>";
      MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), subject: title, htmlBody: html,
        body: [title, r.business || "", "", r.review || "", "", "Show on website: " + (r.publish || "-")].join("\n") });
    } catch (e) {}
  }
  return reply("ok");
}

function esc(t) {
  return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
}

// Run this once from the editor (select "testAlert" → Run) to check alerts work.
function testAlert() {
  if (!String(NTFY_TOPIC).trim()) console.log("NTFY_TOPIC is empty, so no push is sent. Put your ntfy topic name in it and Save.");
  alert("Test lead", { "Name": "Test", "Agency": "Demo Agency", "City": "Raipur", "Phone": "+91 92321 11200", "Email": "test@example.com", "Lead ID": "TEST" }, SpreadsheetApp.getActiveSpreadsheet());
}

function doGet() {
  return reply("Lead form endpoint is running.");
}

function reply(text) {
  return ContentService.createTextOutput(text);
}
