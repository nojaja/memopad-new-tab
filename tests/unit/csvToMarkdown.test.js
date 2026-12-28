/**
 * CSV → Markdown テーブル変換テスト
 *
 * 検証内容:
 * 貼り付けられた CSV/TSV テキストが Markdown テーブル記法へ変換されること、
 * およびテーブル形式でないテキストが変換対象から除外されることを確認する
 */
const {
  csvToMarkdownTable,
  parseDelimitedText,
  escapeMarkdownTableCell,
  buildMarkdownTable
} = require('@/utils/csvToMarkdown')

describe('csvToMarkdownTable', () => {
  test('カンマ区切りの CSV を Markdown テーブルへ変換できる', () => {
    const input = ['名前,年齢', 'taro,30', 'hanako,25'].join('\n')

    const output = csvToMarkdownTable(input)

    expect(output).toBe([
      '| 名前 | 年齢 |',
      '| --- | --- |',
      '| taro | 30 |',
      '| hanako | 25 |'
    ].join('\n'))
  })

  test('ヘッダーとデータ 1 行のみの小さな CSV も変換できる', () => {
    const output = csvToMarkdownTable('name,age\nAlice,30')

    expect(output).toBe('| name | age |\n| --- | --- |\n| Alice | 30 |')
  })

  test('引用符内のカンマをセル内容として保持する', () => {
    const output = csvToMarkdownTable('name,age\n"Smith, John",42')

    expect(output).toBe('| name | age |\n| --- | --- |\n| Smith, John | 42 |')
  })

  test('引用符内の改行を <br> に変換する', () => {
    const output = csvToMarkdownTable('id,note\n1,"line1\nline2"')

    expect(output).toBe('| id | note |\n| --- | --- |\n| 1 | line1<br>line2 |')
  })

  test('引用符の二重化("")を 1 個の " として扱う', () => {
    const output = csvToMarkdownTable('id,text\n1,"say ""hi"""')

    expect(output).toBe('| id | text |\n| --- | --- |\n| 1 | say "hi" |')
  })

  test('CRLF 改行の CSV を変換できる', () => {
    const output = csvToMarkdownTable('a,b\r\n1,2\r\n')

    expect(output).toBe('| a | b |\n| --- | --- |\n| 1 | 2 |')
  })

  test('セル内の | をエスケープする', () => {
    const output = csvToMarkdownTable('a,b\nx|y,z')

    expect(output).toBe('| a | b |\n| --- | --- |\n| x\\|y | z |')
  })

  test('末尾の空行を無視する', () => {
    const output = csvToMarkdownTable('a,b\n1,2\n\n\n')

    expect(output).toBe('| a | b |\n| --- | --- |\n| 1 | 2 |')
  })

  test('末尾の区切り文字だけの行は空のデータ行として保持する', () => {
    const output = csvToMarkdownTable('a,b\n1,2\n,')

    expect(output).toBe('| a | b |\n| --- | --- |\n| 1 | 2 |\n|  |  |')
  })

  test('末尾改行付きでも区切り文字だけの行は保持する', () => {
    const output = csvToMarkdownTable('a,b\n1,2\n,\n')

    expect(output).toBe('| a | b |\n| --- | --- |\n| 1 | 2 |\n|  |  |')
  })

  test('タブ区切り（表計算ソフトの貼り付け）を変換できる', () => {
    const output = csvToMarkdownTable('a\tb\n1\t2')

    expect(output).toBe('| a | b |\n| --- | --- |\n| 1 | 2 |')
  })

  test('セミコロン区切りを変換できる', () => {
    const output = csvToMarkdownTable('a;b\n1;2')

    expect(output).toBe('| a | b |\n| --- | --- |\n| 1 | 2 |')
  })

  test('BOM 付きのテキストも変換できる', () => {
    const output = csvToMarkdownTable('\uFEFFa,b\n1,2')

    expect(output).toBe('| a | b |\n| --- | --- |\n| 1 | 2 |')
  })

  test('空のヘッダーセルは空欄のまま出力する', () => {
    const output = csvToMarkdownTable(',b\n1,2')

    expect(output).toBe('|  | b |\n| --- | --- |\n| 1 | 2 |')
  })

  test('列数が揃わないテキストは変換しない', () => {
    expect(csvToMarkdownTable('a,b\n1,2,3')).toBeNull()
  })

  test('1 行だけのテキストは変換しない', () => {
    expect(csvToMarkdownTable('a,b,c')).toBeNull()
  })

  test('区切り文字を含まない複数行テキストは変換しない', () => {
    expect(csvToMarkdownTable('一行目\n二行目')).toBeNull()
  })

  test('カンマの数を揃えない散文は変換しない', () => {
    expect(csvToMarkdownTable('Hello, world\nthis is a test')).toBeNull()
  })

  test('列数が揃っていても散文は変換しない', () => {
    expect(csvToMarkdownTable('hello, world\nthis is, prose')).toBeNull()
  })

  test('区切りの後に空白がある CSV は変換する', () => {
    const output = csvToMarkdownTable('name, age\nitem, 30')

    expect(output).toBe('| name | age |\n| --- | --- |\n| item | 30 |')
  })

  test('セル内に空白を含む CSV は変換する', () => {
    const output = csvToMarkdownTable('First Name,Last Name\nJohn,Smith')

    expect(output).toBe('| First Name | Last Name |\n| --- | --- |\n| John | Smith |')
  })

  test('表計算ソフトの貼り付け（タブ区切り）は散文判定の対象外', () => {
    const output = csvToMarkdownTable('alpha beta\t 30\ngamma delta\t 25')

    expect(output).toBe('| alpha beta | 30 |\n| --- | --- |\n| gamma delta | 25 |')
  })

  test('既存の Markdown テーブルは変換しない', () => {
    expect(csvToMarkdownTable('| a | b |\n| --- | --- |\n| 1 | 2 |')).toBeNull()
  })

  test('コードフェンスを含むテキストは変換しない', () => {
    expect(csvToMarkdownTable('```\na,b\n1,2\n```')).toBeNull()
  })

  test('Markdown の箇条書きは変換しない', () => {
    expect(csvToMarkdownTable('- a,b\n- c,d')).toBeNull()
  })

  test('空文字・非文字列は変換しない', () => {
    expect(csvToMarkdownTable('')).toBeNull()
    expect(csvToMarkdownTable(null)).toBeNull()
    expect(csvToMarkdownTable(undefined)).toBeNull()
    expect(csvToMarkdownTable(123)).toBeNull()
  })
})

