import { normalizeTags } from './noteMeta'

/** Built-in AI 利用可否状態 */
export interface BuiltInAiAvailability {
  summary: boolean
  tags: boolean
}

/** 進捗・ステータス通知コールバック */
export type AiProgressCallback = (phase: 'loading' | 'generating', progressPercent: number | null) => void

interface DownloadProgressEvent {
  loaded?: number
  total?: number
}

interface DownloadMonitor {
  addEventListener(type: string, listener: (event: DownloadProgressEvent) => void): void
}

interface LanguageModelSession {
  prompt(input: string): Promise<string>
  measureInputUsage?: (input: string) => Promise<number>
  inputQuota?: number
  destroy?: () => void
}

interface LanguageModelApi {
  availability(options?: Record<string, unknown>): Promise<string>
  create(options?: Record<string, unknown>): Promise<LanguageModelSession>
}

interface SummarizerInstance {
  summarize(input: string, options?: Record<string, unknown>): Promise<string>
  destroy?: () => void
}

interface SummarizerApi {
  availability(options?: Record<string, unknown>): Promise<string>
  create(options?: Record<string, unknown>): Promise<SummarizerInstance>
}

const AVAILABLE_STATES = new Set(['available', 'downloadable', 'downloading', 'readily', 'after-download'])
const DEFAULT_CHUNK_CHAR_LIMIT = 1500
const MAX_SUMMARY_CHUNKS = 5
const MIN_RETRY_CHARS = 200
const MAX_QUOTA_RETRIES = 5

const SUMMARY_LANGUAGE_MODEL_OPTIONS = {
  expectedInputs: [{ type: 'text', languages: ['ja', 'en'] }],
  expectedOutputs: [{ type: 'text', languages: ['ja'] }]
}

const SUMMARIZER_OPTIONS = {
  type: 'tldr',
  format: 'plain-text',
  length: 'medium',
  expectedInputLanguages: ['ja', 'en'],
  outputLanguage: 'ja'
}

/**
 * 処理名: LanguageModel API 取得
 * 処理概要: グローバル環境から Chrome Built-in AI の LanguageModel API を取得する
 * 実装理由: ブラウザ環境やテスト環境での参照を一元化するため
 * @returns {LanguageModelApi|null} LanguageModel API オブジェクト（未対応時は null）
 */
function getLanguageModelApi(): LanguageModelApi | null {
  const g = globalThis as unknown as {
    LanguageModel?: LanguageModelApi
    ai?: { languageModel?: LanguageModelApi }
  }
  if (g.LanguageModel && typeof g.LanguageModel.availability === 'function' && typeof g.LanguageModel.create === 'function') {
    return g.LanguageModel
  }
  if (g.ai?.languageModel && typeof g.ai.languageModel.availability === 'function' && typeof g.ai.languageModel.create === 'function') {
    return g.ai.languageModel
  }
  return null
}

/**
 * 処理名: Summarizer API 取得
 * 処理概要: グローバル環境から Chrome Built-in AI の Summarizer API を取得する
 * 実装理由: LanguageModel 非対応時でも Summarizer が利用可能な環境に対応するため
 * @returns {SummarizerApi|null} Summarizer API オブジェクト（未対応時は null）
 */
function getSummarizerApi(): SummarizerApi | null {
  const g = globalThis as unknown as {
    Summarizer?: SummarizerApi
    ai?: { summarizer?: SummarizerApi }
  }
  if (g.Summarizer && typeof g.Summarizer.availability === 'function' && typeof g.Summarizer.create === 'function') {
    return g.Summarizer
  }
  if (g.ai?.summarizer && typeof g.ai.summarizer.availability === 'function' && typeof g.ai.summarizer.create === 'function') {
    return g.ai.summarizer
  }
  return null
}

/**
 * 処理名: API 利用可能状態判定
 * 処理概要: availability() の戻り値が利用可能な状態を示すか判定する
 * 実装理由: available / downloadable / downloading などの有効状態を統一判定するため
 * @param {unknown} status - availability() の戻り値
 * @returns {boolean} 利用可能な場合は true
 */
