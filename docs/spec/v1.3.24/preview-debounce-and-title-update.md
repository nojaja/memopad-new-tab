# プレビュー更新デバウンス・レンダリング最適化およびタイトル編集反映仕様

## 概要
1. プレビュー表示中にエディタの文字変更のたびに即座に Markdown/Mermaid レンダリングと iframe DOM 再構築が発生し処理が重くなる問題を解消する。
2. タイトル入力欄を編集してもストアのリアクティブ更新およびストレージ永続化が反映されない問題を解消する。

## 対象バージョン
- v1.3.24

---

## 1. プレビュー更新のデバウンスとレンダリング最適化

### 原因
- `Preview.vue` の `source` ウォッチャーがデバウンスなしで毎回 `refreshPreview()` を呼び出していたため、1文字入力するたびに Markdown 解析・iframe DOM 置換・行要素位置キャッシュ（強制リフロー）・スクロール同期が毎回実行されていた。
- `renderMarkdown()` が毎回 `initializeMermaid()` を呼び出し、`mermaid` コードブロックの有無に関わらず初期化を実行していた。
- 非同期レンダリングに世代管理がなく、連続入力時に古いレンダリング結果で上書きされる可能性があった。
- `SplitpanesWrapper.vue` が `MonacoEditor` に対して `:on-change` と `@update:source` の両方を渡していたため、1回の変更で `store.dispatch('update', ...)` が重複実行されていた。

### 仕様
1. **デバウンス制御 (`Preview.vue`)**
   - `source` prop の変更時は、即座に `refreshPreview()` を実行せず、デバウンスタイマー（250ms）経由で `schedulePreviewRefresh()` により遅延実行する。
   - 連続して `source` が変更された場合、前のタイマーをキャンセルし、最後の変更から 250ms 経過後に 1 回だけ `refreshPreview()` を実行する。
   - 初回マウント時（`mounted`）、`config` 変更時、`autoUpdate` 変更時は即時更新を維持する。
   - `beforeUnmount` 時に保留中のデバウンスタイマーを破棄する。
2. **Mermaid 初期化キャッシュと遅延実行 (`Preview.vue`)**
   - `renderMarkdown()` はまず `markdown-it` でパース・HTML 描画を行い、`mermaidBlocks.length > 0` の場合のみ `initializeMermaid()` と `renderMermaidBlocks()` を実行する。
   - `initializeMermaid()` は初期化済みフラグを保持し、初回のみ `mermaidInstance.initialize(...)` を実行する。
3. **非同期レンダリングの世代管理 (`Preview.vue`)**
   - `renderGeneration` カウンタを保持し、`updateCompiledMarkdown()` / `updateIframeContent()` 完了時に世代が進んでいれば古い結果の反映（`compiledMarkdown`・`innerHTML` 更新・行位置キャッシュ・スクロール同期）をスキップする。
4. **重複更新の抑止 (`SplitpanesWrapper.vue` / `store/index.ts`)**
   - `SplitpanesWrapper.vue` では `MonacoEditor` の変更通知を 1 経路（`:on-change`）のみ受け取り、`@update:source` の重複バインドを削除する。
   - `store` の `update` アクションは、内容が変化していない場合は `saveProject` をスキップする。

---

## 2. タイトル編集の反映と永続化

### 原因
- `Contents.vue` の `updateTitle` が `this.$store.commit('updateTitle', e.target.value)` を呼んでおり、`actions.updateTitle` による `saveProject` が実行されずストレージへ永続化されていなかった。
- `store/index.ts` の `getters.currentFile` が `markRaw` された `fileContainer` の変更を検知するためのリアクティブ依存（`state.sourceVersion`）を持たなかったため、タイトル変更時に `Contents.vue` の `title` computed が再評価されなかった。

### 仕様
1. **`Contents.vue` の `updateTitle`**
   - `this.$store.dispatch('updateTitle', e.target.value)` を呼び出し、ミューテーション実行後に `saveProject` によるストレージ永続化を確実に行う。
2. **`store/index.ts` の `getters.currentFile`**
   - `state.sourceVersion >= 0` を参照してリアクティブ依存を持たせ、`updateTitle` 後に `currentFile` 経由で `Contents.vue` の `title` computed が最新値へ更新されるようにする。
