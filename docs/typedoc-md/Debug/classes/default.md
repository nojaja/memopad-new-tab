[**memopad-new-tab**](../../README.md)

***

[memopad-new-tab](../../README.md) / [Debug](../README.md) / default

# Class: default

Defined in: [Debug.ts:6](https://github.com/nojaja/memopad-new-tab/blob/9c47e03dc4c86dc70f393b8f39dc9eb2a46695fb/src/js/Debug.ts#L6)

処理名: Debug ユーティリティクラス
処理概要: 循環参照を持つオブジェクトを安全に文字列化するためのデバッグ用クラス
実装理由: JSON.stringify の循環参照エラーを回避してデバッグを容易にするため

## Constructors

### Constructor

> **new default**(): `Debug`

Defined in: [Debug.ts:12](https://github.com/nojaja/memopad-new-tab/blob/9c47e03dc4c86dc70f393b8f39dc9eb2a46695fb/src/js/Debug.ts#L12)

処理名: コンストラクタ
処理概要: Debug インスタンスを初期化する
実装理由: クラスインスタンス生成のデフォルトコンストラクタ

#### Returns

`Debug`

## Methods

### stringify()

> **stringify**(`str`): `string`

Defined in: [Debug.ts:21](https://github.com/nojaja/memopad-new-tab/blob/9c47e03dc4c86dc70f393b8f39dc9eb2a46695fb/src/js/Debug.ts#L21)

処理名: 安全な JSON 文字列化
処理概要: 循環参照を除去しながらオブジェクトを JSON 文字列に変換する
実装理由: 循環参照を含むオブジェクトでも JSON.stringify が安全に動作するようにするため

#### Parameters

##### str

`unknown`

文字列化対象の値

#### Returns

`string`

インデント付き JSON 文字列
