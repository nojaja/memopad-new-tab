[**memopad-new-tab**](../../../README.md)

***

[memopad-new-tab](../../../README.md) / [utils/exportData](../README.md) / saveAsLegacy

# Function: saveAsLegacy()

> **saveAsLegacy**(`content`, `filename`, `contentType?`): `void`

Defined in: [utils/exportData.ts:31](https://github.com/nojaja/memopad-new-tab/blob/9c47e03dc4c86dc70f393b8f39dc9eb2a46695fb/src/js/utils/exportData.ts#L31)

処理名: ファイル保存（レガシー互換）
処理概要: Blob とダウンロードリンクを使って JSON を保存する
実装理由: sidebar footer からも Download コンポーネントなしで同一保存を行うため

## Parameters

### content

`string`

保存するテキスト

### filename

`string`

保存ファイル名

### contentType?

`string` = `'application/json'`

MIME タイプ

## Returns

`void`
