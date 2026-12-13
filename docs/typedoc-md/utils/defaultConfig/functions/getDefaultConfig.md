[**memopad-new-tab**](../../../README.md)

***

[memopad-new-tab](../../../README.md) / [utils/defaultConfig](../README.md) / getDefaultConfig

# Function: getDefaultConfig()

> **getDefaultConfig**(`defaultMultibyteRules?`): `object`

Defined in: [utils/defaultConfig.ts:15](https://github.com/nojaja/memopad-new-tab/blob/4d00dd2bbc89229f9fe970f7b44cf0004aae008e/src/js/utils/defaultConfig.ts#L15)

エディタとマークダウンのデフォルト設定値を返す

## Parameters

### defaultMultibyteRules?

`unknown`[] = `[]`

既定のマルチバイト変換ルール配列

## Returns

`object`

デフォルト設定オブジェクト

### editor

> **editor**: `object`

#### editor.autoClosingBrackets

> **autoClosingBrackets**: `string` = `'always'`

#### editor.automaticLayout

> **automaticLayout**: `boolean` = `true`

#### editor.fontFamily

> **fontFamily**: `string` = `''`

#### editor.fontSize

> **fontSize**: `number` = `16`

#### editor.insertSpaces

> **insertSpaces**: `boolean` = `true`

#### editor.lineNumbers

> **lineNumbers**: `string` = `'on'`

#### editor.minimap

> **minimap**: `object`

#### editor.minimap.enabled

> **enabled**: `boolean` = `false`

#### editor.syncEditorToPreview

> **syncEditorToPreview**: `boolean` = `false`

#### editor.tabSize

> **tabSize**: `number` = `4`

#### editor.theme

> **theme**: `string` = `'vs'`

#### editor.unicodeHighlight

> **unicodeHighlight**: `object`

#### editor.unicodeHighlight.ambiguousCharacters

> **ambiguousCharacters**: `boolean` = `false`

#### editor.unicodeHighlight.invisibleCharacters

> **invisibleCharacters**: `boolean` = `false`

#### editor.wrapping

> **wrapping**: `boolean` = `false`

#### editor.wrappingColumn

> **wrappingColumn**: `number` = `300`

### markdown

> **markdown**: `object`

#### markdown.basicOption

> **basicOption**: `object`

#### markdown.basicOption.breaks

> **breaks**: `boolean` = `true`

#### markdown.basicOption.html

> **html**: `boolean` = `true`

#### markdown.basicOption.linkify

> **linkify**: `boolean` = `true`

#### markdown.basicOption.typography

> **typography**: `boolean` = `true`

#### markdown.emoji

> **emoji**: `boolean` = `true`

#### markdown.mermaid

> **mermaid**: `boolean` = `true`

#### markdown.multibyteconvert

> **multibyteconvert**: `boolean` = `false`

#### markdown.multibyteconvertList

> **multibyteconvertList**: `unknown`[] = `defaultMultibyteRules`

#### markdown.multibytePresetList

> **multibytePresetList**: `object`[]

#### markdown.multibytePresetSelected

> **multibytePresetSelected**: `string` = `DEFAULT_MULTIBYTE_PRESET_NAME`

#### markdown.multimdTable

> **multimdTable**: `boolean` = `true`

#### markdown.multimdTableOption

> **multimdTableOption**: `object`

#### markdown.multimdTableOption.headerless

> **headerless**: `boolean` = `true`

#### markdown.multimdTableOption.multiline

> **multiline**: `boolean` = `true`

#### markdown.multimdTableOption.rowspan

> **rowspan**: `boolean` = `true`

#### markdown.ruby

> **ruby**: `boolean` = `true`

#### markdown.uml

> **uml**: `boolean` = `true`
