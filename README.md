# movie-editer-viewer

[movie-editer](https://github.com/keigo-hisazumi/movie-editer) で作ったショートの下書きの記録（トピック・カット・学習・ショート）を、スマホなどから見るビューアです。

**公開 URL**: <https://keigo-hisazumi.github.io/movie-editer-viewer/>

## 主な機能

- movie-editer の `serve` と同じ内容を、Firestore 経由でスマホなどから表示
- トップページは ME Hub と同じタブ（動画一覧・依頼・出力一覧・学習）。開いているタブは URL の `#`（例 `#outputs`）に残るので、再読み込みしても同じタブが開く
- 元動画（movie-editer の `video_dir` の録画）の一覧と、それぞれの処理の状態
- ボタンで段階式の処理を頼む：トピックを作る → トピックを選んでカット（フィラー・無音・関係ない話を詰めたカットとタイトル案）を作る → （Mac の studio で直し、Premiere で仕上げた後に）学習させる（次からのカットとショートの仕上げに生かす。Mac の movie-editer が受け取って処理し、進み具合と結果が出る）
- トピックごとのカット・仕上げたもの（Premiere のプロジェクトか書き出した XML）・ショートの状態
- 動画ごとの出力の一覧（トピック・カット・ショートの数、更新日時）
- トピックの一覧と、YouTube の概要欄に貼れるチャプター
- カット（見出し・タイトル案・外した話）
- 学習：トップページに全体の学び（movie-editer の `cut_learning.md`・`short_learning.md` の決め方と事例）、動画のページにトピックごとに読み取ったこと・カットとの違い（人が外した・戻した文、間）・仕上がり（タイトル・字幕・強調の文字・画像・効果音・BGM・寄り）
- 作ったショートの記録（長さ・カット・画面の文字・BGM と効果音・ファイル）
- メール/パスワードのログインで本人だけが見られる

## 使い方

1. movie-editer で `prepare`・`topics`・`cut`・`learn`・`short` などが終わると、その動画の記録が Firestore に自動で送られる（Mac で常駐している serve も数分ごとに出力フォルダを見て、変わった動画を送り直す。まとめて送り直すときは `python -m shorts publish`）。
2. 公開先を開き、メールアドレスとパスワードでログインする。
3. 一覧から動画を選ぶ。

ブラウザから頼むには、本体（movie-editer の `shorts serve --watch`）が Mac に常駐している必要があります（`shorts setup service`）。依頼は Firestore の `requests` に書かれ、serve が受け取って Claude Code で順に処理し、終わると動画のページに出ます。家の中の Mac では [ME Hub](https://github.com/keigo-hisazumi/movie-editer-hub) がこのビューアと同じ画面を持ち（画面のコードの正本は ME Hub）、Hub から出した依頼もここに出ます。

1. 「動画一覧」のタブで「トピックを作る」を押す（文字起こしとトピック一覧だけを作る）
2. 動画のページのトピック一覧で、ショートにするトピックにチェックを入れて「選んだトピックのカットを作る」を押す（Mac の `output/<動画名>/topic_XX/` に、カット（`edit.json` と XML）とタイトル案・見出しができる）
3. Mac の ME Hub からカットを ME Studio で開き、区間と字幕をフレーム単位で直して保存し、「ショートを作る」を押す（BGM・効果音・画像・字幕のスタイル・画面の文字の型を付けた Premiere のプロジェクトが `topic_XX/` にできる）
4. Premiere で仕上げて保存する（動画の書き出し・YouTube への投稿は手で行う）
5. 動画のページで、そのトピックの「学習させる」を押す（仕上げたプロジェクトをカットと比べ、人が直したところを movie-editer の `cut_learning.md` に次からのカットの決め方として、仕上がりを `short_learning.md` に次からのショートの仕上げ方として書く。ショートは作らない）。読み取ったことは動画のページの「学習」に出る

Premiere の版が変わってプロジェクトを読めないときは、Premiere から FCP7 XML を `topic_XX/` に書き出せば「学習させる」で学べます（字幕トラックなどは読めません）。

## Firebase の設定

初回の設定（Firebase プロジェクト・Firestore のルール・ログイン用のアカウント・movie-editer の鍵・GitHub Pages）は [docs/firebase-setup.md](docs/firebase-setup.md) にまとめています。データは Firestore の `videos` コレクションに動画 1 本 1 ドキュメントで入り、中身は movie-editer の `shorts/publish.py` が書く JSON です。元動画の一覧は `sources/all`、学び（`cut_learning.md`・`short_learning.md`）は `sources/learning`、ブラウザと studio からの依頼は `requests` に入ります（movie-editer の `shorts/remote.py`。studio からのものは `origin: studio`）。データの形は [movie-editer-schema](https://github.com/keigo-hisazumi/movie-editer-schema) が正本です。

## 技術スタック

- TypeScript
- Vite
- Firebase（Authentication・Cloud Firestore、Spark プラン）
- Vitest
- GitHub Pages

## 開発

### 必要な環境

- Node.js 22

### コマンド

```bash
npm ci
npm run dev       # 開発サーバー
npm run build     # 型チェックとビルド（dist/）
npm run preview   # ビルドしたものを確認
npm test          # テスト
```

### 初回の設定

`.env.example` を `.env.local` にコピーし、`VITE_FIREBASE_CONFIG` に Firebase の `firebaseConfig` の JSON を書きます。

## ディレクトリ構成

```text
.
├── docs/firebase-setup.md   # Firebase と GitHub Pages の初回設定
├── firestore.rules          # Firestore のルール（本人だけ読める・書けるのは依頼だけ）
├── index.html               # 画面の外枠
└── src/
    ├── main.ts              # ログインと、画面に渡すデータの窓口（Firestore）
    └── firebase.ts          # Firebase の初期化と読み込み・依頼の書き込み
```

一覧・動画ページの画面（HTML・見た目・ボタン）は [movie-editer-hub](https://github.com/keigo-hisazumi/movie-editer-hub) の `src/screens/` が正本で、`package.json` の `movie-editer-hub` でコミットを pin して読み込みます（ME Hub と同じ画面。Hub だけのボタン（開く・削除など）はビューアには出ません）。画面を直すのは movie-editer-hub で、直したらここの pin を上げます（上げるまでビューアは前の画面のまま）。

## デプロイ

main への PR マージ時に GitHub Actions でビルドし、`gh-pages` ブランチ経由で GitHub Pages に公開します。PR ごとに `pr-<番号>/` のプレビューも作ります。ビルドにはリポジトリ変数 `FIREBASE_CONFIG` を使います。

## 開発ルール

[AGENTS.md](AGENTS.md) を参照してください。

## ライセンス

MIT
