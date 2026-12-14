<template>
  <div class="setting-wrapper">
    <div style="width: 200px">
      <h1 class="h1">
        {{ settingText.title.settings }}
      </h1>
      <div style="width: 200px">
        <TabList
          :items="tabItems"
          :on-select="selectItem"
        />
      </div>
    </div>
    <div style="width: 100%">
      <div v-if="currentId === '1'">
        <h1 class="h1">
          {{ settingText.title.general }}
        </h1>
        <h3 class="h3">
          {{ settingText.section.sort }}
        </h3>
        <FilterSelect
          :key="`sort-${currentLocale}`"
          :items="sortSelectItems"
          :selected="localConfig.general.sort"
          :on-select="(newValue) => {localConfig.general.sort = newValue}"
        />
        <!--
        <h3 class="h3">カバー</h3>
        <Select :items="coverSelectItems" :selected="config.general.cover"></Select>
        -->
        <h3 class="h3">
          {{ settingText.section.language }}
        </h3>
        <FilterSelect
          :items="selectItems"
          :selected="localConfig.general.i18n_locale"
          :on-select="(newValue) => {localConfig.general.i18n_locale = newValue}"
        />

        <h3 class="h3">
          {{ settingText.section.privacyBlur }}
        </h3>
        <div>
          <input
            v-model="localConfig.general.privacyBlur"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.privacyBlur }}</label>
        </div>

        <h3 class="h3">
          {{ settingText.section.showNoteMeta }}
        </h3>
        <div>
          <input
            v-model="localConfig.general.showNoteMeta"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.showNoteMeta }}</label>
        </div>

        <h3 class="h3">
          {{ settingText.section.importData }}
        </h3>
        <button
          class="button"
          @click="importLocalStorage"
        >
          <UniconIcon
            name="tdesign:import"
            fill="white"
          />{{ settingText.label.importData }}
        </button>
        <h3 class="h3">
          {{ settingText.section.exportData }}
        </h3>
        <button
          class="button"
          @click="exportLocalStorage"
        >
          <UniconIcon
            name="tdesign:export"
            fill="white"
          />{{ settingText.label.exportData }}
        </button>
        <FileDownload ref="export" />
      </div>
      <div v-else-if="currentId === '2'">
        <h1 class="h1">
          {{ settingText.title.editor }}
        </h1>
        <h3 class="h3">
          {{ settingText.section.fontSize }}
        </h3>
        <div class="number-option">
          <button
            class="number-option__spin"
            @click="stepEditorNumber('fontSize', -1)"
          >
            -
          </button>
          <input
            v-model.number="localConfig.editor.fontSize"
            class="option option--number"
            type="number"
          >
          <button
            class="number-option__spin"
            @click="stepEditorNumber('fontSize', 1)"
          >
            +
          </button>
        </div>

        <!--
        <h3 class="h3">FontFamily</h3>
        <select class="option">
          <option value="de">更新日</option>
          <option value="en-US">作成日</option>
        </select>
        -->

        <h3 class="h3">
          {{ settingText.section.tabSize }}
        </h3>
        <div class="number-option">
          <button
            class="number-option__spin"
            @click="stepEditorNumber('tabSize', -1)"
          >
            -
          </button>
          <input
            v-model.number="localConfig.editor.tabSize"
            class="option option--number"
            type="number"
          >
          <button
            class="number-option__spin"
            @click="stepEditorNumber('tabSize', 1)"
          >
            +
          </button>
        </div>

        <h3 class="h3">
          {{ settingText.section.unicodeAmbiguous }}
        </h3>
        <div>
          <input
            v-model="localConfig.editor.unicodeHighlight.ambiguousCharacters"
            type="checkbox"
            class="toggle-checkbox"
            @change="localConfig.editor.unicodeHighlight.invisibleCharacters = localConfig.editor.unicodeHighlight.ambiguousCharacters"
          >
          <label class="label">{{ settingText.label.unicodeAmbiguous }}</label>
        </div>

        <h3 class="h3">
          {{ settingText.section.minimap }}
        </h3>
        <div>
          <input
            v-model="localConfig.editor.minimap.enabled"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.minimap }}</label>
        </div>

        <h3 class="h3">
          {{ settingText.section.lineNumbers }}
        </h3>
        <div>
          <input
            v-model="localConfig.editor.lineNumbers"
            type="checkbox"
            class="toggle-checkbox"
            true-value="on"
            false-value="off"
          >
          <label class="label">{{ settingText.label.lineNumbers }}</label>
        </div>

        <h3 class="h3">
          {{ settingText.section.insertSpaces }}
        </h3>
        <div>
          <input
            v-model="localConfig.editor.insertSpaces"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.insertSpaces }}</label>
        </div>

        <h3 class="h3">
          {{ settingText.section.wrapping }}
        </h3>
        <div>
          <input
            v-model="localConfig.editor.wrapping"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.wrapping }}</label>
        </div>
        <div
          v-if="localConfig.editor.wrapping"
          class="number-option"
        >
          <input
            v-model.number="localConfig.editor.wrappingColumn"
            class="option option--number"
            type="number"
            min="0"
            @change="normalizeWrappingColumn"
          >
          <label class="label">{{ settingText.label.wrappingColumn }}</label>
        </div>

        <h3 class="h3">
          {{ settingText.section.autoClosingBrackets }}
        </h3>
        <div>
          <input
            v-model="localConfig.editor.autoClosingBrackets"
            type="checkbox"
            class="toggle-checkbox"
            true-value="always"
            false-value="never"
          >
          <label class="label">{{ settingText.label.autoClosingBrackets }}</label>
        </div>

        <h3 class="h3">
          {{ settingText.section.editorPreviewScrollSync }}
        </h3>
        <div>
          <input
            v-model="localConfig.editor.syncEditorToPreview"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.editorPreviewScrollSync }}</label>
        </div>

        <!--
        <h3 class="h3">Font Color</h3>
        <div>
          <color-picker :colors.sync="colors" scheme="dark"></color-picker>
        </div>
        -->
      </div>
      <div v-else-if="currentId === '3'">
        <h3 class="h3">
          {{ settingText.title.markdownSettings }}
        </h3>
        <div>
          <input
            v-model="localConfig.markdown.basicOption.html"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.markdownHtml }}</label>
        </div>
        <div>
          <input
            v-model="localConfig.markdown.basicOption.breaks"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.markdownBreaks }}</label>
        </div>
        <div>
          <input
            v-model="localConfig.markdown.basicOption.linkify"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.markdownLinkify }}</label>
        </div>
        <div>
          <input
            v-model="localConfig.markdown.basicOption.typography"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.markdownTypography }}</label>
        </div>

        <h3 class="h3">
          {{ settingText.section.extensions }}
        </h3>
        <div>
          <input
            v-model="localConfig.markdown.emoji"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.emoji }}</label>
        </div>
        <div>
          <input
            v-model="localConfig.markdown.ruby"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.ruby }}</label>
        </div>
        <div>
          <input
            v-model="localConfig.markdown.mermaid"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.mermaid }}</label>
        </div>
        <div>
          <input
            v-model="localConfig.markdown.uml"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.plantUml }}</label>
        </div>
        <div>
          <input
            v-model="localConfig.markdown.multimdTable"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.multimdTable }}</label>
        </div>
        <div>
          <input
            v-model="localConfig.markdown.multimdTableOption.multiline"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.multimdTableMultiline }}</label>
        </div>
        <div>
          <input
            v-model="localConfig.markdown.multimdTableOption.rowspan"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.multimdTableRowspan }}</label>
        </div>
        <div>
          <input
            v-model="localConfig.markdown.multimdTableOption.headerless"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.multimdTableHeaderless }}</label>
        </div>

        <h3 class="h3">
          {{ settingText.section.multibyte }}
        </h3>
        <div>
          <input
            v-model="localConfig.markdown.multibyteconvert"
            type="checkbox"
            class="toggle-checkbox"
          >
          <label class="label">{{ settingText.label.enableConvert }}</label>
        </div>
        <div class="multibyte-preset-controls">
          <select
            v-model="localConfig.markdown.multibytePresetSelected"
            class="option multibyte-preset-select"
          >
            <option
              v-for="item in multibytePresetSelectItems"
              :key="item.value"
              :value="item.value"
            >
              {{ item.name }}
            </option>
          </select>
          <button
            class="button-small-secondary multibyte-preset-load"
            @click="loadSelectedMultibytePreset"
          >
            {{ settingText.label.loadPreset }}
          </button>
          <button
            class="button-small-secondary multibyte-preset-save"
            @click="saveCurrentMultibytePreset"
          >
            {{ settingText.label.savePreset }}
          </button>
          <button
            class="button-small multibyte-preset-delete"
            @click="deleteSelectedMultibytePreset"
          >
            {{ settingText.label.deletePreset }}
          </button>
        </div>
        <DraggableList
          v-model="multibyteconvertList"
          tag="ul"
          item-key="id"
          class="list-group"
          handle=".handle"
        >
          <template #item="{element, index}">
            <li class="ListItem">
              <div>
                <UniconIcon
                  class="handle"
                  name="bars"
                  fill="white"
                />
                <input
                  v-model="element.reg"
                  type="text"
                  class="form-control text"
                >
                <input
                  v-model="element.val"
                  type="text"
                  class="form-control text"
                >
                <button
                  class="button-small del"
                  @click="removeMultibyteconvertList(index)"
                >
                  <UniconIcon
                    name="times"
                    fill="white"
                    width="16px"
                  />
                </button>
              </div>
            </li>
          </template>
        </DraggableList>
        <button
          class="button-small-secondary"
          @click="addMultibyteconvertList"
        >
          {{ settingText.label.addRecord }}
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import TabList from '@/components/TabList.vue'
import Select from '@/components/Select.vue'
import Download from '@/components/Download.vue'
import { createExportData, saveAsLegacy } from '@/utils/exportData'
import { getDefaultConfig } from '@/utils/defaultConfig'
// import ColorPicker from 'vue-sketch-color-picker'
import draggable from 'vuedraggable'

