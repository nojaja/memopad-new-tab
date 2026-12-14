<template>
  <div class="contents-wrapper">
    <div class="titleSection">
      <input
        placeholder="Title"
        :value="title"
        @input="updateTitle"
      >
    </div>
    <div
      v-if="showNoteMeta"
      class="noteMetaSection"
    >
      <div class="tagSection">
        <span class="meta-label">{{ tagsLabel }}</span>
        <div class="tag-list">
          <span
            v-for="tag in tags"
            :key="tag"
            class="tag-chip"
            :style="getTagStyle(tag)"
          >
            <span class="tag-chip-label">{{ tag }}</span>
            <button
              type="button"
              class="tag-chip-remove"
              :aria-label="`remove tag ${tag}`"
              @click="removeTag(tag)"
            >
              ×
            </button>
          </span>
          <input
            v-model="tagInput"
            type="text"
            class="tag-input"
            :placeholder="addTagPlaceholder"
            aria-label="add tag"
            @keydown="handleTagKeydown"
            @blur="commitTagInput"
          >
        </div>
        <button
          v-if="isAiTagAvailable"
          type="button"
          class="meta-ai-button meta-ai-button--tags"
          :disabled="isAiBusy"
          @click="runAiTagSuggestion"
        >
          {{ generateTagsLabel }}
        </button>
        <div
          v-if="isAiBusyForCurrentNote && aiTaskType === 'tags'"
          class="ai-processing-overlay"
          role="status"
          aria-live="polite"
        >
          <div class="ai-processing-card">
            <span
              class="ai-processing-sparkle"
              aria-hidden="true"
            >✦</span>
            <span class="ai-processing-message">{{ currentAiOverlayMessage }}</span>
          </div>
        </div>
      </div>
      <div class="summarySection">
        <div class="summary-header">
          <button
            type="button"
            class="summary-toggle"
            :aria-expanded="String(isSummaryOpen)"
            @click="toggleSummary"
          >
            <span class="summary-toggle-icon">{{ isSummaryOpen ? '▾' : '▸' }}</span>
            <span class="summary-toggle-label">{{ summaryLabel }}</span>
            <span
              v-if="!isSummaryOpen && displaySummary"
              class="summary-preview"
            >{{ displaySummary }}</span>
          </button>
          <button
            v-if="isAiSummaryAvailable"
            type="button"
            class="meta-ai-button meta-ai-button--summary"
            :disabled="isAiBusy"
            @click="runAiSummaryGeneration"
          >
            {{ generateSummaryLabel }}
          </button>
        </div>
        <div
          v-if="isSummaryOpen"
          class="summary-editor"
        >
          <textarea
            class="summary-textarea"
            rows="3"
            :value="displaySummary"
            :placeholder="summaryPlaceholder"
            aria-label="note summary"
            @input="updateSummary"
          />
        </div>
        <div
          v-if="isAiBusyForCurrentNote && aiTaskType === 'summary'"
          class="ai-processing-overlay"
          role="status"
          aria-live="polite"
        >
          <div class="ai-processing-card">
            <span
              class="ai-processing-sparkle"
              aria-hidden="true"
            >✦</span>
            <span class="ai-processing-message">{{ currentAiOverlayMessage }}</span>
          </div>
        </div>
      </div>
    </div>
    <SplitpanesWrapper
      ref="splitpanesWrapper"
      class="contents-main"
      :hide-edit-pane="hideEditPane"
      :hide-preview-pane="hidePreviewPane"
      :source="source"
      :config="config"
    />
    <AppFooter>
      <button
        class="view-mode-button"
        :class="{ 'view-mode-button--active': currentViewMode === 'editor' }"
        type="button"
        aria-label="show editor pane(F8)"
        title="show editor pane(F8)"
        @click="setViewMode('editor')"
      >
        <UniconIcon name="edit" />
      </button>
      <button
        class="view-mode-button"
        :class="{ 'view-mode-button--active': currentViewMode === 'both' }"
        type="button"
        aria-label="show editor and preview panes(F9)"
        title="show editor and preview panes(F9)"
        @click="setViewMode('both')"
      >
        <UniconIcon name="columns" />
      </button>
      <button
        class="view-mode-button"
        :class="{ 'view-mode-button--active': currentViewMode === 'preview' }"
        type="button"
        aria-label="show preview pane(F10)"
        title="show preview pane(F10)"
        @click="setViewMode('preview')"
      >
        <UniconIcon name="eye" />
      </button>
      <span
        v-if="aiStatusMessage"
        class="ai-status-indicator"
        role="status"
        aria-live="polite"
      >
        {{ aiStatusMessage }}
      </span>
    </AppFooter>
  </div>
