import {
  checkBuiltInAiAvailability,
  extractMatchingCandidateTags,
  extractNewGeneratedTags,
  generateSummaryWithAi,
  suggestTagsWithAi
} from '@/utils/builtInAi'

describe('builtInAi utils', () => {
  const originalLanguageModel = globalThis.LanguageModel
  const originalSummarizer = globalThis.Summarizer
  const originalAi = globalThis.ai

  afterEach(() => {
    globalThis.LanguageModel = originalLanguageModel
    globalThis.Summarizer = originalSummarizer
    globalThis.ai = originalAi
  })

  test('API 未実装環境では summary/tags ともに false を返す', async () => {
    delete globalThis.LanguageModel
    delete globalThis.Summarizer
    delete globalThis.ai

    const result = await checkBuiltInAiAvailability()
    expect(result).toEqual({ summary: false, tags: false })
  })

  test('availability が unavailable の場合は false を返す', async () => {
    globalThis.LanguageModel = {
      availability: jest.fn().mockResolvedValue('unavailable'),
      create: jest.fn()
    }
    globalThis.Summarizer = {
      availability: jest.fn().mockResolvedValue('unavailable'),
      create: jest.fn()
    }

    const result = await checkBuiltInAiAvailability()
    expect(result).toEqual({ summary: false, tags: false })
  })

  test('LanguageModel が available の場合は summary/tags ともに true を返す', async () => {
    globalThis.LanguageModel = {
      availability: jest.fn().mockResolvedValue('downloadable'),
      create: jest.fn()
    }
    delete globalThis.Summarizer

    const result = await checkBuiltInAiAvailability()
    expect(result).toEqual({ summary: true, tags: true })
  })

  test('generateSummaryWithAi は LanguageModel でモデルロード進捗を通知し要約を返す', async () => {
    const destroyMock = jest.fn()
    const promptMock = jest.fn().mockResolvedValue('1行目の要約\n2行目の要約\n3行目の要約')
    globalThis.LanguageModel = {
      availability: jest.fn().mockResolvedValue('available'),
      create: jest.fn().mockImplementation(async (options) => {
        if (typeof options.monitor === 'function') {
          options.monitor({
            addEventListener: (_type, cb) => cb({ loaded: 0.5 })
          })
        }
        return { prompt: promptMock, destroy: destroyMock }
      })
    }

    const progressEvents = []
    const summary = await generateSummaryWithAi('長い本文です。', (phase, percent) => {
      progressEvents.push({ phase, percent })
    })

    expect(summary).toBe('1行目の要約\n2行目の要約\n3行目の要約')
    expect(progressEvents).toEqual([
      { phase: 'loading', percent: null },
      { phase: 'loading', percent: 50 },
      { phase: 'generating', percent: null }
    ])
    expect(destroyMock).toHaveBeenCalled()
  })

  test('Summarizer のみ利用可能な環境でも generateSummaryWithAi が動作する', async () => {
    delete globalThis.LanguageModel
    delete globalThis.ai
    const destroyMock = jest.fn()
    const summarizeMock = jest.fn().mockResolvedValue('Summarizerによる要約')
    globalThis.Summarizer = {
      availability: jest.fn().mockResolvedValue('available'),
      create: jest.fn().mockResolvedValue({
        summarize: summarizeMock,
        destroy: destroyMock
      })
    }

    const summary = await generateSummaryWithAi('要約対象の本文')
    expect(summary).toBe('Summarizerによる要約')
    expect(destroyMock).toHaveBeenCalled()
  })

  test('Summarizer と LanguageModel の両方が利用可能な場合は Summarizer を優先して使用する', async () => {
    const lmCreateMock = jest.fn()
    globalThis.LanguageModel = {
      availability: jest.fn().mockResolvedValue('available'),
      create: lmCreateMock
    }
    const summarizeMock = jest.fn().mockResolvedValue('Summarizer優先の要約')
    const destroyMock = jest.fn()
    globalThis.Summarizer = {
      availability: jest.fn().mockResolvedValue('available'),
      create: jest.fn().mockResolvedValue({
        summarize: summarizeMock,
        destroy: destroyMock
      })
    }

    const summary = await generateSummaryWithAi('要約対象の本文')
    expect(summary).toBe('Summarizer優先の要約')
    expect(summarizeMock).toHaveBeenCalled()
    expect(lmCreateMock).not.toHaveBeenCalled()
    expect(destroyMock).toHaveBeenCalled()
  })

  test('Summarizer が unavailable の場合は LanguageModel にフォールバックし initialPrompts でシステム指示を渡す', async () => {
    globalThis.Summarizer = {
      availability: jest.fn().mockResolvedValue('unavailable'),
      create: jest.fn()
    }
    const promptMock = jest.fn().mockResolvedValue('LanguageModelの要約')
    const lmCreateMock = jest.fn().mockResolvedValue({
      prompt: promptMock,
      destroy: jest.fn()
    })
    globalThis.LanguageModel = {
      availability: jest.fn().mockResolvedValue('available'),
      create: lmCreateMock
    }

    const summary = await generateSummaryWithAi('要約対象の本文')
    expect(summary).toBe('LanguageModelの要約')
    expect(lmCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        initialPrompts: [
          expect.objectContaining({
            role: 'system',
            content: expect.any(String)
          })
        ]
      })
    )
    expect(lmCreateMock.mock.calls[0][0]).not.toHaveProperty('systemPrompt')
  })

  test('extractMatchingCandidateTags は候補タグ一覧に一致するタグのみを抽出する', () => {
    const candidates = ['Work', 'Meeting', 'Todo']
    expect(extractMatchingCandidateTags('["work", "Unknown", "Todo"]', candidates)).toEqual(['Work', 'Todo'])
    expect(extractMatchingCandidateTags('Meeting, InvalidTag', candidates)).toEqual(['Meeting'])
    expect(extractMatchingCandidateTags('[]', candidates)).toEqual([])
    expect(extractMatchingCandidateTags('["Unknown"]', candidates)).toEqual([])
    expect(extractMatchingCandidateTags('WorkやMeetingは関連がないため [] を返します', candidates)).toEqual([])
    expect(extractMatchingCandidateTags('Workには該当しません。', candidates)).toEqual([])
  })

  test('extractNewGeneratedTags は既存タグとの重複を除いて最大3件の新規タグを抽出する', () => {
    const existing = ['Work', 'Design']
    expect(extractNewGeneratedTags('["#work", "AI", "Vue", "Chrome", "Extra"]', existing)).toEqual([
      'AI',
      'Vue',
      'Chrome'
    ])
  })

  test('suggestTagsWithAi は候補タグが空でも新しく候補になりそうなタグを最大3つ生成する', async () => {
    const destroyMock = jest.fn()
    const promptMock = jest.fn().mockResolvedValue('["Vue", "TypeScript", "Testing", "Ignored4th"]')
    globalThis.LanguageModel = {
      availability: jest.fn().mockResolvedValue('available'),
      create: jest.fn().mockResolvedValue({
        prompt: promptMock,
        destroy: destroyMock
      })
    }

    const tags = await suggestTagsWithAi('VueとTypeScriptのテストメモ', [])
    expect(tags).toEqual(['Vue', 'TypeScript', 'Testing'])
    expect(promptMock).toHaveBeenCalledTimes(1)
    expect(destroyMock).toHaveBeenCalled()
  })

  test('suggestTagsWithAi は全ドキュメントのタグ一覧から一致タグを選定し、別に新規タグを最大3つ生成する', async () => {
    const destroyMock = jest.fn()
    const promptMock = jest.fn()
      .mockResolvedValueOnce('["Design", "NonExistent"]')
      .mockResolvedValueOnce('["UI", "Figma", "Design", "Prototype"]')
    globalThis.LanguageModel = {
      availability: jest.fn().mockResolvedValue('available'),
      create: jest.fn().mockResolvedValue({
        prompt: promptMock,
        destroy: destroyMock
      })
    }

    const tags = await suggestTagsWithAi('UI設計のメモ', ['Design', 'Backend', 'Todo'])
    expect(tags).toEqual(['Design', 'UI', 'Figma', 'Prototype'])
    expect(promptMock).toHaveBeenCalledTimes(2)
    expect(destroyMock).toHaveBeenCalledTimes(2)
  })

  test('QuotaExceededError 発生時は入力を縮小してリトライし成功する', async () => {
    const promptMock = jest.fn().mockImplementation(async (input) => {
      if (input.length > 600) {
        const err = new Error('The input is too large.')
        err.name = 'QuotaExceededError'
        throw err
      }
      return '縮小後要約'
    })
    globalThis.LanguageModel = {
      availability: jest.fn().mockResolvedValue('available'),
      create: jest.fn().mockResolvedValue({
        prompt: promptMock,
        destroy: jest.fn()
      })
    }

    const longText = 'あ'.repeat(1200)
    const summary = await generateSummaryWithAi(longText)
    expect(summary).toBe('縮小後要約')
    expect(promptMock.mock.calls.length).toBeGreaterThan(1)
  })

  test('長文本文はチャンク分割して要約し最終的に3行要約へ統合する', async () => {
    const promptMock = jest.fn().mockResolvedValue('要約結果')
    globalThis.LanguageModel = {
      availability: jest.fn().mockResolvedValue('available'),
      create: jest.fn().mockResolvedValue({
        prompt: promptMock,
        destroy: jest.fn()
      })
    }

    const veryLongText = '長文テスト'.repeat(1000)
    const summary = await generateSummaryWithAi(veryLongText)
    expect(summary).toBe('要約結果')
    expect(promptMock.mock.calls.length).toBeGreaterThan(2)
  })
})
