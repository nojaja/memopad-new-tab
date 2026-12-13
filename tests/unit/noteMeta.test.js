import {
  extractHeadingsSummary,
  normalizeTags,
  getTagBadgeColor,
  matchesSearchFilter
} from '@/utils/noteMeta'

describe('noteMeta utils', () => {
  test('extractHeadingsSummary は # と ## の行のみ抽出する', () => {
    const markdown = [
      '# タイトル',
      '通常テキスト',
      '## セクションA',
      '### サブセクション',
      '  ## インデント見出し',
      '#ハッシュタグ風は除外',
      '##'
    ].join('\n')

    expect(extractHeadingsSummary(markdown)).toBe('# タイトル\n## セクションA\n## インデント見出し\n##')
    expect(extractHeadingsSummary('')).toBe('')
    expect(extractHeadingsSummary(null)).toBe('')
  })

  test('normalizeTags はトリム・空文字除外・重複排除を行う', () => {
    expect(normalizeTags([' work ', 'todo', '', 'work', 123, '  '])).toEqual(['work', 'todo'])
    expect(normalizeTags(null)).toEqual([])
  })

  test('getTagBadgeColor は同じタグ名に同じ配色を返す', () => {
    const color1 = getTagBadgeColor('project')
    const color2 = getTagBadgeColor('project')
    expect(color1).toEqual(color2)
    expect(color1).toHaveProperty('backgroundColor')
    expect(color1).toHaveProperty('color')
    expect(color1).toHaveProperty('borderColor')
  })

  test('matchesSearchFilter は本文またはタグで検索できる', () => {
    expect(matchesSearchFilter('本文テキスト', ['Work', 'Memo'], 'work')).toBe(true)
    expect(matchesSearchFilter('本文テキスト', ['Work', 'Memo'], 'テキスト')).toBe(true)
    expect(matchesSearchFilter('本文テキスト', ['Work', 'Memo'], 'unknown')).toBe(false)
    expect(matchesSearchFilter('本文テキスト', [], '')).toBe(true)
  })
})
