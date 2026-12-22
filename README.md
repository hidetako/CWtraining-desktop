# CW 交信トレーニング — Windows スタンドアロン版

[CW 交信トレーニング](https://github.com/hidetako/CWtraining)（Web 版）を、
インストールして exe で動かせる形にしたものです。中身は Web 版そのもので、
ブラウザを開かずに、ネットにつながっていなくても使えます。

- Web 版: <https://hidetako.github.io/CWtraining/>
- ダウンロード: **[Releases](https://github.com/hidetako/CWtraining-desktop/releases)**

## インストール

[Releases](https://github.com/hidetako/CWtraining-desktop/releases) から、どちらかを取ってください。

| ファイル | 使い方 |
|---|---|
| `CWtraining-Setup-x.y.z.exe` | インストーラー。実行するとスタートメニューとデスクトップに「CW 交信トレーニング」が入ります。アンインストールは Windows の「アプリ」から |
| `CWtraining-Portable-x.y.z.exe` | インストール不要。USB メモリーなどに置いてそのまま実行できます |

本体とインストーラーには発行元の電子署名が付いています（v1.2.2 までは署名なし）。
ファイルを右クリック →「プロパティ」→「デジタル署名」で確かめられます。

### 動作に必要なもの

- Windows 10 / 11（64 bit）
- パドル送信: キーボードの Z / X、またはマウス（画面の左右）。実際のパドルは
  Web 版と同じく、キーボードとして認識される接続器を使います
- 聞き取り支援（デコード）: マイク。「画面の音を拾う」はパソコンで鳴っている音
  （YouTube など）をそのまま取ります（Windows の音声ループバック。共有ダイアログは出ません）
- AI 交信相手（任意）: Claude API キー。Web 版と同じく、このパソコンの中にだけ保存され、
  通信は直接 Anthropic に送られます

### Web 版との違い

| | Web 版 | スタンドアロン版 |
|---|---|---|
| 更新 | 開くたびに最新 | 起動時に自動で確認。インストーラー版は新しい版を裏でダウンロードし、再起動時（または次に閉じたとき）に適用。Portable 版は新しい版の案内だけ出すので、ダウンロードページから入れ替える |
| 設定と記録 | ブラウザの中 | `%APPDATA%\CWtraining` の中（ヘルプ → 保存先フォルダーを開く）。Web 版とは別物です。設定タブの「書き出し／読み込み」で持ち運べます |
| 現在地から JCC | ブラウザの位置情報 | Windows の位置情報が使える環境では同じ。使えないときは市郡名での検索を使ってください |
| 画面の音を拾う | 共有するタブを選ぶ | パソコンの音をまるごと拾う |

### 自動更新と版の確認

起動して数秒後に GitHub Releases を確認します。アプリの **設定・記録タブの最後にある
「Windows 版（デスクトップ）」の欄**に、exe の版・インストーラー版か Portable 版か・取り込んである
Web 版の commit が出ます。そこの「最新版に更新する」でいつでも確認でき、進み具合も欄に出ます
（メニューの ヘルプ → 更新を確認 でも同じ）。

- **インストーラー版**: 新しい版があれば裏でダウンロードし、終わると欄に「再起動して適用する」が出ます
  （起動時の自動確認では「今すぐ再起動 / 後で」のダイアログ）。押さなくても次にアプリを閉じたときに
  適用されます。設定と記録はそのまま引き継がれます
- **Portable 版**: exe が自分を書き換えられないため、新しい版の案内とダウンロードページへの
  ボタンだけ出します。新しい exe に置き換えてください（設定と記録は `%APPDATA%\CWtraining` にあるので残ります）
- 起動時の確認は、欄の「起動時に更新を確認する」（またはヘルプメニューの同名の項目）で止められます
- 確認の記録は `%APPDATA%\CWtraining\update.log` に残ります（このパソコンの中だけ。外には送りません）。
  API キー・トークン・通信ヘッダー・URL の `?` 以降・メールアドレス・Windows のユーザー名は伏せて書き、
  256 KB × 2 本まで、90 日で消えます

## 組み立て方（開発者向け）

このリポジトリには Web 版のファイルは入っていません。組み立てるときに
`scripts/fetch-app.mjs` が [hidetako/CWtraining](https://github.com/hidetako/CWtraining)
から画面ファイル（index.html・js・css・fonts）を `app/` に取り込み、取り込んだ
commit を `app/VERSION.json` に残します（アプリの「ヘルプ → このアプリについて」に出ます）。

```
npm ci
npm run fetch-app        # Web 版の main を取り込む（APP_REF=タグ名 で版を指定、APP_SRC=../CWtraining で手元から）
npm start                # そのまま起動して試す
npm run dist             # dist/ に Setup と Portable の exe を作る（Windows 上で）
```

動作確認は `npm run check`（playwright-core が Electron を起動して、画面・ドリル・設定の保存・
リンクの扱いを見ます。Linux では `xvfb-run -a npm run check`）。

### 新しい版を出す

1. Web 版（CWtraining）の main に出したい内容が入っていることを確かめる
2. `package.json` の `version` を上げて commit し、main に push する
3. GitHub Actions（`.github/workflows/build.yml`）が Windows で組み立て、署名し、署名・ハッシュ値・
   インストール・起動・アンインストールを確かめてから、`v<version>` の Release を**下書き**で作ります
4. 下書きの exe を確かめ、Releases の画面で「Publish release」を押すと公開されます
   （このときタグが打たれ、使っている人の自動更新にも届きます）

version を上げずに main へ push したときは、下書きも作らず Artifacts に exe と起動確認の
画面写真が置かれます（7 日間）。「Run workflow」では取り込む Web 版の枝やタグも選べますが、
`main` 以外を選ぶと署名は付きません。Pull Request でも署名せずに組み立てと検査だけを行います。

### 電子署名

Azure Artifact Signing を使い、GitHub の `signing` 環境で動く処理だけが署名します。証明書や鍵は
このリポジトリにも GitHub Secrets にもありません。署名するのは `CWtraining*.exe`
（本体・Setup・Portable・アンインストーラー）だけで、同梱される `elevate.exe` や Electron の DLL など
他者のソフトには付けません（`scripts/sign.cjs`）。手元での `npm run dist` は署名なしです。

## 仕組み

- [Electron](https://www.electronjs.org/) の窓 1 枚で、Web 版のファイルを自前の `app://` スキームで配信しています（`src/main.js`）
- 外のリンク（説明書など）は既定のブラウザで開きます。カンニングペーパーは別の窓で開きます
- マイク・画面の音・位置情報の許可は、このアプリの画面からの求めだけ通します
- インストーラーは [electron-builder](https://www.electron.build/) の NSIS 形式（ユーザー単位・インストール先を選べる）と Portable 形式

## ライセンス

[MIT License](LICENSE)。Web 版 [hidetako/CWtraining](https://github.com/hidetako/CWtraining) も MIT です。