function isAvailableStatus(status: unknown): boolean {
  return typeof status === 'string' && AVAILABLE_STATES.has(status)
}

/**
 * 処理名: ダウンロード進捗率算出
 * 処理概要: downloadprogress イベントから 0〜100 のパーセンテージを算出する
 * 実装理由: API ごとの loaded/total 表現差異を吸収して UI に進捗表示するため
 * @param {DownloadProgressEvent} event - 進捗イベント
 * @returns {number|null} 0〜100 の進捗率（算出不能時は null）
 */
function calculateProgressPercent(event: DownloadProgressEvent): number | null {
  if (typeof event.loaded !== 'number' || Number.isNaN(event.loaded)) return null
  if (typeof event.total === 'number' && event.total > 0) {
    return Math.min(100, Math.max(0, Math.round((event.loaded / event.total) * 100)))
  }
  if (event.loaded <= 1) {
    return Math.min(100, Math.max(0, Math.round(event.loaded * 100)))
  }
  return null
}

/**
 * 処理名: ダウンロードモニター生成
 * 処理概要: モデルダウンロード進捗をコールバックへ通知する monitor 関数を生成する
 * 実装理由: LanguageModel.create と Summarizer.create で共通の進捗通知を行うため
 * @param {AiProgressCallback} [onProgress] - 進捗通知コールバック
 * @returns {(m: DownloadMonitor) => void} monitor オプション関数
 */
function createDownloadMonitor(onProgress?: AiProgressCallback): (m: DownloadMonitor) => void {
  return (m: DownloadMonitor) => {
    if (!m || typeof m.addEventListener !== 'function') return
    m.addEventListener('downloadprogress', (event: DownloadProgressEvent) => {
      onProgress?.('loading', calculateProgressPercent(event))
    })
  }
}

/**
 * 処理名: クォータ超過エラー判定
 * 処理概要: 入力サイズ超過（QuotaExceededError）かどうかを判定する
 * 実装理由: コンテキスト長超過時に入力を縮小してリトライするため
 * @param {unknown} error - 発生したエラー
 * @returns {boolean} 入力超過エラーなら true
 */
function isQuotaExceededError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const err = error as { name?: unknown; message?: unknown }
  if (err.name === 'QuotaExceededError') return true
  return typeof err.message === 'string' && err.message.toLowerCase().includes('too large')
}

/**
 * 処理名: 長文テキストチャンク分割
 * 処理概要: 長い本文を上限文字数ごとのチャンク配列へ分割する（多すぎる場合は均等サンプリング）
 * 実装理由: ローカルLLMの小さなコンテキストウィンドウでも長文を要約できるようにするため
 * @param {string} text - 対象テキスト
 * @param {number} chunkSize - 1チャンクの最大文字数
 * @returns {string[]} チャンク配列
 */
function splitTextIntoChunks(text: string, chunkSize = DEFAULT_CHUNK_CHAR_LIMIT): string[] {
  if (text.length <= chunkSize) return [text]
  const chunks: string[] = []
  for (let i = 0; i < text.length; i += chunkSize) {
    chunks.push(text.slice(i, i + chunkSize))
  }
  if (chunks.length <= MAX_SUMMARY_CHUNKS) return chunks

  const sampled: string[] = []
  for (let i = 0; i < MAX_SUMMARY_CHUNKS; i++) {
    const idx = Math.floor((i * (chunks.length - 1)) / (MAX_SUMMARY_CHUNKS - 1))
    sampled.push(chunks[idx])
  }
  return sampled
}

/**
 * 処理名: セッション入力クォータチェック
 * 処理概要: measureInputUsage と inputQuota が利用可能な場合にプロンプトが上限内に収まるか確認する
 * 実装理由: prompt() 実行前にクォータ超過を検出して入力を縮小できるようにするため
 * @param {LanguageModelSession} session - AI セッション
 * @param {string} promptText - 送信予定のプロンプト
 * @returns {Promise<boolean>} 送信可能なら true
 */
