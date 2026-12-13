[**memopad-new-tab**](../../../README.md)

***

[memopad-new-tab](../../../README.md) / [storage/ChromeLocalStorage](../README.md) / ChromeLocalStorage

# Interface: ChromeLocalStorage

Defined in: [storage/ChromeLocalStorage.ts:31](https://github.com/nojaja/memopad-new-tab/blob/9c47e03dc4c86dc70f393b8f39dc9eb2a46695fb/src/js/storage/ChromeLocalStorage.ts#L31)

Chrome Storage Local の非同期ラッパー

## Methods

### get()

> **get**\<`T`\>(`key`): `Promise`\<`T`\>

Defined in: [storage/ChromeLocalStorage.ts:32](https://github.com/nojaja/memopad-new-tab/blob/9c47e03dc4c86dc70f393b8f39dc9eb2a46695fb/src/js/storage/ChromeLocalStorage.ts#L32)

#### Type Parameters

##### T

`T`

#### Parameters

##### key

`string`

#### Returns

`Promise`\<`T`\>

***

### getAll()

> **getAll**(): `Promise`\<[`StorageRecord`](../type-aliases/StorageRecord.md)\>

Defined in: [storage/ChromeLocalStorage.ts:33](https://github.com/nojaja/memopad-new-tab/blob/9c47e03dc4c86dc70f393b8f39dc9eb2a46695fb/src/js/storage/ChromeLocalStorage.ts#L33)

#### Returns

`Promise`\<[`StorageRecord`](../type-aliases/StorageRecord.md)\>

***

### onChanged()

> **onChanged**(`listener`): () => `void`

Defined in: [storage/ChromeLocalStorage.ts:36](https://github.com/nojaja/memopad-new-tab/blob/9c47e03dc4c86dc70f393b8f39dc9eb2a46695fb/src/js/storage/ChromeLocalStorage.ts#L36)

#### Parameters

##### listener

(`changes`) => `void`

#### Returns

() => `void`

***

### remove()

> **remove**(`keys`): `Promise`\<`void`\>

Defined in: [storage/ChromeLocalStorage.ts:35](https://github.com/nojaja/memopad-new-tab/blob/9c47e03dc4c86dc70f393b8f39dc9eb2a46695fb/src/js/storage/ChromeLocalStorage.ts#L35)

#### Parameters

##### keys

`string` \| `string`[]

#### Returns

`Promise`\<`void`\>

***

### set()

> **set**(`items`): `Promise`\<`void`\>

Defined in: [storage/ChromeLocalStorage.ts:34](https://github.com/nojaja/memopad-new-tab/blob/9c47e03dc4c86dc70f393b8f39dc9eb2a46695fb/src/js/storage/ChromeLocalStorage.ts#L34)

#### Parameters

##### items

[`StorageRecord`](../type-aliases/StorageRecord.md)

#### Returns

`Promise`\<`void`\>
