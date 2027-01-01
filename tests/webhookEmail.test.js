import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Runs the real Apps Script file, so a missing variable or a wrong plan is caught before it is pasted into Google.
function run(paymentPlan) {
  const rows = [[]], mails = [], cache = new Map();
  const range = new Proxy({}, { get: () => () => range });
  const sheet = new Proxy({ getLastRow: () => rows.length, appendRow: row => rows.push(row), getRange: () => range }, { get: (target, key) => target[key] || (() => null) });
  const context = vm.createContext({
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => sheet, getActiveSheet: () => sheet, getSheets: () => [sheet], insertSheet: () => sheet, getUrl: () => 'https://docs.google.com/test' }) },
    MailApp: { sendEmail: mail => mails.push(mail), getRemainingDailyQuota: () => 100 },
    CacheService: { getScriptCache: () => ({ get: key => cache.get(key) ?? null, put: (key, value) => cache.set(key, value) }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, hasLock: () => true, releaseLock() {} }) },
    Utilities: { formatDate: () => '01.01.2027 09:00:00', computeDigest: () => [1, 2], DigestAlgorithm: {}, Charset: {}, base64Encode: () => 'hash' },
    ContentService: { createTextOutput: text => ({ setMimeType: () => text }), MimeType: {} },
    Logger: { log: message => { context.lastLog = message; } },
  });
  vm.runInContext(readFileSync(new URL('../scripts/google-sheets-admission-webhook.gs', import.meta.url), 'utf8'), context);
  const contents = JSON.stringify({ id: 'a1', name: 'Test Person', email: 'test@example.com', phone: '+4790000000', programCode: '1. år', paymentPlan, whySeeking: 'x', testimony: 'x' });
  context.doPost({ postData: { contents, length: contents.length } });
  return { row: rows.at(-1), mail: mails[0], log: context.lastLog };
}
for (const [plan, expected] of [['monthly', /Månedlig/], ['biannual', /Halvårlig/], ['full', /Hele prisen/]]) {
  test(`the sheet and the email show the chosen payment plan: ${plan}`, () => {
    const { row, mail, log } = run(plan);
    assert.ok(mail, log);
    assert.match(row[12], expected);
    assert.match(mail.body, expected);
    assert.match(mail.htmlBody, expected);
    assert.doesNotMatch(mail.body + mail.htmlBody + row[12], /Semesterfaktura/);
  });
}