async function fitsSessionQuota(session: LanguageModelSession, promptText: string): Promise<boolean> {
  if (typeof session.measureInputUsage !== 'function' || typeof session.inputQuota !== 'number') {
    return true
  }
  try {
    const usage = await session.measureInputUsage(promptText)
    return usage <= session.inputQuota * 0.85
  } catch {
    return true
  }
}

/**
 * 処理名: リトライ用テキスト縮小
 * 処理概要: テキスト長を半減させて最小長を下回らない範囲で切り詰める
 * 実装理由: クォータ超過時のリトライ処理を単純化するため
 * @param {string} text - 縮小対象テキスト
 * @returns {string} 縮小後のテキスト
 */
function shrinkTextForQuota(text: string): string {
  return text.slice(0, Math.max(MIN_RETRY_CHARS, Math.floor(text.length / 2)))
}

/**
 * 処理名: 単一プロンプト試行
 * 処理概要: セッションを生成してクォータ確認後にプロンプトを実行する
 * 実装理由: runPromptWithQuotaFallback の認知複雑度を下げるため
 * @param {LanguageModelApi} lm - LanguageModel API
 * @param {string} systemPrompt - システムプロンプト
 * @param {string} promptText - ユーザープロンプト
 * @param {AiProgressCallback} [onProgress] - 進捗コールバック
 * @returns {Promise<{ ok: boolean, text: string }>} 実行結果
 */
async function tryPromptOnce(
  lm: LanguageModelApi,
  systemPrompt: string,
  promptText: string,
  onProgress?: AiProgressCallback
): Promise<{ ok: boolean; text: string; error?: unknown }> {
  const session = await lm.create({
    ...SUMMARY_LANGUAGE_MODEL_OPTIONS,
    ...(systemPrompt ? { initialPrompts: [{ role: 'system', content: systemPrompt }] } : {}),
    monitor: onProgress ? createDownloadMonitor(onProgress) : undefined
  })
  try {
    const fits = await fitsSessionQuota(session, promptText)
    if (!fits) return { ok: false, text: '', error: new Error('Input exceeds session quota') }
    onProgress?.('generating', null)
    const result = await session.prompt(promptText)
    return { ok: true, text: typeof result === 'string' ? result.trim() : '' }
  } catch (error) {
    if (isQuotaExceededError(error)) {
      return { ok: false, text: '', error }
    }
    throw error
  } finally {
    session.destroy?.()
  }
}

/**
 * 処理名: クォータリトライ付きプロンプト実行
 * 処理概要: 入力がコンテキスト上限を超える場合に本文を縮小しながらプロンプトを実行する
 * 実装理由: QuotaExceededError による失敗を防ぎ、確実に結果を返すため
 * @param {LanguageModelApi} lm - LanguageModel API
 * @param {string} systemPrompt - システムプロンプト
 * @param {string} sourceText - 本文テキスト
 * @param {(text: string) => string} buildPrompt - 本文からプロンプトを組み立てる関数
 * @param {AiProgressCallback} [onProgress] - 進捗コールバック
 * @returns {Promise<string>} モデル出力文字列
 */
async function runPromptWithQuotaFallback(
  lm: LanguageModelApi,
  systemPrompt: string,
  sourceText: string,
  buildPrompt: (text: string) => string,
  onProgress?: AiProgressCallback
): Promise<string> {
  let currentText = sourceText.slice(0, DEFAULT_CHUNK_CHAR_LIMIT)
  let lastError: unknown = new Error('Input exceeds session quota')

  for (let attempt = 0; attempt <= MAX_QUOTA_RETRIES; attempt++) {
    const res = await tryPromptOnce(
      lm,
      systemPrompt,
      buildPrompt(currentText),
      attempt === 0 ? onProgress : undefined
    )
    if (res.ok) return res.text
    lastError = res.error
    if (currentText.length <= MIN_RETRY_CHARS) break
    currentText = shrinkTextForQuota(currentText)
  }

  throw lastError
}

