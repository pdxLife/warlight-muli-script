const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createDom, load, domGlobals, flush } = require("./harness");

const CUSTOM_SITE = "https://custom.wl-stats.com";
const PUZZLES_CACHE_MS = 5 * 60 * 1000;
const PUZZLE_RESULTS_CACHE_MS = 60 * 1000;
const listUrl = `${CUSTOM_SITE}/api/v1/games`;
const playerUrl = (id) => `${CUSTOM_SITE}/api/v1/games/players/${id}`;

// Recorded from custom.wl-stats.com on 27 November 2026.
const games = {
    day: "2026-11-27", next_day_at: "2026-11-28T00:00:00Z", url: "https://custom.wl-stats.com/games",
    games: [{ key: "trivia", name: "Trivia", url: "https://custom.wl-stats.com/games/trivia", number: 2,
        description: "5 questions a day on war.app's history, four answers each.", daily: true, today: { players: 5, summary: "1 of 5 perfect today" } }]
};
const kknd = {
    player_id: "2921525624", name: "KKND", day: "2026-11-27",
    games: [{ key: "trivia", name: "Trivia", url: "https://custom.wl-stats.com/games/trivia", number: 2,
        today: { state: "done", perfect: true, summary: "5/5" },
        overall: { days_played: 1, streak: 1, rank: 1, summary: "1 perfect day · average 5.0 · streak 1" } }]
};
const higherOrLower = { key: "higher-or-lower", name: "Higher or Lower", url: "https://custom.wl-stats.com/games/higher-or-lower", number: null, daily: false, today: { players: 1, summary: "best run today: 2" } };
const NOW = Date.parse("2026-11-27T17:48:00Z");

function fakeAjax($, responses, requests) {
    $.ajax = (options) => {
        requests.push(options.url);
        const result = $.Deferred();
        const response = responses[options.url];
        if (response && response.httpError !== undefined) {
            result.reject({ status: response.httpError, statusText: "error" });
        } else if (response) {
            result.resolve(response);
        } else {
            result.reject({ status: 404, statusText: "Not Found" });
        }
        return result.promise();
    };
}

const rowTexts = ($, selector) => $(selector).find("tbody tr").map((i, row) => $(row).text().replace(/\s+/g, " ").trim()).get();

test("each public puzzle gets a line with your result for today and how others did", () => {
    const { dom, $ } = createDom("");
    const ctx = load(["customPuzzleRows", "customPuzzleStatus", "timeUntil", "parseUtcTime", "htmlEscape", "safeUrl"]);
    const table = $("<table><tbody></tbody></table>").appendTo(dom.window.document.body);
    table.find("tbody").html(ctx.customPuzzleRows(games, kknd, NOW));
    assert.deepEqual(rowTexts($, table), ["Trivia #2 5/5 1 of 5 perfect today", "All puzzles · new set in 6 hours"]);
    assert.equal(table.find("a").first().attr("href"), "https://custom.wl-stats.com/games/trivia");
    assert.equal(table.find("a").last().attr("href"), "https://custom.wl-stats.com/games");
    assert.ok(table.find(".text-success").text().includes("5/5"), "a perfect set reads as done");
});

test("a puzzle you haven't finished says so, and an endless game has no number", () => {
    const { dom, $ } = createDom("");
    const ctx = load(["customPuzzleRows", "customPuzzleStatus", "timeUntil", "parseUtcTime", "htmlEscape", "safeUrl"]);
    const list = { ...games, games: [games.games[0], higherOrLower] };
    const table = $("<table><tbody></tbody></table>").appendTo(dom.window.document.body);
    const mine = (state, summary, perfect = false) => ({ ...kknd, games: [{ ...kknd.games[0], today: { state, perfect, summary } }] });

    table.find("tbody").html(ctx.customPuzzleRows(list, mine("not_played", null), NOW));
    assert.deepEqual(rowTexts($, table).slice(0, 2), ["Trivia #2 not played yet 1 of 5 perfect today", "Higher or Lower best run today: 2"]);
    assert.ok(table.find(".text-warning").text().includes("not played yet"));

    table.find("tbody").html(ctx.customPuzzleRows(list, mine("in_progress", "2/5"), NOW));
    assert.equal(rowTexts($, table)[0], "Trivia #2 in progress 1 of 5 perfect today");

    table.find("tbody").html(ctx.customPuzzleRows(list, mine("done", "3/5"), NOW));
    assert.equal(rowTexts($, table)[0], "Trivia #2 3/5 1 of 5 perfect today");
    assert.equal(table.find(".text-success").length, 0, "only a perfect set is green");
});

test("without your results (never played signed in) the lines show only how others did", () => {
    const { dom, $ } = createDom("");
    const ctx = load(["customPuzzleRows", "customPuzzleStatus", "timeUntil", "parseUtcTime", "htmlEscape", "safeUrl"]);
    const table = $("<table><tbody></tbody></table>").appendTo(dom.window.document.body);
    table.find("tbody").html(ctx.customPuzzleRows(games, null, NOW));
    assert.equal(rowTexts($, table)[0], "Trivia #2 1 of 5 perfect today");
});

