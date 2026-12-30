const { test } = require("node:test");
const assert = require("node:assert/strict");
const { load, createDom, domGlobals } = require("./harness");

const PICK_MAP_URL = "https://pdxlife.github.io/wl-tools/planner/";
const FUNCTIONS = ["ujsClassName", "ujsMember", "ujsDictionaryOf", "ujsOnlyValue", "ujsGetter", "pickMapId", "pickMapTerritoryIds", "pickMapIds",
    "pickMapMostCommon", "pickMapStanding", "gameHistoryStanding", "pickMapHistoryStanding", "pickMapUrl", "pickMapGameId", "pickMapPlayers", "pickMapTeams", "pickMapTurnOne"];
const setup = (globals = {}) => load(FUNCTIONS, { PICK_MAP_URL, ...globals });
const plain = (value) => JSON.parse(JSON.stringify(value));

// war.app's objects, with their class names and the minified field names of war.app 6.11.
const ujsObject = (className, fields) => Object.assign(Object.create({ xa: { ba: className } }), fields);
const dictionary = (entries) => ujsObject("system.collections.generic.Dictionary", {
    keys: entries.map(([key]) => key),
    Ba: (key) => (entries.find(([id]) => id === key) || [])[1]
});
const territory = (id, name) => ujsObject("warlight.shared.TerritoryDetails", { kz: 320.5, jz: 971.7, aa: id, Ya: name, wk: [] });
const row = (id, owner, armies) => ujsObject("warlight.shared.TerritoryStanding", { jd: 2, Lb: ujsObject("warlight.shared.Armies", { Jva: false, xQ: armies, dg: null }), Bb: owner, aa: id });
const standing = (rows) => ujsObject("warlight.shared.GameStanding", { GQ: 0, Ap: [], Fb: dictionary([]), Na: dictionary(rows.map((r) => [r.aa, r])) });
function hooks({ mapId = 7224, names = [[59, "Peru"], [41, "Ontario"], [13, "Alaska"]], current = null } = {}) {
    const details = ujsObject("warlight.shared.MapDetails", {
        Sr: mapId, aa: 19785,
        wd: dictionary([[1, ujsObject("warlight.shared.BonusDetails", { aa: 1, Ya: "Asia" })]]),
        Xn: ujsObject("warlight.shared.MapFamily", { gj: 4569, aa: mapId, EP: 3, Rj: "", Ya: "Modified Medium Earth", Tags: [] }),
        Na: dictionary(names.map(([id, name]) => [id, territory(id, name)]))
    });
    const links = ujsObject("warlight.unity.viewmodels.liveandlobby.GameLinks", {
        Map: details,
        ud: ujsObject("warlight.shared.LatestGameInfo", { xh: -1, nM: null, qf: current })
    });
    return { za: links, Vd: {} };
}

// Game 45879467, a 1v1 on Modified Medium Earth during picking: 22 territories to pick from, 7 wastelands of 10,
// and 2 on the 100 other neutrals.
const PICKABLE = [3, 21, 27, 28, 29, 34, 35, 42, 50, 59, 76, 78, 81, 82, 83, 93, 100, 103, 119, 152, 155, 156];
const WASTELANDS = [9, 31, 32, 79, 110, 123, 153];
const IDS = Array.from({ length: 156 }, (_, i) => i + 1).filter((id) => PICKABLE.includes(id) || WASTELANDS.includes(id) || id % 3 !== 0).slice(0, 129);
const picking = () => standing(IDS.map((id) => (PICKABLE.includes(id) ? row(id, -2, 0) : row(id, 0, WASTELANDS.includes(id) ? 10 : 2))));

test("the map's ID is its MapFamily's, not the drawing's storage folder; null when war.app renames it", () => {
    const ctx = setup();
    assert.equal(ctx.pickMapId(hooks()), 7224);
    assert.equal(ctx.pickMapId(hooks({ mapId: "7224" })), null);
    assert.equal(ctx.pickMapId({ za: ujsObject("warlight.unity.viewmodels.liveandlobby.GameLinks", {}) }), null);
    assert.equal(ctx.pickMapId(undefined), null);
});

test("pick names become territory IDs, in order, up to a name that isn't exactly one territory's", () => {
    const ctx = setup();
    const ids = (names, map) => Array.from(ctx.pickMapIds(names, ctx.pickMapTerritoryIds(hooks(map))));
    assert.deepEqual(ids(["Ontario", "Peru", "Alaska"]), [41, 59, 13]);
    assert.deepEqual(ids(["Ontario", "Atlantis", "Peru"]), [41], "a name the map doesn't have");
    assert.deepEqual(ids(["Peru", "Georgia", "Alaska"], { names: [[59, "Peru"], [7, "Georgia"], [70, "Georgia"], [13, "Alaska"]] }), [59], "two territories share the name");
    assert.deepEqual(ids(["toString", "Peru"]), [], "names are only the map's");
    assert.deepEqual(ids([]), []);
});