/**
 * 処理名: クォータリトライ付き Summarizer 実行
 * 処理概要: Summarizer API で入力超過時に本文を縮小しながら要約を実行する
 * 実装理由: Summarizer 利用時にも QuotaExceededError を回避するため
 * @param {SummarizerApi} summarizer - Summarizer API
 * @param {string} sourceText - 本文テキスト
 * @param {AiProgressCallback} [onProgress] - 進捗コールバック
 * @returns {Promise<string>} 要約文字列
 */
async function runSummarizerWithQuotaFallback(
  summarizer: SummarizerApi,
  sourceText: string,
  onProgress?: AiProgressCallback
): Promise<string> {
  let currentText = sourceText
  let lastError: unknown = null

  for (let attempt = 0; attempt <= MAX_QUOTA_RETRIES; attempt++) {
    const instance = await summarizer.create({
      ...SUMMARIZER_OPTIONS,
      monitor: attempt === 0 ? createDownloadMonitor(onProgress) : undefined
    })
    try {
      onProgress?.('generating', null)
      const result = await instance.summarize(currentText)
      return typeof result === 'string' ? result.trim() : ''
    } catch (error) {
      lastError = error
      if (!isQuotaExceededError(error) || currentText.length <= MIN_RETRY_CHARS) {
        throw error
      }
      currentText = currentText.slice(0, Math.max(MIN_RETRY_CHARS, Math.floor(currentText.length / 2)))
    } finally {
      instance.destroy?.()
    }
  }

  throw lastError
}

/**
 * 処理名: Built-in AI 利用可否チェック
 * 処理概要: 現在の環境で要約生成およびタグ選定のローカルLLMが利用可能かを判定する
 * 実装理由: 利用できない環境では生成ボタンを非表示にするため
 * @returns {Promise<BuiltInAiAvailability>} 要約・タグそれぞれの利用可否
 */
export async function checkBuiltInAiAvailability(): Promise<BuiltInAiAvailability> {
  let canUseLanguageModel = false
  let canUseSummarizer = false

  const lm = getLanguageModelApi()
  if (lm) {
    try {
      const status = await lm.availability(SUMMARY_LANGUAGE_MODEL_OPTIONS)
      canUseLanguageModel = isAvailableStatus(status)
    } catch {
      canUseLanguageModel = false
    }
  }

  const summarizer = getSummarizerApi()
  if (summarizer) {
    try {
      const status = await summarizer.availability(SUMMARIZER_OPTIONS)
      canUseSummarizer = isAvailableStatus(status)
    } catch {
      canUseSummarizer = false
    }
  }

  return {
    summary: canUseLanguageModel || canUseSummarizer,
    tags: canUseLanguageModel
  }
}

/**
 * 処理名: 要約プロンプト組み立て
 * 処理概要: 本文テキストから3行要約用のプロンプト文字列を生成する
 * 実装理由: チャンク要約と単一要約で共通のプロンプト形式を使うため
 * @param {string} text - 要約対象テキスト
 * @returns {string} プロンプト文字列
 */
function buildSummaryPrompt(text: string): string {
  return `以下の本文を3行程度で要約してください。\n\n${text}`
}

/**
 * 処理名: LanguageModel による段階的要約
 * 処理概要: チャンク分割と統合要約を用いて長文でも3行程度の要約を生成する
 * 実装理由: generateSummaryWithAi の認知複雑度を下げるため
 * @param {LanguageModelApi} lm - LanguageModel API
 * @param {string} content - トリム済み本文
 * @param {AiProgressCallback} [onProgress] - 進捗コールバック
 * @returns {Promise<string>} 要約文字列
 */