describe('parseDelimitedText', () => {
  test('引用符付きフィールドを区切り文字で分割しない', () => {
    expect(parseDelimitedText('a,"b,c",d', ',')).toEqual([['a', 'b,c', 'd']])
  })

  test('空文字は空配列を返す', () => {
    expect(parseDelimitedText('', ',')).toEqual([])
  })
})

describe('escapeMarkdownTableCell', () => {
  test('前後空白を除去し | と改行をエスケープする', () => {
    expect(escapeMarkdownTableCell('  a|b  ')).toBe('a\\|b')
    expect(escapeMarkdownTableCell('a\nb')).toBe('a<br>b')
  })

  test('文字列以外は文字列化し、null は空文字にする', () => {
    expect(escapeMarkdownTableCell(5)).toBe('5')
    expect(escapeMarkdownTableCell(null)).toBe('')
  })
})

describe('buildMarkdownTable', () => {
  test('2 行目に区切り行を挿入する', () => {
    const output = buildMarkdownTable([['h1', 'h2', 'h3'], ['1', '2', '3']])

    expect(output).toBe('| h1 | h2 | h3 |\n| --- | --- | --- |\n| 1 | 2 | 3 |')
  })

  test('空配列は空文字を返す', () => {
    expect(buildMarkdownTable([])).toBe('')
  })
})
