Memopad New Tab is a Chrome extension that turns your new tab into a Markdown editor.

Open a new tab to instantly 🗒️ take notes, save ⏰ reminders, 🔗 paste links, or create tables.
Designed for those who want a quick, clean, and smart way to make the most of every new tab.

* Simple and Easy to Use
Just open a new tab and start writing.
Your notes are automatically saved and ready the next time you open a tab.

* Note List
Create multiple notes for different purposes and switch between them with ease.

* Organize Notes with Tags and Summaries
Attach multiple label-style tags and a collapsible summary to each note, and search across both note content and tags from the sidebar (you can also toggle the visibility of the tag and summary bar in Settings). On browsers with Chrome Built-in AI, you can generate summaries, select matching existing tags, and generate new tag suggestions locally on your device.

* More Expressive with Markdown
Use Markdown syntax to write with headings, lists, tables, code blocks, and more.
See [the official guide](https://github.github.com/gfm/) for Markdown syntax.

* Works Offline
Memopad New Tab stores your data in the browser, not on any server.
You can create and edit notes even without an internet connection.

* Powered by Monaco Editor — the Same Editor as VS Code
Enjoy a rich editing experience with Monaco Editor, the same editor used in VS Code.
Syntax highlighting, autocompletion, and Markdown folding make writing Markdown smooth and comfortable.

* Diagrams with PlantUML
Memopad New Tab supports PlantUML, letting you create sequence diagrams, class diagrams, flowcharts, and more from plain text.
Just write the code and your diagram appears instantly.

* Real-time Preview
Your content is reflected in the preview pane as you type.
See the final result right alongside your writing for a seamless note-taking experience.

---------
[Updates]

v1.3.27 (2026/12/17)
* Improved Chrome Built-in AI summary generation and prompt handling
Summary generation now prioritizes the Summarizer API when available, and `LanguageModel.create()` has been updated to use the standard `initialPrompts` specification instead of `systemPrompt`.

v1.3.26 (2026/12/14)
* Added new tag generation to AI tag suggestion
In addition to selecting from existing tags across your notes, AI tag suggestion now generates up to 3 new candidate tags from the note content—even when no existing tags are available.

* Improved AI generation overlay and note-switching behavior
While generating a summary or suggesting tags, a blurred overlay with rotating status messages is displayed over the corresponding section. If you switch notes during generation, the overlay stays scoped to the target note and the generated result is saved to the note where generation was started.

* Added a setting to toggle the tag and summary section
You can now show or hide the tag and summary bar (`noteMetaSection`) from Settings -> General.

v1.3.24 (2026/12/13)
* Added note tags, summaries, and improved sidebar search
Added a multi-tag section with label-style badges and a collapsible, editable summary section below the title. When no summary is saved yet, headings (`#` and `##`) are extracted automatically without writing to storage until edited. Sidebar search now matches tags as well, with a clear button on the right side of the search box.

* Added local AI summary generation and tag suggestion via Chrome Built-in AI
In environments where Chrome Built-in AI is available, you can generate a 3-line summary from the note content or automatically suggest matching tags from existing tags across all notes. The AI model is initialized on button click with status displayed in the footer, and the buttons are hidden when unsupported.

* Added Markdown folding support for headings, horizontal rules, and blocks
You can now fold `#` headings (including nested subheadings), horizontal rules (`---`, `***`, `___`), fenced code blocks (` ``` ` / `~~~`), Frontmatter, `<!-- #region -->` markers, and indented blocks seamlessly in the editor.

v1.3.17 (2026/08/01)
* Moved notes and settings to Chrome extension storage
Notes, the note list, settings, and export version information are now stored in `chrome.storage.local`. Existing localStorage data is safely migrated on first launch.

* Improved cross-tab change detection
Changes to notes and settings from other tabs are now reflected through Chrome Storage change notifications.

v1.3.16 (2026/06/04)
* Added presets for Markdown multibyte conversion rules
In Settings -> Markdown -> Multibyte, you can now save, load, and delete presets of conversion rules. A default preset is included so you can switch rules for different uses.

v1.3.15 (2026/06/04)
* Expanded editor settings and updated defaults
You can now configure line numbers, insert spaces, word wrap, wrapping column, and auto-closing brackets in Settings -> Editor. Minimap is now off by default.

v1.3.14 (2026/05/25)
* Fixed a Content Security Policy error on the Settings page
Translation messages are now precompiled, allowing the Settings page to work safely under strict Content Security Policy environments.

v1.3.12 (2026/05/22)
* Added bilingual (English/Japanese) text support for the Settings page
The Settings page now follows your Language setting (en/ja), and section headings, descriptions, tab names, and sort options are displayed in the selected language.

* Applied language changes instantly without reload
You can now switch language while keeping the Settings page open, and all displayed text updates immediately.

v1.3.11 (2026/05/22)
* Added nested list conversion for full-width-space-prefixed "・"
We revised Settings -> multibyte -> Enable convert rules so lines starting with `　・` are now correctly converted into nested Markdown lists.

* Changed the default breaks setting to ON
The Markdown Settings breaks option is now enabled by default, so notes with line breaks are displayed more naturally.

v1.3.10 (2026/05/22)
* Moved the delete action to each note item in the list
The delete action is now available directly on each note item, making it easier to remove the intended note.

* Separated view switching and destructive actions
We removed the delete action from the footer to avoid mixing it with view mode switching (F8/F9/F10).

v1.3.9 (2026/05/22)
* Visualized the selected view mode
The currently selected mode (F8/F9/F10) is now highlighted by button color, making the current state easier to understand.

* Saved and restored the selected view mode
Your last selected view mode is now persisted and restored when you open the app again.

v1.3.7 (2026/05/19)
* Improved the timing of Markdown autocompletion popups
Unintended suggestion popups are now suppressed so completions appear only when needed.

* Show completion suggestions with Ctrl+Space
Suggestions are now explicitly shown with Ctrl+Space to reduce interruption while typing.

v1.3.6 (2026/05/12)
* Added instant Privacy Blur activation with F6
When you need to hide the screen immediately, pressing F6 now enables Privacy Blur on the spot and switches to a blurred view right away.

* Fixed an issue where Privacy Blur did not work correctly

v1.3.5 (2026/05/11)
* Fixed delayed note update reflection
Resolved an issue where updates made in another tab could appear with a delay, so the latest content is now shown more smoothly.

* Adjusted export reminder animation for new installations
For new installations, the export reminder bounce animation is suppressed for the first 30 days to improve initial usability and visual comfort.

v1.3.3 (2026/05/07)
* Added idle timeout detection to Privacy Blur
The screen will automatically blur after 5 minutes of inactivity, even while the window is focused. Click to instantly remove the blur.

* Added hover tooltips and F8-F10 hotkey support for view toggle buttons
Added descriptions to the edit/preview/column view toggle buttons and can now be controlled with F8, F9, and F10 keys.

* Added export button to sidebar footer
An export button is now permanently displayed at the bottom of the note list for easier backup.

v1.3.0 (2026/05/07)
* Mermaid diagram support
You can now draw diagrams using Mermaid syntax — flowcharts, sequence diagrams, and more. Toggle it on or off in settings.

v1.2.0 (2026/05/05)
* Auto-reload when another tab updates your note
When the same note is open in multiple tabs and updated elsewhere, it reloads automatically. If you are currently editing, a copy is created so you can continue without losing your work.

* Improved sidebar usability
Added a toggle button for the sidebar, and you can now switch between notes using the up/down arrow keys.

* Added Unicode Highlight and Minimap editor settings
New ON/OFF options for "Unicode Highlight (Ambiguous Characters)" and "Minimap" are now available in the editor settings.

v1.1.5 (2026/05/04)
* Updated internal libraries for improved security
Internal libraries have been updated to their latest versions, enhancing overall security and stability.

* Introduced Privacy Blur mode
Added a new "Privacy Blur" feature that blurs the screen when the window becomes inactive, helping prevent others from seeing your notes.
Enable it in settings to automatically hide your content whenever you step away.
