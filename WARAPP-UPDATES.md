# After a war.app update

War.app's updates keep breaking the same few kinds of things. Check these first, in this order, before the rest of `QA.md`. When a fix lands, add what broke to the history at the end, so the list stays honest.

## The daily check

A GitHub Actions job (`.github/workflows/warapp-check.yml`) looks at war.app's `ujs.js` once a day and, when the build is new, runs `tools/check-warapp.js` on it: every name and message number the script looks up (sections 1 and 2) and the layout of the binary answers it reads (section 3). When something is gone or different the run fails, GitHub emails, and the run's summary lists the affected features. It fails again each day until the script is fixed. It can't see sections 4 and 5, so a passing check doesn't replace them.

- **Run it by hand:** `npm run check-warapp`, or `node tools/check-warapp.js <saved ujs.js>`. On GitHub: Actions → war.app check → Run workflow.
- **After fixing a parser for a changed layout:** `node tools/check-warapp.js --update`, and commit `tools/warapp-layouts.json` with the fix. Never update it without checking the parser, since that silences the warning.
- **GitHub turns scheduled jobs off after 60 days without a commit.** The Actions page then shows a button to turn it on again.

## How to tell there was an update

War.app's scenes come from `https://warappcdn.com/js/Release/ujs.js?v=<n>`. Open a page war.app draws itself (`/Ladders`, a game) and read the `v=` in the page source: a new number means a new client. The CDN ignores `?v=`, so only the current file can be downloaded: keep a copy of each one you check, since the next update can only be diffed against a saved one. A diff of each class's reader (after `null==d&&(d=`, with names, whitespace and the serialization version blanked out) shows which binary answers changed; in 6.10 only `Player` and `Mod`, which the script doesn't parse, in 6.11 among others `GameInfo`, which it does (section 3).

## 1. Minified names

war.app's code is minified, and each build renames most fields and methods, even builds it doesn't announce: 6.11's names lasted a day. So `src/` holds none of them. `src/core/warapp-names.js` finds them in `ujs.js` when a feature first asks, once for each build, and keeps them in `localStorage` (`tidyUpYourDashboard.warappNames`). A rule in `WARAPP_NAME_RULES` says where to look (a class, a mod API table in `ModProxies`, or a text war.app logs) and has a pattern whose last group is the name.

A rename alone needs no fix. A rule fails when war.app rewrites the code around the name: it then finds nothing, or several names, and every feature whose group in `WARAPP_NAME_GROUPS` has that name stays off, with the "waiting for a script update" note where it would be and "Not found in war.app's code" with the names in the script's log.

- **Check:** the log on any game page, then what each feature below produces, not only that its button is there. A rule that finds the wrong thing breaks without an error: in 6.10 the Pick combinations and Map buttons worked but had stopped sending the picks you got, unnoticed until 3.87.3.
- **Fix:** save the new `ujs.js`, find the name by hand (below), and change its rule so it finds exactly one name in the new file and in the extracts in `test/fixtures/`. Add an extract of the new build there and its names to `test/warapp-names.test.js`.

| Check | Code | Group |
|---|---|---|
| Everything below: objects are found by class name (`ujsMember()`), read through `classText` and `classProto` | `dom.js`, `ujsClassName()` | `classes` |
| Game notes: the place buttons (🔗) highlight a territory or bonus and move the map there | `game-notes.js`, `highlightPlace()`, `gameMapPlaces()` | `places` |
| "Copy *name*'s picks" while picking in a team game | `team-picks.js`, `teamPicksState()` | `teamPicks` |
| Pick combinations after picking: in a running game a few turns past picking, its page ticks the picks you got (a finished game, or one still in its first turns, has the history loaded already and hides a broken loader) | `pick-combinations.js`, `pickCombinationsAfter()` | `afterPicking`, `moveOrder` |
| Map button: the map, the territories you can pick, wastelands, and past picking everyone's starts in their colours | `pick-map.js` | `map`, `afterPicking` |
| Lobby pace and profiles, Quickmatch templates | `lobby.js`, `quickmatch.js` via `ujsGameData()` | none: found by its `Map` field |

