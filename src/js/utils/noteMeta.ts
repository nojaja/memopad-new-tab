/** Gmail ラベル風のパステルカラーパレット */
export interface TagBadgeStyle {
  backgroundColor: string
  color: string
  borderColor: string
}

const TAG_COLOR_PALETTE: TagBadgeStyle[] = [
  { backgroundColor: '#e8f0fe', color: '#1967d2', borderColor: '#d2e3fc' },
  { backgroundColor: '#e6f4ea', color: '#137333', borderColor: '#ceead6' },
  { backgroundColor: '#fef7e0', color: '#b06000', borderColor: '#feefc3' },
  { backgroundColor: '#fce8e6', color: '#c5221f', borderColor: '#fad2cf' },
  { backgroundColor: '#f3e8fd', color: '#7627bb', borderColor: '#e9d2fd' },
  { backgroundColor: '#e4f7fb', color: '#007b83', borderColor: '#cbf0f8' },
  { backgroundColor: '#feefe3', color: '#c26401', borderColor: '#fedfc8' },
  { backgroundColor: '#fde7f3', color: '#b80672', borderColor: '#fbcfe8' }
]

/**
 * 処理名: 見出し要約抽出
 * 処理概要: Markdown 本文から # と ## の見出し行を抽出して改行区切りで返す
 * 実装理由: 要約の永続化データが未設定のノートを開いた際に初期表示用の要約を自動生成するため
 * @param {string} content - Markdown 本文
 * @returns {string} 抽出した見出し行の結合文字列
 */
export function extractHeadingsSummary(content: unknown): string {
  if (typeof content !== 'string' || content.length === 0) return ''
  const lines = content.split(/\r?\n/)
  const headings = lines
    .map((line) => line.trim())
    .filter((line) => /^#{1,2}(?:\s+|$)/.test(line) && !line.startsWith('###'))
  return headings.join('\n')
}

/**
 * 処理名: タグ一覧正規化
 * 処理概要: 任意の入力値をトリム・空文字除外・重複排除した文字列配列に正規化する
 * 実装理由: ストレージ保存値やユーザー入力のタグ一覧を一貫した形式で扱うため
 * @param {unknown} tags - 正規化対象のタグ値
 * @returns {string[]} 正規化済みタグ配列
 */
export function normalizeTags(tags: unknown): string[] {
  if (!Array.isArray(tags)) return []
  const seen = new Set<string>()
  const result: string[] = []
  for (const rawTag of tags) {
    if (typeof rawTag !== 'string') continue
    const trimmed = rawTag.trim()
    if (!trimmed || seen.has(trimmed)) continue
    seen.add(trimmed)
    result.push(trimmed)
  }
  return result
}

/**
 * 処理名: タグバッジ配色取得
 * 処理概要: タグ文字列のハッシュ値から Gmail ラベル風の配色スタイルを返す
 * 実装理由: 複数タグを視覚的に区別しやすいラベル表示にするため
 * @param {string} tag - タグ名
 * @returns {TagBadgeStyle} 背景色・文字色・枠線色のスタイルオブジェクト
 */
export function getTagBadgeColor(tag: string): TagBadgeStyle {
  if (!tag) return TAG_COLOR_PALETTE[0]
  let hash = 0
  for (let i = 0; i < tag.length; i++) {
    hash = ((hash << 5) - hash + tag.charCodeAt(i)) | 0
  }
  const index = Math.abs(hash) % TAG_COLOR_PALETTE.length
  return TAG_COLOR_PALETTE[index]
}

/**
 * 処理名: ノート検索一致判定
 * 処理概要: 本文またはタグ一覧に検索フィルター文字列が含まれるかを判定する
 * 実装理由: サイドバー検索で本文だけでなくタグでもノートを絞り込めるようにするため
 * @param {string} content - ノート本文
 * @param {unknown} tags - ノートのタグ一覧
 * @param {string} filter - 検索フィルター文字列
 * @returns {boolean} 一致する場合は true
 */
export function matchesSearchFilter(content: string, tags: unknown, filter: string): boolean {
  if (!filter) return true
  const normalizedFilter = filter.toLowerCase()
  if (content.toLowerCase().includes(normalizedFilter)) {
    return true
  }
  const normalizedTags = normalizeTags(tags)
  return normalizedTags.some((tag) => tag.toLowerCase().includes(normalizedFilter))
}
