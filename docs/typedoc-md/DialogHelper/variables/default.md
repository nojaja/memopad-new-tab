[**memopad-new-tab**](../../README.md)

***

[memopad-new-tab](../../README.md) / [DialogHelper](../README.md) / default

# Variable: default

> `const` **default**: `object`

Defined in: [DialogHelper.ts:16](https://github.com/nojaja/memopad-new-tab/blob/9c47e03dc4c86dc70f393b8f39dc9eb2a46695fb/src/js/DialogHelper.ts#L16)

処理名: ダイアログヘルパー
処理概要: Vue コンポーネントとしてダイアログを動的にマウント・管理するユーティリティ
実装理由: 任意のコンテキストからダイアログを表示するための共通ヘルパー

## Type Declaration

### showDialog()

> **showDialog**(`_context`, `options`): `void`

処理名: ダイアログ表示
処理概要: 指定オプションでダイアログを生成しボディに動的マウントする
実装理由: Vue のライフサイクル外から宣言的なダイアログを表示するため

#### Parameters

##### \_context

`unknown`

呼び出し元コンテキスト（現在未使用）

##### options

`DialogOptions`

ダイアログ表示オプション

#### Returns

`void`