</template>

<script>
import SplitpanesWrapper from '@/components/SplitpanesWrapper.vue'
import Footer from '@/components/Footer.vue'
import i18n from '@/lang'
import { extractHeadingsSummary, getTagBadgeColor, normalizeTags } from '@/utils/noteMeta'
import {
  checkBuiltInAiAvailability,
  generateSummaryWithAi,
  suggestTagsWithAi
} from '@/utils/builtInAi'

export default {
    name: 'NoteContents',
  components: {
    SplitpanesWrapper,
    AppFooter: Footer
  },
  /**
   * 処理名: コンポーネントデータ初期化
   * 処理概要: ペイン表示状態とウィンドウサイズの初期値を設定する
   * 実装理由: スプリットペインの表示制御に必要な状態を管理するため
   * @returns {{ hideEditPane: boolean, hidePreviewPane: boolean, width: number, height: number }} 初期データ
   */
  data() {
    return {
      hideEditPane: false,
      hidePreviewPane: false,
      width: window.innerWidth,
      height: window.innerHeight,
      tagInput: '',
      isSummaryOpen: false,
      aiAvailability: { summary: false, tags: false },
      aiPhase: 'idle',
      aiTaskType: '',
      aiTargetNoteKey: '',
      aiProgress: null,
      aiMessageIndex: 0,
      aiMessageTimer: null,
      isComponentMounted: false
    }
  },
  computed: {
    /**
     * 処理名: ソース取得
     * 処理概要: ストアから現在のエディタソース文字列を返す
     * 実装理由: ストアの単一状態から子コンポーネントにデータを流すため
     * @returns {string} 現在のエディタソース
     */
    source() {
      return this.$store.getters.source
    },
    /**
     * 処理名: 設定取得
     * 処理概要: ストアから現在のエディタ設定を返す
     * 実装理由: ストアの設定を子コンポーネントに伝搬するため
     * @returns {object} エディタ設定オブジェクト
     */
    config() {
      return this.$store.getters.config
    },
    /**
     * 処理名: タイトル取得
     * 処理概要: ストアの現在ファイルからタイトル（description）を返す
     * 実装理由: ファイルの説明をタイトル入力欄に表示するため
     * @returns {string} ファイルタイトル
     */
    title() {
      const file = (this.$store.getters.currentFile) ? this.$store.getters.currentFile.file : null
      if (!file) return ''
      if (typeof file.getDescription === 'function') return file.getDescription() || ''
      return file.description || ''
    },
    /**
     * 処理名: 現在ファイルキー取得
     * 処理概要: 現在表示中ファイルの projectName を返す
     * 実装理由: ノート切り替えを監視してスクロール位置をリセットするため
     * @returns {string} 現在ファイルのキー
     */
    currentFileKey() {
      return this.$store.getters.currentFile?.projectName || ''
    },
    /**
     * 処理名: 現在ビューモード取得
     * 処理概要: editor/preview の表示フラグから現在モードIDを返す
     * 実装理由: フッターボタンの選択中表示を一元判定するため
     * @returns {'editor'|'both'|'preview'} 現在モード
     */
    currentViewMode() {
      if (this.hideEditPane) {
        return 'preview'
      }
      if (this.hidePreviewPane) {
        return 'editor'
      }
      return 'both'
    },
    /**
     * 処理名: 現在ノートタグ一覧取得
     * 処理概要: ストアから現在ノートのタグ配列を返す
     * 実装理由: タグ設定欄に現在ノートのタグを表示するため
     * @returns {string[]} タグ配列
     */
    tags() {
      return normalizeTags(this.$store.getters.currentNoteTags)
    },
    /**
     * 処理名: 保存済み要約取得
     * 処理概要: ストアから永続化済みの要約文字列を返す（未設定時は undefined）
     * 実装理由: 未設定時のみ自動生成を行う判定に使うため
     * @returns {string|undefined} 保存済み要約
     */
    storedSummary() {
      return this.$store.getters.currentNoteSummary
    },
    /**
     * 処理名: 表示用要約取得
     * 処理概要: 永続化済み要約があればそれを返し、未設定時は # と ## の行を抽出して返す
     * 実装理由: 未設定ノートを開いた際に見出しベースの要約を表示するため
     * @returns {string} 表示用要約文字列
     */
    displaySummary() {
      if (typeof this.storedSummary === 'string') {
        return this.storedSummary
      }
      return extractHeadingsSummary(this.source)
    },
    /**
     * 処理名: noteMetaSection表示可否
     * 処理概要: 設定の showNoteMeta に応じてタグ・要約欄を表示するか返す
     * 実装理由: オプション画面から noteMetaSection の表示 ON/OFF を切り替えられるようにするため
     * @returns {boolean} 表示する場合は true
     */
    showNoteMeta() {
      return this.config?.general?.showNoteMeta !== false
    },
    /**
     * 処理名: タグラベル文字列取得
     * 処理概要: i18n またはフォールバックのタグラベルを返す
     * 実装理由: テスト環境など i18n 未注入時でも安全に表示するため
     * @returns {string} タグラベル
     */
    tagsLabel() {
      return this.translateLabel('message.noteMeta.tags', 'タグ')
    },
    /**
     * 処理名: タグ入力プレースホルダー取得
     * 処理概要: i18n またはフォールバックのプレースホルダーを返す
     * 実装理由: テスト環境など i18n 未注入時でも安全に表示するため
     * @returns {string} プレースホルダー
     */
    addTagPlaceholder() {
      return this.translateLabel('message.noteMeta.addTagPlaceholder', 'タグを追加...')
    },
    /**
     * 処理名: 要約ラベル文字列取得
     * 処理概要: i18n またはフォールバックの要約ラベルを返す
     * 実装理由: テスト環境など i18n 未注入時でも安全に表示するため
     * @returns {string} 要約ラベル
     */
    summaryLabel() {
      return this.translateLabel('message.noteMeta.summary', '要約')
    },
    /**
     * 処理名: 要約入力プレースホルダー取得
     * 処理概要: i18n またはフォールバックの要約プレースホルダーを返す
     * 実装理由: テスト環境など i18n 未注入時でも安全に表示するため
     * @returns {string} プレースホルダー
     */
    summaryPlaceholder() {
      return this.translateLabel('message.noteMeta.summaryPlaceholder', '要約を入力...')
    },
    /**
     * 処理名: 要約生成ボタンラベル取得
     * 処理概要: 要約生成ボタンの表示ラベルを返す
     * 実装理由: i18n 対応およびテスト環境フォールバックのため
     * @returns {string} ボタンラベル
     */
    generateSummaryLabel() {
      return this.translateLabel('message.noteMeta.generateSummary', '自動生成')
    },
    /**
     * 処理名: タグ選定ボタンラベル取得
     * 処理概要: タグ選定ボタンの表示ラベルを返す
     * 実装理由: i18n 対応およびテスト環境フォールバックのため
     * @returns {string} ボタンラベル
     */
    generateTagsLabel() {
      return this.translateLabel('message.noteMeta.generateTags', 'タグ選定')
    },
    /**
     * 処理名: 全ドキュメントタグ取得
     * 処理概要: ストアから全ドキュメントの重複排除済みタグ一覧を返す
     * 実装理由: ローカルLLMによるタグ選定の候補として利用するため
     * @returns {string[]} 全ドキュメントのタグ配列
     */
    allTags() {
      return normalizeTags(this.$store.getters.allNoteTags)
    },
    /**
     * 処理名: AI要約利用可否
     * 処理概要: ローカルLLMによる要約生成が利用可能か返す
     * 実装理由: 利用できない環境ではボタンを非表示にするため
     * @returns {boolean} 利用可能なら true
     */
    isAiSummaryAvailable() {
      return !!this.aiAvailability.summary
    },
    /**
     * 処理名: AIタグ選定利用可否
     * 処理概要: ローカルLLMによるタグ選定が利用可能か返す
     * 実装理由: 利用できない環境ではボタンを非表示にするため
     * @returns {boolean} 利用可能なら true
     */
    isAiTagAvailable() {
      return !!this.aiAvailability.tags
    },
    /**
     * 処理名: AI処理中判定
     * 処理概要: AIモデルのロードまたは生成処理が実行中かを返す
     * 実装理由: 処理中の多重起動を防ぐため
     * @returns {boolean} 処理中なら true
     */
    isAiBusy() {
      return this.aiPhase !== 'idle'
    },
    /**
     * 処理名: 現在ノートAI処理中判定
     * 処理概要: 現在表示中のノートに対してAI処理が実行中かを返す
     * 実装理由: 処理中に別ノートへ切り替えた際はオーバーレイを外し、元ノートへ戻した際は再表示するため
     * @returns {boolean} 現在ノートが実行対象なら true
     */
    isAiBusyForCurrentNote() {
      return this.isAiBusy && this.aiTargetNoteKey === this.currentFileKey
    },
    /**
     * 処理名: AIステータス表示文字列
     * 処理概要: フッターに表示するモデル準備中・生成中メッセージを返す
     * 実装理由: ボタン押下時のモデルロード・初期化状態をユーザーに明示するため
     * @returns {string} ステータスメッセージ（待機中は空文字）
     */
    aiStatusMessage() {
      if (this.aiPhase === 'loading') {
        const base = this.translateLabel('message.noteMeta.aiPreparing', 'AIモデルを準備中...')
        return typeof this.aiProgress === 'number' ? `${base} (${this.aiProgress}%)` : base
      }
      if (this.aiPhase === 'generating') {
        if (this.aiTaskType === 'summary') {
          return this.translateLabel('message.noteMeta.aiGeneratingSummary', '要約を生成中...')
        }
        if (this.aiTaskType === 'tags') {
          return this.translateLabel('message.noteMeta.aiGeneratingTags', 'タグを選定中...')
        }
      }
      return ''
    },
    /**
     * 処理名: AI処理中オーバーレイメッセージ一覧
     * 処理概要: 実行中のAIタスク種別に応じた順繰り表示メッセージ配列を返す
     * 実装理由: 処理中であることをユーザーに分かりやすく伝えるため
     * @returns {string[]} 表示メッセージ配列
     */
    aiOverlayMessages() {
      if (this.aiTaskType === 'tags') {
        return [
          this.translateLabel('message.noteMeta.aiOverlayLocal', 'ローカルで生成してます'),
          this.translateLabel('message.noteMeta.aiOverlaySelectTags', '過去のタグから選定してます'),
          this.translateLabel('message.noteMeta.aiOverlayNoExternal', '外部にデータは送りません'),
          this.translateLabel('message.noteMeta.aiOverlayTakesTime', 'この処理は時間が掛かります')
        ]
      }
      if (this.aiTaskType === 'summary') {
        return [
          this.translateLabel('message.noteMeta.aiOverlayLocal', 'ローカルで生成してます'),
          this.translateLabel('message.noteMeta.aiOverlaySummaryLines', '3行に要約します'),
          this.translateLabel('message.noteMeta.aiOverlayNoExternal', '外部にデータは送りません'),
          this.translateLabel('message.noteMeta.aiOverlayTakesTime', 'この処理は時間が掛かります')
        ]
      }
      return []
    },
    /**
     * 処理名: 現在AIオーバーレイメッセージ取得
     * 処理概要: ローテーションインデックスに対応するメッセージ文字列を返す
     * 実装理由: ブラーカバー上に順繰りでメッセージを表示するため
     * @returns {string} 現在の表示メッセージ
     */
    currentAiOverlayMessage() {
      const messages = this.aiOverlayMessages
      if (!messages.length) return ''
      return messages[this.aiMessageIndex % messages.length]
    }
  },
  watch: {
    /**
     * 処理名: ファイル切替ウォッチャー
     * 処理概要: ファイルキーが変わったときに先頭へスクロールする
     * 実装理由: ノート切替時に前ノートのスクロール位置を引き継がないため
     * @param {string} newKey - 変更後のファイルキー
     * @param {string} oldKey - 変更前のファイルキー
     * @returns {void} なし
     */
    currentFileKey(newKey, oldKey) {
      if (newKey !== oldKey && this.$refs.splitpanesWrapper) {
        this.$refs.splitpanesWrapper.scrollToTop()
      }
    }
  },
  /**
   * 処理名: マウント後初期化
   * 処理概要: ウィンドウリサイズイベントリスナーを登録する
   * 実装理由: ウィンドウサイズ変更に追従するため
   */
  mounted: function() {
    this.isComponentMounted = true
    this.initializeViewMode()
    this.refreshAiAvailability()
    window.addEventListener('resize', this.handleResize)
  },
  /**
   * 処理名: アンマウント前クリーンアップ
   * 処理概要: マウント時に登録したリサイズイベントリスナーを解除する
   * 実装理由: メモリリークを防ぐため
   */
  beforeUnmount: function() {
    this.isComponentMounted = false
    this.stopAiMessageRotation()
    window.removeEventListener('resize', this.handleResize)
  },
  methods: {
    /**
     * 処理名: リサイズハンドラ
     * 処理概要: ウィンドウリサイズ時に現在のサイズをステートに反映する
     * 実装理由: レイアウト計算に最新のウィンドウサイズを提供するため
     */
    handleResize: function() {
      this.width = window.innerWidth
      this.height = window.innerHeight
    },
    /**
     * 処理名: ビューモード正規化
     * 処理概要: 入力値を有効なモードIDへ正規化する
     * 実装理由: 不正値や未設定時でも表示モードを安定化するため
     * @param {string} mode - 正規化対象のモードID
     * @returns {'editor'|'both'|'preview'} 正規化済みモードID
     */
    normalizeViewMode(mode) {
      if (mode === 'editor' || mode === 'both' || mode === 'preview') {
        return mode
      }
      return 'both'
    },
    /**
     * 処理名: ビューモード適用
     * 処理概要: 指定モードに応じてペイン表示フラグを更新する
     * 実装理由: UI 表示切替ロジックを1箇所に集約するため
     * @param {'editor'|'both'|'preview'} mode - 適用するモードID
     */
    applyViewMode(mode) {
      if (mode === 'editor') {
        this.hideEditPane = false
        this.hidePreviewPane = true
        return
      }
      if (mode === 'preview') {
        this.hideEditPane = true
        this.hidePreviewPane = false
        return
      }
      this.hideEditPane = false
      this.hidePreviewPane = false
    },
    /**
     * 処理名: 初期ビューモード適用
     * 処理概要: config.general.viewMode から初期モードを読み取り表示へ反映する
     * 実装理由: 新規インストール時は F9、既存ユーザーは保存済みモードを復元するため
     */
    initializeViewMode() {
      const configuredMode = this.config?.general?.viewMode
      this.applyViewMode(this.normalizeViewMode(configuredMode))
    },
    /**
     * 処理名: ビューモード保存
     * 処理概要: 現在モードを config.general.viewMode として保存する
     * 実装理由: 次回起動時に最後の表示モードを復元するため
     * @param {'editor'|'both'|'preview'} mode - 保存するモードID
     */
    persistViewMode(mode) {
      const currentConfig = this.config || {}
      const nextConfig = {
        ...currentConfig,
        general: {
          ...(currentConfig.general || {}),
          viewMode: mode
        }
      }
      this.$store.dispatch('setConfig', nextConfig)
    },
    /**
     * 処理名: ビューモード切替
     * 処理概要: モードを表示へ適用し config へ保存する
     * 実装理由: クリック・ホットキーの両経路で同一処理を保証するため
     * @param {'editor'|'both'|'preview'} mode - 切替先モードID
     */
    setViewMode(mode) {
      const normalized = this.normalizeViewMode(mode)
      this.applyViewMode(normalized)
      this.persistViewMode(normalized)
    },
    /**
     * 処理名: タイトル更新
     * 処理概要: 入力イベントからタイトル値を取得してストアの updateTitle アクションをディスパッチする
     * 実装理由: ユーザーのタイトル編集をリアクティブ状態とストレージ双方へ即時反映するため
     * @param {InputEvent} e - input イベント
     */
    updateTitle(e) {
      this.$store.dispatch('updateTitle', e.target.value)
    },
    /**
     * 処理名: タグスタイル取得
     * 処理概要: タグ名に応じた Gmail ラベル風の配色スタイルを返す
     * 実装理由: タグごとに見分けやすいラベル配色を適用するため
     * @param {string} tag - タグ名
     * @returns {object} インラインスタイルオブジェクト
     */
    getTagStyle(tag) {
      return getTagBadgeColor(tag)
    },
    /**
     * 処理名: タグ入力確定
     * 処理概要: 入力文字列をカンマ区切りで分割して重複なくタグを追加保存する
     * 実装理由: ユーザーが入力した複数タグをストアへ反映するため
     */
    commitTagInput() {
      const raw = typeof this.tagInput === 'string' ? this.tagInput : ''
      const candidates = raw.split(',').map((item) => item.trim()).filter(Boolean)
      this.tagInput = ''
      if (candidates.length === 0) return
      const nextTags = normalizeTags([...this.tags, ...candidates])
      if (nextTags.length === this.tags.length) return
      this.$store.dispatch('updateTags', nextTags)
    },
    /**
     * 処理名: タグ削除
     * 処理概要: 指定されたタグを現在のタグ一覧から除外して保存する
     * 実装理由: ラベルの × ボタンから個別タグを削除できるようにするため
     * @param {string} targetTag - 削除対象タグ名
     */
    removeTag(targetTag) {
      const nextTags = this.tags.filter((tag) => tag !== targetTag)
      this.$store.dispatch('updateTags', nextTags)
    },
    /**
     * 処理名: タグ入力キーダウン処理
     * 処理概要: Enter/カンマでタグを追加し、空欄時の Backspace で末尾タグを削除する
     * 実装理由: キーボード操作で連続して複数タグを快適に編集できるようにするため
     * @param {KeyboardEvent} e - キーボードイベント
     */
    handleTagKeydown(e) {
      if (e.isComposing) return
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault()
        this.commitTagInput()
        return
      }
      if (e.key === 'Backspace' && this.tagInput === '' && this.tags.length > 0) {
        const nextTags = this.tags.slice(0, -1)
        this.$store.dispatch('updateTags', nextTags)
      }
    },
    /**
     * 処理名: 要約欄開閉トグル
     * 処理概要: 要約編集エリアの開閉状態を切り替える
     * 実装理由: 普段はエディタ領域を広く保ち、必要なときだけ要約を確認・編集できるようにするため
     */
    toggleSummary() {
      this.isSummaryOpen = !this.isSummaryOpen
    },
    /**
     * 処理名: メタラベル翻訳取得
     * 処理概要: i18n グローバルインスタンスから翻訳文字列を取得し、取得不能時はフォールバックを返す
     * 実装理由: テスト環境で $t 未登録による Vue 警告を発生させずに多言語表示するため
     * @param {string} key - i18n キー
     * @param {string} fallback - フォールバック文字列
     * @returns {string} 翻訳文字列
     */
    translateLabel(key, fallback) {
      const globalI18n = i18n && i18n.global
      if (globalI18n && typeof globalI18n.t === 'function') {
        return globalI18n.t(key)
      }
      return fallback
    },
    /**
     * 処理名: 要約更新
     * 処理概要: ユーザーが入力した要約文字列をストアの updateSummary アクションで保存する
     * 実装理由: ユーザー編集時のみ永続化データに要約を保存するため
     * @param {InputEvent} e - input イベント
     */
    updateSummary(e) {
      this.$store.dispatch('updateSummary', e.target.value)
    },
    /**
     * 処理名: Built-in AI 利用可否更新
     * 処理概要: 環境のローカルLLM利用可否を非同期チェックして状態へ反映する
     * 実装理由: 利用不可環境で生成ボタンを表示しないようにするため
     */
    async refreshAiAvailability() {
      try {
        const availability = await checkBuiltInAiAvailability()
        if (this.isComponentMounted) {
          this.aiAvailability = availability
        }
      } catch {
        if (this.isComponentMounted) {
          this.aiAvailability = { summary: false, tags: false }
        }
      }
    },
    /**
     * 処理名: AI進捗更新
     * 処理概要: モデルロード・生成のフェーズと進捗率を状態へ反映する
     * 実装理由: フッターのボタン横に準備状況を表示するため
     * @param {'loading'|'generating'} phase - 実行フェーズ
     * @param {number|null} progressPercent - 進捗パーセンテージ
     */
    handleAiProgress(phase, progressPercent) {
      if (!this.isComponentMounted) return
      this.aiPhase = phase
      this.aiProgress = progressPercent
    },
    /**
     * 処理名: AIメッセージローテーション開始
     * 処理概要: オーバーレイ表示中のメッセージを一定間隔で順繰り切替するタイマーを開始する
     * 実装理由: 長時間のAI生成中に処理状況と安心感を伝えるため
     */
    startAiMessageRotation() {
      this.stopAiMessageRotation()
      this.aiMessageIndex = 0
      this.aiMessageTimer = setInterval(() => {
        const count = this.aiOverlayMessages.length
        if (count > 0) {
          this.aiMessageIndex = (this.aiMessageIndex + 1) % count
        }
      }, 2500)
    },
    /**
     * 処理名: AIメッセージローテーション停止
     * 処理概要: メッセージ切替タイマーを解除しインデックスを初期化する
     * 実装理由: 処理完了やアンマウント時にタイマーリークを防ぐため
     */
    stopAiMessageRotation() {
      if (this.aiMessageTimer) {
        clearInterval(this.aiMessageTimer)
        this.aiMessageTimer = null
      }
      this.aiMessageIndex = 0
    },
    /**
     * 処理名: AI処理状態リセット
     * 処理概要: AI実行状態とメッセージローテーションを待機状態へ戻す
     * 実装理由: 要約生成とタグ選定の終了時クリーンアップを共通化するため
     */
    resetAiTaskState() {
      this.stopAiMessageRotation()
      if (this.isComponentMounted) {
        this.aiPhase = 'idle'
        this.aiTaskType = ''
        this.aiTargetNoteKey = ''
        this.aiProgress = null
      }
    },
    /**
     * 処理名: 生成要約反映
     * 処理概要: 生成された要約文字列を実行開始時のノートへ保存する
     * 実装理由: 処理中に別ノートへ切り替えた場合でも元のノートを更新するため
     * @param {string} targetNoteKey - 実行開始時のノートキー
     * @param {string} generated - 生成された要約文字列
     */
    applyGeneratedSummary(targetNoteKey, generated) {
      if (!generated) return
      if (targetNoteKey && this.currentFileKey !== targetNoteKey) {
        this.$store.dispatch('updateSummary', { summary: generated, noteName: targetNoteKey })
        return
      }
      this.isSummaryOpen = true
      this.$store.dispatch('updateSummary', generated)
    },
    /**
     * 処理名: 生成タグ反映
     * 処理概要: 生成・選定されたタグを実行開始時のノートへ追加保存する
     * 実装理由: runAiTagSuggestion の認知複雑度を下げ、ノート切替時も元ノートを更新するため
     * @param {string} targetNoteKey - 実行開始時のノートキー
     * @param {string[]} targetTags - 実行開始時のノートタグ配列
     * @param {string[]} suggested - AIが返したタグ候補配列
     */
    applySuggestedTags(targetNoteKey, targetTags, suggested) {
      if (suggested.length === 0) return
      const nextTags = normalizeTags([...targetTags, ...suggested])
      if (nextTags.length === targetTags.length) return
      if (targetNoteKey && this.currentFileKey !== targetNoteKey) {
        this.$store.dispatch('updateTags', { tags: nextTags, noteName: targetNoteKey })
        return
      }
      this.$store.dispatch('updateTags', nextTags)
    },
    /**
     * 処理名: AI要約生成実行
     * 処理概要: ローカルLLMを初期化して本文から3行程度の要約を生成し、実行開始時のノートの要約欄を更新する
     * 実装理由: 生成中に別ノートへ切り替えても元のノートの要約データを正しく更新するため
     */
    async runAiSummaryGeneration() {
      if (this.isAiBusy || !this.isAiSummaryAvailable) return
      const targetNoteKey = this.currentFileKey
      const targetSource = this.source
      this.aiPhase = 'loading'
      this.aiTaskType = 'summary'
      this.aiTargetNoteKey = targetNoteKey
      this.aiProgress = null
      this.startAiMessageRotation()
      try {
        const generated = await generateSummaryWithAi(targetSource, this.handleAiProgress)
        this.applyGeneratedSummary(targetNoteKey, generated)
      } catch (error) {
        console.error('AI summary generation failed:', error)
      } finally {
        this.resetAiTaskState()
      }
    },
    /**
     * 処理名: AIタグ選定実行
     * 処理概要: ローカルLLMを初期化して既存タグからの選定と新規タグ候補の生成を行い対象ノートへ追加する
     * 実装理由: 既存タグがない場合や追加候補が必要な場合でも本文に合うタグを付与するため
     */
    async runAiTagSuggestion() {
      if (this.isAiBusy || !this.isAiTagAvailable) return
      const targetNoteKey = this.currentFileKey
      const targetSource = this.source
      const targetTags = [...this.tags]
      const candidateTags = [...this.allTags]
      this.aiPhase = 'loading'
      this.aiTaskType = 'tags'
      this.aiTargetNoteKey = targetNoteKey
      this.aiProgress = null
      this.startAiMessageRotation()
      try {
        const suggested = await suggestTagsWithAi(targetSource, candidateTags, this.handleAiProgress)
        this.applySuggestedTags(targetNoteKey, targetTags, suggested)
      } catch (error) {
        console.error('AI tag suggestion failed:', error)
      } finally {
        this.resetAiTaskState()
      }
    }
  }
}
</script>

