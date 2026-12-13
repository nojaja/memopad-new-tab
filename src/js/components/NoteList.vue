<template>
  <div
    class="noteListMenu"
    @keydown="handleSidebarKeydown"
  >
    <div
      class="newNote"
      @click="onNew"
    >
      +New
    </div>
    <ul
      tabindex="0"
      class="noteList"
    >
      <li class="noteListItem-search">
        <div class="noteListItem-input">
          <UniconIcon
            class="input-icon"
            name="search-alt"
          />
          <div class="input-wrapper">
            <input
              v-model="itemList.filter"
              type="text"
              class="input"
            >
          </div>
          <button
            type="button"
            class="search-clear-button"
            :class="{ 'search-clear-button--empty': !itemList.filter }"
            aria-label="clear search"
            title="clear search"
            @click="clearSearchFilter"
          >
            <UniconIcon
              name="times"
              width="14px"
              height="14px"
            />
          </button>
        </div>
      </li>
      <li
        v-for="item in items"
        :key="item.uri"
        class="noteListItem"
        :class="{ active: item.isActive }"
      >
        <div
          class="noteListItem-text"
          :data-uri="item.uri"
          @click="select(item.uri)"
        >
          <div class="container">
            <div class="title">
              {{ displayTitle(item.name) }}
            </div>
            <div class="lastUpdatedTime">
              {{ formatLastUpdatedTime(item.lastUpdatedTime) }}
            </div>
          </div>
        </div>
        <div class="noteListItem-actions">
          <NoteListItemToolbar
            :uri="item.uri"
            :on-delete="deleteItem"
          />
        </div>
      </li>
    </ul>
  </div>
</template>

<script>
import NoteListItemToolbar from '@/components/NoteListItemToolbar.vue'

