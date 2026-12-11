const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createDom, load, domGlobals } = require("./harness");

function sortTables(savedSort) {
    const { dom, $ } = createDom("", "https://war.app/MultiPlayer/");
    const ctx = load(["getSortTables", "arrayHasObjWithId", "compareTable"], {
        ...domGlobals(dom, $), CUSTOM_PUZZLES_FEATURE: "Today's puzzles from custom.wl-stats.com",
        disabledFeatures: () => [],
        Database: { Table: { Settings: "Settings" }, Row: { Settings: { Name: "name" } }, readIndex: (table, index, key, callback) => callback(savedSort) }
    });
    return new Promise((resolve) => ctx.getSortTables((tables) => resolve(Array.from(tables).map((table) => ({ id: table.id, name: table.name, hidden: !!table.hidden })))));
}

// war.app shows its Tournaments box (#MyTournamentsTable, "You have been invited to a tournament!") again since
// December 2026, so it can be ordered and hidden with the others, even while it isn't on the page.
test("Sort dashboard tables lists war.app's Tournaments box", async () => {
    assert.ok((await sortTables(undefined)).some((table) => table.id === "#MyTournamentsTable" && table.name === "Tournaments"));
    const saved = { value: [{ id: "#BookmarkTable", name: "Bookmarks", order: 0 }, { id: "#ForumTable", name: "Forum Posts", order: 1 }, { id: "#BlogTable", name: "Recent Blog Posts", order: 2 }, { id: "#LeaderboardTable", name: "Coin Leaderboard", order: 3 }] };
    assert.ok((await sortTables(saved)).some((table) => table.id === "#MyTournamentsTable"), "added to an order saved without it");
    const placed = { value: [...saved.value, { id: "#MyTournamentsTable", name: "Tournaments", hidden: true, order: 4 }] };
    const kept = (await sortTables(placed)).filter((table) => table.id === "#MyTournamentsTable");
    assert.equal(kept.length, 1, "where you put it, once");
    assert.equal(kept[0].hidden, true);
});
