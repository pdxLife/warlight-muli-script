const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createDom, load, domGlobals } = require("./harness");

const PICK_TOOL_URL = "https://pdxlife.github.io/wl-tools/picks/";
const FUNCTIONS = ["pickCombinationsPicks", "pickCombinationsGame", "pickCombinationsStarts", "pickCombinationsSettings", "pickCombinationsUrl",
    "ujsClassName", "ujsMember", "ujsDictionaryOf", "ujsTurn", "ujsLiveGame", "gameHistoryStanding", "gameTitleBarRects", "pickCombinationsAfter", "pickCombinationsStartingTerritories", "pickCombinationsLoadHistory",
    "pickCombinationsGot", "pickCombinationsRemember", "pickCombinationsRemembered", "pickCombinationsRequestPicks", "pickCombinationsBarSpot", "pickButtonsBarEnd",
    "pickCombinationsMoveOrder"];

// Mirrors war.app's Orders list while picking: one ujs_OrdersListItem per pick, its number label hidden.
const orderItem = (n, number, label) => `<div id="ujs_OrdersListItem${n ? "_" + n : ""}" class="ujsGameObject ujsPCH">`
    + `<a id="ujs_OrdersListItem${n ? "_" + n : ""}_pch" class="btn ujsInner"></a>`
    + `<div id="ujs_NumberLabel${n ? "_" + n : ""}" class="ujsGameObject ujsText"><div id="ujs_NumberLabel${n ? "_" + n : ""}_tmp" class="ujsInner ujsTextInner">${number}</div></div>`
    + `<div id="ujs_Label_${n + 2}" class="ujsGameObject ujsText"><div id="ujs_Label_${n + 2}_tmp" class="ujsInner ujsTextInner">${label}</div></div></div>`;
const ujsObject = (className, fields) => Object.assign(Object.create({ xa: { ba: className } }), fields);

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

test("a random move order goes in the link as m=r, since the picks page starts on cyclic", () => {
    const { ctx } = setup("");
    const hash = (read) => new URLSearchParams(ctx.pickCombinationsUrl({ picks: ["Leeds"], game: "1v1", starts: 3, settings: null, ...read }).split("#")[1]);
    assert.equal(hash({ moveOrder: "random" }).get("m"), "r");
    assert.equal(hash({ moveOrder: "cyclic" }).has("m"), false);
    assert.equal(hash({}).has("m"), false);
});

test("the move order comes from war.app's game settings: 0 random, 1 cycle, 2 no-luck cycle", () => {
    const { ctx } = setup("");
    const hooks = (order) => ({ za: ujsObject("warlight.unity.viewmodels.liveandlobby.GameLinks", { Ia: ujsObject("warlight.shared.GameSettings", { fj: order }) }) });
    assert.equal(ctx.pickCombinationsMoveOrder(hooks(0)), "random");
    assert.equal(ctx.pickCombinationsMoveOrder(hooks(1)), "cyclic");
    assert.equal(ctx.pickCombinationsMoveOrder(hooks(2)), "cyclic");
    assert.equal(ctx.pickCombinationsMoveOrder(hooks(undefined)), null, "renamed by a war.app update");
    assert.equal(ctx.pickCombinationsMoveOrder({}), null);
    assert.equal(ctx.pickCombinationsMoveOrder(undefined), null);
});

test("the link carries the picks you got after the picks, joined with -, and no got when there are none", () => {
    const { ctx } = setup("");
    const hash = (read) => new URLSearchParams(ctx.pickCombinationsUrl(read).split("#")[1]);
    const read = { picks: ["Leeds", "York", "Hull", "Selby", "Ripon", "Goole", "Wakefield"], game: "1v1", starts: 4, settings: null };
    assert.equal(hash({ ...read, got: [1, 3, 4, 7] }).get("got"), "1-3-4-7");
    assert.ok(ctx.pickCombinationsUrl({ ...read, got: [1, 3] }).includes("&got=1-3"));
    assert.equal(hash({ ...read, got: [] }).has("got"), false, "none of your picks: the page has nothing to show");
    assert.equal(hash(read).has("got"), false, "before distribution");
});

test("the picks you got are their positions in your pick list; starts not on it are left out", () => {
    const { ctx } = setup("");
    const got = (picks, owned) => Array.from(ctx.pickCombinationsGot(picks, owned));
    assert.deepEqual(got([90, 100, 91, 53, 116, 106], [90, 91, 100]), [1, 2, 3]);
    assert.deepEqual(got([5, 6, 7, 8, 9, 10, 11], [11, 99, 5, 8, 7]), [1, 3, 4, 7], "99 wasn't on the list: a random start");
    assert.deepEqual(got([5, 6, 7], [40, 41]), [], "only random starts");
    const long = Array.from({ length: 18 }, (_, i) => i + 1);
    assert.deepEqual(got(long, [2, 16, 17, 18]), [2, 16], "the picks page reads positions up to 16");
});