<style>
.contents-wrapper {
  display: flex;
  flex-direction: column;
  min-width: 0;
  width: 100%;
  height: 100%;
}

.contents-main {
  flex: 1 1 auto;
  min-height: 0;
}

.ai-processing-overlay {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  backdrop-filter: blur(5px);
  -webkit-backdrop-filter: blur(5px);
  background-color: rgba(255, 255, 255, 0.58);
  padding: 2px 8px;
  box-shadow:
    0 0 10px rgba(66, 133, 244, 0.24),
    0 0 18px rgba(155, 114, 203, 0.18);
}

.ai-processing-overlay::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 6px;
  padding: 2px;
  background: linear-gradient(
    90deg,
    #4285f4,
    #9b72cb,
    #d96570,
    #fbbc04,
    #34a853,
    #4285f4
  );
  background-size: 300% 100%;
  animation: ai-border-shimmer 2.2s linear infinite;
  -webkit-mask:
    linear-gradient(#fff 0 0) content-box,
    linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask:
    linear-gradient(#fff 0 0) content-box,
    linear-gradient(#fff 0 0);
  mask-composite: exclude;
  pointer-events: none;
}

.ai-processing-card {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 14px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(66, 133, 244, 0.32);
  box-shadow:
    0 2px 10px rgba(66, 133, 244, 0.14),
    0 0 12px rgba(161, 66, 244, 0.12);
  color: #1f2937;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.02em;
}

.ai-processing-sparkle {
  display: inline-block;
  font-size: 13px;
  background: linear-gradient(135deg, #4285f4, #9b72cb, #d96570, #34a853);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: ai-sparkle-pulse 1.6s ease-in-out infinite;
}

@keyframes ai-sparkle-pulse {
  0%, 100% {
    transform: scale(1) rotate(0deg);
    opacity: 0.85;
  }
  50% {
    transform: scale(1.22) rotate(12deg);
    opacity: 1;
  }
}

.titleSection {
    display: flex;
    height: 50px;
    width: 100%;
    border-width: 0px 0px 1px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.26);
    box-shadow: 0 4px 6px -2px rgba(0, 0, 0, .08);
    position: relative;
    z-index: 10;
}
.titleSection input {
    font-size: 24px;
    height: 100%;
    background-color: transparent;
    color: #2c3e50;
    border-width: initial;
    border-style: none;
    border-color: initial;
    border-image: initial;
    padding: 0px 12px;
    flex: 1 1 0%;
    outline: none;
    box-sizing: border-box;
}

.view-mode-button--active {
  color: rgb(30, 135, 240);
}

.noteMetaSection {
  border-bottom: 1px solid rgba(0, 0, 0, 0.12);
  background-color: #fafafa;
  padding: 6px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
}

.tagSection {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 28px;
  border-radius: 6px;
}

.meta-label {
  color: #5f6368;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  flex-shrink: 0;
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  flex: 1 1 auto;
  min-width: 0;
}

.tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 4px;
  border: 1px solid transparent;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.4;
  max-width: 100%;
}

.tag-chip-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tag-chip-remove {
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
  padding: 0 2px;
  font-size: 13px;
  line-height: 1;
  opacity: 0.7;
  border-radius: 2px;
}

.tag-chip-remove:hover {
  opacity: 1;
  background-color: rgba(0, 0, 0, 0.08);
}

.tag-input {
  border: none;
  background: transparent;
  outline: none;
  font-size: 12px;
  color: #2c3e50;
  min-width: 100px;
  flex: 1 1 120px;
  padding: 2px 4px;
}

.summarySection {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  border-radius: 6px;
}

.summary-header {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  border-radius: 6px;
  padding: 2px 6px;
}

@keyframes ai-border-shimmer {
  0% {
    background-position: 0% 50%;
  }
  100% {
    background-position: 300% 50%;
  }
}

.summary-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  border: none;
  background: transparent;
  padding: 2px 0;
  cursor: pointer;
  text-align: left;
  color: #5f6368;
  font-size: 12px;
  flex: 1 1 auto;
  min-width: 0;
}