export default {
  name: 'SettingPage',
  components: {
    TabList,
    FilterSelect: Select,
    FileDownload: Download,
    DraggableList: draggable
  },
  /**
   * 処理名: コンポーネントデータ初期化
   * 処理概要: 設定ページで管理するローカル設定状態と UI 状態を初期化する
   * 実装理由: ストア設定を直接変更せずローカルコピーで編集するため
   * @returns {object} 初期データオブジェクト
   */
  data() {
    const defaultPresetName = 'プリセット'
    const defaultConfig = getDefaultConfig()
    return {
      dragging: true,
      isSyncingStoreConfig: false,
      currentId: '1',
      localConfig: {
        general: {
          sort: '0',
          i18n_locale: 'ja',
          privacyBlur: false,
          showNoteMeta: true,
          lastExportDataAt: ''
        },
        editor: defaultConfig.editor,
        markdown: defaultConfig.markdown
      },
      defaultMultibytePresetName: defaultPresetName,
      itemStates: [
        { id: 1, uri: '1', isActive: true },
        { id: 2, uri: '2', isActive: false },
        { id: 3, uri: '3', isActive: false }
      ],
      coverSelectItems: [
        { name: '5min', value: '5' },
        { name: '10min', value: '10' },
        { name: '60min', value: '60' },
        { name: 'none', value: '-1' }
      ],
      fintSizeSelectItems: [
        { name: '16', value: '16' },
        { name: '10min', value: '10' },
        { name: '60min', value: '60' },
        { name: 'none', value: '-1' }
      ],
      selectItems: [
        // { name: '🇩🇪Deutsch', value: 'de' },
        { name: '🇺🇸English (US)', value: 'en' },
        // { name: '🇺🇸English (US)', value: 'en-US' },
        // { name: '🇪🇸Español (España)', value: 'es-ES' },
        // { name: '🇫🇷Français (France)', value: 'fr-FR' },
        { name: '🇯🇵日本語', value: 'ja' }
        // { name: '🇰🇷한국어', value: 'ko' },
        // { name: '🇧🇷Português(BR)', value: 'pt-BR' },
        // { name: '🇺🇦Українська', value: 'uk-UA' },
        // { name: '🇨🇳中文 (CN)', value: 'zh-CN' },
        // { name: '🇭🇰中文 (HK)', value: 'zh-HK' },
        // { name: '🇹🇼中文 (TW)', value: 'zh-TW' }
      ],
      colors: {
        hex: '#194d33',
        hsl: {
          h: 150,
          s: 0.5,
          l: 0.2,
          a: 1
        },
        hsv: {
          h: 150,
          s: 0.66,
          v: 0.30,
          a: 1
        },
        rgba: {
          r: 25,
          g: 77,
          b: 51,
          a: 1
        },
        a: 1
      }
    }
  },
  computed: {
    /**
     * 処理名: ストア設定取得
     * 処理概要: ストアから現在のアプリ設定を返す
     * 実装理由: ストア設定の変更を watch で検知してローカル設定に同期するため
     * @returns {object} アプリ設定オブジェクト
     */
    storeConfig() {
      return this.$store.getters.config
    },
    /**
     * 処理名: 現在ロケール取得
     * 処理概要: ローカル設定から現在の表示ロケールを返す
     * 実装理由: 言語切替時の再描画キーや i18n 参照に利用するため
     * @returns {string} 現在ロケール
     */
    currentLocale() {
      return this.localConfig?.general?.i18n_locale || 'ja'
    },
    /**
     * 処理名: 設定画面文言取得
     * 処理概要: SettingPage 用の翻訳文言をまとめて返す
     * 実装理由: テンプレート上の翻訳キー重複を減らして可読性を維持するため
     * @returns {object} SettingPage 用文言オブジェクト
     */
    settingText() {
      return {
        title: {
          settings: this.translateSettingText('title.settings', 'Settings'),
          general: this.translateSettingText('title.general', 'General'),
          editor: this.translateSettingText('title.editor', 'Editor'),
          markdownSettings: this.translateSettingText('title.markdownSettings', 'markdown Settings')
        },
        section: {
          sort: this.translateSettingText('section.sort', 'Sort'),
          language: this.translateSettingText('section.language', 'Language'),
          privacyBlur: this.translateSettingText('section.privacyBlur', 'Privacy Blur'),
          showNoteMeta: this.translateSettingText('section.showNoteMeta', 'Tags & Summary Section'),
          importData: this.translateSettingText('section.importData', 'Import Data'),
          exportData: this.translateSettingText('section.exportData', 'Export Data'),
          fontSize: this.translateSettingText('section.fontSize', 'FontSize'),
          tabSize: this.translateSettingText('section.tabSize', 'Tab Size'),
          unicodeAmbiguous: this.translateSettingText('section.unicodeAmbiguous', 'Unicode Highlight: Ambiguous Characters'),
          minimap: this.translateSettingText('section.minimap', 'Minimap'),
          lineNumbers: this.translateSettingText('section.lineNumbers', 'Line Numbers'),
          insertSpaces: this.translateSettingText('section.insertSpaces', 'Insert Spaces'),
          wrapping: this.translateSettingText('section.wrapping', 'Word Wrapping'),
          autoClosingBrackets: this.translateSettingText('section.autoClosingBrackets', 'Auto Closing Brackets'),
          editorPreviewScrollSync: this.translateSettingText('section.editorPreviewScrollSync', 'Editor to Preview Scroll Sync'),
          extensions: this.translateSettingText('section.extensions', 'Extensions'),
          multibyte: this.translateSettingText('section.multibyte', 'multibyte')
        },
        label: {
          privacyBlur: this.translateSettingText('label.privacyBlur', 'Privacy Blur - Set ON to blur the screen when the window is inactive.'),
          showNoteMeta: this.translateSettingText('label.showNoteMeta', 'Tags & Summary - Set ON to display tags and summary below the title.'),
          importData: this.translateSettingText('label.importData', 'Import Data'),
          exportData: this.translateSettingText('label.exportData', 'Export Data'),
          unicodeAmbiguous: this.translateSettingText('label.unicodeAmbiguous', 'Ambiguous Characters - Set ON to highlight ambiguous Unicode characters.'),
          minimap: this.translateSettingText('label.minimap', 'Minimap - Set ON to show the minimap on the right side of the editor.'),
          lineNumbers: this.translateSettingText('label.lineNumbers', 'Line Numbers - Set ON to display line numbers in the editor gutter.'),
          insertSpaces: this.translateSettingText('label.insertSpaces', 'Insert Spaces - Set ON to insert spaces when pressing Tab.'),
          wrapping: this.translateSettingText('label.wrapping', 'Word Wrapping - Set ON to wrap long lines in the editor.'),
          wrappingColumn: this.translateSettingText('label.wrappingColumn', 'Wrapping Column - 0 wraps at viewport width, values greater than 0 wrap at that column.'),
          autoClosingBrackets: this.translateSettingText('label.autoClosingBrackets', 'Auto Closing Brackets - Set ON to auto-complete brackets and quotes.'),
          editorPreviewScrollSync: this.translateSettingText('label.editorPreviewScrollSync', 'Editor to Preview Scroll Sync - Set ON to sync preview when editor scrolls.'),
          markdownHtml: this.translateSettingText('label.markdownHtml', 'html - Set ON to enable HTML tags in memo.'),
          markdownBreaks: this.translateSettingText('label.markdownBreaks', 'breaks - Set ON to convert \\n in paragraphs into &lt;br&gt;.'),
          markdownLinkify: this.translateSettingText('label.markdownLinkify', 'linkify - Set ON to autoconvert URL-like text to links.'),
          markdownTypography: this.translateSettingText('label.markdownTypography', 'typography - Set ON to enable some language-neutral replacement + quotes beautification (smartquotes).'),
          emoji: this.translateSettingText('label.emoji', 'Emoji - Set ON to enable Emoji syntax'),
          ruby: this.translateSettingText('label.ruby', 'Ruby - Set ON to enable ruby'),
          mermaid: this.translateSettingText('label.mermaid', 'Mermaid - Set ON to enable Mermaid'),
          plantUml: this.translateSettingText('label.plantUml', 'PlantUML - Set ON to enable PlantUML'),
          multimdTable: this.translateSettingText('label.multimdTable', 'Enable multimdTable'),
          multimdTableMultiline: this.translateSettingText('label.multimdTableMultiline', 'Enable multimdTable.multiline'),
          multimdTableRowspan: this.translateSettingText('label.multimdTableRowspan', 'Enable multimdTable.rowspan'),
          multimdTableHeaderless: this.translateSettingText('label.multimdTableHeaderless', 'Enable multimdTable.headerless'),
          enableConvert: this.translateSettingText('label.enableConvert', 'Enable convert'),
          addRecord: this.translateSettingText('label.addRecord', '+ Add Record'),
          loadPreset: this.translateSettingText('label.loadPreset', 'Load'),
          savePreset: this.translateSettingText('label.savePreset', 'Save'),
          deletePreset: this.translateSettingText('label.deletePreset', 'Delete')
        }
      }
    },
    /**
     * 処理名: タブ表示データ生成
     * 処理概要: タブ状態に翻訳済みラベルを付与した配列を返す
     * 実装理由: Locale 切替時にタブ名も追従させるため
     * @returns {Array} タブ表示データ
     */
    tabItems() {
      return this.itemStates.map((item) => {
        if (item.uri === '1') return { ...item, name: this.translateSettingText('tab.general', 'General') }
        if (item.uri === '2') return { ...item, name: this.translateSettingText('tab.editor', 'Editor') }
        return { ...item, name: this.translateSettingText('tab.markdown', 'Markdown') }
      })
    },
    /**
     * 処理名: 並び順選択肢生成
     * 処理概要: Locale に応じた並び順選択肢を返す
     * 実装理由: Sort セクションの選択肢文言を i18n 化するため
     * @returns {Array} 並び順選択肢配列
     */
    sortSelectItems() {
      return [
        { name: this.translateSettingText('sortSelectItems.desc_lastUpdatedTime', 'Desc LastUpdated'), value: '0' },
        { name: this.translateSettingText('sortSelectItems.asc_lastUpdatedTime', 'Asc LastUpdated'), value: '1' },
        { name: this.translateSettingText('sortSelectItems.desc_createdTime', 'Desc Created'), value: '2' },
        { name: this.translateSettingText('sortSelectItems.asc_createdTime', 'Asc Created'), value: '3' }
      ]
    },
    /**
     * 処理名: 多バイトプリセット選択肢生成
     * 処理概要: 現在設定されたプリセット一覧をセレクトボックス向けに整形する
     * 実装理由: 保存済みプリセットを UI から読み込み・削除できるようにするため
     * @returns {Array<{name: string, value: string}>} プリセット選択肢配列
     */
    multibytePresetSelectItems() {
      const list = this.localConfig?.markdown?.multibytePresetList
      if (!Array.isArray(list)) return [{ name: this.defaultMultibytePresetName, value: this.defaultMultibytePresetName }]
      return list
        .filter((preset) => preset && typeof preset.name === 'string')
        .map((preset) => ({
          name: preset.name,
          value: preset.name
        }))
    },
    multibyteconvertList: {
      get: /**
       * 処理名: 多バイト変換リストゲッター
       * 処理概要: localConfig の多バイト変換リストをドラッグ可能な形式に変換する
       * 実装理由: vuedraggable が必要とする id フィールドを付加するため
       * @returns {Array} id・reg・val を持つオブジェクト配列
       */
      function() {
        const list = this.localConfig.markdown.multibyteconvertList || []
        const ret = list.map((value, index) => {
          return { id: index, reg: value[0], val: value[1] }
        })
        return ret
      },
      set: /**
       * 処理名: 多バイト変換リストセッター
       * 処理概要: ドラッグ後のリストを元の [パターン, 置換] 形式に変換して保存する
       * 実装理由: ドラッグによる並び替え後のデータをストア形式に戻すため
       * @param {Array} newValue - ドラッグ後の新しいリスト
       */
      function(newValue) {
        const ret = newValue.map((value) => {
          return [value.reg, value.val]
        })
        this.localConfig.markdown.multibyteconvertList = ret
      }
    }
  },
  watch: {
    storeConfig: {
      handler: /**
       * 処理名: ストア設定変更ウォッチャー
       * 処理概要: ストア設定が変更されたときにローカル設定を同期する
       * 実装理由: 外部からの設定変更をローカル状態に反映するため
       * @param {object} val - 新しい設定値
       */
      function(val) {
        this.syncLocalConfig(val)
      },
      deep: false
    },
    localConfig: {
      handler: /**
       * 処理名: ローカル設定変更ウォッチャー
       * 処理概要: ローカル設定変更時にストアへ設定をディスパッチする（同期中は無視）
       * 実装理由: ユーザーの設定変更をリアルタイムにストアへ反映するため
       * @param {object} val - 新しいローカル設定値
       */
      function(val) {
        if (this.isSyncingStoreConfig) return
        this.$store.dispatch('setConfig', this.cloneConfig(val))
      },
      deep: true
    },
    'localConfig.general.i18n_locale': {
      handler: /**
       * 処理名: ロケール変更ウォッチャー
       * 処理概要: 言語設定変更時に vue-i18n の locale を更新する
       * 実装理由: Settings 画面を開いたままでも文言を即時に反映するため
       * @param {string} locale - 新しいロケール
       */
      function(locale) {
        this.setI18nLocale(locale)
      }
    }
  },
  /**
   * 処理名: 作成時初期化
   * 処理概要: ストア設定をローカル設定へ同期して初期表示状態を整える
   * 実装理由: 初回表示時にフォームとストア設定を一致させるため
   * @returns {void} なし
   */
  created() {
    this.syncLocalConfig(this.storeConfig)
    this.setI18nLocale(this.storeConfig?.general?.i18n_locale)
  },
  methods: {
    /**
     * 処理名: SettingPage 文言翻訳
     * 処理概要: SettingPage 名前空間の翻訳値を取得し未定義時はフォールバックを返す
     * 実装理由: テスト環境や欠落キーでも UI 表示を維持するため
     * @param {string} path - SettingPage 配下のキー
     * @param {string} fallback - 翻訳未解決時のフォールバック文言
     * @returns {string} 翻訳済みまたはフォールバック文言
     */
    translateSettingText(path, fallback) {
      const key = `message.SettingPage.${path}`
      if (typeof this.$t !== 'function') return fallback
      const translated = this.$t(key)
      if (typeof translated !== 'string') return fallback
      return translated === key ? fallback : translated
    },
    /**
     * 処理名: i18n ロケール適用
     * 処理概要: vue-i18n グローバル locale に指定値を反映する
     * 実装理由: 言語選択変更時に再読み込みなしで文言を切り替えるため
     * @param {string} locale - 適用するロケール
     */
    setI18nLocale(locale) {
      const target = locale === 'en' ? 'en' : 'ja'
      if (!this.$i18n || !this.$i18n.locale) return
      const current = this.$i18n.locale
      if (current && typeof current === 'object' && 'value' in current) {
        current.value = target
        return
      }
      this.$i18n.locale = target
    },
    /**
     * 処理名: 次フレーム待機
     * 処理概要: setTimeout(0) を Promise でラップして 1 フレーム待機する
     * 実装理由: 重い処理中に UI スレッドをブロックしないよう yield するため
     * @returns {Promise<void>} 次フレームで resolve する Promise
     */
    nextFrame() {
      return new Promise(/**
       * 処理名: フレーム待機エグゼキュータ
       * 処理概要: setTimeout で次のイベントループに resolve を遅延する
       * 実装理由: Promise ベースの非同期処理として実装するため
       * @param {Function} resolve - Promise リゾルバ
       */
      (resolve) => {
        setTimeout(resolve, 0)
      })
    },
    /**
     * 処理名: 安全な JSON パース
     * 処理概要: JSON 文字列を安全にパースし失敗時はフォールバック値を返す
     * 実装理由: 不正な JSON による例外を防いでフォールバック値で継続するため
     * @param {*} raw - パース対象の値
     * @param {*} fallback - パース失敗時の代替値
     * @returns {*} パース結果またはフォールバック値
     */
    parseJsonSafe(raw, fallback) {
      if (typeof raw !== 'string') return fallback
      try {
        const parsed = JSON.parse(raw)
        return parsed == null ? fallback : parsed
      } catch {
        return fallback
      }
    },
    /**
     * 処理名: ノートキーリストマージ
     * 処理概要: 複数のノートキーリストを重複排除して統合する
     * 実装理由: インポート時に既存・インポート済みのキーを一つのリストにまとめるため
     * @param {...Array} lists - マージ対象のノートキー配列
     * @returns {Array} 重複排除された統合ノートキー配列
     */
    mergeNoteKeyList(...lists) {
      const set = new Set()
      lists.forEach((list) => {
        if (!Array.isArray(list)) return
        list.forEach((key) => {
          if (typeof key !== 'string') return
          if (!key.startsWith('note_')) return
          set.add(key)
        })
      })
      return Array.from(set)
    },
    /**
     * 処理名: プロジェクトコンテナ判定
     * 処理概要: 文字列が files・projectName を含むプロジェクトコンテナ形式か判定する
     * 実装理由: インポート時にデータ形式を識別して適切な処理に分岐するため
     * @param {*} raw - 検査対象の値
     * @returns {boolean} プロジェクトコンテナ形式なら true
     */
    isLikelyProjectContainer(raw) {
      if (typeof raw !== 'string') return false
      return raw.indexOf('"files"') !== -1 && raw.indexOf('"projectName"') !== -1
    },
    /**
     * 処理名: 設定ディープコピー
     * 処理概要: 設定オブジェクトを JSON シリアライズ経由でディープコピーする
     * 実装理由: ストア設定への直接参照を避けてローカル編集するため
     * @param {object} config - コピー元の設定オブジェクト
     * @returns {object} ディープコピーされた設定オブジェクト
     */
    cloneConfig(config) {
      return JSON.parse(JSON.stringify(config || {}))
    },
    /**
     * 処理名: ローカル設定同期
     * 処理概要: ストア設定をローカル設定にコピーし同期中フラグを管理する
     * 実装理由: ストア変更時に watch ループを起こさずローカル設定を更新するため
     * @param {object} config - 同期元のストア設定
     */
    syncLocalConfig(config) {
      this.isSyncingStoreConfig = true
      this.localConfig = this.cloneConfig(config)
      this.ensureMultibytePresetState()
      Promise.resolve().then(() => {
        this.isSyncingStoreConfig = false
      })
    },
    /**
     * 処理名: ルール配列ディープコピー
     * 処理概要: [正規表現, 置換] 配列の2次元配列を文字列化して安全にコピーする
     * 実装理由: プリセット読み込み・保存時に参照共有による副作用を防ぐため
     * @param {Array} rules - コピー元ルール配列
     * @returns {Array} コピー済みルール配列
     */
    cloneMultibyteRules(rules) {
      if (!Array.isArray(rules)) return []
      return rules
        .filter((rule) => Array.isArray(rule) && rule.length >= 2)
        .map((rule) => [String(rule[0]), String(rule[1])])
    },
    /**
     * 処理名: プリセット名正規化
     * 処理概要: 入力名を trim し、空文字なら空文字を返す
     * 実装理由: 保存名のバリデーションと重複判定を一貫化するため
     * @param {unknown} name - 入力されたプリセット名
     * @returns {string} 正規化済みプリセット名
     */
    normalizePresetName(name) {
      return typeof name === 'string' ? name.trim() : ''
    },
    /**
     * 処理名: 多バイトプリセット状態補完
     * 処理概要: markdown 設定にプリセット関連キーが不足している場合に補完する
     * 実装理由: 旧設定を読み込んでもプリセット操作を安全に行えるようにするため
     */
    ensureMultibytePresetState() {
      if (!this.localConfig || !this.localConfig.markdown) return
      const markdown = this.localConfig.markdown
      const defaultName = this.defaultMultibytePresetName
      const currentRules = this.cloneMultibyteRules(markdown.multibyteconvertList)
      const sourceList = Array.isArray(markdown.multibytePresetList) ? markdown.multibytePresetList : []
      const normalized = sourceList
        .filter((preset) => preset && typeof preset.name === 'string')
        .map((preset) => ({
          name: this.normalizePresetName(preset.name),
          rules: this.cloneMultibyteRules(preset.rules)
        }))
        .filter((preset) => preset.name.length > 0)

      const hasDefault = normalized.some((preset) => preset.name === defaultName)
      if (!hasDefault) {
        normalized.unshift({ name: defaultName, rules: currentRules })
      }
      markdown.multibytePresetList = normalized

      const selected = this.normalizePresetName(markdown.multibytePresetSelected)
      markdown.multibytePresetSelected = normalized.some((preset) => preset.name === selected)
        ? selected
        : defaultName
    },
    /**
     * 処理名: プリセット読み込み
     * 処理概要: 選択中プリセットのルール一覧を現在の変換ルールへ洗い替えする
     * 実装理由: 用途ごとに保存済みルールへ即座に切り替えられるようにするため
     */
    loadSelectedMultibytePreset() {
      this.ensureMultibytePresetState()
      const markdown = this.localConfig.markdown
      const selected = this.normalizePresetName(markdown.multibytePresetSelected)
      const preset = markdown.multibytePresetList.find((item) => item.name === selected)
      if (!preset) return

      const message = this.translateSettingText('dialog.loadPresetConfirm', 'Load selected preset and replace current rules?')
      if (typeof window.confirm === 'function' && !window.confirm(message)) {
        return
      }

      markdown.multibyteconvertList = this.cloneMultibyteRules(preset.rules)
    },
    /**
     * 処理名: プリセット保存
     * 処理概要: 現在の変換ルール一覧を名前付きプリセットとして保存する
     * 実装理由: ルール編集結果を再利用できるようにするため
     */
    saveCurrentMultibytePreset() {
      this.ensureMultibytePresetState()
      const markdown = this.localConfig.markdown
      const defaultValue = this.normalizePresetName(markdown.multibytePresetSelected) || this.defaultMultibytePresetName
      const promptMessage = this.translateSettingText('dialog.savePresetPrompt', 'Enter preset name')
      const rawName = typeof window.prompt === 'function' ? window.prompt(promptMessage, defaultValue) : null
      if (rawName == null) return

      const presetName = this.normalizePresetName(rawName)
      if (!presetName) return

      const nextRules = this.cloneMultibyteRules(markdown.multibyteconvertList)
      const existingIndex = markdown.multibytePresetList.findIndex((preset) => preset.name === presetName)
      if (existingIndex >= 0) {
        const overwriteMessage = this.translateSettingText('dialog.overwritePresetConfirm', 'Preset already exists. Overwrite it?')
        if (typeof window.confirm === 'function' && !window.confirm(overwriteMessage)) {
          return
        }
        markdown.multibytePresetList.splice(existingIndex, 1, { name: presetName, rules: nextRules })
      } else {
        markdown.multibytePresetList.push({ name: presetName, rules: nextRules })
      }
      markdown.multibytePresetSelected = presetName
    },
    /**
     * 処理名: プリセット削除
     * 処理概要: 選択中プリセットを削除し、選択状態を既定プリセットへ戻す
     * 実装理由: 不要なプリセットを管理画面から整理できるようにするため
     */
    deleteSelectedMultibytePreset() {
      this.ensureMultibytePresetState()
      const markdown = this.localConfig.markdown
      const selected = this.normalizePresetName(markdown.multibytePresetSelected)
      if (selected.length === 0 || selected === this.defaultMultibytePresetName) return

      const index = markdown.multibytePresetList.findIndex((preset) => preset.name === selected)
      if (index < 0) return

      const message = this.translateSettingText('dialog.deletePresetConfirm', 'Delete selected preset?')
      if (typeof window.confirm === 'function' && !window.confirm(message)) {
        return
      }

      markdown.multibytePresetList.splice(index, 1)
      markdown.multibytePresetSelected = this.defaultMultibytePresetName
    },
    /**
     * 処理名: 多バイト変換ルール削除
     * 処理概要: 指定インデックスの変換ルールをリストから削除する
     * 実装理由: ユーザーが不要な変換ルールを削除できるようにするため
     * @param {number} idx - 削除対象のインデックス
     */
    removeMultibyteconvertList(idx) {
      this.localConfig.markdown.multibyteconvertList.splice(idx, 1)
    },
    /**
     * 処理名: 多バイト変換ルール追加
     * 処理概要: 空のパターン・置換ペアを変換ルールリストに追加する
     * 実装理由: ユーザーが新しい変換ルールを追加できるようにするため
     */
    addMultibyteconvertList() {
      this.localConfig.markdown.multibyteconvertList.push(['', ''])
    },
    /**
     * 処理名: タブアイテム選択
     * 処理概要: 選択されたタブの URI を currentId に設定して表示を切り替える
     * 実装理由: 設定タブ間の切り替えを管理するため
     * @param {string} uri - 選択されたタブの URI
     */
    selectItem(uri) {
      this.currentId = String(uri)
      this.itemStates = this.itemStates.map((item) => ({
        ...item,
        isActive: item.uri === this.currentId
      }))
    },
    /**
     * 処理名: エディター数値設定ステップ変更
     * 処理概要: fontSize / tabSize を指定ステップで増減し最小値 1 を維持する
     * 実装理由: ブラウザ依存のネイティブスピンを使わず配色を統一した増減操作を提供するため
     * @param {string} key - 変更対象キー（fontSize または tabSize）
     * @param {number} step - 増減値（-1 または 1）
     */
    stepEditorNumber(key, step) {
      if (key !== 'fontSize' && key !== 'tabSize') return
      const current = Number(this.localConfig.editor[key])
      const safeCurrent = Number.isFinite(current) ? current : 1
      const next = Math.max(1, safeCurrent + step)
      this.localConfig.editor[key] = next
    },
    /**
     * 処理名: 折り返し桁数正規化
     * 処理概要: wrappingColumn の入力値を 0 以上の整数に補正する
     * 実装理由: 不正入力時も Monaco 設定へ安全な値を渡すため
     */
    normalizeWrappingColumn() {
      const value = Number(this.localConfig.editor.wrappingColumn)
      if (!Number.isFinite(value)) {
        this.localConfig.editor.wrappingColumn = 0
        return
      }
      this.localConfig.editor.wrappingColumn = Math.max(0, Math.floor(value))
    },
    /**
     * 処理名: データエクスポート
     * 処理概要: localStorage の全データを整形済み JSON としてファイルダウンロードする
     * 実装理由: ユーザーが読みやすい形式でメモデータをバックアップできるようにするため
     */
    async exportLocalStorage() {
      const records = await this.$store.dispatch('getExportRecords')
      const { formattedJson, fileName, executedAt } = createExportData(records, new Date())
      this.localConfig.general.lastExportDataAt = executedAt
      saveAsLegacy(formattedJson, fileName, 'application/json')
    },
    /**
     * 処理名: ファイル読み込み
     * 処理概要: FileReader で選択ファイルをテキストとして読み込む Promise を返す
     * 実装理由: FileReader の非同期 API を Promise ベースでラップするため
     * @param {File} selectedFile - 読み込むファイルオブジェクト
     * @returns {Promise<string>} ファイル内容の文字列
     */
    readFile(selectedFile) {
      return new Promise(/**
       * 処理名: FileReader Promise エグゼキュータ
       * 処理概要: FileReader のイベントを監視して読み込み結果を resolve/reject する
       * 実装理由: コールバック API を Promise チェーンに変換するため
       * @param {Function} resolve - 読み込み成功時のリゾルバ
       * @param {Function} reject - 読み込み失敗時のリジェクタ
       */
      (resolve, reject) => {
        const reader = new FileReader()
        reader.onload = /**
         * 処理名: 読み込み完了ハンドラ
         * 処理概要: 読み込み完了時にファイル内容で Promise を resolve する
         * 実装理由: FileReader の onload イベントを Promise に接続するため
         * @param {ProgressEvent} event - ファイル読み込みイベント
         * @returns {void} なし
         */
        (event) => { resolve(event.target.result) }
        reader.onerror = /**
         * 処理名: 読み込みエラーハンドラ
         * 処理概要: 読み込みエラー時に Promise を reject する
         * 実装理由: FileReader のエラーを Promise チェーンで処理するため
         * @returns {void} なし
         */
        () => reject(reader.error || new Error('Failed to read file'))
        reader.readAsText(selectedFile)
      })
    },
    /**
     * 処理名: ノートエントリインポート
     * 処理概要: ノートデータを可能な限り生値のまま保存し必要時のみ正規化保存する
     * 実装理由: インポート直後の再エクスポートで JSON 文字列のキー順を維持するため
     * @param {string} key - ノートのストレージキー
     * @param {object} importData - インポートデータオブジェクト
     */
    async importNoteEntry(key, importData) {
      const raw = importData[key]
      const parsed = raw && typeof raw === 'object' ? raw : this.parseJsonSafe(raw, null)
      if (parsed && typeof parsed === 'object') {
        parsed.projectName = key
        await this.$store.dispatch('importProject', parsed)
      }
    },
    /**
     * 処理名: インポートキー処理
     * 処理概要: インポートデータの 1 エントリを種別に応じて処理する
     * 実装理由: ループ本体を抽出して importLocalStorage の認知複雑度を下げるため
     * @param {string} key - 処理対象のキー
     * @param {object} importData - インポートデータオブジェクト
     * @param {Array} importedNoteKeys - インポート済みノートキーを収集する配列
     * @returns {void} なし
     */
    async processImportKey(key, importData, importedNoteKeys) {
      if (key === 'config') {
        const config = importData[key] && typeof importData[key] === 'object'
          ? importData[key]
          : this.parseJsonSafe(importData[key], {})
        await this.$store.dispatch('setConfig', config)
      } else if (key.indexOf('note_') !== -1) {
        await this.importNoteEntry(key, importData)
        importedNoteKeys.push(key)
      }
    },
    /**
     * 処理名: データインポート
     * 処理概要: ファイル選択ダイアログからデータをインポートしてストアを更新する
     * 実装理由: ユーザーがバックアップデータを復元できるようにするため
     * @returns {Promise<void>} インポート完了後に resolve する Promise
     */
    async importLocalStorage() {
      const cmp = this
      try {
        await cmp.$store.dispatch('setImporting', true)
        const fileDownload = this.$refs.export
        if (!fileDownload || typeof fileDownload.getFileLegacy !== 'function') return
        const selectedFile = await fileDownload.getFileLegacy()
        const result = await this.readFile(selectedFile)

        const importData = cmp.parseJsonSafe(result, {})
        const existingNoteKeyList = cmp.$store.state.noteKeyList || []
        const importedNoteKeyList = Array.isArray(importData.noteKeyList)
          ? importData.noteKeyList
          : cmp.parseJsonSafe(importData.noteKeyList, [])
        const importedNoteKeys = []
        const allKeys = Object.keys(importData)

        for (let i = 0; i < allKeys.length; i++) {
          await cmp.processImportKey(allKeys[i], importData, importedNoteKeys)
          if (i < allKeys.length - 1) {
            await cmp.nextFrame()
          }
        }

        const mergedNoteKeyList = cmp.mergeNoteKeyList(existingNoteKeyList, importedNoteKeyList, importedNoteKeys)
        await cmp.$store.dispatch('replaceNoteKeyList', mergedNoteKeyList)
        await cmp.$store.dispatch('loadNoteKeyList')
      } catch (e) {
        console.warn('Import canceled or failed:', e)
      } finally {
        await cmp.nextFrame()
        await cmp.$store.dispatch('setImporting', false)
      }
    }
  }
}
</script>