test("during picking, the standing gives the territories to pick, the neutral armies and the wastelands", () => {
    const ctx = setup();
    const read = plain(ctx.pickMapStanding(picking()));
    assert.deepEqual(read, { pickable: PICKABLE, neutral: 2, wastelands: WASTELANDS, wasteArmies: 10 });
});

test("wastelands the size of other neutrals aren't told apart; of mixed sizes, all go with the most common size", () => {
    const ctx = setup();
    assert.deepEqual(plain(ctx.pickMapStanding(standing([row(1, 0, 2), row(2, 0, 2), row(3, -2, 0)]))), { pickable: [3], neutral: 2, wastelands: [], wasteArmies: null });
    const mixed = plain(ctx.pickMapStanding(standing([row(1, 0, 2), row(2, 0, 2), row(3, 0, 2), row(4, 0, 12), row(5, 0, 10), row(6, 0, 10), row(7, 215256, 5)])));
    assert.deepEqual(mixed, { pickable: [], neutral: 2, wastelands: [4, 5, 6], wasteArmies: 10 });
    assert.equal(ctx.pickMapStanding(ujsObject("warlight.shared.GameStanding", { Na: dictionary([]) })), null, "no rows");
    assert.equal(ctx.pickMapStanding(null), null);
});

test("past picking, the standing while picking is read from the history, else the one at the start of turn 1", () => {
    const ctx = setup();
    const history = (keys) => ({ Sq: dictionary(keys.map((key) => [key, "standing " + key])) });
    assert.equal(ctx.pickMapHistoryStanding(history([-1, 0, 1])), "standing -1");
    assert.equal(ctx.pickMapHistoryStanding(history([0, 1])), "standing 0");
    assert.equal(ctx.pickMapHistoryStanding(history([5, 6])), null, "the history isn't downloaded yet");
    assert.equal(ctx.pickMapHistoryStanding({}), null);
});

test("the link carries the map, the game ID, the game, the standing and your picks after #, as the map page reads them", () => {
    const ctx = setup();
    const read = { map: 7224, gameId: "45879467", game: "1v1", starts: 3, picks: [], standing: ctx.pickMapStanding(picking()) };
    assert.equal(ctx.pickMapUrl(read), PICK_MAP_URL + "#m=7224&gid=45879467&g=1v1&s=3&na=2&wa=10&w=9-31-32-79-110-123-153&pk=3-21-27-28-29-34-35-42-50-59-76-78-81-82-83-93-100-103-119-152-155-156");
    const hash = new URLSearchParams(ctx.pickMapUrl({ ...read, picks: [59, 41, 13] }).split("#")[1]);
    assert.equal(hash.get("p"), "59-41-13");
    assert.equal(ctx.pickMapUrl({ map: 7224, gameId: "45879467", game: "2v2", starts: 4, picks: [59, 41], standing: null }), PICK_MAP_URL + "#m=7224&gid=45879467&g=2v2&s=4&p=59-41", "no standing found");
    assert.equal(ctx.pickMapUrl({ map: 15141, gameId: "45839347", game: null, starts: null, picks: [], standing: null }), PICK_MAP_URL + "#m=15141&gid=45839347");
    assert.equal(ctx.pickMapUrl({ map: 15141, gameId: "45839347&x=1", picks: [], standing: null }), PICK_MAP_URL + "#m=15141", "only a number goes in as gid");
});

test("the game ID comes from the game's address", () => {
    const ctx = setup();
    assert.equal(ctx.pickMapGameId("https://war.app/MultiPlayer?GameID=45879467"), "45879467");
    assert.equal(ctx.pickMapGameId("https://war.app/MultiPlayer?a=1&gameid=45839347#x"), "45839347");
    assert.equal(ctx.pickMapGameId("https://war.app/MultiPlayer/"), null);
});

// A player as war.app 6.10 keeps it: the name on its GamePlayerPlayer, the colour behind GameColor's get_HtmlColor.
const color = (hex) => Object.assign(Object.create({ xa: { ba: "warlight.shared.GameColor" }, eRa() { return hex; } }), { pb: { eRa: "get_HtmlColor", Ke: "get_Name" }, uf: 17 });
const gamePlayer = (id, name, hex) => ujsObject("warlight.shared.GamePlayer", {
    Mb: ujsObject("warlight.shared.GamePlayerPlayer", { Qd: name, bb: id, cg: 61, Gf: true }), bd: color(hex), Ue: -1, TF: 5
});
const game = (players) => ujsObject("warlight.shared.GameWL", { tb: dictionary(players.map((p) => [p.Mb.bb, p])), HK: dictionary([]) });

