// 更新の記録（update.log）を安全に残す。Node だけで動く（検査は scripts/check-log.mjs）。
//
// - 書く前に、秘密や個人が分かるもの（API キー・トークン・通信ヘッダー・URL の ? 以降・
//   メールアドレス・Windows のユーザー名）を伏せる
// - 1 件は 1 行。改行や制御文字は潰す（エラー文に混ぜた偽の行を作らせない）
// - 大きさは 256 KB × 2 本まで。90 日より古い行は起動時に消す
// - 起動時に、以前の版が伏せずに書いた行も伏せ直す
'use strict';
const fs = require('node:fs');
const os = require('node:os');

const MAX_BYTES = 256 * 1024;
const MAX_LINE = 1000;
const KEEP_DAYS = 90;
const STAMP = /^(\d{4}-\d\d-\d\dT[\d:.]+Z) (.*)$/;

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function redact(value, home = os.homedir()) {
  let s = String(value ?? '');
  // electron-updater の通信エラーは「Headers: { … }」に応答ヘッダー（cookie など）を丸ごと付ける
  s = s.replace(/\bheaders"?\s*:\s*\{[\s\S]*/i, 'Headers: ***');
  s = s.replace(/\b(set-cookie|cookie|(?:proxy-)?authorization|x-api-key)("?\s*[:=]\s*)[^\r\n]*/gi, '$1$2***');
  s = s.replace(/\bBearer\s+\S+/gi, 'Bearer ***');
  s = s.replace(/\b(sk-[\w-]{8,}|gh[a-z]_\w{16,}|github_pat_\w{16,}|eyJ[\w-]+\.[\w-]+\.[\w-]*)/g, '***');
  s = s.replace(/(\b[a-z][a-z0-9+.-]*:\/\/)[^\s/@"']+@/gi, '$1***@');
  s = s.replace(/(\bhttps?:\/\/[^\s?#"'<>]+)[?#][^\s"'<>]*/gi, '$1?***');
  s = s.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '***@***');
  if (home && home.length > 3) s = s.replace(new RegExp(escapeRe(home), 'gi'), '~');
  s = s.replace(/([a-z]:[\\/]+Users[\\/]+)[^\\/\r\n"':]+/gi, '$1***');
  s = s.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').trim();
  return s.length > MAX_LINE ? `${s.slice(0, MAX_LINE)}…` : s;
}

/** ふつうのファイルか、まだ無いときだけ書く（別の場所へのリンクには書かない） */
function writable(file) {
  try { return fs.lstatSync(file).isFile(); } catch (e) { return e.code === 'ENOENT'; }
}

function createLog(file) {
  const old = `${file}.1`;

  function write(...parts) {
    try {
      if (!writable(file)) return;
      const text = redact(parts.map((p) => (p instanceof Error ? p.stack || p.message : String(p))).join(' '));
      let size = 0;
      try { size = fs.statSync(file).size; } catch { /* まだ無い */ }
      if (size >= MAX_BYTES) fs.renameSync(file, old);
      fs.appendFileSync(file, `${new Date().toISOString()} ${text}\n`, { mode: 0o600 });
    } catch { /* 書けなくても進む */ }
  }

  /** 起動時に 1 回。古い行を消し、伏せ直し、大きすぎれば新しいほうだけ残す */
  function clean(now = Date.now()) {
    for (const f of [file, old]) {
      try {
        if (!fs.existsSync(f)) continue;
        if (!writable(f)) continue;
        const size = fs.statSync(f).size;
        const fd = fs.openSync(f, 'r');
        let text;
        try {
          const len = Math.min(size, MAX_BYTES);
          const buf = Buffer.alloc(len);
          fs.readSync(fd, buf, 0, len, size - len);
          text = buf.toString('utf8');
        } finally { fs.closeSync(fd); }
        // 時刻で始まらない行（以前の版が書いた複数行のエラーの続き）は残さない
        const kept = text.split('\n').map((l) => STAMP.exec(l.trimEnd())).filter(Boolean)
          .filter((m) => now - Date.parse(m[1]) < KEEP_DAYS * 86400e3)
          .map((m) => `${m[1]} ${redact(m[2])}\n`);
        if (kept.length) fs.writeFileSync(f, kept.join(''), { mode: 0o600 });
        else fs.unlinkSync(f);
      } catch { /* 片付けに失敗しても進む */ }
    }
  }

  return { write, clean };
}

module.exports = { redact, createLog, MAX_BYTES, KEEP_DAYS };