test("past picking, the button sits in the game's title bar, ending where it's told, only where it clears what's before it", () => {
    const { ctx } = setup("");
    const bar = { left: 0, top: 72, right: 1024, bottom: 102, width: 1024, height: 30 };
    const spot = (...args) => JSON.parse(JSON.stringify(ctx.pickCombinationsBarSpot(...args)));
    assert.deepStrictEqual(spot(bar, 901, 521, 128, 24), { left: 773, top: 75 });
    assert.deepStrictEqual(spot(bar, 1016, 595, 128, 24), { left: 888, top: 75 });
    assert.equal(ctx.pickCombinationsBarSpot(bar, 901, 780, 128, 24), null);
    assert.equal(ctx.pickCombinationsBarSpot({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }, 0, 0, 128, 24), null);
    assert.equal(ctx.pickCombinationsBarSpot(null, 901, 521, 128, 24), null);
});

test("in the title bar the buttons end before war.app's clocks and its Next Game button, whichever comes first", () => {
    const { ctx } = setup("");
    const bar = { left: 0, top: 72, right: 1024, bottom: 102, width: 1024, height: 30 };
    const clocks = { left: 871, right: 932, width: 61 };
    const nextGame = { left: 934, right: 1019, width: 85 };
    assert.equal(ctx.pickButtonsBarEnd(bar, [clocks, nextGame]), 859, "a game in progress: before the clocks");
    assert.equal(ctx.pickButtonsBarEnd(bar, [null, nextGame]), 922, "a finished game opened from the dashboard: before Next Game");
    assert.equal(ctx.pickButtonsBarEnd(bar, [null, null]), 1016, "a finished game with neither: the bar's end");
    assert.equal(ctx.pickButtonsBarEnd(bar, [{ left: 0, right: 0, width: 0 }, nextGame]), 922, "a clock box that isn't drawn doesn't count");
});

function dictionary(entries) {
    return ujsObject("system.collections.generic.Dictionary", { keys: entries.map(([key]) => key), Ba: (key) => (entries.find(([id]) => id === key) || [])[1] });
}

// Mirrors the parts of war.app's UJS_Hooks this reads, with its class names and its minified names as of
// war.app 6.11: the game ($a its state, 5 while picking; Tc the turns played, -1 before distribution), the
// settings (wh: automatic distribution), you (hb()), your committed picks (ud.nM), the map's territory names
// (Map.Na) and the HistoryManager's standings (Sq), where 0 is the start of turn 1. War.app fills nM only while
// picking; after that its HistoryState asks the server for them, as its View picks does.
function fakeHooks({ state = 3, turns = 4, automatic = false, self = 7, picks = [12, 4, 30], standings = [[0, { 4: 7, 9: 7, 12: 7, 30: 8 }]], historyState = null } = {}) {
    const names = { 4: "Ontario", 9: "Quebec", 12: "Alaska", 30: "Peru" };
    const history = ujsObject("warlight.unity.viewmodels.live.HistoryManager", {
        Sq: dictionary(standings.map(([key, owners]) => [key, { Na: dictionary(Object.entries(owners).map(([id, owner]) => [Number(id), ujsObject("warlight.shared.TerritoryStanding", { aa: Number(id), Bb: owner })])) }]))
    });
    const live = ujsObject("warlight.unity.viewmodels.live.LiveVM", { Tj: history, oi: historyState });
    const turn = ujsObject("warlight.unity.live.livestates.buildingturn.BuildingTurnStateImplementation", { ta: live });
    const links = ujsObject("warlight.unity.viewmodels.liveandlobby.GameLinks", {
        L5: ujsObject("warlight.shared.GameWL", { aa: 45819137, $a: state, Tc: turns }),
        wc: () => (self === null ? null : { hb: () => self }),
        Ia: ujsObject("warlight.shared.GameSettings", { wh: automatic }),
        ud: ujsObject("warlight.shared.LatestGameInfo", { nM: picks }),
        Map: ujsObject("warlight.shared.MapDetails", { Na: dictionary(Object.entries(names).map(([id, name]) => [Number(id), ujsObject("warlight.shared.TerritoryDetails", { Ya: name })])) })
    });
    return { za: links, Vd: turn };
}

const plain = (value) => JSON.parse(JSON.stringify(value));

