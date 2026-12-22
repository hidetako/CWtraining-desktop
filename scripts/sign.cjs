// electron-builder から、署名しようとするファイルごとに呼ばれる（発行元の電子署名。Azure Artifact Signing）。
//
// - 署名の道具（.github/scripts/signing-setup.ps1 が入れる SIGNTOOL など）が無いとき — 手元での
//   ビルドや Pull Request — は何もしない（署名なしで組み立てが続く）
// - 署名するのは自分たちのアプリ（CWtraining*.exe）だけ。electron-builder が同梱する
//   elevate.exe は他者のソフトなので、発行元の名前では署名しない
'use strict';
const { execFileSync } = require('node:child_process');
const path = require('node:path');

/** 署名してよいファイルか（本体・Setup・Portable・アンインストーラー） */
function isOurs(file) {
  return /^CWtraining[^\\/]*\.exe$/i.test(path.win32.basename(file));
}

exports.isOurs = isOurs;
exports.default = async function sign(configuration) {
  const tool = process.env.SIGNTOOL;
  if (!tool) return;
  if (!isOurs(configuration.path)) {
    console.log(`署名しない（他者のソフト）: ${path.win32.basename(configuration.path)}`);
    return;
  }
  execFileSync(tool, [
    'sign', '/fd', 'SHA256',
    '/tr', 'http://timestamp.acs.microsoft.com', '/td', 'SHA256',   // 時刻の証明。外さないこと
    '/dlib', process.env.SIGN_DLIB, '/dmdf', process.env.SIGN_META,
    configuration.path,
  ], { stdio: 'inherit' });
};
