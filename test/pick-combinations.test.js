const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createDom, load, domGlobals } = require("./harness");

const PICK_TOOL_URL = "https://pdxlife.github.io/wl-tools/picks/";
const FUNCTIONS = ["pickCombinationsPicks", "pickCombinationsGame", "pickCombinationsStarts", "pickCombinationsSettings", "pickCombinationsUrl"];

// Mirrors war.app's Orders list while picking: one ujs_OrdersListItem per pick, its number label hidden.
const orderItem = (n, number, label) => `<div id="ujs_OrdersListItem${n ? "_" + n : ""}" class="ujsGameObject ujsPCH">`
    + `<a id="ujs_OrdersListItem${n ? "_" + n : ""}_pch" class="btn ujsInner"></a>`
    + `<div id="ujs_NumberLabel${n ? "_" + n : ""}" class="ujsGameObject ujsText"><div id="ujs_NumberLabel${n ? "_" + n : ""}_tmp" class="ujsInner ujsTextInner">${number}</div></div>`
    + `<div id="ujs_Label_${n + 2}" class="ujsGameObject ujsText"><div id="ujs_Label_${n + 2}_tmp" class="ujsInner ujsTextInner">${label}</div></div></div>`;
const orders = (items) => `<div id="ujs_OrdersListItemContents">${items.join("")}</div>`;

// Mirrors war.app's Players panel: one ujs_PlayersSummaryTeam per team, all players in one when there are no teams.
const team = (n, players) => `<div id="ujs_PlayersSummaryTeam_${n}"><div id="ujs_TeamContainer_${n}" style="display: none"></div>`
    + `<div id="ujs_PlayersContainer_${n}">${players.map((p) => `<div id="ujs_PlayersSummaryPlayer_${p}"><div id="ujs_PlayersSummaryPlayer_${p}_pch"></div></div>`).join("")}</div></div>`;
const playersPanel = (teams) => `<div id="ujs_PlayersSummary">${teams.map((players, i) => team(i + 2, players)).join("")}</div>`;

// The Settings window as war.app draws it: labels, their "?" help buttons and values, in page order.
const settingsDialog = (lines) => `<div id="ujs_SettingsDialog">${lines.map((line, i) => `<div id="ujs_Text_${i}"><div id="ujs_Text_${i}_tmp" class="ujsInner ujsTextInner">${line}</div></div>`).join("")}</div>`;
const fullSettings = ["Settings", "Name:", "?", "MTL|Forsaken vs KKND", "Template Used:", "?", "MTL: Yorkshire Brawl", "Link:", "Message from host:", "?",
    "This game has been created by MTL. Move Order: Cycle", "Teams:", "?", "Manual teams", "Automatic or Manual distribution:", "?", "Manual",
    "Distribution mode:", "?", "Random Warlords Distribution", "Territory limit per player:", "?", "6", "Initial armies per player territory:", "?", "3",
    "Move order:", "?", "Cycle", "Base armies per turn:", "?", "4", "Hide Full Settings", "Close"];

function setup(html) {
    const { dom, $ } = createDom(html, "https://war.app/MultiPlayer?GameID=45838507");
    const ctx = load(FUNCTIONS, { ...domGlobals(dom, $), PICK_TOOL_URL });
    return { ctx, $, document: dom.window.document };
}

test("your picks are read from the Orders list, in order", () => {
    const { ctx, document } = setup(orders([orderItem(0, "Text", "Mirfield"), orderItem(2, "Text", "Horbury"), orderItem(3, "Text", " Kingston upon Hull ")]));
    assert.deepEqual(Array.from(ctx.pickCombinationsPicks(document.getElementById("ujs_OrdersListItemContents"))), ["Mirfield", "Horbury", "Kingston upon Hull"]);
});

test("an empty Orders list, or none, gives no picks", () => {
    const none = setup(orders([]));
    assert.deepEqual(Array.from(none.ctx.pickCombinationsPicks(none.document.getElementById("ujs_OrdersListItemContents"))), []);
    assert.deepEqual(Array.from(none.ctx.pickCombinationsPicks(null)), []);
});

test("the game size comes from the Players panel", () => {
    const cases = [
        [[[3, 4]], "1v1"],
        [[[3], [4]], "1v1"],
        [[[3, 4], [5, 6]], "2v2"],
        [[[3, 4, 5], [6, 7, 8]], "3v3"],
        [[[3, 4, 5, 6]], "ffa4"],
        [[[3], [4], [5]], "ffa3"],
        [[[3, 4], [5, 6], [7, 8]], null],
        [[[3, 4], [5]], null],
        [[[3, 4, 5, 6, 7, 8, 9]], null]
    ];
    for (const [teams, expected] of cases) {
        const { ctx, document } = setup(playersPanel(teams));
        assert.equal(ctx.pickCombinationsGame(document.getElementById("ujs_PlayersSummary")), expected, JSON.stringify(teams));
    }
    assert.equal(setup("").ctx.pickCombinationsGame(null), null);
});

test("the starts come from war.app's picking hint", () => {
    const { ctx } = setup("");
    assert.equal(ctx.pickCombinationsStarts("Please pick the territories that you wish to start with.  You will be given 6 territories."), 6);
    assert.equal(ctx.pickCombinationsStarts("You will be given 1 territory."), 1);
    assert.equal(ctx.pickCombinationsStarts("Something else"), null);
});

test("the Settings window gives its game and the settings the picks page reads, nothing else", () => {
    const { ctx, $, document } = setup(settingsDialog(fullSettings));
    $("#ujs_SettingsDialog").append('<input type="checkbox" value="on"><textarea id="ujs_Input_2_input">https://war.app/MultiPlayer?GameID=45838507</textarea>');
    const read = ctx.pickCombinationsSettings(document.getElementById("ujs_SettingsDialog"));
    assert.equal(read.gameId, "45838507");
    assert.equal(read.text, "Template Used:\nMTL: Yorkshire Brawl\nTeams:\nManual teams\nAutomatic or Manual distribution:\nManual\n"
        + "Territory limit per player:\n6\nMove order:\nCycle");
    assert.equal(ctx.pickCombinationsSettings(null), null);
    const noLink = setup(settingsDialog(fullSettings));
    assert.equal(noLink.ctx.pickCombinationsSettings(noLink.document.getElementById("ujs_SettingsDialog")), null, "no game link, no game to tie the settings to");
});

test("the link carries the picks, game, starts and settings after #", () => {
    const { ctx } = setup("");
    const url = ctx.pickCombinationsUrl({ picks: ["Leeds", "York|Selby"], game: "2v2", starts: 4, settings: "Move order:\nCycle" });
    assert.ok(url.startsWith(PICK_TOOL_URL + "#"));
    const hash = new URLSearchParams(url.slice(url.indexOf("#") + 1));
    assert.equal(hash.get("p"), "Leeds|YorkSelby");
    assert.equal(hash.get("g"), "2v2");
    assert.equal(hash.get("s"), "4");
    assert.equal(hash.get("settings"), "Move order:\nCycle");
    const bare = ctx.pickCombinationsUrl({ picks: [], game: null, starts: null, settings: null });
    assert.equal(bare, PICK_TOOL_URL);
});
