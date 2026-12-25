const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const { createDom, load, domGlobals, warappSource, lookup, flush } = require("./harness");

const RULES = fs.readFileSync(path.join(__dirname, "../src/core/warapp-names.js"), "utf8");
const CLAN_WAR = ["GetClanWar", "GetClanWarMap", "GetClanWarClan", "GetClanWarGames", "GetClanWarTimeslots", "GetClanWarTimeslot"];
const services = (first) => ({ GetMapDetails: 76, GetMyTournaments: 91, ...Object.fromEntries(CLAN_WAR.map((name, i) => [name, first + i])) });

// 6.10's and 6.11's were found by hand and used on the live site.
const EXPECTED = {
    "6.10": {
        classText: "ba", classProto: "xa", get: "Ca", territoryName: "Xa", bonusName: "Xa", mapId: "aa", owner: "Bb", moveOrder: "Vi", autoDistribution: "nh",
        gameId: "aa", turns: "Sc", state: "Ya", playerId: "gb", committed: "wh", displayName: "Qd", pickTerritory: "sc", us: "wc", standings: "Eq", ownPicks: "xL",
        teammatePicks: "qsa", teammateOrders: "cc", turnOrders: "cc", wrappedOrder: "Rb", loadOrders: "G1", ordersChanged: "Dv", highlightTerritory: "Nv", mapView: "Zb",
        centerTerritory: "lJ", territoryCenter: "Kh", highlightBonus: "$u", centerBonus: "wUa"
    },
    "6.11": {
        classText: "ba", classProto: "xa", get: "Ba", territoryName: "Ya", bonusName: "Ya", mapId: "aa", owner: "Bb", moveOrder: "fj", autoDistribution: "wh",
        gameId: "aa", turns: "Tc", state: "$a", playerId: "hb", committed: "Ch", displayName: "Sd", pickTerritory: "tc", us: "wc", standings: "Sq", ownPicks: "nM",
        teammatePicks: "oua", teammateOrders: "$b", turnOrders: "$b", wrappedOrder: "Mb", loadOrders: "OT", ordersChanged: "Cu", highlightTerritory: "kw", mapView: "Yb",
        centerTerritory: "cK", territoryCenter: "Rg", highlightBonus: "Av", centerBonus: "vXa"
    }
};
EXPECTED["2026-12-25"] = {
    ...EXPECTED["6.11"], standings: "Tq", ownPicks: "pM", teammatePicks: "pua", loadOrders: "RT", highlightTerritory: "lw", centerTerritory: "dK", territoryCenter: "Sg",
    highlightBonus: "Dv", centerBonus: "BXa"
};

test("every name and message number is found in each build of war.app's code", () => {
    assert.deepEqual(lookup(warappSource("6.10")), { names: EXPECTED["6.10"], services: services(315) });
    assert.deepEqual(lookup(warappSource("6.11")), { names: EXPECTED["6.11"], services: services(319) });
    assert.deepEqual(lookup(warappSource("2026-12-25")), { names: EXPECTED["2026-12-25"], services: services(319) });
});

