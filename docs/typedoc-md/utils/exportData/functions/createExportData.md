[**memopad-new-tab**](../../../README.md)

***

[memopad-new-tab](../../../README.md) / [utils/exportData](../README.md) / createExportData

# Function: createExportData()

> **createExportData**(`records`, `now`): `object`

Defined in: [utils/exportData.ts:9](https://github.com/nojaja/memopad-new-tab/blob/9c47e03dc4c86dc70f393b8f39dc9eb2a46695fb/src/js/utils/exportData.ts#L9)

処理名: エクスポート用データ作成
処理概要: 保存済みレコードから JSON 文字列とファイル名、実行日時を生成する
実装理由: Settings と sidebar footer で同一フォーマットのエクスポートを再利用するため

## Parameters

### records

`Record`\<`string`, `unknown`\>

エクスポート対象のレコード

### now

`Date`

エクスポート実行日時

## Returns

`object`

生成結果

### executedAt

> **executedAt**: `string`

### fileName

> **fileName**: `string`

### formattedJson

> **formattedJson**: `string`
