// 記録（update.log）の伏せ方・上限・片付けと、署名の対象の選び方を確かめる。Electron は要らない
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { redact, createLog, MAX_BYTES } = require('../src/safelog.js');
const { isOurs } = require('./sign.cjs');

const secrets = [
  ['key sk-ant-api03-SECRETSECRET-x', 'SECRET'],
  ['token ghp_SECRETSECRETSECRET12', 'SECRET'],
  ['Authorization: Bearer SECRETabc', 'SECRET'],
  ['404 url https://a.example/x.exe?sig=SECRET&se=1', 'SECRET'],
  ['HttpError: 403\nHeaders: {\n "set-cookie": ["_gh_sess=SECRET"]\n}', 'SECRET'],
  ['https://user:SECRET@host/x', 'SECRET'],
  ['mail secret.person@example.com', 'secret.person'],
  ['ENOENT C:\\Users\\Secret Person\\AppData\\Roaming\\x', 'Secret'],
  ['/home/secretuser/x', 'secretuser', '/home/secretuser'],
];
for (const [input, leak, home] of secrets) assert(!redact(input, home).includes(leak), `漏れ: ${redact(input, home)}`);
assert.equal(redact('update available 1.2.3 https://github.com/a/b'), 'update available 1.2.3 https://github.com/a/b');
assert(!/[\r\n]/.test(redact('a\r\n2026-01-01T00:00:00Z forged')));

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cwlog-'));
const file = path.join(dir, 'update.log');
const log = createLog(file);
for (let i = 0; i < 2000; i++) log.write('x'.repeat(900));
const total = fs.readdirSync(dir).reduce((n, f) => n + fs.statSync(path.join(dir, f)).size, 0);
assert(fs.readdirSync(dir).length === 2 && total < MAX_BYTES * 2 + 5000, `上限: ${total}`);
fs.rmSync(`${file}.1`);
const day = (n) => new Date(Date.now() - n * 86400e3).toISOString();
fs.writeFileSync(file, `${day(120)} old\n${day(1)} https://a/b?sig=SECRET\n  at stack (C:\\Users\\Taro\\x)\n${day(0)} keep\n`);
log.clean();
const text = fs.readFileSync(file, 'utf8');
assert(!/old|SECRET|Taro/.test(text) && /keep/.test(text) && text.split('\n').length === 3, text);
fs.rmSync(dir, { recursive: true });

for (const f of ['D:\\a\\dist\\win-unpacked\\CWtraining.exe', 'dist\\CWtraining-Setup-1.0.0.exe', 'x\\CWtraining-Setup-1.0.0.__uninstaller.exe', 'CWtraining-Portable-1.0.0.exe']) assert(isOurs(f), f);
for (const f of ['D:\\CWtraining\\resources\\elevate.exe', 'ffmpeg.dll']) assert(!isOurs(f), f);
console.log('記録と署名対象の検査: すべて通過');