const sideColumn = `<div class="SideColumn">
    <table class="dataTable"><thead><tr><td>Quickmatch</td></tr></thead><tbody><tr><td>Play</td></tr></tbody></table><br>
    <table class="dataTable" id="ForumTable"><thead><tr><td>Forum Posts</td></tr></thead></table></div>`;

function dashboard(responses, playerId = "2921525624") {
    const { dom, $ } = createDom(sideColumn, "https://war.app/MultiPlayer/");
    const requests = [];
    const logs = [];
    fakeAjax($, responses, requests);
    const ctx = load(["setupCustomPuzzlesTable", "loadCustomPuzzles", "customPuzzleRows", "customPuzzleStatus", "fetchWlStats", "settleRequest", "timeUntil", "parseUtcTime", "htmlEscape", "safeUrl"], {
        ...domGlobals(dom, $), log: (entry) => logs.push(entry), CUSTOM_SITE, PUZZLES_CACHE_MS, PUZZLE_RESULTS_CACHE_MS,
        signedInPlayerId: () => $.Deferred().resolve(playerId).promise()
    });
    return { ctx, dom, $, requests, logs };
}

test("the dashboard gets a Today's Puzzles box under Quickmatch, filled from custom.wl-stats.com", async () => {
    const { ctx, $, requests } = dashboard({ [listUrl]: games, [playerUrl("2921525624")]: kknd });
    ctx.setupCustomPuzzlesTable();
    assert.equal($("#CustomPuzzlesTable").length, 1, "the box is there at once, so the right column's sort can place it");
    assert.equal($(".SideColumn > table").eq(1).attr("id"), "CustomPuzzlesTable");
    assert.equal($("#CustomPuzzlesTable thead").text().trim(), "Today's Puzzles");
    await flush();
    assert.deepEqual(requests.sort(), [listUrl, playerUrl("2921525624")].sort());
    assert.equal(rowTexts($, "#CustomPuzzlesTable")[0], "Trivia #2 5/5 1 of 5 perfect today");
});

test("the box asks again for your results when you come back to the tab", async () => {
    const { ctx, dom, requests } = dashboard({ [listUrl]: games, [playerUrl("2921525624")]: kknd });
    ctx.setupCustomPuzzlesTable();
    await flush();
    dom.window.sessionStorage.clear();
    dom.window.document.dispatchEvent(new dom.window.Event("visibilitychange"));
    await flush();
    assert.equal(requests.filter((url) => url === playerUrl("2921525624")).length, 2);
});

test("a player custom.wl-stats.com doesn't know still sees the puzzles", async () => {
    const { ctx, $ } = dashboard({ [listUrl]: games }, "5");
    ctx.setupCustomPuzzlesTable();
    await flush();
    assert.equal(rowTexts($, "#CustomPuzzlesTable")[0], "Trivia #2 1 of 5 perfect today");
});

test("the box goes away when custom.wl-stats.com is down or has no public puzzles", async () => {
    const down = dashboard({ [listUrl]: { httpError: 0 } });
    down.ctx.setupCustomPuzzlesTable();
    await flush();
    assert.equal(down.$("#CustomPuzzlesTable").length, 0);
    assert.ok(down.logs.some((entry) => entry.includes("custom.wl-stats.com puzzles")));

    const none = dashboard({ [listUrl]: { ...games, games: [] } });
    none.ctx.setupCustomPuzzlesTable();
    await flush();
    assert.equal(none.$("#CustomPuzzlesTable").length, 0);
});

function profilePage(responses, url = "https://war.app/Profile?p=2921525624") {
    const { dom, $ } = createDom(`<span id="FeedbackMsg"></span><div class="profileBox" id="customStats"></div><div class="profileBox" id="clanWarsStats"></div>`, url);
    const requests = [];
    const logs = [];
    fakeAjax($, responses, requests);
    const ctx = load(["setupCustomPuzzlesProfile", "renderCustomPuzzlesProfile", "customPuzzlesTotalRow", "placeProfileBox", "fetchWlStats", "htmlEscape", "safeUrl"], {
        ...domGlobals(dom, $), location: dom.window.location, log: (entry) => logs.push(entry), CUSTOM_SITE, PUZZLE_RESULTS_CACHE_MS
    });
    return { ctx, $, requests, logs };
}

test("a profile shows the player's puzzle results below their community tournaments", async () => {
    const { ctx, $, requests } = profilePage({ [playerUrl("2921525624")]: kknd });
    ctx.setupCustomPuzzlesProfile();
    await flush();
    assert.deepEqual(requests, [playerUrl("2921525624")]);
    assert.deepEqual($("#FeedbackMsg").nextAll(".profileBox").map((i, box) => box.id).get(), ["customStats", "customPuzzles", "clanWarsStats"]);
    assert.equal($("#customPuzzles h3").text(), "Puzzles");
    assert.deepEqual($("#customPuzzles tr").map((i, row) => $(row).children().map((j, cell) => $(cell).text()).get().join(" | ")).get(),
        ["Trivia | 1 perfect day · average 5.0 · streak 1#1 on the leaderboard"]);
    assert.equal($("#customPuzzles a").last().attr("href"), "https://custom.wl-stats.com/games");
});

