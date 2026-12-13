/**
 * Beeding Goal Log – link between the phone app and the Match Log sheet.
 *
 * Paste this into Extensions → Apps Script in the "Upper Beeding Match Log 2026/2027" sheet,
 * then Deploy → New deployment → Web app, Execute as: Me, Who has access: Anyone.
 *
 * GET  …/exec?action=lists  → squad (Lists!A), goal types (Lists!G), coaches (Lists!I) and
 *                              fixtures (Matches!A:E) with who played (Log) and who has rated (Ratings)
 * POST …/exec  {action:'addEvents', date:'yyyy-mm-dd', replace:bool, events:[…]}
 *   Writes Date, Minute, Event, Scorer, Assist, How (A:F) and Notes (I) into the first
 *   empty rows of Events. Never touches G, H or J (formula columns) or the Checked box,
 *   apart from resetting Checked to unticked on rows it replaces.
 * POST …/exec  {action:'addRatings', date:'yyyy-mm-dd', coach:'Name', ratings:[{player, rating, comment}]}
 *   Replaces that coach's rows for that match on the Ratings tab (Date, Coach, Player, Rating,
 *   Comment, Sent at). Players who didn't play are simply not sent.
 */

const EVENTS_TAB = 'Events';
const MATCHES_TAB = 'Matches';
const LISTS_TAB = 'Lists';
const LOG_TAB = 'Log';
const RATINGS_TAB = 'Ratings';

