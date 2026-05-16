# Scryfall Auto Filter

A browser extension (Firefox & Chrome) that automatically appends saved filters to your Scryfall searches.

## Features

- Saved filters are appended to every search unless already present in the query
- Ghost text preview shows pending filters inline in the search box
- Per-filter enable/disable toggles and a global on/off switch
- Works on the Scryfall homepage and search results page

## Installation

### Firefox
1. Go to `about:debugging` → **This Firefox**
2. Click **Load Temporary Add-on** and select `manifest.json`

### Chrome
1. Go to `chrome://extensions` and enable **Developer mode**
2. Click **Load unpacked** and select the extension folder

## Usage

Click the extension icon to open the popup. Add filters using [Scryfall syntax](https://scryfall.com/docs/syntax) (e.g. `format:standard`, `color<=wug`). Filters are appended to every search automatically and shown as faded ghost text in the search box.
