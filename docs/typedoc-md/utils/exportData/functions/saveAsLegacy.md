[**memopad-new-tab**](../../../README.md)

***

[memopad-new-tab](../../../README.md) / [utils/exportData](../README.md) / saveAsLegacy

# Function: saveAsLegacy()

> **saveAsLegacy**(`content`, `filename`, `contentType?`): `void`

Defined in: [utils/exportData.ts:31](https://github.com/nojaja/memopad-new-tab/blob/4d00dd2bbc89229f9fe970f7b44cf0004aae008e/src/js/utils/exportData.ts#L31)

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
