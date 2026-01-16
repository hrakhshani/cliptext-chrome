Selected Text Paster (Right-Click) - Chrome Extension

Install (Developer Mode):
1) Open Chrome and go to: chrome://extensions
2) Turn ON "Developer mode"
3) Click "Load unpacked"
4) Select the folder: selected-text-paster/

Configure:
1) On chrome://extensions, find "Selected Text Paster (Right-Click)"
2) Click "Details" -> "Extension options"
3) Set:
   - Target URL (the page to open)
   - Textbox selector (CSS selector for where the text should be pasted)
   - Optional: enable Auto-submit and set the submit button selector

Use:
- Highlight any text on any webpage
- Right-click -> "Send selected text to target site"

Notes:
- Some sites may block script injection or use iframes/shadow DOM. If that happens, the selector may need to be adjusted.
- For best results, choose a selector that uniquely identifies the textbox.