function doGet(e) {
  try {
    return json_(Object.assign({ ok: true }, readLists_(SpreadsheetApp.getActive())));
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const body = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActive();
    if (body.action === 'addEvents') return json_(addEvents_(ss, body));
    if (body.action === 'addRatings') return json_(addRatings_(ss, body));
    return json_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function readLists_(ss) {
  const tz = ss.getSpreadsheetTimeZone();
  const lists = ss.getSheetByName(LISTS_TAB);
  const n = Math.max(1, lists.getLastRow() - 1);
  const col = c => lists.getRange(2, c, n, 1).getValues().map(r => String(r[0]).trim()).filter(Boolean);
  const players = col(1);
  const goalTypes = col(7);
  const coaches = col(9);
  const fmt = d => Utilities.formatDate(d, tz, 'yyyy-MM-dd');

  // Who has spells on the Log for each match, and which coaches have sent ratings.
  const played = {}, ratedBy = {};
  const log = ss.getSheetByName(LOG_TAB);
  if (log.getLastRow() > 1) log.getRange(2, 1, log.getLastRow() - 1, 2).getValues().forEach(r => {
    if (r[0] instanceof Date && r[1]) { const k = fmt(r[0]); (played[k] = played[k] || []).push(String(r[1])); }
  });
  const rt = ss.getSheetByName(RATINGS_TAB);
  if (rt && rt.getLastRow() > 1) rt.getRange(2, 1, rt.getLastRow() - 1, 2).getValues().forEach(r => {
    if (r[0] instanceof Date && r[1]) { const k = fmt(r[0]); (ratedBy[k] = ratedBy[k] || []).push(String(r[1])); }
  });
  const uniq = a => a ? [...new Set(a)] : [];

  const matches = matchRows_(ss).map(r => {
    const key = fmt(r[0]);
    return { key, opponent: String(r[1]), competition: String(r[2]), venue: String(r[3]),
             length: Number(r[4]) || 60, played: uniq(played[key]), ratedBy: uniq(ratedBy[key]) };
  });
  return { players, goalTypes, coaches, matches };
}

function matchRows_(ss) {
  const sh = ss.getSheetByName(MATCHES_TAB);
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 5).getValues().filter(r => r[0] instanceof Date);
}

function addEvents_(ss, body) {
  const tz = ss.getSpreadsheetTimeZone();
  const fmt = d => Utilities.formatDate(d, tz, 'yyyy-MM-dd');
  const events = body.events || [];
  if (!events.length) return { ok: false, error: 'No goals sent' };

  // Use the exact date value from Matches so the Events dropdown and lookups match it.
  const match = matchRows_(ss).find(r => fmt(r[0]) === body.date);
  if (!match) return { ok: false, error: 'That date isn\'t on the Matches tab — add the fixture there first' };
  const dateVal = match[0];

  const sh = ss.getSheetByName(EVENTS_TAB);
  let maxRows = sh.getMaxRows();
  const readABC = () => sh.getRange(2, 1, maxRows - 1, 3).getValues();

  // Rows already holding goals for this match.
  const existing = [];
  readABC().forEach((r, i) => { if (r[0] instanceof Date && fmt(r[0]) === body.date) existing.push(i + 2); });
  if (existing.length && !body.replace) return { ok: false, error: 'exists', count: existing.length };
  existing.forEach(row => {
    sh.getRange(row, 1, 1, 6).clearContent();
    sh.getRange(row, 9).clearContent();
    sh.getRange(row, 11).setValue(false);
  });

  // First empty rows (Date, Minute and Event all blank).
  const empties = [];
  readABC().forEach((r, i) => { if (r[0] === '' && r[1] === '' && r[2] === '') empties.push(i + 2); });
  if (empties.length < events.length) {
    const add = events.length - empties.length + 50;
    sh.insertRowsAfter(maxRows, add);
    const fresh = sh.getRange(maxRows + 1, 1, add, sh.getMaxColumns());
    sh.getRange(2, 1, 1, sh.getMaxColumns()).copyTo(fresh, SpreadsheetApp.CopyPasteType.PASTE_DATA_VALIDATION, false);
    sh.getRange(maxRows + 1, 11, add, 1).setValue(false);
    for (let i = 0; i < add; i++) empties.push(maxRows + 1 + i);
    maxRows += add;
  }

  events.forEach((ev, i) => {
    const row = empties[i];
    sh.getRange(row, 1, 1, 6).setValues([[dateVal, Number(ev.minute), ev.event, ev.scorer || '', ev.assist || '', ev.how || '']]);
    if (ev.note) sh.getRange(row, 9).setValue(ev.note);
  });
  SpreadsheetApp.flush();
  return { ok: true, written: events.length, replaced: existing.length };
}

function addRatings_(ss, body) {
  const tz = ss.getSpreadsheetTimeZone();
  const fmt = d => Utilities.formatDate(d, tz, 'yyyy-MM-dd');
  const lists = readLists_(ss);
  if (lists.coaches.indexOf(body.coach) < 0) return { ok: false, error: 'Unknown coach "' + body.coach + '" — check Lists!I' };
  const ratings = (body.ratings || []).filter(r => r && r.player);
  for (const r of ratings) {
    if (lists.players.indexOf(r.player) < 0) return { ok: false, error: 'Unknown player "' + r.player + '"' };
    const n = Number(r.rating);
    if (!(n >= 1 && n <= 10 && Math.round(n) === n)) return { ok: false, error: 'Rating for ' + r.player + ' must be a whole number 1–10' };
  }
  const match = matchRows_(ss).find(r => fmt(r[0]) === body.date);
  if (!match) return { ok: false, error: 'That date isn\'t on the Matches tab' };

  const sh = ss.getSheetByName(RATINGS_TAB);
  // Remove this coach's earlier ratings for this match (bottom up so row numbers stay valid).
  let replaced = 0;
  const last = sh.getLastRow();
  if (last > 1) {
    const rows = sh.getRange(2, 1, last - 1, 2).getValues();
    for (let i = rows.length - 1; i >= 0; i--) {
      if (rows[i][0] instanceof Date && fmt(rows[i][0]) === body.date && String(rows[i][1]) === body.coach) { sh.deleteRow(i + 2); replaced++; }
    }
  }
  if (!ratings.length) return { ok: true, written: 0, replaced };

  const start = sh.getLastRow() + 1;
  const need = start + ratings.length - 1;
  if (need > sh.getMaxRows()) {
    const add = need - sh.getMaxRows() + 200;
    sh.insertRowsAfter(sh.getMaxRows(), add);
  }
  const now = new Date();
  sh.getRange(start, 1, ratings.length, 6).setValues(ratings.map(r =>
    [match[0], body.coach, r.player, Number(r.rating), r.comment || '', now]));
  SpreadsheetApp.flush();
  return { ok: true, written: ratings.length, replaced };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