test("games the player hasn't played are left out, and no played game means no box", async () => {
    const unplayed = { key: "grid", name: "Grid", url: "https://custom.wl-stats.com/games/grid", number: 2, today: { state: "not_played", perfect: false, summary: null }, overall: null };
    const some = profilePage({ [playerUrl("2921525624")]: { ...kknd, games: [kknd.games[0], unplayed] } });
    some.ctx.setupCustomPuzzlesProfile();
    await flush();
    assert.equal(some.$("#customPuzzles tr").length, 1);

    const none = profilePage({ [playerUrl("2921525624")]: { ...kknd, games: [unplayed] } });
    none.ctx.setupCustomPuzzlesProfile();
    await flush();
    assert.equal(none.$("#customPuzzles").length, 0);

    const unknown = profilePage({}, "https://war.app/Profile?p=5");
    unknown.ctx.setupCustomPuzzlesProfile();
    await flush();
    assert.equal(unknown.$("#customPuzzles").length, 0);
    assert.deepEqual(unknown.logs, []);
});

test("a player with results in more than one game gets a total across all games, with their rank when it's public", async () => {
    const mystery = { key: "mystery", name: "Mystery player", url: "https://custom.wl-stats.com/games/mystery", number: 1, today: { state: "done", perfect: false, solved: true, points: 3, summary: "solved in 3 guesses" },
        overall: { points: 5, days_played: 1, average: 3, perfect_days: 0, streak: 1, rank: 4, summary: "5 points · 1 day played · streak 1" } };
    const rows = async (allGames, played) => {
        const page = profilePage({ [playerUrl("2921525624")]: { ...kknd, games: played, all_games: allGames } });
        page.ctx.setupCustomPuzzlesProfile();
        await flush();
        return page.$("#customPuzzles tr").map((i, row) => page.$(row).children().map((j, cell) => page.$(cell).text()).get().join(" | ")).get();
    };
    assert.deepEqual((await rows({ points: 14, rank: 2 }, [kknd.games[0], mystery])).slice(2), ["All games | 14 points#2 across all games"]);
    assert.deepEqual((await rows({ points: 1, rank: null }, [kknd.games[0], mystery])).slice(2), ["All games | 1 point"]);
    assert.equal((await rows({ points: 9, rank: 1 }, [kknd.games[0]])).length, 1);
    assert.equal((await rows(undefined, [kknd.games[0], mystery])).length, 2);
});

test("Sort dashboard tables lists Today's Puzzles while its switch is on, even before the box is drawn", async () => {
    const sortTables = (savedSort, disabled) => {
        const { dom, $ } = createDom("", "https://war.app/MultiPlayer/");
        const ctx = load(["getSortTables", "arrayHasObjWithId", "compareTable"], {
            ...domGlobals(dom, $), CUSTOM_PUZZLES_FEATURE: "Today's puzzles from custom.wl-stats.com",
            disabledFeatures: () => disabled,
            Database: { Table: { Settings: "Settings" }, Row: { Settings: { Name: "name" } }, readIndex: (table, index, key, callback) => callback(savedSort) }
        });
        return new Promise((resolve) => ctx.getSortTables((tables) => resolve(Array.from(tables).map((table) => table.name))));
    };
    assert.ok((await sortTables(undefined, [])).includes("Today's Puzzles"));
    const saved = { value: [{ id: "#BookmarkTable", name: "Bookmarks", order: 0 }, { id: "#ForumTable", name: "Forum Posts", order: 1 }, { id: "#BlogTable", name: "Recent Blog Posts", order: 2 }, { id: "#LeaderboardTable", name: "Coin Leaderboard", order: 3 }] };
    assert.ok((await sortTables(saved, [])).includes("Today's Puzzles"));
    assert.ok(!(await sortTables(saved, ["Today's puzzles from custom.wl-stats.com"])).includes("Today's Puzzles"));
    assert.ok(!(await sortTables(undefined, ["Today's puzzles from custom.wl-stats.com"])).includes("Today's Puzzles"));
});

test("profiles show puzzle results only with their setting, which starts off", () => {
    const fs = require("node:fs");
    const settings = fs.readFileSync(require("node:path").join(__dirname, "..", "src", "features", "settings-menu.js"), "utf8");
    assert.match(settings, /id: 'customPuzzlesProfile',[^}]*selected: false,[^}]*section: 'Profile'/);
    const asked = [];
    let shown = 0;
    const ctx = load(["setupCustomPuzzlesProfileIfEnabled"], {
        ifSettingIsEnabled: (name, yes) => { asked.push(name); if (name === "on") { yes(); } },
        setupCustomPuzzlesProfile: () => shown++
    });
    ctx.setupCustomPuzzlesProfileIfEnabled();
    assert.deepEqual(asked, ["customPuzzlesProfile"]);
    assert.equal(shown, 0);
});