.meta-ai-button {
  flex-shrink: 0;
  border: 1px solid rgba(25, 103, 210, 0.35);
  background-color: #e8f0fe;
  color: #1967d2;
  border-radius: 4px;
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.4;
  cursor: pointer;
  transition: background-color 0.15s ease, opacity 0.15s ease;
}

.meta-ai-button:hover:not(:disabled) {
  background-color: #d2e3fc;
}

.meta-ai-button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.ai-status-indicator {
  display: inline-flex;
  align-items: center;
  margin-left: 8px;
  font-size: 12px;
  color: #1967d2;
  vertical-align: middle;
}

.summary-toggle:hover {
  color: #2c3e50;
}

.summary-toggle-icon {
  width: 12px;
  display: inline-block;
  text-align: center;
  flex-shrink: 0;
}

.summary-toggle-label {
  font-weight: 600;
  flex-shrink: 0;
}

.summary-preview {
  color: #70757a;
  font-weight: 400;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1 1 auto;
  min-width: 0;
}

.summary-editor {
  width: 100%;
}

.summary-textarea {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid rgba(0, 0, 0, 0.16);
  border-radius: 4px;
  background-color: #ffffff;
  color: #2c3e50;
  font-family: inherit;
  font-size: 13px;
  line-height: 1.5;
  padding: 6px 8px;
  height: calc(1.5em * 3 + 14px);
  resize: vertical;
  outline: none;
}

.summary-textarea:focus {
  border-color: #1e87f0;
}
</style>