export default {
  components: {
    NoteListItemToolbar
  },
  props: {
    items: {
      type: Array,
      required: false,
      default: /**
       * 処理名: items デフォルト値
       * 処理概要: ノートリストのデフォルトを空配列で初期化する
       * 実装理由: prop が渡されなかった場合の安全なデフォルト値
       * @returns {Array} 空配列
       */
        function () { return [] }
    },
    onNew: {
      type: Function,
      required: false,
      default: /**
       * 処理名: onNew デフォルトハンドラ
       * 処理概要: 新規作成イベントのデフォルトコールバック（何もしない）
       * 実装理由: prop が渡されなかった場合の安全なデフォルト実装
       */
        function () { }
    },
    onSelect: {
      type: Function,
      required: false,
      default: /**
       * 処理名: onSelect デフォルトハンドラ
       * 処理概要: 選択イベントのデフォルトコールバック（何もしない）
       * 実装理由: prop が渡されなかった場合の安全なデフォルト実装
       */
        function () { }
    },
    onDelete: {
      type: Function,
      required: false,
      default: /**
       * 処理名: onDelete デフォルトハンドラ
       * 処理概要: 削除イベントのデフォルトコールバック（何もしない）
       * 実装理由: prop が渡されなかった場合の安全なデフォルト実装
       */
        function () { }
    }
  },
  computed: {
    /**
     * 処理名: アイテムリスト取得
     * 処理概要: ストアから検索フィルター状態を含むアイテムリストを返す
     * 実装理由: フィルター状態をストアで集中管理するため
     * @returns {object} フィルター情報を含むアイテムリスト
     */
    itemList() {
      return this.$store.getters.itemList
    }
  },
  methods: {
    /**
     * 処理名: アイテム選択
     * 処理概要: 指定 URI のノートを選択して onSelect コールバックを呼び出す
     * 実装理由: リスト選択時の挙動を親コンポーネントに委譲するため
     * @param {string} uri - 選択されたノートのキー
     */
    select: function (uri) {
      this.onSelect(uri)
    },
    /**
     * 処理名: アイテム削除要求
     * 処理概要: 指定 URI の削除要求を親コンポーネントへ通知する
     * 実装理由: 削除実行責務を親へ委譲して一覧項目を拡張可能に保つため
     * @param {string} uri - 削除対象ノートのキー
     */
    deleteItem: function (uri) {
      this.onDelete(uri)
    },
    /**
     * 処理名: サイドバーキーダウン処理
     * 処理概要: サイドバーで上下キー押下時に前後のノートへ選択を移動する
     * 実装理由: キーボード操作でノート切り替えを可能にし操作性を向上させるため
     * @param {KeyboardEvent} event - キーボードイベント
     */
    handleSidebarKeydown: function (event) {
      if (!event || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return
      if (this.shouldIgnoreKeyboardTarget(event.target)) return

      const nextIndex = this.getNextSelectionIndex(event.key)
      if (nextIndex < 0 || nextIndex >= this.items.length) return

      event.preventDefault()
      this.select(this.items[nextIndex].uri)
    },
    /**
     * 処理名: キーボード対象除外判定
     * 処理概要: 入力要素上のカーソル操作を邪魔しないよう対象要素を判定する
     * 実装理由: 検索入力中の上下キーをノート切替に奪わないため
     * @param {EventTarget|null} target - イベント発生要素
     * @returns {boolean} 除外対象なら true
     */
    shouldIgnoreKeyboardTarget: function (target) {
      if (!target || !(target instanceof HTMLElement)) return false
      const tagName = target.tagName
      if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') return true
      return target.isContentEditable
    },
    /**
     * 処理名: 次選択インデックス算出
     * 処理概要: 現在のアクティブノートと押下キーから次に選択するインデックスを返す
     * 実装理由: 上下キーでの選択移動ロジックを単純化して再利用可能にするため
     * @param {string} key - 押下キー
     * @returns {number} 次に選択するインデックス
     */
    getNextSelectionIndex: function (key) {
      if (!Array.isArray(this.items) || this.items.length === 0) return -1

      const activeIndex = this.items.findIndex((item) => item && item.isActive)
      if (activeIndex === -1) {
        return key === 'ArrowDown' ? 0 : this.items.length - 1
      }
      if (key === 'ArrowDown') {
        return Math.min(this.items.length - 1, activeIndex + 1)
      }
      return Math.max(0, activeIndex - 1)
    },
    /**
     * 処理名: 検索ワード削除
     * 処理概要: 検索フィルター文字列を空文字にリセットする
     * 実装理由: 検索ボックス右側の削除ボタンから検索条件をワンクリックで解除できるようにするため
     */
    clearSearchFilter: function () {
      if (this.itemList) {
        this.itemList.filter = ''
      }
    },
    /**
     * 処理名: タイトル整形
    * 処理概要: タイトル先頭が日時プレフィックス（yyyy/mm/dd hh24:mm）で続き文字列がある場合にプレフィックスを除去する
     * 実装理由: ノート一覧で重複した日時表示を避けて可読性を上げるため
     * @param {string} title - 元タイトル
     * @returns {string} 表示用タイトル
     */
    displayTitle: function (title) {
      if (typeof title !== 'string') return ''
      const matched = title.match(/^(\d{4}\/\d{2}\/\d{2} \d{2}:\d{2})\s*(.+)$/)
      if (matched && matched[2]) {
        return matched[2]
      }
      return title
    },
    /**
     * 処理名: 最終更新日時フォーマット
    * 処理概要: Unix ms を yyyy/mm/dd hh24:mm 形式の文字列に変換する
     * 実装理由: ノート一覧の2段目に統一フォーマットで更新日時を表示するため
     * @param {number} value - Unix ms の最終更新日時
     * @returns {string} フォーマット済み日時
     */
    formatLastUpdatedTime: function (value) {
      if (typeof value !== 'number' || Number.isNaN(value)) return ''
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return ''

      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const hour = String(date.getHours()).padStart(2, '0')
      const minute = String(date.getMinutes()).padStart(2, '0')
      return `${year}/${month}/${day} ${hour}:${minute}`
    }
  }
}
</script>

<style>
.noteListMenu {
  position: relative;
  overflow: hidden;
  overflow-y: scroll;
  overflow-x: hidden;
  -ms-overflow-style: none;
  /* IE, Edge 対応 */
  scrollbar-width: none;
  /* Firefox 対応 */
  flex: 1 1 auto;
  min-height: 0;
  width: 100%;
  box-sizing: border-box;
}

.noteListMenu::-webkit-scrollbar {
  display: none;
}

.newNote {
  position: sticky;
  top: 0;
  left: auto;
  padding: 18px 16px;
  opacity: .9;
  width: 100%;
  max-width: 100%;
  background: white;
  z-index: 10;
  box-sizing: border-box;
  box-shadow: 0 4px 6px -2px rgba(0, 0, 0, .08);
}

.newNote,
.noteListItem {
  display: flex;
  align-items: stretch;
  cursor: pointer;
  border: 1px solid transparent;
  font-size: 15px;
  min-height: 62px;
  box-sizing: border-box;
  transition: box-shadow .18s ease, border-color .18s ease, transform .18s ease;
}

.newNote,
.noteListItem-search {
  display: block;
  cursor: pointer;
  border-bottom: 1px solid rgba(0, 0, 0, .05);
  font-size: 15px;
  box-sizing: border-box;
}

.newNote:hover,
.noteListItem:hover {
  opacity: 1;
  background-color: #FCFCFC;
}

.noteListItem:hover {
  border-color: rgba(30, 135, 240, .25);
  box-shadow: 0 6px 14px rgba(21, 39, 55, .12);
  transform: translateY(-1px);
}

.noteListItem.active {
  border-left: 3px solid #1e87f0
}

.noteListItem-text {
  flex: 1 1 auto;
  padding: 11px 16px;
  -webkit-transition: .3s;
  transition: .3s;
  overflow: hidden;
  min-height: 40px;
  font-size: 14px;
  opacity: .6
}

.title {
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}

.lastUpdatedTime {
  margin-top: 4px;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
  font-size: 12px;
  line-height: 1.2;
  opacity: .65;
}

.noteListItem.active .noteListItem-text {
  opacity: .9
}

.noteListItem-actions {
  display: flex;
  align-items: center;
  padding: 0 8px;
}

.noteListItem-toolbar {
  list-style: none;
  margin: 0;
  padding: 0;
  display: none;
}

.noteListItem:hover .noteListItem-toolbar,
.noteListItem:focus-within .noteListItem-toolbar {
  display: flex;
}

.noteListItem-actionButton {
  border: none;
  background: transparent;
  cursor: pointer;
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #2c3e50;
  opacity: .65;
}

.noteListItem-actionButton:hover {
  opacity: .95;
}

.noteListItem-actionButton:focus-visible {
  outline: 2px solid #4f9bff;
  outline-offset: 2px;
}

.noteList {
  height: 100%;
  box-sizing: border-box;
  margin-block-start: 0;
  padding-inline-start: 0;
  margin-block-end: 0;
  outline: none;
}

.input-icon {
  margin-right: 6px;
  -webkit-box-flex: 1;
  -ms-flex: auto 0 0px;
  flex: auto 0 0;
  width: 16px;
  height: 16px;
  color: #2c3e50;
}

.input-wrapper {
  position: relative;
  width: 0;
  -webkit-box-flex: 1;
  -ms-flex: auto 1 1;
  flex: auto 1 1;
}

.noteListItem-input {
  border-radius: 17px;
  display: flex;
  align-items: center;
  padding: 8px 6px 8px 1px;
  -webkit-transition: .3s;
  transition: .3s;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
  height: 17px;
  font-size: 14px;
  opacity: .6;
  position: relative;
}

.search-clear-button {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  padding: 2px;
  margin-left: 4px;
  cursor: pointer;
  color: #2c3e50;
  opacity: 0.85;
  border-radius: 50%;
}

.search-clear-button--empty {
  opacity: 0.3;
}

.search-clear-button:hover {
  opacity: 1;
  background-color: rgba(0, 0, 0, 0.06);
}

.input {
  position: relative;
  z-index: 1;
  font-family: inherit;
  font-size: 14px;
  line-height: 14px;
  color: #2c3e50;
  padding: 0;
  width: 100%;
  display: block;
  border: none;
  background: 0 0;
  outline: 0;
}
</style>