test("after a manual distribution, your committed picks come from war.app's game data, in order, with their names", () => {
    const { ctx } = setup("");
    const hooks = fakeHooks();
    const after = ctx.pickCombinationsAfter(hooks);
    assert.equal(after.self, 7);
    assert.equal(after.gameId, "45819137");
    assert.deepStrictEqual(plain(after.picks), [12, 4, 30]);
    assert.deepStrictEqual(plain(after.names), ["Alaska", "Ontario", "Peru"]);
    assert.equal(after.nameOf(9), "Quebec");
    assert.equal(after.nameOf(77), "#77", "a territory the map doesn't name");
    assert.equal(after.history, hooks.Vd.ta.Tj);
    assert.deepStrictEqual(plain(ctx.pickCombinationsAfter(fakeHooks({ turns: 0 })).picks), [12, 4, 30], "turn 1");
    assert.deepStrictEqual(plain(ctx.pickCombinationsAfter(fakeHooks({ state: 4 })).picks), [12, 4, 30], "a finished game");
});

test("past picking war.app no longer sends your picks; the game still counts, without them", () => {
    const { ctx } = setup("");
    for (const picks of [null, []]) {
        const after = ctx.pickCombinationsAfter(fakeHooks({ picks }));
        assert.equal(after.picks, null);
        assert.equal(after.names, null);
        assert.equal(after.self, 7);
    }
});

test("nothing after picking while picking, after an automatic distribution, for spectators, or when war.app's data is renamed", () => {
    const { ctx } = setup("");
    assert.equal(ctx.pickCombinationsAfter(fakeHooks({ state: 5, turns: -1 })), null, "picking");
    assert.equal(ctx.pickCombinationsAfter(fakeHooks({ automatic: true })), null, "automatic distribution");
    assert.equal(ctx.pickCombinationsAfter(fakeHooks({ self: null })), null, "spectating");
    const renamed = fakeHooks();
    delete renamed.za.wc;
    assert.equal(ctx.pickCombinationsAfter(renamed), null);
    const throwing = fakeHooks();
    throwing.za.wc = () => { throw new TypeError("x is undefined"); };
    assert.equal(ctx.pickCombinationsAfter(throwing), null);
    assert.equal(ctx.pickCombinationsAfter(undefined), null, "outside a game");
});

test("the territories you started with are yours in the standing at the start of turn 1", () => {
    const { ctx } = setup("");
    const after = ctx.pickCombinationsAfter(fakeHooks({ standings: [[-1, { 4: -2, 9: -2 }], [0, { 4: 7, 9: 7, 12: 8, 30: 7 }], [3, { 4: 8 }]] }));
    assert.deepStrictEqual(plain(ctx.pickCombinationsStartingTerritories(after.history, after.self)), [4, 9, 30]);
    const later = ctx.pickCombinationsAfter(fakeHooks({ standings: [[3, { 4: 7 }], [4, { 4: 7 }]] }));
    assert.equal(ctx.pickCombinationsStartingTerritories(later.history, later.self), null, "not loaded yet");
    assert.equal(ctx.pickCombinationsStartingTerritories({}, 7), null, "renamed");
});

test("war.app's history is downloaded the way its Statistics window does, found by its log text, and a missing loader just goes on", () => {
    const logged = [];
    const { ctx } = setup("");
    ctx.log = (message) => logged.push(message);
    const calls = [];
    const done = () => calls.push("done");
    const manager = (load) => Object.create({ gF() { return false; }, kD: load });
    ctx.pickCombinationsLoadHistory(manager(function (wait, failed, loaded) { calls.push("LoadAllTurns", wait); loaded(); }), done);
    assert.deepEqual(calls, ["LoadAllTurns", true, "done"]);
    calls.length = 0;
    ctx.pickCombinationsLoadHistory(manager(function (wait, failed) { calls.push("LoadAllTurns"); failed(); }), done);
    assert.deepEqual(calls, ["LoadAllTurns", "done"], "a failed download");
    calls.length = 0;
    ctx.pickCombinationsLoadHistory({}, done);
    ctx.pickCombinationsLoadHistory(manager(function () { throw new Error("LoadAllTurns"); }), done);
    assert.deepEqual(calls, ["done", "done"]);
    assert.equal(logged.length, 1);
});

