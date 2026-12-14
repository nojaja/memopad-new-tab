import { shallowMount } from '@vue/test-utils'
import { createStore } from 'vuex'
import Contents from '@/components/Contents.vue'
import i18n from '@/lang'
import { nextTick } from 'vue'

describe('Contents.vue', () => {
  let store
  let scrollToTopMock
  let configState
  let dispatchMock

  function getViewModeButtons(wrapper) {
    return wrapper.findAll('.view-mode-button')
  }

  let tagsState
  let allTagsState
  let summaryState
  let sourceState
  const originalLanguageModel = globalThis.LanguageModel
  const originalSummarizer = globalThis.Summarizer
  const originalAi = globalThis.ai

  beforeEach(() => {
    scrollToTopMock = jest.fn()
    tagsState = []
    allTagsState = ['work', 'design']
    summaryState = undefined
    sourceState = '# テスト'
    delete globalThis.LanguageModel
    delete globalThis.Summarizer
    delete globalThis.ai
    configState = {
      general: {},
      editor: { automaticLayout: true, fontSize: 14, theme: 'vs', tabSize: 4 },
      markdown: {}
    }

    store = createStore({
      state: {
        currentFile: {
          filename: 'index.md',
          projectName: 'note-a'
        }
      },
      getters: {
        currentFile: (state) => ({ filename: state.currentFile.filename, projectName: state.currentFile.projectName, file: {} }),
        source: () => sourceState,
        config: () => configState,
        currentNoteTags: () => tagsState,
        allNoteTags: () => allTagsState,
        currentNoteSummary: () => summaryState
      }
    })

    dispatchMock = jest.fn()
    store.dispatch = dispatchMock
  })

  afterEach(() => {
    jest.useRealTimers()
    globalThis.LanguageModel = originalLanguageModel
    globalThis.Summarizer = originalSummarizer
    globalThis.ai = originalAi
  })

  function mountContents() {
    return shallowMount(Contents, {
      global: {
        plugins: [store],
        components: {
          SplitpanesWrapper: {
            template: '<div></div>',
            methods: {
              scrollToTop: scrollToTopMock
            }
          }
        },
        stubs: {
          SplitpanesWrapper: false,
          AppFooter: false,
          AiProcessingOverlay: false,
          UniconIcon: true
        }
      }
    })
  }

  test('note を切り替えたときに scrollToTop が呼ばれる', async () => {
    const wrapper = mountContents()

    store.state.currentFile = { filename: 'index.md', projectName: 'note-b' }

    await nextTick()

    expect(scrollToTopMock).toHaveBeenCalled()
  })

  test('同じ note 内でファイルを切り替えても scrollToTop は呼ばれない', async () => {
    const wrapper = mountContents()

    store.state.currentFile = { filename: 'subpage.md', projectName: 'note-a' }

    await nextTick()

    expect(scrollToTopMock).not.toHaveBeenCalled()
  })

  test('初期状態で both(F9) モードボタンのみ active になる', () => {
    const wrapper = mountContents()
    const [editorButton, bothButton, previewButton] = getViewModeButtons(wrapper)

    expect(editorButton.classes()).not.toContain('view-mode-button--active')
    expect(bothButton.classes()).toContain('view-mode-button--active')
    expect(previewButton.classes()).not.toContain('view-mode-button--active')
  })

  test('config.general.viewMode が editor の場合は editor モードで初期表示される', async () => {
    configState.general.viewMode = 'editor'

    const wrapper = mountContents()
    await nextTick()
    const [editorButton, bothButton, previewButton] = getViewModeButtons(wrapper)

    expect(editorButton.classes()).toContain('view-mode-button--active')
    expect(bothButton.classes()).not.toContain('view-mode-button--active')
    expect(previewButton.classes()).not.toContain('view-mode-button--active')
  })

  test('F9 相当のクリックで both モードボタンのみ active になる', async () => {
    configState.general.viewMode = 'editor'
    const wrapper = mountContents()
    const [, bothButton] = getViewModeButtons(wrapper)

    await bothButton.trigger('click')
    await nextTick()

    const [editorButtonAfter, bothButtonAfter, previewButtonAfter] = getViewModeButtons(wrapper)
    expect(editorButtonAfter.classes()).not.toContain('view-mode-button--active')
    expect(bothButtonAfter.classes()).toContain('view-mode-button--active')
    expect(previewButtonAfter.classes()).not.toContain('view-mode-button--active')
    expect(dispatchMock).toHaveBeenCalledWith('setConfig', expect.objectContaining({
      general: expect.objectContaining({ viewMode: 'both' })
    }))
  })

  test('F10 相当のクリックで preview モードボタンのみ active になる', async () => {
    const wrapper = mountContents()
    const [, , previewButton] = getViewModeButtons(wrapper)

    await previewButton.trigger('click')
    await nextTick()

    const [editorButtonAfter, bothButtonAfter, previewButtonAfter] = getViewModeButtons(wrapper)
    expect(editorButtonAfter.classes()).not.toContain('view-mode-button--active')
    expect(bothButtonAfter.classes()).not.toContain('view-mode-button--active')
    expect(previewButtonAfter.classes()).toContain('view-mode-button--active')
    expect(dispatchMock).toHaveBeenCalledWith('setConfig', expect.objectContaining({
      general: expect.objectContaining({ viewMode: 'preview' })
    }))
  })

  test('contents footer に delete note ボタンが存在しない', () => {
    const wrapper = mountContents()
    expect(wrapper.find('button[aria-label="delete note"]').exists()).toBe(false)
  })

  test('タイトル入力時に store.dispatch("updateTitle", value) が呼ばれる', async () => {
    const wrapper = mountContents()
    const input = wrapper.find('.titleSection input')

    await input.setValue('新しいタイトル')

    expect(dispatchMock).toHaveBeenCalledWith('updateTitle', '新しいタイトル')
  })

  test('titleSection と contents-main の間にタグと要約の欄が表示される', () => {
    tagsState = ['work', 'todo']
    const wrapper = mountContents()

    const children = wrapper.find('.contents-wrapper').element.children
    expect(children[0].classList.contains('titleSection')).toBe(true)
    expect(children[1].classList.contains('noteMetaSection')).toBe(true)
    expect(children[2].classList.contains('contents-main')).toBe(true)

    const chips = wrapper.findAll('.tag-chip')
    expect(chips).toHaveLength(2)
    expect(chips[0].text()).toContain('work')
    expect(chips[1].text()).toContain('todo')
  })

  test('タグ入力と削除ボタンで store.dispatch("updateTags", ...) が呼ばれる', async () => {
    tagsState = ['work']
    const wrapper = mountContents()

    const tagInput = wrapper.find('.tag-input')
    await tagInput.setValue('memo, urgent')
    await tagInput.trigger('keydown', { key: 'Enter', isComposing: false })

    expect(dispatchMock).toHaveBeenCalledWith('updateTags', ['work', 'memo', 'urgent'])

    const removeBtn = wrapper.find('.tag-chip-remove')
    await removeBtn.trigger('click')
    expect(dispatchMock).toHaveBeenCalledWith('updateTags', [])
  })

  test('IME変換中の Enter ではタグを追加しない', async () => {
    const wrapper = mountContents()
    const tagInput = wrapper.find('.tag-input')

    await tagInput.setValue('日本語')
    await tagInput.trigger('keydown', { key: 'Enter', isComposing: true })

    expect(dispatchMock).not.toHaveBeenCalledWith('updateTags', expect.anything())
  })

  test('要約欄を開閉でき、未設定時は # と ## の行が抽出表示される', async () => {
    sourceState = '# 見出し1\n本文\n## 見出し2\n### 見出し3'
    summaryState = undefined
    const wrapper = mountContents()

    expect(wrapper.find('.summary-textarea').exists()).toBe(false)

    await wrapper.find('.summary-toggle').trigger('click')
    const textarea = wrapper.find('.summary-textarea')
    expect(textarea.exists()).toBe(true)
    expect(textarea.attributes('rows')).toBe('3')
    expect(textarea.element.value).toBe('# 見出し1\n## 見出し2')
    expect(dispatchMock).not.toHaveBeenCalledWith('updateSummary', expect.anything())

    await textarea.setValue('手動入力した要約')
    expect(dispatchMock).toHaveBeenCalledWith('updateSummary', '手動入力した要約')
  })

  test('永続化要約が設定済みの場合は自動抽出ではなく保存値を表示する', async () => {
    sourceState = '# 見出し1\n## 見出し2'
    summaryState = '保存済みの要約'
    const wrapper = mountContents()

    await wrapper.find('.summary-toggle').trigger('click')
    expect(wrapper.find('.summary-textarea').element.value).toBe('保存済みの要約')
  })

  test('ローカルLLMが利用できない環境では要約・タグ生成ボタンを表示しない', async () => {
    const wrapper = mountContents()
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()

    expect(wrapper.find('.meta-ai-button--summary').exists()).toBe(false)
    expect(wrapper.find('.meta-ai-button--tags').exists()).toBe(false)
  })

  test('ローカルLLM利用可能時はボタンが表示され、押下時にフッターへ準備表示を出しつつ要約とタグを更新する', async () => {
    tagsState = ['work']
    let resolvePrompt
    const promptMock = jest.fn()
      .mockImplementationOnce(() => new Promise((resolve) => {
        resolvePrompt = resolve
      }))
      .mockResolvedValueOnce('[]')
    globalThis.LanguageModel = {
      availability: jest.fn().mockResolvedValue('available'),
      create: jest.fn().mockResolvedValue({
        prompt: promptMock,
        destroy: jest.fn()
      })
    }

    const wrapper = mountContents()
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()

    const summaryBtn = wrapper.find('.meta-ai-button--summary')
    const tagsBtn = wrapper.find('.meta-ai-button--tags')
    expect(summaryBtn.exists()).toBe(true)
    expect(tagsBtn.exists()).toBe(true)

    await summaryBtn.trigger('click')
    await nextTick()
    expect(wrapper.find('.ai-status-indicator').exists()).toBe(true)

    resolvePrompt('1行目要約\n2行目要約\n3行目要約')
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()

    expect(dispatchMock).toHaveBeenCalledWith('updateSummary', '1行目要約\n2行目要約\n3行目要約')
    expect(wrapper.find('.summary-textarea').exists()).toBe(true)
    expect(wrapper.find('.ai-status-indicator').exists()).toBe(false)

    globalThis.LanguageModel.create.mockResolvedValue({
      prompt: jest.fn().mockResolvedValue('["design"]'),
      destroy: jest.fn()
    })
    await tagsBtn.trigger('click')
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()

    expect(dispatchMock).toHaveBeenCalledWith('updateTags', ['work', 'design'])
  })

  test('要約生成押下時は summarySection にブラーカバーが付き、メッセージが順繰り表示される', async () => {
    const prevLocale = i18n.global.locale.value !== undefined ? i18n.global.locale.value : i18n.global.locale
    if (typeof i18n.global.locale === 'string') {
      i18n.global.locale = 'ja'
    } else {
      i18n.global.locale.value = 'ja'
    }
    jest.useFakeTimers()
    let resolvePrompt
    const promptMock = jest.fn()
      .mockImplementationOnce(() => new Promise((resolve) => {
        resolvePrompt = resolve
      }))
      .mockResolvedValueOnce('[]')
    globalThis.LanguageModel = {
      availability: jest.fn().mockResolvedValue('available'),
      create: jest.fn().mockResolvedValue({
        prompt: promptMock,
        destroy: jest.fn()
      })
    }

    const wrapper = mountContents()
    await Promise.resolve()
    await Promise.resolve()
    await nextTick()

    await wrapper.find('.meta-ai-button--summary').trigger('click')
    await nextTick()

    expect(wrapper.find('.summary-header').classes()).not.toContain('summary-header--ai-active')
    expect(wrapper.find('.summarySection .ai-processing-overlay').exists()).toBe(true)
    expect(wrapper.find('.tagSection .ai-processing-overlay').exists()).toBe(false)
    expect(wrapper.find('.contents-main .ai-processing-overlay').exists()).toBe(false)
    expect(wrapper.find('.ai-processing-message').text()).toBe('ローカルで生成してます')

    jest.advanceTimersByTime(2500)
    await nextTick()
    expect(wrapper.find('.ai-processing-message').text()).toBe('3行に要約します')

    jest.advanceTimersByTime(2500)
    await nextTick()
    expect(wrapper.find('.ai-processing-message').text()).toBe('外部にデータは送りません')

    jest.advanceTimersByTime(2500)
    await nextTick()
    expect(wrapper.find('.ai-processing-message').text()).toBe('この処理は時間が掛かります')

    jest.advanceTimersByTime(2500)
    await nextTick()
    expect(wrapper.find('.ai-processing-message').text()).toBe('ローカルで生成してます')

    jest.useRealTimers()
    resolvePrompt('要約完了')
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()

    expect(wrapper.find('.summary-header').classes()).not.toContain('summary-header--ai-active')
    expect(wrapper.find('.ai-processing-overlay').exists()).toBe(false)
    if (typeof i18n.global.locale === 'string') {
      i18n.global.locale = prevLocale
    } else {
      i18n.global.locale.value = prevLocale
    }
    jest.useRealTimers()
  })

  test('タグ選定押下時は候補タグが空でも実行され、ブラーカバーにタグ選定メッセージが順繰り表示される', async () => {
    const prevLocale = i18n.global.locale.value !== undefined ? i18n.global.locale.value : i18n.global.locale
    if (typeof i18n.global.locale === 'string') {
      i18n.global.locale = 'ja'
    } else {
      i18n.global.locale.value = 'ja'
    }
    jest.useFakeTimers()
    allTagsState = []
    let resolvePrompt
    const promptMock = jest.fn()
      .mockImplementationOnce(() => new Promise((resolve) => {
        resolvePrompt = resolve
      }))
      .mockResolvedValueOnce('[]')
    globalThis.LanguageModel = {
      availability: jest.fn().mockResolvedValue('available'),
      create: jest.fn().mockResolvedValue({
        prompt: promptMock,
        destroy: jest.fn()
      })
    }

    const wrapper = mountContents()
    await Promise.resolve()
    await Promise.resolve()
    await nextTick()

    await wrapper.find('.meta-ai-button--tags').trigger('click')
    await nextTick()

    expect(wrapper.find('.summary-header').classes()).not.toContain('summary-header--ai-active')
    expect(wrapper.find('.tagSection .ai-processing-overlay').exists()).toBe(true)
    expect(wrapper.find('.summarySection .ai-processing-overlay').exists()).toBe(false)
    expect(wrapper.find('.contents-main .ai-processing-overlay').exists()).toBe(false)
    expect(wrapper.find('.ai-processing-message').text()).toBe('ローカルで生成してます')

    jest.advanceTimersByTime(2500)
    await nextTick()
    expect(wrapper.find('.ai-processing-message').text()).toBe('過去のタグから選定してます')

    jest.advanceTimersByTime(2500)
    await nextTick()
    expect(wrapper.find('.ai-processing-message').text()).toBe('外部にデータは送りません')

    jest.advanceTimersByTime(2500)
    await nextTick()
    expect(wrapper.find('.ai-processing-message').text()).toBe('この処理は時間が掛かります')

    jest.useRealTimers()
    resolvePrompt('["新規タグ1", "新規タグ2"]')
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()

    expect(dispatchMock).toHaveBeenCalledWith('updateTags', ['新規タグ1', '新規タグ2'])
    expect(wrapper.find('.ai-processing-overlay').exists()).toBe(false)
    if (typeof i18n.global.locale === 'string') {
      i18n.global.locale = prevLocale
    } else {
      i18n.global.locale.value = prevLocale
    }
    jest.useRealTimers()
  })

  test('要約生成中に別ノートへ切り替えても生成開始時のノートに対して updateSummary が呼ばれる', async () => {
    let resolvePrompt
    const promptMock = jest.fn()
      .mockImplementationOnce(() => new Promise((resolve) => {
        resolvePrompt = resolve
      }))
      .mockResolvedValueOnce('[]')
    globalThis.LanguageModel = {
      availability: jest.fn().mockResolvedValue('available'),
      create: jest.fn().mockResolvedValue({
        prompt: promptMock,
        destroy: jest.fn()
      })
    }

    const wrapper = mountContents()
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()

    await wrapper.find('.meta-ai-button--summary').trigger('click')
    await nextTick()
    expect(wrapper.find('.summarySection .ai-processing-overlay').exists()).toBe(true)

    store.state.currentFile = { filename: 'index.md', projectName: 'note-b' }
    await nextTick()
    expect(wrapper.find('.summarySection .ai-processing-overlay').exists()).toBe(false)

    store.state.currentFile = { filename: 'index.md', projectName: 'note-a' }
    await nextTick()
    expect(wrapper.find('.summarySection .ai-processing-overlay').exists()).toBe(true)

    store.state.currentFile = { filename: 'index.md', projectName: 'note-b' }
    await nextTick()
    expect(wrapper.find('.summarySection .ai-processing-overlay').exists()).toBe(false)

    resolvePrompt('note-a の要約')
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()

    expect(dispatchMock).toHaveBeenCalledWith('updateSummary', {
      summary: 'note-a の要約',
      noteName: 'note-a'
    })
    expect(wrapper.find('.summary-textarea').exists()).toBe(false)
    expect(wrapper.find('.summarySection .ai-processing-overlay').exists()).toBe(false)
  })

  test('タグ選定中に別ノートへ切り替えるとオーバーレイが外れ、実行中ノートへ戻すと再表示される', async () => {
    let resolvePrompt
    const promptMock = jest.fn()
      .mockImplementationOnce(() => new Promise((resolve) => {
        resolvePrompt = resolve
      }))
      .mockResolvedValueOnce('[]')
    globalThis.LanguageModel = {
      availability: jest.fn().mockResolvedValue('available'),
      create: jest.fn().mockResolvedValue({
        prompt: promptMock,
        destroy: jest.fn()
      })
    }

    const wrapper = mountContents()
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()

    await wrapper.find('.meta-ai-button--tags').trigger('click')
    await nextTick()
    expect(wrapper.find('.tagSection .ai-processing-overlay').exists()).toBe(true)

    store.state.currentFile = { filename: 'index.md', projectName: 'note-b' }
    await nextTick()
    expect(wrapper.find('.tagSection .ai-processing-overlay').exists()).toBe(false)

    store.state.currentFile = { filename: 'index.md', projectName: 'note-a' }
    await nextTick()
    expect(wrapper.find('.tagSection .ai-processing-overlay').exists()).toBe(true)

    resolvePrompt('["design"]')
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()

    expect(wrapper.find('.tagSection .ai-processing-overlay').exists()).toBe(false)
  })

  test('config.general.showNoteMeta が false のときは noteMetaSection が非表示になる', async () => {
    configState.general.showNoteMeta = false
    const wrapper = mountContents()
    await nextTick()

    expect(wrapper.find('.noteMetaSection').exists()).toBe(false)

    configState.general.showNoteMeta = true
    const wrapperVisible = mountContents()
    await nextTick()
    expect(wrapperVisible.find('.noteMetaSection').exists()).toBe(true)
  })
})
