const storeModule = require('@/store/index').default

describe('store タグ・要約・タグ検索テスト', () => {
  beforeEach(async () => {
    window.localStorage.clear()
    storeModule.commit('replaceNoteKeyList', [])
    storeModule.state.noteRecords = {}
    storeModule.state.itemList = { filter: '' }
    await storeModule.dispatch('newProject')
  })

  test('新規メモ作成や本文編集では永続化データに summary を作成しない', async () => {
    const noteName = storeModule.getters.currentFile.projectName
    expect(storeModule.getters.currentNoteSummary).toBeUndefined()
    expect(storeModule.state.noteRecords[noteName].summary).toBeUndefined()

    await storeModule.dispatch('update', '# 見出し1\n本文')
    await storeModule.dispatch('updateTitle', '新タイトル')

    expect(storeModule.getters.currentNoteSummary).toBeUndefined()
    expect(storeModule.state.noteRecords[noteName].summary).toBeUndefined()
  })

  test('updateSummary を呼んだときのみ summary が永続化され、その後の本文編集でも保持される', async () => {
    const noteName = storeModule.getters.currentFile.projectName
    await storeModule.dispatch('updateSummary', 'カスタム要約')

    expect(storeModule.getters.currentNoteSummary).toBe('カスタム要約')
    expect(storeModule.state.noteRecords[noteName].summary).toBe('カスタム要約')

    await storeModule.dispatch('update', '# 更新後本文')
    expect(storeModule.getters.currentNoteSummary).toBe('カスタム要約')
    expect(storeModule.state.noteRecords[noteName].summary).toBe('カスタム要約')
  })

  test('updateTags で複数タグを保存でき、本文編集でも保持される', async () => {
    const noteName = storeModule.getters.currentFile.projectName
    await storeModule.dispatch('updateTags', ['work', 'urgent', 'work'])

    expect(storeModule.getters.currentNoteTags).toEqual(['work', 'urgent'])
    expect(storeModule.state.noteRecords[noteName].tags).toEqual(['work', 'urgent'])

    await storeModule.dispatch('update', '本文変更')
    expect(storeModule.getters.currentNoteTags).toEqual(['work', 'urgent'])
  })

  test('refreshFileList でタグ名による検索ができる', async () => {
    const noteName = storeModule.getters.currentFile.projectName
    await storeModule.dispatch('update', '本文には含まれないテキスト')
    await storeModule.dispatch('updateTags', ['GmailLabel', 'ProjectX'])

    storeModule.state.itemList.filter = 'projectx'
    const matched = storeModule.getters.refreshFileList
    expect(matched.some((item) => item.uri === noteName)).toBe(true)

    storeModule.state.itemList.filter = 'nomatchtag'
    const unmatched = storeModule.getters.refreshFileList
    expect(unmatched.some((item) => item.uri === noteName)).toBe(false)
  })

  test('allNoteTags が全ドキュメントのタグを重複なく返す', async () => {
    await storeModule.dispatch('updateTags', ['alpha', 'beta'])
    await storeModule.dispatch('newProject')
    await storeModule.dispatch('updateTags', ['beta', 'gamma'])

    expect(storeModule.getters.allNoteTags).toEqual(['alpha', 'beta', 'gamma'])
  })

  test('updateSummary に noteName を指定すると別ノートを開いていても元ノートの要約が更新される', async () => {
    const firstNoteName = storeModule.getters.currentFile.projectName
    await storeModule.dispatch('newProject')
    const secondNoteName = storeModule.getters.currentFile.projectName

    expect(secondNoteName).not.toBe(firstNoteName)

    await storeModule.dispatch('updateSummary', { summary: '元ノートの要約', noteName: firstNoteName })

    expect(storeModule.state.noteRecords[firstNoteName].summary).toBe('元ノートの要約')
    expect(storeModule.state.noteRecords[secondNoteName].summary).toBeUndefined()
    expect(storeModule.getters.currentNoteSummary).toBeUndefined()

    const storedFirst = global.mockChromeStorage._store.get(firstNoteName)
    expect(storedFirst.summary).toBe('元ノートの要約')
  })

  test('updateTags に noteName を指定すると別ノートを開いていても元ノートのタグが更新される', async () => {
    const firstNoteName = storeModule.getters.currentFile.projectName
    await storeModule.dispatch('newProject')
    const secondNoteName = storeModule.getters.currentFile.projectName

    await storeModule.dispatch('updateTags', { tags: ['pinned-tag'], noteName: firstNoteName })

    expect(storeModule.state.noteRecords[firstNoteName].tags).toEqual(['pinned-tag'])
    expect(storeModule.state.noteRecords[secondNoteName].tags).toBeUndefined()

    const storedFirst = global.mockChromeStorage._store.get(firstNoteName)
    expect(storedFirst.tags).toEqual(['pinned-tag'])
  })
})
