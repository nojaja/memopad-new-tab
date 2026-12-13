/**
 * editorFolding.ts のユニットテスト
 * Markdown 見出し・水平線・コードブロック・region・インデント折りたたみを検証する
 */

const monaco = require('monaco-editor')

/**
 * テスト用の Monaco ITextModel モックを生成する
 * @param {string} text - ドキュメント全文
 * @param {number} [tabSize=4] - タブ幅
 * @returns {object} ITextModel 互換モック
 */
function createMockModel(text, tabSize = 4) {
  const lines = text.split('\n')
  return {
    getLineCount: () => lines.length,
    getLineContent: (lineNumber) => lines[lineNumber - 1] ?? '',
    getOptions: () => ({ tabSize })
  }
}

describe('editorFolding', () => {
  let registerMarkdownFolding
  let computeMarkdownFoldingRanges

  beforeAll(() => {
    const mod = require('@/editorFolding')
    registerMarkdownFolding = mod.registerMarkdownFolding
    computeMarkdownFoldingRanges = mod.computeMarkdownFoldingRanges
  })

  test('registerMarkdownFolding が markdown 用の FoldingRangeProvider を登録し、複数回呼んでも1回しか登録されない', () => {
    const callsBefore = monaco.languages.registerFoldingRangeProvider.mock.calls.length
    registerMarkdownFolding()
    registerMarkdownFolding()

    expect(monaco.languages.registerFoldingRangeProvider.mock.calls.length).toBe(callsBefore + 1)
    expect(monaco.languages.registerFoldingRangeProvider).toHaveBeenCalledWith(
      'markdown',
      expect.objectContaining({
        provideFoldingRanges: expect.any(Function)
      })
    )
  })

  test('ATX見出し(#, ##, ###)が入れ子で開閉でき、親見出しを閉じると子見出しも含まれる', () => {
    const text = [
      '# H1',
      'intro',
      '## H2',
      'sub text',
      '### H3',
      'deep text',
      '',
      '## H2-2',
      'second sub',
      '# H1-2',
      'end'
    ].join('\n')

    const ranges = computeMarkdownFoldingRanges(createMockModel(text))

    // # H1 (1) -> line 9 (# H1-2 の直前)
    expect(ranges).toContainEqual(expect.objectContaining({ start: 1, end: 9 }))
    // ## H2 (3) -> line 6 (空行7を除き、## H2-2 の直前)
    expect(ranges).toContainEqual(expect.objectContaining({ start: 3, end: 6 }))
    // ### H3 (5) -> line 6
    expect(ranges).toContainEqual(expect.objectContaining({ start: 5, end: 6 }))
    // ## H2-2 (8) -> line 9
    expect(ranges).toContainEqual(expect.objectContaining({ start: 8, end: 9 }))
    // # H1-2 (10) -> line 11
    expect(ranges).toContainEqual(expect.objectContaining({ start: 10, end: 11 }))
  })

  test('Setext見出し(=== / ---)が見出しレベル1/2として開閉できる', () => {
    const text = [
      'Title',
      '===',
      'body 1',
      'SubTitle',
      '---',
      'body 2',
      'Next Title',
      '==='
    ].join('\n')

    const ranges = computeMarkdownFoldingRanges(createMockModel(text))

    // Title (1, level 1) -> line 6 (Next Title の直前)
    expect(ranges).toContainEqual(expect.objectContaining({ start: 1, end: 6 }))
    // SubTitle (4, level 2) -> line 6
    expect(ranges).toContainEqual(expect.objectContaining({ start: 4, end: 6 }))
  })

  test('水平線(---, ***, ___)が見出し配下で次の水平線・見出しまで開閉できる', () => {
    const text = [
      '# Section',
      'lead',
      '',
      '---',
      'part 1',
      '***',
      'part 2',
      '___',
      'part 3',
      '# Next'
    ].join('\n')

    const ranges = computeMarkdownFoldingRanges(createMockModel(text))

    // # Section (1) は配下の --- 等をすべて含み line 9 まで
    expect(ranges).toContainEqual(expect.objectContaining({ start: 1, end: 9 }))
    // --- (4) -> line 5
    expect(ranges).toContainEqual(expect.objectContaining({ start: 4, end: 5 }))
    // *** (6) -> line 7
    expect(ranges).toContainEqual(expect.objectContaining({ start: 6, end: 7 }))
    // ___ (8) -> line 9
    expect(ranges).toContainEqual(expect.objectContaining({ start: 8, end: 9 }))
  })

  test('先頭Frontmatter風の---が次の---まで開閉できる', () => {
    const text = [
      '---',
      'title: memo',
      'tags: [a, b]',
      '---',
      '# Heading',
      'body'
    ].join('\n')

    const ranges = computeMarkdownFoldingRanges(createMockModel(text))

    expect(ranges).toContainEqual(expect.objectContaining({ start: 1, end: 4 }))
    expect(ranges).toContainEqual(expect.objectContaining({ start: 5, end: 6 }))
  })

  test('フェンスドコードブロック(``` / ~~~)が開閉でき、内部の#や---を見出し・水平線として誤認しない', () => {
    const text = [
      '# Section',
      '```python',
      '# comment inside code',
      '---',
      'def foo():',
      '    return 1',
      '```',
      '~~~bash',
      '# shell comment',
      'echo hi',
      '~~~',
      'after'
    ].join('\n')

    const ranges = computeMarkdownFoldingRanges(createMockModel(text))

    // # Section (1) -> line 12
    expect(ranges).toContainEqual(expect.objectContaining({ start: 1, end: 12 }))
    // ```python (2) -> line 7
    expect(ranges).toContainEqual(expect.objectContaining({ start: 2, end: 7 }))
    // ~~~bash (8) -> line 11
    expect(ranges).toContainEqual(expect.objectContaining({ start: 8, end: 11 }))
    // コードブロック内の # (3, 9) や --- (4) が見出し/水平線範囲になっていないこと
    expect(ranges.some((r) => r.start === 3)).toBe(false)
    expect(ranges.some((r) => r.start === 4)).toBe(false)
    expect(ranges.some((r) => r.start === 9)).toBe(false)
    // コードブロック内のインデント (def foo(): 5 -> 6) は維持される
    expect(ranges).toContainEqual(expect.objectContaining({ start: 5, end: 6 }))
  })

  test('<!-- #region --> 〜 <!-- #endregion --> が開閉できる', () => {
    const text = [
      '<!-- #region myRegion -->',
      'line 1',
      'line 2',
      '<!-- #endregion -->'
    ].join('\n')

    const ranges = computeMarkdownFoldingRanges(createMockModel(text))

    expect(ranges).toContainEqual(
      expect.objectContaining({
        start: 1,
        end: 4,
        kind: monaco.languages.FoldingRangeKind.Region
      })
    )
  })

  test('リスト等のインデント開閉が維持され、見出し境界をまたがない', () => {
    const text = [
      '# List Section',
      '- item 1',
      '  - sub 1',
      '    - sub 2',
      '  - sub 3',
      '- item 2',
      '  indented',
      '# Next Section',
      'tail'
    ].join('\n')

    const ranges = computeMarkdownFoldingRanges(createMockModel(text))

    expect(ranges).toContainEqual(expect.objectContaining({ start: 1, end: 7 }))
    expect(ranges).toContainEqual(expect.objectContaining({ start: 2, end: 5 }))
    expect(ranges).toContainEqual(expect.objectContaining({ start: 3, end: 4 }))
    expect(ranges).toContainEqual(expect.objectContaining({ start: 6, end: 7 }))
  })

  test('provideFoldingRanges コールバックが model を受け取って範囲配列を返す', () => {
    registerMarkdownFolding()
    const calls = monaco.languages.registerFoldingRangeProvider.mock.calls
    const provider = calls[calls.length - 1][1]
    const result = provider.provideFoldingRanges(createMockModel('# A\nbody'))
    expect(result).toEqual([{ start: 1, end: 2 }])
  })
})