<style>
.setting-wrapper {
  display: -webkit-box;
  display: -ms-flexbox;
  display: flex;
  width: 100%;
  box-sizing: border-box;
  color: #ffffff;
}

.setting-wrapper > div:first-child {
  -webkit-box-flex: 0;
  -ms-flex: 0 0 200px;
  flex: 0 0 200px;
}

.setting-wrapper > div:nth-child(2) {
  -webkit-box-flex: 1;
  -ms-flex: 1 1 auto;
  flex: 1 1 auto;
  min-width: 0;
}

.h1 {
    margin: 0px;
    padding: 10px 0px;
    font-size: 24px;
}
.h3 {
    font-size: 18px;
}
.checkbox {
    margin-top: 0px;
    margin-right: 0.3125rem;
    margin-left: 0px;
}
.label {
    display: inline-block;
    margin-left: 5px;
    margin-bottom: 0px;
    font-size: 16px;
}
.button,
.button-small,
.button-small-secondary {
    color: rgb(255, 255, 255);
    cursor: pointer;
    vertical-align: middle;
    -webkit-box-align: center;
    align-items: center;
    border-width: initial;
    border-style: none;
    border-color: initial;
    border-image: initial;
    border-radius: 2px;
}
.button,
.button-small {
    background-color: rgb(117, 199, 145);
}
.button:hover,
.button-small:hover {
    background-color: rgb(3, 197, 136);
}
.button {
    font-size: 16px;
    height: 40px;
    padding: 0px 16px;
}
.button-small,
.button-small-secondary {
    font-size: 11px;
    height: 20px;
    padding: 0px 8px;
}
.button-small-secondary {
    background-color: rgb(128, 128, 128);
}
.button-small-secondary:hover {
    background-color: rgb(71, 71, 71);
}
.multibyte-preset-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 8px 0;
}