async function summarizeWithLanguageModel(
  lm: LanguageModelApi,
  content: string,
  onProgress?: AiProgressCallback
): Promise<string> {
  const systemPrompt = 'あなたはメモの要約アシスタントです。与えられた本文の内容を日本語で3行程度の簡潔な要約にまとめてください。余計な前置きは出力しないでください。'
  onProgress?.('loading', null)
  const chunks = splitTextIntoChunks(content)
  if (chunks.length === 1) {
    return runPromptWithQuotaFallback(lm, systemPrompt, chunks[0], buildSummaryPrompt, onProgress)
  }

  const partialSummaries: string[] = []
  for (let i = 0; i < chunks.length; i++) {
    const partial = await runPromptWithQuotaFallback(
      lm,
      systemPrompt,
      chunks[i],
      buildSummaryPrompt,
      i === 0 ? onProgress : undefined
    )
    if (partial) partialSummaries.push(partial)
  }
  const combined = partialSummaries.join('\n')
  if (!combined) return ''
  return runPromptWithQuotaFallback(lm, systemPrompt, combined, buildSummaryPrompt)
}

/**
 * 処理名: ローカルLLMによる要約生成
 * 処理概要: ボタン押下時にモデルをロード・初期化し、本文から3行程度の要約を生成する
 * 実装理由: オンデバイスAIを用いてメモの要約を自動作成するため
 * @param {string} content - ノート本文
 * @param {AiProgressCallback} [onProgress] - 準備・生成状況の通知コールバック
 * @returns {Promise<string>} 生成された要約文字列
 */
export async function generateSummaryWithAi(content: string, onProgress?: AiProgressCallback): Promise<string> {
  const trimmedContent = typeof content === 'string' ? content.trim() : ''
  if (!trimmedContent) return ''

  const summarizer = getSummarizerApi()
  if (summarizer) {
    const status = await summarizer.availability(SUMMARIZER_OPTIONS).catch(() => 'unavailable')
    if (isAvailableStatus(status)) {
      onProgress?.('loading', null)
      return runSummarizerWithQuotaFallback(summarizer, trimmedContent, onProgress)
    }
  }

  const lm = getLanguageModelApi()
  if (lm) {
    const status = await lm.availability(SUMMARY_LANGUAGE_MODEL_OPTIONS).catch(() => 'unavailable')
    if (isAvailableStatus(status)) {
      return summarizeWithLanguageModel(lm, trimmedContent, onProgress)
    }
  }

  throw new Error('Built-in AI is unavailable')
}

/**
 * 処理名: JSON配列形式タグ抽出
 * 処理概要: LLM 応答内の JSON 配列文字列をパースして文字列要素一覧を返す
 * 実装理由: extractMatchingCandidateTags の認知複雑度を分割して下げるため
 * @param {string} responseText - LLM の出力テキスト
 * @returns {string[]|null} 抽出できた場合は文字列配列、解析不能時は null
 */
function parseJsonTagArray(responseText: string): string[] | null {
  const jsonMatch = responseText.match(/\[[\s\S]*\]/)
  if (!jsonMatch) return null
  try {
    const parsed = JSON.parse(jsonMatch[0]) as unknown
    if (!Array.isArray(parsed)) return null
    return parsed.filter((item): item is string => typeof item === 'string')
  } catch {
    return null
  }
}

/**
 * 処理名: 候補タグ一致追加
 * 処理概要: トークン文字列を整形して候補マップに一致すれば結果配列へ追加する
 * 実装理由: JSON 配列・区切り文字分割で共通の一致判定を行うため
 * @param {string} token - 評価対象のトークン文字列
 * @param {Map<string, string>} lowerToOriginal - 小文字キーから元タグ名へのマップ
 * @param {Set<string>} seen - 重複排除用セット
 * @param {string[]} matched - 一致結果の出力配列
 */
