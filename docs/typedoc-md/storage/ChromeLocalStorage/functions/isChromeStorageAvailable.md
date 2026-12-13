[**memopad-new-tab**](../../../README.md)

***

[memopad-new-tab](../../../README.md) / [storage/ChromeLocalStorage](../README.md) / isChromeStorageAvailable

# Function: isChromeStorageAvailable()

> **isChromeStorageAvailable**(): `boolean`

Defined in: [storage/ChromeLocalStorage.ts:110](https://github.com/nojaja/memopad-new-tab/blob/4d00dd2bbc89229f9fe970f7b44cf0004aae008e/src/js/storage/ChromeLocalStorage.ts#L110)

処理名: Chrome Storage 利用可否判定
処理概要: chrome.storage.local と変更通知 API が利用できるか判定する
実装理由: localStorage フォールバック時にデータ移行を実行しないため

## Returns

`boolean`

Chrome Storage を利用できる場合は true
