import * as monaco from 'monaco-editor'

const CODE_FENCE_OPEN_RE = /^\s{0,3}(`{3,}|~{3,})(.*)$/
const FRONTMATTER_DELIMITER_RE = /^---\s*$/
const ATX_HEADING_RE = /^\s{0,3}(#{1,6})(?:[ \t]+.*|\s*)$/
const SETEXT_UNDERLINE_RE = /^\s{0,3}(=+|-+)\s*$/
const REGION_START_RE = /^\s*<!--\s*#?region\b.*-->/
const REGION_END_RE = /^\s*<!--\s*#?endregion\b.*-->/
const NON_SETEXT_TEXT_RE = /^\s{0,3}(?:#{1,6}(?:[ \t]|$)|>|(?:[*+-]|\d+[.)])[ \t]|<!--)/
const HORIZONTAL_RULE_CHARS = new Set(['-', '*', '_'])
const MAX_HEADING_LEVEL = 6
const HR_SECTION_LEVEL = 7

let foldingRegistered = false

interface FenceState {
  char: string
  length: number
  startLine: number
}

interface SectionEntry {
  level: number
  startLine: number
}

interface IndentRegion {
  indent: number
  endAbove: number
  line: number
}

/**
 * 処理名: Markdown 折りたたみプロバイダ登録
 * 処理概要: Monaco エディタに Markdown 用の FoldingRangeProvider を登録する
 * 実装理由: 見出し・水平線・コードブロック・region・インデント開閉を統合提供するため
 * @returns {void} なし
 */
export function registerMarkdownFolding(): void {
  if (foldingRegistered) return
  foldingRegistered = true

  monaco.languages.registerFoldingRangeProvider('markdown', {
    /**
     * 処理名: 折りたたみ範囲算出
     * 処理概要: モデル内容から Markdown の折りたたみ範囲一覧を返す
     * 実装理由: Monaco FoldingController からの要求に応答するため
     * @param {monaco.editor.ITextModel} model - Monaco テキストモデル
     * @returns {monaco.languages.FoldingRange[]} 折りたたみ範囲配列
     */
    provideFoldingRanges(
      model: monaco.editor.ITextModel
    ): monaco.languages.FoldingRange[] {
      return computeMarkdownFoldingRanges(model)
    }
  })
}

/**
 * 処理名: Markdown 折りたたみ範囲計算
 * 処理概要: テキストモデルからコードブロック・region・見出し・水平線・インデントの折りたたみ範囲を算出する
 * 実装理由: 各要素の優先度と入れ子制約を満たした範囲配列を生成するため
 * @param {monaco.editor.ITextModel} model - Monaco テキストモデル
 * @returns {monaco.languages.FoldingRange[]} 開始行昇順の折りたたみ範囲配列
 */
export function computeMarkdownFoldingRanges(
  model: monaco.editor.ITextModel
): monaco.languages.FoldingRange[] {
  const lineCount = model.getLineCount()
  if (lineCount <= 1) return []

  const lines = readAllLines(model, lineCount)
  const tabSize = resolveTabSize(model)

  const { range: frontmatterRange, insideLines: frontmatterLines } = collectFrontmatter(lines)
  const { ranges: codeRanges, insideLines: codeBlockLines } = collectCodeBlocks(lines, frontmatterLines)
  const protectedLines = mergeLineSets(frontmatterLines, codeBlockLines)
  const regionRanges = collectRegionRanges(lines, protectedLines)
  const sectionRanges = collectSectionRanges(lines, protectedLines)

  const primaryRanges: monaco.languages.FoldingRange[] = [
    ...(frontmatterRange ? [frontmatterRange] : []),
    ...codeRanges,
    ...regionRanges,
    ...sectionRanges
  ]
  const reservedStarts = collectStartLines(primaryRanges)
  const indentRanges = collectIndentRanges(lines, tabSize, reservedStarts, primaryRanges)

  return sortAndDeduplicateRanges([...primaryRanges, ...indentRanges])
}

/**
 * 処理名: 全行読み込み
 * 処理概要: モデルから 0-based 配列として全行テキストを取得する
 * 実装理由: 複数パスでの行参照を高速・簡潔に行うため
 * @param {monaco.editor.ITextModel} model - Monaco テキストモデル
 * @param {number} lineCount - 総行数
 * @returns {string[]} 行テキスト配列
 */
function readAllLines(model: monaco.editor.ITextModel, lineCount: number): string[] {
  const lines: string[] = []
  for (let i = 1; i <= lineCount; i++) {
    lines.push(model.getLineContent(i))
  }
  return lines
}

/**
 * 処理名: タブ幅解決
 * 処理概要: モデルオプションから有効なタブ幅を取得する
 * 実装理由: インデント計算時のタブ展開幅をエディタ設定に合わせるため
 * @param {monaco.editor.ITextModel} model - Monaco テキストモデル
 * @returns {number} タブ幅（既定値 4）
 */
function resolveTabSize(model: monaco.editor.ITextModel): number {
  const options = typeof model.getOptions === 'function' ? model.getOptions() : null
  const tabSize = options && typeof options.tabSize === 'number' ? options.tabSize : 4
  return tabSize > 0 ? tabSize : 4
}

/**
 * 処理名: 先頭 Frontmatter 収集
 * 処理概要: 1行目 --- から閉じ --- までの YAML Frontmatter 範囲を抽出する
 * 実装理由: Frontmatter 内の値直後の --- が Setext 見出しとして誤判定されるのを防ぐため
 * @param {string[]} lines - 全行テキスト配列
 * @returns {{ range: monaco.languages.FoldingRange | null, insideLines: Set<number> }} Frontmatter 範囲と内部行集合
 */
function collectFrontmatter(lines: string[]): {
  range: monaco.languages.FoldingRange | null
  insideLines: Set<number>
} {
  const insideLines = new Set<number>()
  if (lines.length < 2 || !FRONTMATTER_DELIMITER_RE.test(lines[0])) {
    return { range: null, insideLines }
  }

  for (let idx = 1; idx < lines.length; idx++) {
    if (FRONTMATTER_DELIMITER_RE.test(lines[idx])) {
      const endLine = idx + 1
      for (let lineNum = 1; lineNum <= endLine; lineNum++) {
        insideLines.add(lineNum)
      }
      return { range: { start: 1, end: endLine }, insideLines }
    }
  }

  return { range: null, insideLines }
}

/**
 * 処理名: 行集合マージ
 * 処理概要: 2つの行番号集合を結合した新しい集合を返す
 * 実装理由: Frontmatter とコードブロックの保護行を統合して扱うため
 * @param {Set<number>} first - 1つ目の行番号集合
 * @param {Set<number>} second - 2つ目の行番号集合
 * @returns {Set<number>} 結合後の行番号集合
 */
function mergeLineSets(first: Set<number>, second: Set<number>): Set<number> {
  const merged = new Set<number>(first)
  for (const lineNum of second) {
    merged.add(lineNum)
  }
  return merged
}

/**
 * 処理名: コードブロック収集
 * 処理概要: フェンスドコードブロックの折りたたみ範囲と内部行番号集合を抽出する
 * 実装理由: コードブロック自体の開閉と、内部の # や --- の誤判定防止のため
 * @param {string[]} lines - 全行テキスト配列
 * @param {Set<number>} skipLines - 走査から除外する行番号集合
 * @returns {{ ranges: monaco.languages.FoldingRange[], insideLines: Set<number> }} コードブロック範囲と内部行集合
 */
function collectCodeBlocks(
  lines: string[],
  skipLines: Set<number>
): {
  ranges: monaco.languages.FoldingRange[]
  insideLines: Set<number>
} {
  const ranges: monaco.languages.FoldingRange[] = []
  const insideLines = new Set<number>()
  let activeFence: FenceState | null = null

  for (let idx = 0; idx < lines.length; idx++) {
    const lineNum = idx + 1
    if (skipLines.has(lineNum)) continue
    const line = lines[idx]

    if (!activeFence) {
      activeFence = tryOpenFence(line, lineNum)
      continue
    }

    insideLines.add(lineNum)
    if (isClosingFence(line, activeFence)) {
      ranges.push({ start: activeFence.startLine, end: lineNum })
      activeFence = null
    }
  }

  appendUnclosedFenceRange(activeFence, lines.length, ranges)
  return { ranges, insideLines }
}

/**
 * 処理名: 未閉じフェンス範囲追加
 * 処理概要: ファイル末尾まで閉じられなかったコードブロックの範囲を追加する
 * 実装理由: collectCodeBlocks の分岐複雑度を抑えるため
 * @param {FenceState | null} activeFence - 残存フェンス状態
 * @param {number} lastLineNum - 最終行番号
 * @param {monaco.languages.FoldingRange[]} ranges - 範囲追加先配列
 * @returns {void} なし
 */
function appendUnclosedFenceRange(
  activeFence: FenceState | null,
  lastLineNum: number,
  ranges: monaco.languages.FoldingRange[]
): void {
  if (activeFence && lastLineNum > activeFence.startLine) {
    ranges.push({ start: activeFence.startLine, end: lastLineNum })
  }
}

/**
 * 処理名: 開始フェンス判定
 * 処理概要: 行がコードブロック開始フェンスであれば状態を返す
 * 実装理由: バッククォート info string 制約を含む開始判定を分離するため
 * @param {string} line - 対象行文字列
 * @param {number} lineNum - 1-based 行番号
 * @returns {FenceState | null} フェンス状態または null
 */
function tryOpenFence(line: string, lineNum: number): FenceState | null {
  const match = CODE_FENCE_OPEN_RE.exec(line)
  if (!match) return null
  const marker = match[1]
  const info = match[2]
  if (marker[0] === '`' && info.includes('`')) return null
  return { char: marker[0], length: marker.length, startLine: lineNum }
}

/**
 * 処理名: 終了フェンス判定
 * 処理概要: 行が開いているコードブロックを閉じるフェンスか判定する
 * 実装理由: 開始文字種別と最小文字数の一致を確認するため
 * @param {string} line - 対象行文字列
 * @param {FenceState} fence - アクティブなフェンス状態
 * @returns {boolean} 閉じフェンスなら true
 */
function isClosingFence(line: string, fence: FenceState): boolean {
  const trimmed = line.trim()
  if (trimmed.length < fence.length) return false
  for (let i = 0; i < trimmed.length; i++) {
    if (trimmed[i] !== fence.char) return false
  }
  return leadingSpaceCount(line) <= 3
}

/**
 * 処理名: 先頭空白数カウント
 * 処理概要: 行頭の半角スペース数を返す
 * 実装理由: CommonMark の先頭空白 0〜3 個制限を判定するため
 * @param {string} line - 対象行文字列
 * @returns {number} 先頭半角スペース数
 */
function leadingSpaceCount(line: string): number {
  let count = 0
  while (count < line.length && line[count] === ' ') {
    count++
  }
  return count
}

/**
 * 処理名: region マーカー収集
 * 処理概要: コードブロック外の <!-- #region --> 〜 <!-- #endregion --> 範囲を収集する
 * 実装理由: 既存のマーカーベース折りたたみ機能を維持するため
 * @param {string[]} lines - 全行テキスト配列
 * @param {Set<number>} codeBlockLines - コードブロック内部行集合
 * @returns {monaco.languages.FoldingRange[]} region 範囲配列
 */
function collectRegionRanges(
  lines: string[],
  codeBlockLines: Set<number>
): monaco.languages.FoldingRange[] {
  const ranges: monaco.languages.FoldingRange[] = []
  const stack: number[] = []

  for (let idx = 0; idx < lines.length; idx++) {
    const lineNum = idx + 1
    if (codeBlockLines.has(lineNum)) continue
    const line = lines[idx]

    if (REGION_START_RE.test(line)) {
      stack.push(lineNum)
    } else if (REGION_END_RE.test(line) && stack.length > 0) {
      const start = stack.pop() as number
      if (lineNum > start) {
        ranges.push({
          start,
          end: lineNum,
          kind: monaco.languages.FoldingRangeKind.Region
        })
      }
    }
  }

  return ranges
}

/**
 * 処理名: 見出し・水平線セクション収集
 * 処理概要: ATX見出し・Setext見出し・水平線の階層的折りたたみ範囲を収集する
 * 実装理由: 親見出し配下に子見出しや水平線を包含する Markdown 階層を構築するため
 * @param {string[]} lines - 全行テキスト配列
 * @param {Set<number>} codeBlockLines - コードブロック内部行集合
 * @returns {monaco.languages.FoldingRange[]} セクション範囲配列
 */
function collectSectionRanges(
  lines: string[],
  codeBlockLines: Set<number>
): monaco.languages.FoldingRange[] {
  const ranges: monaco.languages.FoldingRange[] = []
  const stack: SectionEntry[] = []

  for (let idx = 0; idx < lines.length; idx++) {
    const lineNum = idx + 1
    if (codeBlockLines.has(lineNum)) continue

    const section = detectSectionAtLine(lines, idx, codeBlockLines)
    if (!section) continue

    const endLine = findLastNonEmptyLine(lines, section.startLine - 1)
    closeSectionsUntilLevel(stack, section.level, endLine, ranges)
    stack.push(section)
  }

  const finalLine = findLastNonEmptyLine(lines, lines.length)
  closeSectionsUntilLevel(stack, 0, finalLine, ranges)
  return ranges
}

/**
 * 処理名: 行単位セクション検出
 * 処理概要: 指定行（または前後の組み合わせ）が見出しまたは水平線の開始になるか判定する
 * 実装理由: ATX見出し・Setext見出し・水平線の優先判定を単一箇所に集約するため
 * @param {string[]} lines - 全行テキスト配列
 * @param {number} idx - 0-based 行インデックス
 * @param {Set<number>} codeBlockLines - コードブロック内部行集合
 * @returns {SectionEntry | null} 検出されたセクション開始情報または null
 */
function detectSectionAtLine(
  lines: string[],
  idx: number,
  codeBlockLines: Set<number>
): SectionEntry | null {
  const line = lines[idx]
  const atxMatch = ATX_HEADING_RE.exec(line)
  if (atxMatch) {
    return { level: Math.min(atxMatch[1].length, MAX_HEADING_LEVEL), startLine: idx + 1 }
  }

  if (idx > 0 && !codeBlockLines.has(idx) && isSetextHeading(lines[idx - 1], line)) {
    const level = line.trim().startsWith('=') ? 1 : 2
    return { level, startLine: idx }
  }

  if (isThematicBreak(line)) {
    return { level: HR_SECTION_LEVEL, startLine: idx + 1 }
  }

  return null
}

/**
 * 処理名: Setext 見出し判定
 * 処理概要: 前行と現在行のペアが Setext 見出し（=== / ---）を構成するか判定する
 * 実装理由: 水平線 --- と Setext 見出し --- を正しく区別するため
 * @param {string} prevLine - 直前行テキスト
 * @param {string} currLine - 現在行テキスト
 * @returns {boolean} Setext 見出しなら true
 */
function isSetextHeading(prevLine: string, currLine: string): boolean {
  if (!SETEXT_UNDERLINE_RE.test(currLine)) return false
  if (prevLine.trim().length === 0) return false
  if (isThematicBreak(prevLine)) return false
  return !NON_SETEXT_TEXT_RE.test(prevLine)
}

/**
 * 処理名: 水平線判定
 * 処理概要: 行が CommonMark 準拠の水平線（--- / *** / ___）か判定する
 * 実装理由: セクション区切りとしての水平線を正確に検出するため
 * @param {string} line - 対象行テキスト
 * @returns {boolean} 水平線なら true
 */
function isThematicBreak(line: string): boolean {
  if (leadingSpaceCount(line) > 3) return false
  const compact = line.replace(/[ \t]/g, '')
  if (compact.length < 3) return false
  const marker = compact[0]
  if (!HORIZONTAL_RULE_CHARS.has(marker)) return false
  for (let i = 1; i < compact.length; i++) {
    if (compact[i] !== marker) return false
  }
  return true
}

/**
 * 処理名: 直近非空行探索
 * 処理概要: 指定行番号以下で最も近い空でない行の 1-based 行番号を返す
 * 実装理由: セクション末尾の空行を折りたたみ範囲から除外するため
 * @param {string[]} lines - 全行テキスト配列
 * @param {number} maxLineNum - 探索上限の 1-based 行番号
 * @returns {number} 非空行の 1-based 行番号（見つからない場合は 0）
 */
function findLastNonEmptyLine(lines: string[], maxLineNum: number): number {
  for (let lineNum = Math.min(maxLineNum, lines.length); lineNum >= 1; lineNum--) {
    if (lines[lineNum - 1].trim().length > 0) {
      return lineNum
    }
  }
  return 0
}

/**
 * 処理名: スタック内セクション確定
 * 処理概要: 指定レベル以上のセクションをスタックから取り出し折りたたみ範囲を確定する
 * 実装理由: 同レベル以上の次見出し出現時に上位配下の範囲を一括確定するため
 * @param {SectionEntry[]} stack - 進行中セクションスタック
 * @param {number} targetLevel - 新規セクションのレベル（末尾確定時は 0）
 * @param {number} endLine - 確定時の終了行番号
 * @param {monaco.languages.FoldingRange[]} output - 結果追加先配列
 * @returns {void} なし
 */
function closeSectionsUntilLevel(
  stack: SectionEntry[],
  targetLevel: number,
  endLine: number,
  output: monaco.languages.FoldingRange[]
): void {
  while (stack.length > 0 && stack[stack.length - 1].level >= targetLevel) {
    const entry = stack.pop() as SectionEntry
    if (endLine > entry.startLine) {
      output.push({ start: entry.startLine, end: endLine })
    }
  }
}

/**
 * 処理名: 開始行集合収集
 * 処理概要: 既存範囲配列から開始行番号の Set を生成する
 * 実装理由: インデント範囲との開始行重複を O(1) で判定するため
 * @param {monaco.languages.FoldingRange[]} ranges - 既存折りたたみ範囲配列
 * @returns {Set<number>} 開始行番号の集合
 */
function collectStartLines(ranges: monaco.languages.FoldingRange[]): Set<number> {
  const starts = new Set<number>()
  for (const r of ranges) {
    starts.add(r.start)
  }
  return starts
}

/**
 * 処理名: インデント範囲収集
 * 処理概要: インデント幅ベースの折りたたみ範囲を算出し、上位範囲と交差しないよう調整する
 * 実装理由: 従来のインデント開閉機能を維持しつつ見出し境界との交差を防ぐため
 * @param {string[]} lines - 全行テキスト配列
 * @param {number} tabSize - タブ幅
 * @param {Set<number>} reservedStarts - 上位優先度で予約済みの開始行集合
 * @param {monaco.languages.FoldingRange[]} primaryRanges - 上位優先度の範囲配列
 * @returns {monaco.languages.FoldingRange[]} 調整済みインデント折りたたみ範囲配列
 */
function collectIndentRanges(
  lines: string[],
  tabSize: number,
  reservedStarts: Set<number>,
  primaryRanges: monaco.languages.FoldingRange[]
): monaco.languages.FoldingRange[] {
  const rawRanges = computeRawIndentRanges(lines, tabSize)
  const result: monaco.languages.FoldingRange[] = []

  for (const range of rawRanges) {
    if (reservedStarts.has(range.start)) continue
    const clampedEnd = clampEndToParent(range.start, range.end, primaryRanges)
    if (clampedEnd > range.start) {
      result.push({ start: range.start, end: clampedEnd })
    }
  }

  return result
}

/**
 * 処理名: 生インデント範囲算出
 * 処理概要: 行のインデントレベルから Monaco 標準相当の折りたたみ範囲を算出する
 * 実装理由: リストやネストコードのインデント開閉挙動を再現するため
 * @param {string[]} lines - 全行テキスト配列
 * @param {number} tabSize - タブ幅
 * @returns {monaco.languages.FoldingRange[]} 生インデント範囲配列
 */
function computeRawIndentRanges(
  lines: string[],
  tabSize: number
): monaco.languages.FoldingRange[] {
  const ranges: monaco.languages.FoldingRange[] = []
  const previousRegions: IndentRegion[] = [{ indent: -1, endAbove: lines.length + 1, line: lines.length + 1 }]

  for (let lineNum = lines.length; lineNum >= 1; lineNum--) {
    const indent = computeIndentLevel(lines[lineNum - 1], tabSize)
    if (indent === -1) continue

    const previous = popDeeperIndentRegions(previousRegions, indent, lineNum, ranges)

    if (previous.indent === indent) {
      previous.endAbove = lineNum
    } else {
      previousRegions.push({ indent, endAbove: lineNum, line: lineNum })
    }
  }

  return ranges
}

/**
 * 処理名: 深いインデント領域のポップと範囲確定
 * 処理概要: 現在行より深いインデント領域をスタックから取り出し折りたたみ範囲を確定する
 * 実装理由: インデント範囲算出のネストと Cognitive Complexity を低減するため
 * @param {IndentRegion[]} previousRegions - インデント領域スタック
 * @param {number} indent - 現在行のインデント幅
 * @param {number} lineNum - 現在行番号
 * @param {monaco.languages.FoldingRange[]} ranges - 範囲追加先配列
 * @returns {IndentRegion} 現在のインデント以下のスタック先頭要素
 */
function popDeeperIndentRegions(
  previousRegions: IndentRegion[],
  indent: number,
  lineNum: number,
  ranges: monaco.languages.FoldingRange[]
): IndentRegion {
  let previous = previousRegions[previousRegions.length - 1]
  if (previous.indent <= indent) {
    return previous
  }

  do {
    previousRegions.pop()
    previous = previousRegions[previousRegions.length - 1]
  } while (previous.indent > indent)

  const endLineNumber = previous.endAbove - 1
  if (endLineNumber - lineNum >= 1) {
    ranges.push({ start: lineNum, end: endLineNumber })
  }
  return previous
}

/**
 * 処理名: インデントレベル計算
 * 処理概要: 行頭の空白・タブからインデント幅を返す（空行は -1）
 * 実装理由: タブ設定を考慮した正確なインデント比較を行うため
 * @param {string} line - 対象行テキスト
 * @param {number} tabSize - タブ幅
 * @returns {number} インデント幅または空行時 -1
 */
function computeIndentLevel(line: string, tabSize: number): number {
  let indent = 0
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === ' ') {
      indent++
    } else if (ch === '\t') {
      indent = indent - (indent % tabSize) + tabSize
    } else {
      return indent
    }
  }
  return -1
}

/**
 * 処理名: 親範囲による終了行クランプ
 * 処理概要: インデント範囲が包含する親セクションの終了行を超えないよう制限する
 * 実装理由: 見出しやコードブロック境界をまたぐ範囲交差を防ぐため
 * @param {number} start - 開始行番号
 * @param {number} end - 終了行番号
 * @param {monaco.languages.FoldingRange[]} primaryRanges - 上位範囲配列
 * @returns {number} 制限後の終了行番号
 */
function clampEndToParent(
  start: number,
  end: number,
  primaryRanges: monaco.languages.FoldingRange[]
): number {
  let minEnd = end
  for (const parent of primaryRanges) {
    if (parent.start < start && parent.end >= start && parent.end < minEnd) {
      minEnd = parent.end
    }
  }
  return minEnd
}

/**
 * 処理名: 範囲ソート・重複排除
 * 処理概要: 開始行昇順でソートし、同一開始行の重複を排除する
 * 実装理由: Monaco FoldingRanges への入力を安定させるため
 * @param {monaco.languages.FoldingRange[]} ranges - 折りたたみ範囲配列
 * @returns {monaco.languages.FoldingRange[]} 整形済み配列
 */
function sortAndDeduplicateRanges(
  ranges: monaco.languages.FoldingRange[]
): monaco.languages.FoldingRange[] {
  const sorted = [...ranges].sort(compareFoldingRanges)
  const result: monaco.languages.FoldingRange[] = []
  let lastStart = -1

  for (const range of sorted) {
    if (range.start !== lastStart) {
      result.push(range)
      lastStart = range.start
    }
  }
  return result
}

/**
 * 処理名: 折りたたみ範囲比較
 * 処理概要: 開始行の昇順で2つの折りたたみ範囲を比較する
 * 実装理由: ソート処理の比較関数として再利用するため
 * @param {monaco.languages.FoldingRange} a - 比較対象A
 * @param {monaco.languages.FoldingRange} b - 比較対象B
 * @returns {number} 比較結果
 */
function compareFoldingRanges(
  a: monaco.languages.FoldingRange,
  b: monaco.languages.FoldingRange
): number {
  return a.start - b.start
}