.multibyte-preset-controls .multibyte-preset-select,
.multibyte-preset-controls .multibyte-preset-load,
.multibyte-preset-controls .multibyte-preset-save,
.multibyte-preset-controls .multibyte-preset-delete {
  width: 200px;
  height: 40px;
  font-size: 16px;
}

.multibyte-preset-controls .multibyte-preset-load,
.multibyte-preset-controls .multibyte-preset-save,
.multibyte-preset-controls .multibyte-preset-delete {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 16px;
}

.number-option {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.option--number {
  width: 120px;
  text-align: center;
  appearance: textfield;
  -moz-appearance: textfield;
}

.option--number::-webkit-inner-spin-button,
.option--number::-webkit-outer-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.number-option__spin {
  width: 40px;
  height: 40px;
  border: none;
  border-radius: 2px;
  background-color: rgba(255, 255, 255, 0.12);
  color: rgb(255, 255, 255);
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
}

.number-option__spin:hover {
  background-color: rgba(255, 255, 255, 0.2);
}
.ListItem {
    display: block;
    border-bottom: 1px solid rgba(0,0,0,.05);
    font-size: 15px;
    height: 34px;
    box-sizing: border-box;
}
.handle {
  cursor: pointer;
}
.toggle-checkbox {
  appearance: none;
  -webkit-appearance: none;
  position: relative;
  display: inline-block;
  width: 56px;
  height: 28px;
  border-radius: 14px;
  background-color: rgba(255, 255, 255, 0.2);
  cursor: pointer;
  vertical-align: middle;
  transition: background-color 0.2s ease;
  flex-shrink: 0;
  outline: none;
}
.toggle-checkbox::before {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background-color: #ffffff;
  transition: transform 0.2s ease;
}
.toggle-checkbox:checked {
  background-color: rgb(117, 199, 145);
}
.toggle-checkbox:checked::before {
  transform: translateX(28px);
}
.del {
  margin-left: 5px;
  padding: 1px 1px;
}
.text {
  display: inline-block;
  margin-left: 5px;
  font-size: 16px;
  height: 30px;
  border-width: initial;
  border-style: none;
  border-color: initial;
  -o-border-image: initial;
  border-image: initial;
  -webkit-box-flex: 1;
  -ms-flex: 1 1 0%;
  flex: 1 1 0%;
  outline: none;
  box-sizing: border-box;
  -moz-box-sizing: border-box; /* Firefox */
  -webkit-box-sizing: border-box; /* Chrome, Safari */
  border-radius: 2px;
}
</style>
