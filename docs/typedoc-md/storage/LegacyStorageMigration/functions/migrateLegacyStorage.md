[**memopad-new-tab**](../../../README.md)

***

[memopad-new-tab](../../../README.md) / [storage/LegacyStorageMigration](../README.md) / migrateLegacyStorage

# Function: migrateLegacyStorage()

> **migrateLegacyStorage**(`legacyStorage`, `storage`): `Promise`\<\{ `migrated`: `boolean`; \}\>

Defined in: [storage/LegacyStorageMigration.ts:282](https://github.com/nojaja/memopad-new-tab/blob/4d00dd2bbc89229f9fe970f7b44cf0004aae008e/src/js/storage/LegacyStorageMigration.ts#L282)

処理名: 旧ストレージ移行
処理概要: localStorage の値を検証付きで chrome.storage.local へ安全に移す
実装理由: 書込成功を確認する前に旧データを削除しないことでデータ消失を防ぐため

## Parameters

### legacyStorage

`Storage`

移行元 localStorage

### storage

[`ChromeLocalStorage`](../../ChromeLocalStorage/interfaces/ChromeLocalStorage.md)

移行先 Chrome Storage ラッパー

## Returns

`Promise`\<\{ `migrated`: `boolean`; \}\>

移行実行結果
