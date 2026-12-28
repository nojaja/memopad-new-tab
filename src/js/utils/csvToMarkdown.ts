/**
 * CSV / TSV テキストを Markdown テーブルへ変換するユーティリティ
 * @module utils/csvToMarkdown
 * @description エディタへ貼り付けた CSV 形式のテキストを Markdown テーブル記法へ変換する純粋関数を提供するモジュール
 */

/** 変換対象として解釈する区切り文字の優先順（カンマ → タブ → セミコロン） */
const DELIMITER_CANDIDATES = [',', '\t', ';']

/** テーブルとして認識する最小列数 */
const MIN_COLUMNS = 2

/** テーブルとして認識する最小レコード数（ヘッダー行 + 1 行以上） */
const MIN_RECORDS = 2

/** 既に Markdown 構文として成立している行の行頭パターン（変換対象から除外する） */
const MARKDOWN_LINE_PATTERNS = [
  /^\|/,
  /^```/,
  /^~~~/,
  /^#{1,6}\s/,
  /^>\s?/,
  /^[-*+]\s/,
  /^\d+[.)]\s/
]

/** JSON / HTML などテーブル以外の構造テキストの開始パターン */
const NON_TABLE_START_PATTERN = /^[{[]/

/** Markdown テーブルの区切り行に使用するセル値 */
const TABLE_ALIGNMENT_CELL = '---'

/** 散文判定を行う区切り文字（タブ区切りは表計算ソフトの貼り付けなので対象外） */
const PROSE_CHECK_DELIMITERS = [',', ';']

/** 解析中の走査状態 */
interface DelimitedParseState {
  records: string[][]
  record: string[]
  field: string
  inQuotes: boolean
}

/**
 * 処理名: フィールド確定
 * 処理概要: 現在のフィールドをレコードへ追加し、次のフィールドを開始する
 * 実装理由: 区切り文字を検出した際のフィールド確定処理を共通化するため
 * @param {DelimitedParseState} state - 解析状態
 * @returns {void} なし
 */
function pushField(state: DelimitedParseState): void {
  state.record.push(state.field)
  state.field = ''
}

/**
 * 処理名: レコード確定
 * 処理概要: 現在のレコードを確定して記録し、次のレコードを開始する
 * 実装理由: 改行を検出した際のレコード確定処理を共通化するため
 * @param {DelimitedParseState} state - 解析状態
 * @returns {void} なし
 */
function pushRecord(state: DelimitedParseState): void {
  pushField(state)
  state.records.push(state.record)
  state.record = []
}

/**
 * 処理名: 引用符内文字処理
 * 処理概要: 引用符内の 1 文字を処理し、エスケープされた引用符の場合は読み飛ばし文字数を返す
 * 実装理由: 引用符内の区切り文字・改行をセル内容として保持するため
 * @param {DelimitedParseState} state - 解析状態
 * @param {string} char - 現在の文字
 * @param {string} nextChar - 次の文字
 * @returns {number} 追加で読み飛ばす文字数
 */
function consumeQuotedChar(state: DelimitedParseState, char: string, nextChar: string): number {
  if (char !== '"') {
    state.field += char
    return 0
  }

  // "" は引用符 1 個のエスケープ表現として扱う
  if (nextChar === '"') {
    state.field += '"'
    return 1
  }

  state.inQuotes = false
  return 0
}

/**
 * 処理名: 引用符開始判定
 * 処理概要: フィールド先頭の " を引用符開始として扱い、それ以外はセル内容として追加する
 * 実装理由: 5" のような単位表記を含むセルを壊さないため
 * @param {DelimitedParseState} state - 解析状態
 * @returns {void} なし
 */
function startQuoteIfFieldHead(state: DelimitedParseState): void {
  if (state.field.length === 0) {
    state.inQuotes = true
    return
  }
  state.field += '"'
}

/**
 * 処理名: 引用符外文字処理
 * 処理概要: 引用符外の 1 文字を区切り文字・改行・通常文字に振り分けて処理する
 * 実装理由: 1 文字ごとの分岐を関数へ分離して可読性を保つため
 * @param {DelimitedParseState} state - 解析状態
 * @param {string} char - 現在の文字
 * @param {string} delimiter - フィールド区切り文字
 * @returns {void} なし
 */
function consumePlainChar(state: DelimitedParseState, char: string, delimiter: string): void {
  if (char === '"') {
    startQuoteIfFieldHead(state)
    return
  }
  if (char === delimiter) {
    pushField(state)
    return
  }
  if (char === '\n') {
    pushRecord(state)
    return
  }
  // CRLF の CR は行区切りとして扱わず読み飛ばす
  if (char === '\r') return

  state.field += char
}

/**
 * 処理名: 区切りテキスト解析
 * 処理概要: CSV/TSV 形式のテキストを 1 文字ずつ走査し、引用符を考慮したレコード配列へ変換する
 * 実装理由: 引用符内の区切り文字や改行を壊さずにセル単位へ分解するため
 * @param {string} text - 解析対象のテキスト
 * @param {string} delimiter - フィールド区切り文字
 * @returns {string[][]} レコード（行）とフィールド（列）の二次元配列
 */
export function parseDelimitedText(text: string, delimiter: string): string[][] {
  if (typeof text !== 'string' || text.length === 0) return []

  const state: DelimitedParseState = {
    records: [],
    record: [],
    field: '',
    inQuotes: false
  }

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    // 引用符内かどうかは処理前の状態で判定する（閉じ引用符で状態が変わるため）
    if (state.inQuotes) {
      index += consumeQuotedChar(state, char, text[index + 1])
    } else {
      consumePlainChar(state, char, delimiter)
    }
  }

  pushRecord(state)

  return state.records
}

/**
 * 処理名: セル文字列エスケープ
 * 処理概要: セル値をトリムし、Markdown テーブルを壊す文字をエスケープした文字列へ変換する
 * 実装理由: セル内の | や改行がテーブル構造を崩すのを防ぐため
 * @param {unknown} value - セル値
 * @returns {string} Markdown テーブル用のセル文字列
 */
export function escapeMarkdownTableCell(value: unknown): string {
  const text = typeof value === 'string' ? value : String(value ?? '')
  return text
    .replace(/\r\n?/g, '\n')
    .trim()
    .replace(/\|/g, '\\|')
    .replace(/\n/g, '<br>')
}

/**
 * 処理名: Markdown テーブル生成
 * 処理概要: レコード配列の先頭行をヘッダー、残りをデータ行とする Markdown テーブル文字列を生成する
 * 実装理由: 貼り付け先のエディタへそのまま挿入できるテーブル記法を組み立てるため
 * @param {string[][]} records - レコード（行）配列。全行が同じ列数であることを前提とする
 * @returns {string} Markdown テーブル文字列
 */
export function buildMarkdownTable(records: string[][]): string {
  if (!Array.isArray(records) || records.length === 0) return ''

  const width = records[0].length
  const lines: string[] = []

  /**
   * 処理名: 行の整形
   * 処理概要: レコードをセル数 width に揃えて Markdown テーブルの 1 行へ変換する
   * 実装理由: 行ごとの整形処理を 1 か所にまとめるため
   * @param {string[]} record - 整形対象のレコード
   * @returns {string} Markdown テーブルの 1 行
   */
  const formatRow = (record: string[]): string => {
    const cells: string[] = []
    for (let column = 0; column < width; column += 1) {
      cells.push(escapeMarkdownTableCell(record[column]))
    }
    return `| ${cells.join(' | ')} |`
  }

  lines.push(formatRow(records[0]))
  lines.push(`| ${new Array(width).fill(TABLE_ALIGNMENT_CELL).join(' | ')} |`)
  for (let index = 1; index < records.length; index += 1) {
    lines.push(formatRow(records[index]))
  }

  return lines.join('\n')
}

/**
 * 処理名: 末尾空レコード除去
 * 処理概要: 末尾の改行や空行に由来する、列構造を持たない空レコードだけを取り除く
 * 実装理由: 末尾改行付きの CSV を貼り付けた際に空行がテーブル化されるのを防ぎつつ、
 *           区切り文字だけの行（"a,b" / "1,2" / "," の 3 行目）のような正当な空レコードは保持するため
 * @param {string[][]} records - 解析済みレコード配列
 * @returns {string[][]} 列構造を持たない末尾レコードを除去したレコード配列
 */
function trimTrailingEmptyRecords(records: string[][]): string[][] {
  const result = records.slice()
  while (result.length > 0) {
    const last = result[result.length - 1]
    // 区切り文字を含むレコード（"," や ",," の行）は空セルでも列構造を持つ正当なデータ行なので残す
    if (last.length > 1) break
    if (last[0].trim() !== '') break
    result.pop()
  }
  return result
}

/**
 * 処理名: 散文判定
 * 処理概要: レコード配列が「区切りの直後に空白がある行」と「空白を含むセル」を併せ持つ場合に散文と判定する
 * 実装理由: 列数だけが揃った散文（"hello, world" / "this is, prose"）をテーブルへ誤変換しないため
 * @param {string[][]} records - 判定対象のレコード配列
 * @returns {boolean} 散文と判断できる場合 true
 */
function looksLikeProse(records: string[][]): boolean {
  if (!Array.isArray(records)) return false

  return records.some(/**
     * 処理名: 行の散文判定
     * 処理概要: 1 レコードが散文らしい特徴を併せ持つか判定する
     * 実装理由: 列数の揃った散文だけを狙って除外するため
     * @param {string[]} record - 判定対象のレコード
     * @returns {boolean} 散文らしい場合 true
     */
    (record) => {
      if (record.length < MIN_COLUMNS) return false
      // CSV/TSV を出力するツールは区切り文字の直後に空白を置かないため、これは散文の手掛かりになる
      const hasSpacedDelimiter = record.slice(1).some(/**
         * 処理名: 区切り直後空白判定
         * 処理概要: セルが空白で始まるか（＝直前の区切り文字の直後が空白か）を判定する
         * 実装理由: 引用符内の空白ではなく区切り直後の空白だけを検出するため
         * @param {string} cell - 判定対象のセル値
         * @returns {boolean} 空白で始まる場合 true
         */
        (cell) => /^[ \t]/.test(cell))
      if (!hasSpacedDelimiter) return false
      // 空白を含むセルは自然文の語句であり、数値や固有名詞だけの CSV には現れない
      return record.some(/**
         * 処理名: 複数語セル判定
         * 処理概要: セル内に空白で区切られた語が複数あるか判定する
         * 実装理由: 散文らしさを語の並びで判定するため
         * @param {string} cell - 判定対象のセル値
         * @returns {boolean} 語が複数ある場合 true
         */
        (cell) => /[^ \t][ \t]+[^ \t]/.test(cell.trim()))
    })
}

/**
 * 処理名: テーブル形式判定
 * 処理概要: レコード配列が「2 列以上・2 行以上・全行同列数」を満たすか判定する
 * 実装理由: 列数の揃わない散文をテーブルへ誤変換しないようにするため
 * @param {string[][]} records - 判定対象のレコード配列
 * @returns {boolean} Markdown テーブルとして扱える場合 true
 */
function isUniformTable(records: string[][]): boolean {
  if (!Array.isArray(records) || records.length < MIN_RECORDS) return false

  const width = records[0].length
  if (width < MIN_COLUMNS) return false

  return records.every(/**
     * 処理名: 列数一致判定
     * 処理概要: 各レコードの列数が先頭行と一致するか判定する
     * 実装理由: 列数の揃わないテキストを除外するため
     * @param {string[]} record - 判定対象のレコード
     * @returns {boolean} 列数が一致する場合 true
     */
    (record) => record.length === width)
}

/**
 * 処理名: 変換対象テキスト判定
 * 処理概要: Markdown 構文や JSON など、テーブル変換すべきでないテキストを除外する
 * 実装理由: 貼り付け内容が既に Markdown や他形式の場合に意図しない変換を防ぐため
 * @param {string} text - 判定対象のテキスト
 * @returns {boolean} CSV として変換を試みてよい場合 true
 */
function isConvertibleText(text: string): boolean {
  if (text.trim().length === 0) return false
  if (text.includes('```') || text.includes('~~~')) return false
  if (NON_TABLE_START_PATTERN.test(text.trimStart())) return false

  const firstContentLine = text
    .split(/\r\n|\r|\n/)
    .map(/**
       * 処理名: 行トリム
       * 処理概要: 行の前後空白を除去する
       * 実装理由: 空行判定と行頭パターン判定を単純化するため
       * @param {string} line - 対象行
       * @returns {string} トリム後の行
       */
      (line) => line.trim())
    .filter(/**
       * 処理名: 非空行抽出
       * 処理概要: 空行を除外する
       * 実装理由: 先頭の実データ行を特定するため
       * @param {string} line - 対象行
       * @returns {boolean} 空行でない場合 true
       */
      (line) => line.length > 0)[0]

  if (firstContentLine === undefined) return false

  return !MARKDOWN_LINE_PATTERNS.some(/**
     * 処理名: Markdown 行頭判定
     * 処理概要: 行頭が Markdown 構文かどうかを判定する
     * 実装理由: 既に Markdown のテキストを変換対象から除外するため
     * @param {RegExp} pattern - 判定に使用する正規表現
     * @returns {boolean} Markdown 構文の場合 true
     */
    (pattern) => pattern.test(firstContentLine))
}

/**
 * 処理名: CSV → Markdown テーブル変換
 * 処理概要: 貼り付けられたテキストが CSV/TSV と判断できた場合のみ Markdown テーブル文字列を返す
 * 実装理由: エディタへの貼り付け時にテーブル記法へ自動変換するため（変換不要なら null を返す）
 * @param {unknown} input - 貼り付けられたテキスト
 * @returns {string|null} Markdown テーブル文字列。変換対象外の場合は null
 */
export function csvToMarkdownTable(input: unknown): string | null {
  if (typeof input !== 'string') return null

  // 先頭の BOM を除去する
  const text = input.replace(/^\uFEFF/, '')
  if (!isConvertibleText(text)) return null

  for (const delimiter of DELIMITER_CANDIDATES) {
    const records = trimTrailingEmptyRecords(parseDelimitedText(text, delimiter))
    // 列数が揃っていても散文は変換しない（タブ区切りは表計算ソフトの貼り付けなので対象外）
    if (PROSE_CHECK_DELIMITERS.includes(delimiter) && looksLikeProse(records)) continue
    if (!isUniformTable(records)) continue
    const table = buildMarkdownTable(records)
    if (table.length > 0) return table
  }

  return null
}