test("a getter is found by the real name war.app keeps for it", () => {
    const ctx = setup();
    assert.equal(ctx.ujsGetter(color("#943e3e"), "get_HtmlColor"), "#943e3e");
    assert.equal(ctx.ujsGetter(color("#943e3e"), "get_Texture"), undefined);
    assert.equal(ctx.ujsGetter(null, "get_HtmlColor"), undefined);
});

test("everyone's starts at turn 1, you first, with names and colours, and fogged players with none", () => {
    const ctx = setup();
    const players = game([gamePlayer(1641004, "ULTRA_TLC", "#59009d"), gamePlayer(215256, "KKND", "#943e3e"), gamePlayer(77, "Eve", "bad")]);
    const turnOne = standing([row(5, 215256, 3), row(9, 1641004, 3), row(4, 215256, 3), row(7, 0, 2), row(8, -1, 0)]);
    assert.deepEqual(plain(ctx.pickMapPlayers(players, turnOne, 215256)), {
        starts: [[4, 5], [9], []], names: ["KKND", "ULTRA_TLC", "Eve"], colors: ["943e3e", "59009d", ""]
    });
    assert.equal(ctx.pickMapPlayers(players, null, 215256), null);
    assert.equal(ctx.pickMapPlayers(game([gamePlayer(1, "A", "#000000")]), turnOne, 215256), null, "you aren't in the game");
});

test("teams come from war.app's Players panel, and none with one group", () => {
    const { dom, $ } = createDom();
    const ctx = setup(domGlobals(dom, $));
    const panel = (groups) => {
        const div = dom.window.document.createElement("div");
        div.innerHTML = groups.map((names, g) => `<div id="ujs_PlayersSummaryTeam_${g}"><div class="ujsTextInner">Team ${"AB"[g]}</div>`
            + names.map((name, i) => `<div id="ujs_PlayersSummaryPlayer_${g}${i}"><div class="ujsTextInner">L61</div><div class="ujsTextInner">${name}</div></div>`).join("") + "</div>").join("");
        return div;
    };
    assert.deepEqual(Array.from(ctx.pickMapTeams(panel([["KKND", "Bob"], ["Eve", "KKND2"]]), ["KKND", "KKND2", "Bob", "Eve"])), [0, 1, 0, 1]);
    assert.equal(ctx.pickMapTeams(panel([["KKND", "ULTRA_TLC"]]), ["KKND", "ULTRA_TLC"]), null);
    assert.equal(ctx.pickMapTeams(panel([["KKND"], ["Eve"]]), ["KKND", "Bob"]), null, "a name not on the panel");
});

test("turn 1 sends your starts' armies and the neutrals that differ from the usual ones", () => {
    const ctx = setup();
    const turnOne = standing([row(1, 9, 5), row(2, 9, 5), row(3, 9, 4), row(4, 0, 2), row(5, 0, 10), row(6, 0, 4), row(7, 0, 0), row(8, -1, 0), row(10, 3, 5)]);
    const picked = { pickable: [6], neutral: 2, wastelands: [5, 7], wasteArmies: 10 };
    assert.deepEqual(plain(ctx.pickMapTurnOne(turnOne, 9, picked)), { startArmies: 5, armies: [[6, 4], [7, 0]] });
    assert.deepEqual(plain(ctx.pickMapTurnOne(turnOne, 9, null)), { startArmies: 5, armies: [] }, "nothing to tell the neutrals apart by");
    assert.equal(ctx.pickMapTurnOne(null, 9, picked), null);
});

test("after picking, the link carries everyone's starts and turn 1's armies", () => {
    const ctx = setup();
    const url = ctx.pickMapUrl({
        map: 7224, gameId: "1", picks: [4, 5], standing: null,
        players: { starts: [[4, 5], [9], []], names: ["KKND", "UL|TRA", "Eve"], colors: ["943e3e", "59009d", ""], teams: null },
        turnOne: { startArmies: 5, armies: [[6, 4], [7, 0]] }
    });
    const hash = new URLSearchParams(url.split("#")[1]);
    assert.equal(hash.get("st"), "4-5,9,");
    assert.equal(hash.get("sn"), "KKND|UL TRA|Eve");
    assert.equal(hash.get("sc"), "943e3e-59009d-");
    assert.equal(hash.has("sm"), false);
    assert.equal(hash.get("sa"), "5");
    assert.equal(hash.get("ax"), "6.4-7.0");
    const teams = new URLSearchParams(ctx.pickMapUrl({ map: 7224, players: { starts: [[1], [2]], names: ["A", "B"], colors: ["", ""], teams: [1, 0] } }).split("#")[1]);
    assert.equal(teams.get("sm"), "1-0");
});
