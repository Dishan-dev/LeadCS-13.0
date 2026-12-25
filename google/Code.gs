/**
 * Puts every LEAD CS 13.0 registration into this Google Sheet: one row each, one column per question, as Tally does.
 * In the sheet: Extensions, Apps Script, paste this file, then Deploy, New deployment, Web app,
 * "Execute as: Me", "Who has access: Anyone". The address it gives goes into SHEET_URL (see README.md).
 */
var TAB = 'Website registrations';
/** The heading of each column, and which answer goes in it. */
var COLUMNS = [
  ['Submission ID', 'formId'],
  ['Submitted at', ''],
  ['Can we know your name?', 'name'],
  ['Which gender do you belong to?', 'gender'],
  ['Can we get your WhatsApp contact ?', 'phone'],
  ['Can we get your Email?', 'email'],
  ['University', 'university'],
  ['Current Year of Study', 'year'],
  ['Faculty', 'faculty'],
  ['Are you a Newbie?', 'newbie'],
  ['Front Office Function', 'foFunction'],
  ['Front Office Role', 'foRole'],
  ['Back Office Function', 'boFunctions'],
  ['Back Office Role', 'boRole'],
  ['Would you be interested in purchasing a merch pack?', 'merch'],
  ['How excited are you to join Lead CS 13.0?', 'excitement'],
  ['What are your expectations from this conference?', 'expectations'],
  ['Do you have anything to be clarified?', 'clarify'],
  ['Delegate number', ''],
  ['Source', 'source'],
  ['Payment', ''],
  ['Notes', ''],
];

function doPost(e) {
  // one at a time, so numbers and the duplicate check cannot race
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return answer({ error: 'BUSY' });
  try {
    return answer(add(JSON.parse(e.postData.contents)));
  } finally {
    lock.releaseLock();
  }
}

function add(r) {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(TAB) || book.insertSheet(TAB);
  var titles = COLUMNS.map(function (c) { return c[0]; });
  if (sheet.getLastRow() === 0) sheet.appendRow(titles);

  var rows = sheet.getDataRange().getDisplayValues().slice(1);
  var at = function (key) { return COLUMNS.map(function (c) { return c[1]; }).indexOf(key); };
  var NUMBER = titles.indexOf('Delegate number');
  var last = 0;
  for (var i = 0; i < rows.length; i++) {
    // the same form sent twice (a double tap, a lost connection) answers as the first time
    if (r.formId && rows[i][at('formId')] === r.formId) return { number: rows[i][NUMBER] };
    if (rows[i][at('email')].toLowerCase() === r.email || rows[i][at('phone')] === r.phone) return { error: 'ALREADY_REGISTERED' };
    last = Math.max(last, Number((rows[i][NUMBER].match(/^CS13-(\d+)$/) || [0, 0])[1]));
  }

  // a number is never given twice, even if the last row is deleted
  var memory = PropertiesService.getScriptProperties();
  last = Math.max(last, Number(memory.getProperty('last') || 0)) + 1;
  memory.setProperty('last', String(last));
  var number = 'CS13-' + ('000' + last).slice(-Math.max(4, String(last).length));

  // the apostrophe keeps text as text: nothing a visitor types can become a formula
  sheet.appendRow(COLUMNS.map(function (c) {
    if (c[0] === 'Submitted at') return new Date();
    if (c[0] === 'Delegate number') return number;
    if (c[0] === 'Payment') return 'Not yet';
    return c[1] && r[c[1]] ? "'" + r[c[1]] : '';
  }));
  return { number: number };
}

function answer(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
