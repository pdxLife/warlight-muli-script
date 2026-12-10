const { test } = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./harness");

const PICK_MAP_URL = "https://pdxlife.github.io/wl-tools/map/";
const FUNCTIONS = ["ujsClassName", "ujsMember", "ujsDictionaryOf", "ujsOnlyValue", "pickMapId", "pickMapTerritoryIds", "pickMapIds",
    "pickMapMostCommon", "pickMapStanding", "pickMapHistoryStanding", "pickMapUrl", "pickMapGameId"];
const setup = () => load(FUNCTIONS, { PICK_MAP_URL });
const plain = (value) => JSON.parse(JSON.stringify(value));

// war.app's objects, with their class names and the minified field names of December 2026's build.
const ujsObject = (className, fields) => Object.assign(Object.create({ va: { aa: className } }), fields);
const dictionary = (entries) => ujsObject("system.collections.generic.Dictionary", {
    keys: entries.map(([key]) => key),
    Aa: (key) => (entries.find(([id]) => id === key) || [])[1]
});
const territory = (id, name) => ujsObject("warlight.shared.TerritoryDetails", { kz: 320.5, jz: 971.7, W: id, Va: name, wk: [] });
const row = (id, owner, armies) => ujsObject("warlight.shared.TerritoryStanding", { jd: 2, Lb: ujsObject("warlight.shared.Armies", { Jva: false, xQ: armies, dg: null }), zb: owner, W: id });
const standing = (rows) => ujsObject("warlight.shared.GameStanding", { GQ: 0, Ap: [], Fb: dictionary([]), Ja: dictionary(rows.map((r) => [r.W, r])) });
function hooks({ mapId = 7224, names = [[59, "Peru"], [41, "Ontario"], [13, "Alaska"]], current = null } = {}) {
    const details = ujsObject("warlight.shared.MapDetails", {
        Sr: mapId, W: 19785,
        qd: dictionary([[1, ujsObject("warlight.shared.BonusDetails", { W: 1, Va: "Asia" })]]),
        Xn: ujsObject("warlight.shared.MapFamily", { gj: 4569, W: mapId, EP: 3, Rj: "", Va: "Modified Medium Earth", Tags: [] }),
        Ja: dictionary(names.map(([id, name]) => [id, territory(id, name)]))
    });
    const links = ujsObject("warlight.unity.viewmodels.liveandlobby.GameLinks", {
        Map: details,
        vd: ujsObject("warlight.shared.LatestGameInfo", { xh: -1, jL: null, qf: current })
    });
    return { xa: links, Rd: {} };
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
    assert.equal(ctx.pickMapId({ xa: ujsObject("warlight.unity.viewmodels.liveandlobby.GameLinks", {}) }), null);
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
    assert.equal(ctx.pickMapStanding(ujsObject("warlight.shared.GameStanding", { Ja: dictionary([]) })), null, "no rows");
    assert.equal(ctx.pickMapStanding(null), null);
});

test("past picking, the standing while picking is read from the history, else the one at the start of turn 1", () => {
    const ctx = setup();
    const history = (keys) => ({ tq: dictionary(keys.map((key) => [key, "standing " + key])) });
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
