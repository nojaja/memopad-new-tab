/**
 * Monaco.vue の CSV 貼り付け変換テスト
 *
 * 検証内容:
 * 貼り付けイベントで CSV が Markdown テーブルへ置換されること、
 * 変換対象外のテキストでは置換されないこと、
 * アンマウント時に貼り付けリスナーが解放されることを確認する
 */
const { shallowMount } = require('@vue/test-utils')
const Monaco = require('@/components/Monaco.vue').default

const PASTE_RANGE = { startLineNumber: 1, startColumn: 1, endLineNumber: 3, endColumn: 1 }

const PASTED_CSV = ['名前,年齢', 'taro,30', 'hanako,25'].join('\n')

const EXPECTED_TABLE = [
  '| 名前 | 年齢 |',
  '| --- | --- |',
  '| taro | 30 |',
  '| hanako | 25 |'
].join('\n')

/**
 * Monaco の onDidPaste イベントを再現できるエディタモックを生成する
 * @param {string} pastedText - 貼り付け範囲から取得できるテキスト
 * @returns {object} エディタモックと貼り付け発火用ヘルパー
 */
function createEditorMock(pastedText) {
  const pasteCallbacks = []
  const pasteDisposable = { dispose: jest.fn() }
  const editor = {
    onDidScrollChange: jest.fn(() => ({ dispose: jest.fn() })),
    onDidFocusEditorText: jest.fn(() => ({ dispose: jest.fn() })),
    onDidBlurEditorText: jest.fn(() => ({ dispose: jest.fn() })),
    onDidPaste: jest.fn((callback) => {
      pasteCallbacks.push(callback)
      return pasteDisposable
    }),
    getModel: jest.fn(() => ({ getValueInRange: jest.fn(() => pastedText) })),
    executeEdits: jest.fn(),
    layout: jest.fn()
  }

  return {
    editor,
    pasteDisposable,
    /**
     * 貼り付けイベントを発火する
     * @returns {void} なし
     */
    firePaste() {
      pasteCallbacks.forEach((callback) => callback({ range: PASTE_RANGE }))
    }
  }
}

/**
 * Monaco コンポーネントをマウントして貼り付けリスナーを登録する
 * @param {object} editorMock - エディタモック
 * @returns {object} マウント済みラッパー
 */
function mountWithEditor(editorMock) {
  const wrapper = shallowMount(Monaco, {
    global: { stubs: { CodeEditor: true } },
    props: { source: '', config: {} }
  })
  wrapper.vm.handleEditorDidMount(editorMock.editor)
  return wrapper
}

describe('Monaco.vue CSV 貼り付け変換', () => {
  test('CSV を貼り付けると Markdown テーブルへ置換される', () => {
    const editorMock = createEditorMock(PASTED_CSV)
    const wrapper = mountWithEditor(editorMock)

    editorMock.firePaste()

    expect(editorMock.editor.onDidPaste).toHaveBeenCalledTimes(1)
    expect(editorMock.editor.executeEdits).toHaveBeenCalledTimes(1)
    expect(editorMock.editor.executeEdits).toHaveBeenCalledWith('csv-to-markdown', [
      { range: PASTE_RANGE, text: EXPECTED_TABLE, forceMoveMarkers: true }
    ])
    wrapper.unmount()
  })

  test('CSV 形式でないテキストを貼り付けても内容は置換されない', () => {
    const editorMock = createEditorMock('ただの文章です')
    const wrapper = mountWithEditor(editorMock)

    editorMock.firePaste()

    expect(editorMock.editor.executeEdits).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  test('貼り付け範囲が取得できない場合は置換しない', () => {
    const editorMock = createEditorMock(PASTED_CSV)
    const wrapper = mountWithEditor(editorMock)

    editorMock.editor.getModel.mockReturnValueOnce(null)

    editorMock.firePaste()

    expect(editorMock.editor.executeEdits).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  test('アンマウント時に貼り付けリスナーを解放する', () => {
    const editorMock = createEditorMock(PASTED_CSV)
    const wrapper = mountWithEditor(editorMock)

    wrapper.unmount()

    expect(editorMock.pasteDisposable.dispose).toHaveBeenCalledTimes(1)
  })
})