function pushMatchingCandidate(
  token: string,
  lowerToOriginal: Map<string, string>,
  seen: Set<string>,
  matched: string[]
): void {
  const trimmed = token.trim().replace(/^["'`[\]-]+|["'`[\]]+$/g, '').trim()
  if (!trimmed) return
  const original = lowerToOriginal.get(trimmed.toLowerCase())
  if (original && !seen.has(original)) {
    seen.add(original)
    matched.push(original)
  }
}

/**
 * 処理名: モデル応答から一致タグ抽出
 * 処理概要: LLM の出力テキストから候補タグ一覧に一致するタグのみを抽出する
 * 実装理由: 既存タグ一覧にない勝手なタグの追加を防ぐため
 * @param {string} responseText - LLM の出力テキスト
 * @param {string[]} candidateTags - 全ドキュメントの既存タグ一覧
 * @returns {string[]} 候補一覧と一致したタグ配列
 */
export function extractMatchingCandidateTags(responseText: string, candidateTags: string[]): string[] {
  const normalizedCandidates = normalizeTags(candidateTags)
  if (!responseText || normalizedCandidates.length === 0) return []

  const lowerToOriginal = new Map<string, string>(
    normalizedCandidates.map((tag) => [tag.toLowerCase(), tag])
  )
  const matched: string[] = []
  const seen = new Set<string>()

  const jsonItems = parseJsonTagArray(responseText)
  if (jsonItems !== null) {
    jsonItems.forEach((item) => pushMatchingCandidate(item, lowerToOriginal, seen, matched))
    return matched
  }

  responseText.split(/[\r\n,、]+/).forEach((item) => {
    pushMatchingCandidate(item, lowerToOriginal, seen, matched)
  })
  return matched
}

/**
 * 処理名: 新規タグ候補整形抽出
 * 処理概要: LLM の出力テキストから新規タグ候補を抽出し、既存タグと重複しない最大件数分を返す
 * 実装理由: 既存タグにない新しいタグ候補を安全に最大3件まで追加するため
 * @param {string} responseText - LLM の出力テキスト
 * @param {string[]} existingTags - 除外対象の既存タグ一覧
 * @param {number} [maxCount=3] - 最大抽出件数
 * @returns {string[]} 抽出された新規タグ配列
 */
export function extractNewGeneratedTags(
  responseText: string,
  existingTags: string[] = [],
  maxCount = 3
): string[] {
  if (!responseText || maxCount <= 0) return []
  const existingLowerSet = new Set(normalizeTags(existingTags).map((tag) => tag.toLowerCase()))
  const jsonItems = parseJsonTagArray(responseText)
  const rawTokens = jsonItems !== null
    ? jsonItems
    : responseText.split(/[\r\n,、]+/)

  const cleaned: string[] = []
  for (const token of rawTokens) {
    const trimmed = token
      .trim()
      .replace(/^["'`[\]-]+|["'`[\]]+$/g, '')
      .replace(/^#+/, '')
      .trim()
    if (!trimmed || trimmed.length > 30) continue
    if (trimmed === '[]' || trimmed === 'なし' || trimmed === '該当なし') continue
    if (existingLowerSet.has(trimmed.toLowerCase())) continue
    cleaned.push(trimmed)
  }

  return normalizeTags(cleaned).slice(0, maxCount)
}

/**
 * 処理名: 新規タグ生成プロンプト実行
 * 処理概要: 本文から既存タグ以外の新しいタグ候補を最大3つ生成する
 * 実装理由: 既存タグがない場合や既存タグと別に新規タグを提案するため
 * @param {LanguageModelApi} lm - LanguageModel API
 * @param {string} trimmedContent - トリム済み本文
 * @param {string[]} excludedTags - 重複回避用の既存タグ一覧
 * @param {AiProgressCallback} [onProgress] - 進捗コールバック
 * @returns {Promise<string[]>} 生成された新規タグ配列（最大3件）
 */
async function generateNewTagsWithLanguageModel(
  lm: LanguageModelApi,
  trimmedContent: string,
  excludedTags: string[],
  onProgress?: AiProgressCallback
): Promise<string[]> {
  const systemPrompt = [
    'あなたは簡潔なタグ生成アシスタントです。',
    '本文の主題・キーワード・分野を表す、短くて整理しやすい新しいタグを最大3つ生成してください。',
    '出力はタグ文字列のみを含む JSON 配列形式（例: ["タグ1", "タグ2", "タグ3"]）だけとし、説明文や記号(#)は出力しないでください。'
  ].join('\n')

  const result = await runPromptWithQuotaFallback(
    lm,
    systemPrompt,
    trimmedContent,
    /**
     * 処理名: 新規タグ生成プロンプト組み立て
     * 処理概要: 本文と既存タグ一覧から新規タグ生成用プロンプトを作成する
     * 実装理由: 既存タグと重複しない最大3件の新規タグを生成するため
     * @param {string} text - 縮小済み本文テキスト
     * @returns {string} プロンプト文字列
     */
    (text: string) => {
      const lines = [
        '本文:',
        text,
        '',
        '条件:',
        '- 本文の内容を端的に表す新しいタグを最大3件まで生成してください。',
        '- 各タグは短い単語または短いフレーズにしてください。',
        '- 出力は JSON 配列のみを返してください。'
      ]
      if (excludedTags.length > 0) {
        lines.splice(
          4,
          0,
          `- 次の既存タグとは重複しない新しいタグを生成してください: ${JSON.stringify(excludedTags)}`
        )
      }
      return lines.join('\n')
    },
    onProgress
  )

  return extractNewGeneratedTags(result, excludedTags, 3)
}

/**
 * 処理名: ローカルLLMによるタグ選定・新規生成
 * 処理概要: 既存タグ一覧からの選定に加え、新しい候補タグを最大3つローカルLLMで生成する
 * 実装理由: 既存タグの再利用と新規タグの提案を同時に行うため
 * @param {string} content - ノート本文
 * @param {string[]} candidateTags - 全ドキュメントのタグ一覧
 * @param {AiProgressCallback} [onProgress] - 準備・生成状況の通知コールバック
 * @returns {Promise<string[]>} 選定・生成されたタグ配列
 */
export async function suggestTagsWithAi(
  content: string,
  candidateTags: string[],
  onProgress?: AiProgressCallback
): Promise<string[]> {
  const trimmedContent = typeof content === 'string' ? content.trim() : ''
  if (!trimmedContent) return []

  const lm = getLanguageModelApi()
  if (!lm) {
    throw new Error('Built-in AI LanguageModel is unavailable')
  }

  onProgress?.('loading', null)
  const normalizedCandidates = normalizeTags(candidateTags)
  let matchedExistingTags: string[] = []

  if (normalizedCandidates.length > 0) {
    const systemPrompt = [
      'あなたは厳格なタグ分類アシスタントです。',
      '候補タグ一覧の中から、本文の主題や内容に直接かつ強く一致するタグだけを厳選してください。',
      '少しでも関連が薄いものや迷うものは絶対に選ばないでください。該当するタグがない場合は空配列 [] を返してください。',
      '出力は候補タグのみを含む JSON 配列形式（例: [] または ["該当タグ"]）だけとし、説明文は一切出力しないでください。'
    ].join('\n')
    const result = await runPromptWithQuotaFallback(
      lm,
      systemPrompt,
      trimmedContent,
      /**
       * 処理名: タグ選定プロンプト組み立て
       * 処理概要: 候補タグ一覧と本文から厳格なタグ選定プロンプトを生成する
       * 実装理由: 関連性の低いタグの誤選定を防ぐため厳密な選定基準を指示するため
       * @param {string} text - 縮小済み本文テキスト
       * @returns {string} プロンプト文字列
       */
      (text: string) => [
        `候補タグ一覧: ${JSON.stringify(normalizedCandidates)}`,
        '',
        '本文:',
        text,
        '',
        '条件:',
        '- 本文の主題と明確に一致するタグのみ最大3件まで選んでください。',
        '- 関連が薄いタグ・推測レベルのタグは除外してください。',
        '- 一致するタグが1つもなければ必ず [] を返してください。',
        '- 出力は JSON 配列のみを返してください。'
      ].join('\n'),
      onProgress
    )
    matchedExistingTags = extractMatchingCandidateTags(result, normalizedCandidates)
  }

  const excludedForNew = normalizeTags([...normalizedCandidates, ...matchedExistingTags])
  const newTags = await generateNewTagsWithLanguageModel(
    lm,
    trimmedContent,
    excludedForNew,
    normalizedCandidates.length === 0 ? onProgress : undefined
  )

  return normalizeTags([...matchedExistingTags, ...newTags])
}
