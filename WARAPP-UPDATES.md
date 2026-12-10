# After a war.app update

War.app's updates keep breaking the same few kinds of things. Check these first, in this order, before the rest of `QA.md`. When a fix lands, add what broke to the history at the end, so the list stays honest.

## How to tell there was an update

War.app's scenes come from `https://warappcdn.com/js/Release/ujs.js?v=<n>`. Open a page war.app draws itself (`/Ladders`, a game) and read the `v=` in the page source: a new number means a new client. The CDN ignores `?v=`, so only the current file can be downloaded, and there's no old copy to diff against.

## 1. Minified names the script calls directly

war.app's code is minified, and each update renames most fields and methods. Where the script finds objects by class name (`ujsMember()`, `ujsGameData()`), it survives. Where it calls a fixed short name, it breaks without an error: the feature just stops showing.

| Check | Code | Fixed names it uses |
|---|---|---|
| Game notes: the place buttons (🔗) highlight a territory or bonus | `game-notes.js`, `highlightPlace()`, `canHighlightPlaces()` | `Iv`, `Qu`, `Yb.bJ`, `tTa`, territory centre `Eh`. One rename hides every place button. |
| Team picks: "Copy *name*'s picks" while picking in a team game | `team-picks.js` | `p1`, `yv`, `oh`, `oc`, `Oa`, `qb`, `TeammateOrders.Bra`, `ac` |
| Pick combinations after picking (button in the title bar, ticks what you got) | `pick-combinations.js`, `pickCombinationsAfter()` | `kb()`, `uc()`, `eb()`, `vd.jL`, `Fa.ug`, `Map.Ja`, `Aa`, `Va`, game `W` / `Wa` / `Qc`, history `tq` / `fD`, owner `zb`; move order: GameSettings' `Mi` (0 random) |
| Map button: the map, territories you can pick, wastelands | `pick-map.js` | Found by class (`MapDetails`, `MapFamily`, `LatestGameInfo`, `GameStanding`, `TerritoryStanding`, `Armies`, `TerritoryDetails`); fixed names: IDs `W`, owner `zb`, history `tq`. A renamed map ID hides the button and logs one line. |
| Lobby pace and profiles, Quickmatch templates | `lobby.js`, `quickmatch.js` via `ujsGameData()` | Found by its `Map` field, so usually fine; check anyway. |

To find a new name, download `ujs.js` and search near a string that survives minification:
- **Highlight methods:** the chat's `"Clicked territory"` handler.
- **Set-orders calls:** near `"Mod failed to set orders"`.
- **Player fields:** the mod API's `case "HasCommittedOrders":return` lines.
- **Classes:** they keep their full names, e.g. `W["warlight.shared.TeammateOrders"]`, and the constructor names the fields.

After every update, `grep -rn UJS_Hooks src/` lists every reader.

## 2. Services message numbers

war.app's `Services` requests carry a message number, and updates renumber them (6.09 moved the Clan War messages 311–316 to 313–318). The table is `WARAPP_SERVICE_OPS` in `src/core/services.js`. The script corrects itself once war.app itself sends one of these requests, but until then a stale number asks for the wrong thing.

- **Check:** the Clan War countdown on the dashboard, Past Tournaments, and map names in Past Games.
- **Find:** the `case N:return"GetClanWar"` switch in `ujs.js`.

## 3. war.app's elements changing shape

Element ids (`ujs_*`) usually survive, but what they are can change:
- **The game chat box became an editable div (December 2026).** It used to be a `<textarea>`. The dashboard game chat's Send and the @mention picker wrote `.value`, so both did nothing until 3.84.1. Anything that writes into a war.app box needs to handle both kinds (`setChatBoxText()`, `chatBoxCaret()`).
- **Button text and extra labels (6.07):** these broke two Idle helpers. Checking that names still exist isn't enough; check the text the script matches on.

- **Check:** send a message from the dashboard's game chat panel, type `@` in a game chat, the game notes 🔗 capture (while the notes are open, click war.app's chat link button), and the Idle helpers (only after Idle is closed elsewhere, and never click map territories, Purchase or Use).

## 4. Then the rest

Run `QA.md`, starting with the rows for game pages and Idle, since those depend on war.app's client most.

## History

| Update | Broke | Fixed in |
|---|---|---|
| 6.07 | Two Idle helpers (button text, an extra label); the `UJS_Hooks` readers (lobby pace, Quickmatch templates, game notes' place buttons) | 3.62.3, 3.63.4, 3.63.5 |
| November 2026, first | Game notes 🔗 (Live intercepts, territory centre) | 3.65.1 |
| November 2026, second | `UJS_Hooks` keys renamed; GetClanWar 305 → 311, GetMyTournaments 88 → 90 | 3.68.1 |
| November 2026, third | Bonus pan, LoadOrders, `TeammateOrders` field | 3.71.2 |
| 6.09 (27 November 2026) | Clan War messages 311–316 → 313–318; highlight names, territory centre, team picks fields | 3.75.1 |
| December 2026 | Game chat box became an editable div: dashboard chat Send, @mention picker | 3.84.1 |
