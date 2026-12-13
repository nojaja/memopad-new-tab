[**memopad-new-tab**](../../README.md)

***

[memopad-new-tab](../../README.md) / [editorFolding](../README.md) / computeMarkdownFoldingRanges

# Function: computeMarkdownFoldingRanges()

> **computeMarkdownFoldingRanges**(`model`): `FoldingRange`[]

Defined in: editorFolding.ts:66

処理名: Markdown 折りたたみ範囲計算
処理概要: テキストモデルからコードブロック・region・見出し・水平線・インデントの折りたたみ範囲を算出する
実装理由: 各要素の優先度と入れ子制約を満たした範囲配列を生成するため

## Parameters

### model

`ITextModel`

Monaco テキストモデル

## Returns

`FoldingRange`[]

開始行昇順の折りたたみ範囲配列