test("your picks are remembered per game while you pick, the latest 100 games", () => {
    const { ctx } = setup("");
    const first = ctx.pickCombinationsRemember(null, "45838507", ["Mirfield", "Horbury"], 1000);
    assert.deepEqual(Array.from(ctx.pickCombinationsRemembered(first, "45838507")), ["Mirfield", "Horbury"]);
    assert.equal(ctx.pickCombinationsRemember(first, "45838507", ["Mirfield", "Horbury"], 2000), null, "unchanged: nothing to write");
    const changed = ctx.pickCombinationsRemember(first, "45838507", ["Mirfield", "Horbury", "Morley"], 2000);
    assert.deepEqual(Array.from(ctx.pickCombinationsRemembered(changed, "45838507")), ["Mirfield", "Horbury", "Morley"]);
    const cleared = ctx.pickCombinationsRemember(changed, "45838507", [], 3000);
    assert.equal(ctx.pickCombinationsRemembered(cleared, "45838507"), null, "picks taken back: forgotten");
    assert.equal(ctx.pickCombinationsRemember(null, "1", [], 1000), null);
    let stored = null;
    for (let id = 1; id <= 101; id++) {
        stored = ctx.pickCombinationsRemember(stored, String(id), ["A" + id], id);
    }
    assert.equal(ctx.pickCombinationsRemembered(stored, "1"), null, "the oldest game goes");
    assert.deepEqual(Array.from(ctx.pickCombinationsRemembered(stored, "101")), ["A101"]);
    assert.equal(Object.keys(JSON.parse(stored)).length, 100);
    assert.equal(ctx.pickCombinationsRemembered("not json", "1"), null);
    assert.equal(ctx.pickCombinationsRemembered(null, "1"), null);
    assert.deepEqual(Array.from(ctx.pickCombinationsRemembered(ctx.pickCombinationsRemember("not json", "2", ["B"], 1), "2")), ["B"]);
});

// War.app's HistoryState: its View picks method shows "Getting territory picks...", asks the server and keeps the
// answer in a dictionary by player (tMa as of war.app 6.09); your own picks may also be kept on the class (Peb).
function historyState({ answer = [189, 99, 74], cachedOnClass = null, cachedOnState = null, method = true } = {}) {
    const calls = [];
    const own = { keys: [], values: {}, Ba(key) { return this.values[key]; }, Hb(key, value) { this.keys.push(key); this.values[key] = value; } };
    const onClass = { keys: [], values: {}, Ba(key) { return this.values[key]; } };
    if (cachedOnClass) {
        onClass.keys.push(cachedOnClass[0]);
        onClass.values[cachedOnClass[0]] = cachedOnClass[1];
    }
    if (cachedOnState) {
        own.Hb(cachedOnState[0], cachedOnState[1]);
    }
    const dictionaryClass = { ba: "system.collections.generic.Dictionary" };
    Object.setPrototypeOf(own, { xa: dictionaryClass });
    Object.setPrototypeOf(onClass, { xa: dictionaryClass });
    const HistoryState = { ba: "warlight.unity.viewmodels.live.livestates.HistoryState", Peb: onClass };
    const proto = { xa: HistoryState };
    if (method) {
        proto.ROb = function (player) {
            calls.push(player);
            const status = "Getting territory picks...";
            setTimeout(() => answer && this.tMa.Hb(player, answer), 5);
            return status;
        };
    }
    const state = Object.assign(Object.create(proto), { tMa: own, g4a: { keys: [] } });
    return { state, calls };
}

const requestPicks = (ctx, state, waitMs = 200) => new Promise((resolve) => ctx.pickCombinationsRequestPicks(state, 7, "45819137", (picks) => resolve(picks && Array.from(picks)), waitMs));

test("past picking, your picks are asked of war.app the way its View picks does", async () => {
    const { ctx } = setup("");
    ctx.setTimeout = setTimeout;
    const asked = historyState();
    assert.deepEqual(await requestPicks(ctx, asked.state), [189, 99, 74]);
    assert.deepEqual(asked.calls, [7]);
    const kept = historyState({ cachedOnState: [7, [5, 6]] });
    assert.deepEqual(await requestPicks(ctx, kept.state), [5, 6], "already asked in this tab");
    assert.deepEqual(kept.calls, []);
    const seen = historyState({ cachedOnClass: ["45819137_7", [8, 9]] });
    assert.deepEqual(await requestPicks(ctx, seen.state), [8, 9], "kept from picking, so war.app wouldn't ask and would draw them instead");
    assert.deepEqual(seen.calls, []);
});

test("no picks when war.app has none for you, takes too long, or its View picks can't be found", async () => {
    const { ctx } = setup("");
    ctx.setTimeout = setTimeout;
    ctx.log = () => {};
    assert.equal(await requestPicks(ctx, historyState({ answer: null }).state, 50), null, "you didn't pick: war.app says so itself");
    assert.equal(await requestPicks(ctx, historyState({ method: false }).state), null, "renamed beyond recognition");
    assert.equal(await requestPicks(ctx, null), null, "no HistoryState");
});