test("line breaks in the middle of the code don't matter", () => {
    const wrapped = warappSource("6.11").replace(/([,;({])(?=[^\n]{9})/g, "$1\r\n").replace(/case "/g, 'case\r\n"').replace(/case (\d)/g, "case\r\n$1");
    assert.deepEqual(lookup(wrapped).names.loadOrders, "OT");
    assert.deepEqual(lookup(wrapped).names.committed, "Ch");
    assert.deepEqual(lookup(wrapped).services, services(319));
});

test("a name found nowhere, or more than one, is left out rather than guessed", () => {
    const code = warappSource("6.11");
    const gone = lookup(code.replace("HasCommittedOrders", "Committed"));
    assert.equal(gone.names.committed, null);
    assert.equal(gone.names.playerId, "hb", "the others are still found");
    const two = lookup(code.replace("d.nM=", "d.nM=e;e=a.Wa()?Q.Id(a,function(){return Q.vc(a)}):null;d.nN="));
    assert.equal(two.names.ownPicks, null);
    const moved = lookup(code.replace("Mod failed to set orders", "Orders not set"));
    assert.equal(moved.names.loadOrders, null);
    assert.equal(lookup(code.replace('case 319:return"GetClanWar"', "")).services.GetClanWar, null);
    assert.ok(Object.values(lookup("").names).every((name) => name === null));
});

test("every group lists names the rules look up, and every name is in a group", () => {
    const ctx = vm.createContext({});
    vm.runInContext(RULES, ctx);
    const grouped = new Set(Object.values(ctx.WARAPP_NAME_GROUPS).flatMap((names) => Array.from(names)));
    assert.deepEqual([...grouped].sort(), Object.keys(ctx.WARAPP_NAME_RULES).sort());
});

function page({ code = warappSource("6.11"), v = "1", storage = new Map(), script = "3.90.0", fails = false } = {}) {
    const { dom, $ } = createDom(`<script type="text/plain" src="https://warappcdn.com/js/Release/ujs.js?v=${v}"></script>`);
    const fetched = [];
    const errors = [];
    const ctx = load([], {
        ...domGlobals(dom, $), addCSS: () => {}, log: () => {}, logError: (entry) => errors.push(entry), version: script,
        WARAPP_NAMES_KEY: "names", WARAPP_NOTE_KEY: "note",
        localStorage: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
        fetch: async (url, options) => { fetched.push([url, options.cache]); if (fails) throw new Error("offline"); return { ok: true, text: async () => code }; }
    });
    vm.runInContext(RULES, ctx);
    return { ctx, $, fetched, errors, storage };
}

test("war.app's code is read once per build, from the browser's cache, and the names kept for the next pages", async () => {
    const first = page();
    assert.equal(first.ctx.warappNames("places"), null, "not known yet");
    assert.equal(first.ctx.warappNames("map"), null);
    await flush();
    assert.equal(first.ctx.warappNames("places").highlightTerritory, "kw");
    assert.deepEqual(first.fetched, [["https://warappcdn.com/js/Release/ujs.js?v=1", "force-cache"]]);
    const next = page({ storage: first.storage });
    assert.equal(next.ctx.warappNames("places").highlightTerritory, "kw", "at once");
    assert.deepEqual(next.fetched, []);
    const update = page({ storage: first.storage, v: "2", code: warappSource("2026-12-25") });
    assert.equal(update.ctx.warappNames("places"), null);
    await flush();
    assert.equal(update.ctx.warappNames("places").highlightTerritory, "lw");
    const script = page({ storage: update.storage, v: "2", script: "3.90.1", code: warappSource("2026-12-25") });
    script.ctx.warappNames("places");
    assert.equal(script.fetched.length, 1, "a new script version may have better rules");
});

test("a missing name turns off only what needs it, is logged, and is said once on the page until closed", async () => {
    const code = warappSource("6.11").replace("HasCommittedOrders", "Committed");
    const { ctx, $, errors, storage } = page({ code });
    ctx.noteMissingNames("teamPicks");
    assert.equal($("#tuydWarappNote").length, 0, "nothing to say before the lookup is done");
    ctx.warappNames("teamPicks");
    await flush();
    assert.equal(ctx.warappNames("teamPicks"), null);
    assert.equal(ctx.warappNames("places").highlightTerritory, "kw");
    assert.equal(errors.length, 1);
    assert.match(errors[0], /: committed$/);
    ctx.noteMissingNames("places");
    assert.equal($("#tuydWarappNote").length, 0);
    ctx.noteMissingNames("teamPicks");
    ctx.noteMissingNames("teamPicks");
    assert.equal($("#tuydWarappNote").length, 1);
    assert.match($("#tuydWarappNote").text(), /waiting for a script update after war\.app's change/);
    $("#tuydWarappNote a").trigger("click");
    assert.equal($("#tuydWarappNote").css("display"), "none");
    const again = page({ code, storage });
    again.ctx.noteMissingNames("teamPicks");
    again.ctx.warappNames("teamPicks");
    again.ctx.noteMissingNames("teamPicks");
    assert.equal(again.$("#tuydWarappNote").length, 0, "closed for this build");
    const update = page({ code, storage, v: "2" });
    update.ctx.warappNames("teamPicks");
    await flush();
    update.ctx.noteMissingNames("teamPicks");
    assert.equal(update.$("#tuydWarappNote").length, 1);
});

test("when war.app's code can't be read, features stay off without the note, and nothing is stored", async () => {
    const { ctx, $, errors, storage, fetched } = page({ fails: true });
    ctx.warappNames("places");
    await flush();
    assert.equal(ctx.warappNames("places"), null);
    ctx.noteMissingNames("places");
    assert.equal($("#tuydWarappNote").length, 0);
    assert.equal(errors.length, 1);
    assert.equal(storage.size, 0);
    assert.equal(fetched.length, 1);
});
