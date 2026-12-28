/**
 * Saves each lead from the website popup into a Google Sheet.
 *
 * SETUP
 * 1. Create a Google Sheet. Open Extensions > Apps Script and paste this file.
 * 2. Click Deploy > New deployment > type "Web app".
 *      Execute as: Me
 *      Who has access: Anyone
 * 3. Authorize when asked, then copy the Web app URL (ends in /exec).
 * 4. Paste that URL into LEAD_ENDPOINT at the top of js/home.js.
 * After you change this script, use Deploy > Manage deployments > Edit > New version.
 */

var SHEET_NAME = "ASM Leads";
var TIMEZONE = "Asia/Kolkata";

var HEADERS = [
  "Submission ID", "Date", "Time (IST)", "Timestamp (ISO)", "Name", "Email", "Phone",
  "UTM Source", "UTM Medium", "UTM Campaign", "UTM Term", "UTM Content",
  "Channel (derived)", "gclid", "gbraid", "wbraid", "fbclid",
  "Referrer", "Landing URL", "Page", "Device", "Screen", "Language", "User Agent",
  "Consent Version", "Consent Given At", "18+ Confirmed", "Marketing Consent"
];

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var p = (e && e.parameter) || {};
    var sheet = getSheet_();
    var now = new Date();

    var row = [
      Utilities.getUuid().slice(0, 8).toUpperCase(),
      Utilities.formatDate(now, TIMEZONE, "dd-MMM-yyyy"),
      Utilities.formatDate(now, TIMEZONE, "hh:mm:ss a"),
      now.toISOString(),
      clean_(p.name),
      clean_(p.email),
      clean_(p.phone),
      clean_(p.utm_source),
      clean_(p.utm_medium),
      clean_(p.utm_campaign),
      clean_(p.utm_term),
      clean_(p.utm_content),
      channel_(p),
      clean_(p.gclid),
      clean_(p.gbraid),
      clean_(p.wbraid),
      clean_(p.fbclid),
      clean_(p.referrer),
      clean_(p.landing),
      clean_(p.page),
      clean_(p.device),
      clean_(p.screen),
      clean_(p.language),
      clean_(p.user_agent),
      clean_(p.consent_version),
      clean_(p.consent_at),
      clean_(p.adult_confirmed),
      clean_(p.marketing_consent)
    ];

    // Put each value under the column with the same title, whatever the order.
    var values = {};
    HEADERS.forEach(function (title, i) { values[title] = row[i]; });
    var titles = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    sheet.appendRow(titles.map(function (title) {
      var key = String(title).trim();
      return values.hasOwnProperty(key) ? values[key] : "";
    }));
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Opening the URL in a browser is a quick check that the deployment works.
function doGet() {
  return json_({ ok: true, sheet: SHEET_NAME, message: "Lead endpoint is live. Leads are sent with POST." });
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);

  // Add any column titles the tab doesn't have yet, after the existing ones.
  var width = sheet.getLastColumn();
  var titles = width ? sheet.getRange(1, 1, 1, width).getValues()[0].map(function (t) { return String(t).trim(); }) : [];
  var missing = HEADERS.filter(function (title) { return titles.indexOf(title) === -1; });
  if (missing.length) {
    var needed = width + missing.length - sheet.getMaxColumns();
    if (needed > 0) sheet.insertColumnsAfter(sheet.getMaxColumns(), needed);
    sheet.getRange(1, width + 1, 1, missing.length)
      .setValues([missing]).setFontWeight("bold").setBackground("#f3f3f3");
    sheet.setFrozenRows(1);
    // Keep phone numbers as text so nothing is trimmed or converted.
    var phone = titles.concat(missing).indexOf("Phone") + 1;
    sheet.getRange(2, phone, sheet.getMaxRows() - 1, 1).setNumberFormat("@");
  }
  return sheet;
}

// Where the lead came from, worked out from click IDs, UTMs and referrer.
function channel_(p) {
  var src = lower_(p.utm_source), med = lower_(p.utm_medium), ref = lower_(p.referrer);

  if (p.gclid || p.gbraid || p.wbraid) return "Google Ads";
  if (p.fbclid || /facebook|instagram|meta|fb|ig/.test(src)) {
    return /cpc|paid|ppc|ads?|cpm/.test(med) || p.fbclid ? "Meta Ads" : "Facebook/Instagram";
  }
  if (/google/.test(src) && /cpc|paid|ppc/.test(med)) return "Google Ads";
  if (/cpc|ppc|paid|cpm/.test(med)) return "Paid (" + (src || "other") + ")";
  if (/email|newsletter/.test(med) || /mail/.test(src)) return "Email";
  if (/whatsapp|wa/.test(src)) return "WhatsApp";
  if (/youtube/.test(src) || /youtube\.com|youtu\.be/.test(ref)) return "YouTube";
  if (src) return "Campaign (" + src + ")";
  if (!ref) return "Direct";
  if (/google\.|bing\.|yahoo\.|duckduckgo\./.test(ref)) return "Organic Search";
  if (/facebook\.|instagram\.|t\.co|twitter\.|x\.com|linkedin\.|l\.wl\.co/.test(ref)) return "Organic Social";
  if (ref.indexOf("prosyncedu.com") !== -1) return "Direct";
  return "Referral";
}

function lower_(v) { return String(v || "").toLowerCase(); }

// Stops values starting with = + - @ from being run as spreadsheet formulas.
function clean_(v) {
  var s = String(v == null ? "" : v).trim().slice(0, 2000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
