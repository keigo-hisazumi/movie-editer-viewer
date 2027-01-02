// 画面の切り替え：メール/パスワードでログイン → 一覧（?v なし。タブで動画一覧・依頼・出力一覧・学習。タブは URL の #）／動画ごとのページ（?v=動画名）
// 一覧の画面のコードは movie-editer-hub（ME Hub）が正本で、package.json で pin して読み込む（src/screens/）。
// ここにあるのはログインと、画面に渡すデータの窓口（Firestore、firebase.ts）だけ
import 'movie-editer-hub/src/screens/style.css';
import { FirebaseError } from 'firebase/app';
import { esc } from 'movie-editer-hub/src/screens/format';
import { Screens, type ScreenPort } from 'movie-editer-hub/src/screens/screens';
import { connect, firebaseOptions } from './firebase';

const BASE = import.meta.env.BASE_URL;
const app = document.querySelector<HTMLElement>('#app')!;
/** アプリの名前（タブのタイトル・上の帯の先頭。index.html の <title> と manifest も同じ名前） */
const APP_NAME = 'ME Viewer';
const crumb = document.querySelector<HTMLElement>('header .crumb')!;
const nav = document.querySelector<HTMLElement>('#nav')!;
const userBox = document.querySelector<HTMLElement>('#user')!;

// 上の帯（header）の高さを --head-h に入れる。スマホでは折り返して高くなるので、固定の値だとボタンの帯・# の移動先が隠れる
const header = document.querySelector<HTMLElement>('header')!;
new ResizeObserver(() => document.documentElement.style.setProperty('--head-h', `${header.offsetHeight}px`)).observe(header);

/** ログインの画面・設定が無いときの画面 */
function show(body: string) {
  crumb.innerHTML = `<a href="${esc(BASE)}">${esc(APP_NAME)}</a>`;
  nav.innerHTML = '';
  app.innerHTML = body;
}

/** ログインの失敗の理由 */
function signInError(e: unknown): string {
  const code = e instanceof FirebaseError ? e.code : '';
  if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email'].includes(code)) {
    return 'メールアドレスかパスワードが違います。';
  }
  if (code === 'auth/too-many-requests') return '失敗が続いたため、しばらくログインできません。時間をおいて試してください。';
  return `ログインできませんでした：${e instanceof Error ? e.message : String(e)}`;
}

export function errorMessage(e: unknown): string {
  if (e instanceof FirebaseError && e.code === 'permission-denied') {
    return 'このアカウントでは見られません。Firestore のルールに書いたメールアドレスと、ログインしたアカウントが同じか確認してください。';
  }
  return `読み込めませんでした：${e instanceof Error ? e.message : String(e)}`;
}

type Fb = ReturnType<typeof connect>;

/** 画面に渡すデータの窓口（Firestore）。出力一覧は開いたときに 1 回だけ読む（ほかは変わるたびに届く） */
export function firestorePort(fb: Fb): ScreenPort {
  return {
    onVideos(cb, onError) {
      let live = true;
      fb.listVideos().then(
        (docs) => live && cb(docs),
        (e: Error) => live && onError(e),
      );
      return () => {
        live = false;
      };
    },
    onVideo: (name, cb, onError) => fb.onVideo(name, cb, onError),
    onSources: (cb, onError) => fb.onSources(cb, onError),
    onRequests: (cb, onError) => fb.onRequests(cb, onError),
    onLearning: (cb, onError) => fb.onLearning(cb, onError),
    addRequest: (action, video, topics) => fb.addRequest(action, video, topics),
  };
}

async function main() {
  const options = firebaseOptions();
  if (!options) {
    show('<h1>設定がありません</h1><p class=err>ビルド時の VITE_FIREBASE_CONFIG（Firebase の firebaseConfig）がありません。</p>');
    return;
  }
  const fb = connect(options);
  const name = new URLSearchParams(location.search).get('v');
  const screens = new Screens(
    { crumb, nav, body: app },
    {
      port: firestorePort(fb),
      // ME Studio は開けないので「開く」は出さない。カットの「削除」は依頼（delete）で Mac の本体に頼む
      actions: { removeByRequest: true },
      base: BASE,
      home: [APP_NAME, BASE],
      tabbed: true, // ME Hub と同じタブ（動画一覧・依頼・出力一覧・学習）
      tabLinks: true,
      ask: async (text) => confirm(text),
      warn: (_title, text) => alert(text),
      errorText: errorMessage,
      onTitle: (n) => {
        document.title = n ? `${n} - ${APP_NAME}` : APP_NAME;
      },
    },
  );

  fb.onUser((user) => {
    screens.stop();
    if (!user) {
      userBox.innerHTML = '';
      show('<h1>ログイン</h1><p>movie-editer の出力を見るには、ログインしてください。</p>' +
        '<form id=signin class=signin>' +
        '<label>メールアドレス<input name=email type=email autocomplete=username required></label>' +
        '<label>パスワード<input name=password type=password autocomplete=current-password required></label>' +
        '<button class=primary>ログイン</button></form><p class=err id=signin-error></p>');
      const form = document.querySelector<HTMLFormElement>('#signin')!;
      form.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const f = new FormData(form);
        const button = form.querySelector('button')!;
        button.disabled = true;
        fb.signIn(String(f.get('email')), String(f.get('password'))).catch((e: unknown) => {
          document.querySelector('#signin-error')!.textContent = signInError(e);
          button.disabled = false;
        });
      });
      return;
    }
    userBox.innerHTML = `<span>${esc(user.email)}</span><button id=signout>ログアウト</button>`;
    document.querySelector('#signout')!.addEventListener('click', () => void fb.signOut());
    app.innerHTML = '';
    screens.go(name ? { kind: 'video', name } : { kind: 'index' }, decodeURIComponent(location.hash.slice(1)));
  });
}

void main();