To find a name by hand, search `ujs.js` near a string that survives minification:
- **Highlight methods:** the chat's `"Clicked territory"` handler.
- **Set-orders calls:** near `"Mod failed to set orders"`.
- **Fields:** the mod API's `case "HasCommittedOrders":return` lines in `ModProxies`.
- **Classes:** they keep their full names, e.g. `W["warlight.shared.TeammateOrders"]`, and the constructor names the fields.

Two things the script finds without a rule: methods by a text inside them (the history loader by `"LoadAllTurns"`, View picks by `"Getting territory picks"`), and getters by their real name, which war.app's objects keep (`ujsGetter(value, "get_HtmlColor")`). Prefer a getter to a new rule where the value has one.

`grep -rn UJS_Hooks src/` lists every reader.

## 2. Services message numbers

war.app's `Services` requests carry a message number, and updates renumber them (6.09 moved the Clan War messages 311–316 to 313–318, 6.10 to 315–320, and 6.11 to 319–324). The same lookup reads the numbers of the messages in `WARAPP_SERVICES` from the `case N:return"GetClanWar"` switch, and a number seen in one of war.app's own requests goes before it. A message whose name war.app changes isn't found, and what needs it stays off.

- **Check:** "Season N records" on a clan's Clan War page (in 6.11 it was missing while the countdown and "Your clan in Season N" looked fine), Past Tournaments, and map names in Past Games.

## 3. Binary answers changing layout

The script reads some of war.app's binary answers field by field, so one added field makes the whole answer unreadable. The parsers and the classes they follow: `parsePastGamesData()` in `past-games.js` (`GameInfo`, `GameInfoPlayer`, `GameInfoSettings`), `past-tournaments.js` (`TournamentInfo`), and `clan-war.js` (Clan War messages, `MapDetails`). 6.11 added a number after `GameInfo`'s first field. The daily check compares each layout with the one the parser follows, in `tools/warapp-layouts.json`.

- **Check:** a filter on Past Games, and "Couldn't read your games" on the Quickmatch screen.
- **Find:** the class's reader in the saved and the new `ujs.js`, field by field (`Q.bb` an int, `Q.cd` a bool, `Q.vc` a text, `Q.kz` and `Q.Ud` 8 bytes, in 6.11).

## 4. war.app's elements changing shape

Element ids (`ujs_*`) usually survive, but what they are can change:
- **The game chat box became an editable div (December 2026).** It used to be a `<textarea>`. The dashboard game chat's Send and the @mention picker wrote `.value`, so both did nothing until 3.84.1. Anything that writes into a war.app box needs to handle both kinds (`setChatBoxText()`, `chatBoxCaret()`).
- **Button text and extra labels (6.07):** these broke two Idle helpers. Checking that names still exist isn't enough; check the text the script matches on.
- **Labels losing their name (6.10):** the clan names on Invite from Clan went from `ujs_NameLabel` to a plain `ujs_Text_5`. Only clans without an icon, which are matched by name, lost their count, so the screen looked fine.

- **Check:** send a message from the dashboard's game chat panel, type `@` in a game chat, the game notes 🔗 capture (while the notes are open, click war.app's chat link button), and the Idle helpers (only after Idle is closed elsewhere, and never click map territories, Purchase or Use).

## 5. Then the rest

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
| 6.11 (24 December 2026) | Nearly every fixed name renamed again (dictionaries `Ca` → `Ba`), so Pick combinations and Map after picking, game notes 🔗 and team picks failed; Clan War 315–320 → 319–324; a new number in `GameInfo`, so Past Games' filters and Quickmatch stats couldn't read your games | 3.89.2 |
| Unannounced build (25 December 2026) | The fixed names again, a day after 6.11: game notes 🔗, team picks, Pick combinations and Map after picking. Since 3.90.0 the script looks the names up itself | 3.90.0 |
