[**memopad-new-tab**](../../../README.md)

***

[memopad-new-tab](../../../README.md) / [storage/ChromeLocalStorage](../README.md) / createChromeLocalStorage

# Function: createChromeLocalStorage()

> **createChromeLocalStorage**(): [`ChromeLocalStorage`](../interfaces/ChromeLocalStorage.md)

Defined in: [storage/ChromeLocalStorage.ts:163](https://github.com/nojaja/memopad-new-tab/blob/4d00dd2bbc89229f9fe970f7b44cf0004aae008e/src/js/storage/ChromeLocalStorage.ts#L163)

処理名: Chrome Storage ラッパー生成
処理概要: chrome.storage.local の非同期操作をアプリ用インターフェースで公開する
実装理由: Chrome API 依存とエラー処理をストア・コンポーネントから分離するため

## Returns

[`ChromeLocalStorage`](../interfaces/ChromeLocalStorage.md)

Chrome Storage Local ラッパー
