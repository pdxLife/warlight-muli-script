# After a war.app update

War.app's updates keep breaking the same few kinds of things. Check these first, in this order, before the rest of `QA.md`. When a fix lands, add what broke to the history at the end, so the list stays honest.

## How to tell there was an update

War.app's scenes come from `https://warappcdn.com/js/Release/ujs.js?v=<n>`. Open a page war.app draws itself (`/Ladders`, a game) and read the `v=` in the page source: a new number means a new client. The CDN ignores `?v=`, so only the current file can be downloaded: keep a copy of each one you check, since the next update can only be diffed against a saved one. A diff of each class's reader (after `null==d&&(d=`, with names, whitespace and the serialization version blanked out) shows which binary answers changed; in 6.10 only `Player` and `Mod`, which the script doesn't parse.

## 1. Minified names the script calls directly

war.app's code is minified, and each update renames most fields and methods. Where the script finds objects by class name (`ujsMember()`, `ujsGameData()`), it survives. Where it calls a fixed short name, it breaks without an error: the feature just stops showing, or still shows but gets its answer wrong. So check what each feature produces, not only that its button is there. In 6.10 the Pick combinations and Map buttons worked, but they stopped showing the picks you got, and that went unnoticed until 3.87.3.

The class names themselves sit on two fixed names: `ba` on a class and `xa.ba` on an object's prototype (`aa` and `va.aa` before 6.10). `ujsClassName()` reads them, and if they move, every class lookup fails at once and all the features below stop together. Check it first: in a game, look for the prototype field holding the class, whose own string field names it (`warlight.unity.viewmodels.liveandlobby.GameLinks`). Dictionaries read a value with `Ca(key)` (`Aa` before 6.10), list their entries with `Ta()` as `{ ja: key, ea: value }`, and keep `keys`.

| Check | Code | Fixed names it uses |
|---|---|---|
| Game notes: the place buttons (🔗) highlight a territory or bonus | `game-notes.js`, `highlightPlace()`, `canHighlightPlaces()` | `Nv`, `$u`, `Zb.lJ`, `Zb.sUa`, territory centre `Kh`; map `Ma` (territories), `td` (bonuses), names `Xa`. One rename hides every place button. |
| Team picks: "Copy *name*'s picks" while picking in a team game | `team-picks.js` | `G1`, `Dv`, `mb()`, `wc()`, `gb()`, `uh`, `Df()`, `sc`, `sb`, `Qd()`, `yd.mm`, `TeammateOrders.osa` and `.cc`, the turn's `cc` with `Rb` |
| Pick combinations after picking: in a running game a few turns past picking, its page ticks the picks you got (a finished game, or one still in its first turns, has the history loaded already and hides a broken loader) | `pick-combinations.js`, `pickCombinationsAfter()` | `mb()`, `wc()`, `gb()`, `yd.xL`, `Ia.nh`, `Map.Ma`, `Ca`, `Xa`, game `aa` / `Ya` / `Sc`, history `Eq` (its loader found by its "LoadAllTurns" log text), owner `Bb`; move order: GameSettings' `Ui` (0 random) |
| Map button: the map, territories you can pick, wastelands, and in a game a few turns past picking (the same history loader as Pick combinations) everyone's starts in their colours | `pick-map.js` | Found by class (`MapDetails`, `MapFamily`, `LatestGameInfo`, `GameStanding`, `TerritoryStanding`, `Armies`, `TerritoryDetails`, `GameWL`, `GamePlayer`, `GamePlayerPlayer`, `GameColor`); colour by the getter's real name `get_HtmlColor` (`ujsGetter()`); teams from the Players panel's `ujs_PlayersSummaryTeam` groups; fixed names: IDs `aa`, owner `Bb`, history `Eq`. A renamed map ID hides the button and logs one line. |
| Lobby pace and profiles, Quickmatch templates | `lobby.js`, `quickmatch.js` via `ujsGameData()` | Found by its `Map` field, so usually fine; check anyway. |

To find a new name, download `ujs.js` and search near a string that survives minification:
- **Highlight methods:** the chat's `"Clicked territory"` handler.
- **Set-orders calls:** near `"Mod failed to set orders"`.
- **Player fields:** the mod API's `case "HasCommittedOrders":return` lines.
- **Methods found by their text:** some methods the script finds by a string inside them, so they survive renames, but the text can change too: the history loader by `"LoadAllTurns"`, View picks by `"Getting territory picks"`.
- **Getters by their real name:** war.app's objects carry a plain object mapping their minified getters to the real names (`{ eRa: "get_HtmlColor" }`), so `ujsGetter(value, "get_HtmlColor")` survives renames. Prefer it to a fixed name where the value has a getter.
- **Classes:** they keep their full names, e.g. `W["warlight.shared.TeammateOrders"]`, and the constructor names the fields.

After every update, `grep -rn UJS_Hooks src/` lists every reader.

## 2. Services message numbers

war.app's `Services` requests carry a message number, and updates renumber them (6.09 moved the Clan War messages 311–316 to 313–318, and 6.10 to 315–320). The table is `WARAPP_SERVICE_OPS` in `src/core/services.js`. The script corrects itself once war.app itself sends one of these requests, but until then a stale number asks for the wrong thing.

- **Check:** the Clan War countdown on the dashboard, Past Tournaments, and map names in Past Games.
- **Find:** the `case N:return"GetClanWar"` switch in `ujs.js`.

## 3. war.app's elements changing shape

Element ids (`ujs_*`) usually survive, but what they are can change:
- **The game chat box became an editable div (December 2026).** It used to be a `<textarea>`. The dashboard game chat's Send and the @mention picker wrote `.value`, so both did nothing until 3.84.1. Anything that writes into a war.app box needs to handle both kinds (`setChatBoxText()`, `chatBoxCaret()`).
- **Button text and extra labels (6.07):** these broke two Idle helpers. Checking that names still exist isn't enough; check the text the script matches on.
- **Labels losing their name (6.10):** the clan names on Invite from Clan went from `ujs_NameLabel` to a plain `ujs_Text_5`. Only clans without an icon, which are matched by name, lost their count, so the screen looked fine.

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
| 6.10 (14 December 2026) | Class names moved from `va.aa` to `xa.ba` and dictionaries from `Aa` to `Ca`, so every class lookup failed; nearly every fixed name renamed; GetMapDetails 75 → 76, GetMyTournaments 90 → 91, Clan War 313–318 → 315–320; the history loader Pick combinations uses (`iD` → `kD`); clan names on Invite from Clan (`ujs_NameLabel` → `ujs_Text_5`), so clans without an icon lost their count | 3.86.2, 3.87.3, 3.89.0 |
