# Warhammer 40K Army Tracker

A personal tracker for Warhammer 40,000 (11th edition): armies, saved army lists, owned models, a wishlist with prices and shop links, and current points values.

**Open it:** https://xenollagy.github.io/warhammer-army-tracker/

## Opening it on each device

- **Mac:** download `launchers/Army Tracker.webloc` (or `Army Tracker.command`) and double-click it. Drag it to the Dock or Desktop for one-click access.
- **Windows:** download `launchers/Army Tracker.url` (or `Army Tracker.bat`) and double-click it. Right-click → *Pin to Start* or put it on the Desktop.
- **Phone or tablet:** open the link, then use *Add to Home Screen* (iPhone: Share → Add to Home Screen; Android/Chrome: ⋮ → Install app). It opens full-screen like an app.
- **Chrome or Edge on a computer:** open the link and click the *Install* icon in the address bar to get it as a desktop app with its own window.

## Editing from a device

Anyone with the link can view. To add or change things on a device, open **Settings** in the app and paste a GitHub fine-grained access token limited to this repository with **Contents: Read and write**. The token is kept only in that browser, never in the repo.

## Where the data lives

Everything is plain JSON in `data/`:

| File | What it holds |
|---|---|
| `data/lists.json` | Saved army lists (units, points, enhancements, shopping list, notes) |
| `data/models.json` | Owned models (built / painted) |
| `data/wishlist.json` | Kits to buy, with price and shop link |
| `data/points/<faction>.json` | Current points per unit size and enhancements, with the date they were last updated |

Each change made in the app is saved as a commit, so the repo history doubles as a backup.

Points are taken from [Warmind](https://warmind.online), which tracks the official Munitorum Field Manual.
