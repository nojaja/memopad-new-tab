[**memopad-new-tab**](../../../README.md)

***

[memopad-new-tab](../../../README.md) / [storage/ChromeLocalStorage](../README.md) / isChromeStorageAvailable

# Function: isChromeStorageAvailable()

> **isChromeStorageAvailable**(): `boolean`

Defined in: [storage/ChromeLocalStorage.ts:110](https://github.com/nojaja/memopad-new-tab/blob/9c47e03dc4c86dc70f393b8f39dc9eb2a46695fb/src/js/storage/ChromeLocalStorage.ts#L110)

処理名: Chrome Storage 利用可否判定
処理概要: chrome.storage.local と変更通知 API が利用できるか判定する
実装理由: localStorage フォールバック時にデータ移行を実行しないため

## Returns

`boolean`

Chrome Storage を利用できる場合は true
