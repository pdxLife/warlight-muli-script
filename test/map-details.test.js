const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { source, createDom, load, domGlobals, flush } = require("./harness");

const FUNCTIONS = ["hexBytes", "littleEndianHex", "binaryReader", "readServiceReply", "serviceOp", "readMapDetailsHead", "parseMapDetails", "mapDesignerRequestParts",
    "fetchMapDetails", "readMapDetailsFile", "mapDetailsPlan", "mapDetailsPlanLines", "mapDetailsList", "countOf", "fetchApiToken", "sendMapDetails", "mapDesignerLink",
    "mapDesignerMapId", "openMapDetailsDialog", "placeMapDetailsButton", "watchMapDesignerRequests", "shownUjsElement"];
const plain = (value) => JSON.parse(JSON.stringify(value));
const le = (n) => { const b = Buffer.alloc(4); b.writeInt32LE(n); return b.toString("hex").toUpperCase(); };
const text = (s) => "01" + Buffer.from([Buffer.byteLength(s)]).toString("hex").toUpperCase() + Buffer.from(s).toString("hex").toUpperCase();
const double = (x) => { const b = Buffer.alloc(8); b.writeDoubleLE(x); return b.toString("hex").toUpperCase(); };

const EMAIL = "me@example.com";
const TOKEN = "tok3n";
const MAP_ID = 123456;
const HEAD = "F60039F1475A" + le(4);
const EXTRAS = "00" + text("6.11") + le(1) + le(2) + double(2) + double(3) + le(3);
const designerRequest = (account = "01" + "04" + text(EMAIL)) => HEAD + le(127) + EXTRAS + account + le(MAP_ID);

function setup(globals = {}) {
    const ctx = load(FUNCTIONS, { TextDecoder, Uint8Array, DataView, loadWarappNames: () => Promise.resolve(), ...globals });
    vm.runInContext("var seenServiceOps = {}; var mapDesignerRequest = null;", ctx);
    for (const name of ["BATCH", "MAX_BYTES", "MAX_COMMANDS"]) {
        vm.runInContext(source.match(new RegExp(`^var MAP_DETAILS_${name} = .*$`, "m"))[0], ctx);
    }
    return ctx;
}

const territory = (id, next = [], extra = {}) => ({ id, next, x: 0, y: 0, name: "Unnamed", bonuses: [], ...extra });
const bonus = (id, name, armies, territories = []) => ({ id, name, armies, territories });
const mapOf = (territories, bonuses = [], state = 0) => ({
    id: MAP_ID, state,
    territories: Object.fromEntries(territories.map((t) => [t.id, t])),
    bonuses: Object.fromEntries(bonuses.map((b) => [b.id, b]))
});

function mapReply(map) {
    const list = (values, write) => "01" + le(values.length) + values.map(write).join("");
    return "F680" + "39F1475A" + le(7) + le(76) + "00" + "00" + "01"
        + list(Object.values(map.bonuses), (b) => le(b.id) + "01" + le(b.armies) + "01" + le(4) + "FF112233" + le(b.id) + text(b.name) + list(b.territories, le))
        + double(0) + le(0) + "00" + "00" + le(9) + le(map.id) + double(0) + "00" + ("0" + map.state).slice(-2)
        + list(Object.values(map.territories), (t) => le(t.id) + "01" + list(t.next, (n) => le(n) + "01" + le(t.id) + "00") + le(t.id) + double(t.x) + double(t.y) + text(t.name) + list(t.bonuses, le))
        + le(0) + "00" + le(1);
}

const COMMANDS = [
    { command: "setTerritoryName", id: 1, name: "Peru" },
    { command: "setTerritoryCenterPoint", id: 1, x: "10.5", y: "20" },
    { command: "setTerritoryName", id: 2, name: "Ontario" },
    { command: "setTerritoryCenterPoint", id: 2, x: "30", y: "40" },
    { command: "addTerritoryConnection", id1: 1, id2: 2, wrap: "Normal" },
    { command: "addBonus", name: "West Coast", armies: 3, color: "#aa3311" },
    { command: "addTerritoryToBonus", id: 1, bonusName: "West Coast" },
    { command: "addTerritoryToBonus", id: 2, bonusName: "West Coast" }
];
const file = (commands = COMMANDS, extra = {}) => JSON.stringify({ format: "wl-tools-map", version: 1, name: "Test", commands, ...extra });

// What War.app's API does with the commands, as its wiki describes it.
function apply(map, commands) {
    for (const c of commands) {
        const t = map.territories[c.id];
        if (c.command === "setTerritoryName") t.name = c.name;
        else if (c.command === "setTerritoryCenterPoint") Object.assign(t, { x: Number(c.x), y: Number(c.y) });
        else if (c.command === "addTerritoryConnection") { map.territories[c.id1].next.push(c.id2); map.territories[c.id2].next.push(c.id1); }
        else if (c.command === "addBonus") { const id = Object.keys(map.bonuses).length + 1; map.bonuses[id] = bonus(id, c.name, c.armies); }
        else Object.values(map.bonuses).find((b) => b.name === c.bonusName).territories.push(c.id);
    }
}

test("the designer's request gives the header and the account's email, and nothing without an account", () => {
    const { mapDesignerRequestParts } = setup();
    const expected = { head: HEAD, extras: EXTRAS, email: EMAIL };
    assert.deepEqual(plain(mapDesignerRequestParts(designerRequest())), expected);
    assert.deepEqual(plain(mapDesignerRequestParts(designerRequest().toLowerCase())), expected);
    assert.equal(mapDesignerRequestParts(designerRequest("00")), null);
    assert.equal(mapDesignerRequestParts(designerRequest("01" + "04" + text("no address"))), null);
    assert.equal(mapDesignerRequestParts(designerRequest().replace("39F1475A", "39F1475B")), null);
    assert.equal(mapDesignerRequestParts(null), null);
});

test("only the designer's metadata request is kept", () => {
    const sent = [];
    class XMLHttpRequest { open() { } send(body) { sent.push(body); } }
    const ctx = setup({ XMLHttpRequest });
    ctx.watchMapDesignerRequests();
    const request = (url, body) => { const xhr = new XMLHttpRequest(); xhr.open("POST", url); xhr.send(body); };
    request("https://war.app/Services?m=GetMapDetails&js=1", "AA");
    assert.equal(ctx.mapDesignerRequest, null);
    request("https://war.app/Services?m=GetMapDesignMetadata&js=1", "BB");
    request("https://war.app/Services?m=GetMapDesignMetadataOther&js=1", "CC");
    assert.equal(ctx.mapDesignerRequest, "BB");
    assert.deepEqual(sent, ["AA", "BB", "CC"]);
});

test("parseMapDetails reads the territories, connections and bonuses; null for a cut-off or longer reply", () => {
    const { parseMapDetails } = setup();
    const map = mapOf([territory(1, [2], { x: 10.5, y: 20, name: "Perú", bonuses: [5] }), territory(2, [1])], [bonus(5, "West Coast", -3, [1])]);
    const hex = mapReply(map);
    assert.deepEqual(plain(parseMapDetails(hex)), map);
    assert.equal(parseMapDetails(hex.slice(0, -2)), null);
    assert.equal(parseMapDetails(hex + "00"), null);
});

test("a details file is copied field by field, without anything else in it", () => {
    const { readMapDetailsFile } = setup();
    const extra = COMMANDS.map((c) => ({ ...c, email: "x", mapID: 1 }));
    assert.deepEqual(plain(readMapDetailsFile(file(extra, { APIToken: "x" }))), { name: "Test", commands: COMMANDS });
});

test("a file that isn't Map maker's, or with any invalid entry, is refused whole", () => {
    const { readMapDetailsFile } = setup();
    for (const bad of ["", "[]", "null", "{}", "<svg/>", file(COMMANDS, { format: "other" }), file({})]) {
        assert.throws(() => readMapDetailsFile(bad), /isn't a details file/, bad);
    }
    assert.throws(() => readMapDetailsFile(file(COMMANDS, { version: 2 })), /newer Map maker/);
    assert.throws(() => readMapDetailsFile(file([])), /empty/);
    const entries = [
        null, "x", {}, { command: "deleteMap", id: 1 }, { command: "addDistributionMode", name: "x" },
        { command: "setTerritoryName", id: "1", name: "x" }, { command: "setTerritoryName", id: 0, name: "x" }, { command: "setTerritoryName", id: 1.5, name: "x" },
        { command: "setTerritoryName", id: 1, name: " " }, { command: "setTerritoryName", id: 1, name: { a: 1 } },
        { command: "setTerritoryCenterPoint", id: 1, x: 5, y: "5" }, { command: "setTerritoryCenterPoint", id: 1, x: "-5", y: "5" }, { command: "setTerritoryCenterPoint", id: 1, x: "NaN", y: "5" },
        { command: "addTerritoryConnection", id1: 1, id2: 1, wrap: "Normal" }, { command: "addTerritoryConnection", id1: 1, id2: 2, wrap: "Sideways" },
        { command: "addBonus", name: "B", armies: 1001, color: "#aabbcc" }, { command: "addBonus", name: "B", armies: "3", color: "#aabbcc" }, { command: "addBonus", name: "B", armies: 3, color: "red" },
        { command: "addTerritoryToBonus", id: 1, bonusName: "Not in the file" }
    ];
    for (const entry of entries) {
        assert.throws(() => readMapDetailsFile(file([...COMMANDS, entry])), /Entry 9 .* isn't valid/, JSON.stringify(entry));
    }
    assert.throws(() => readMapDetailsFile(file([{ command: "setTerritoryName", id: 1, name: "x".repeat(51) }])), /longer than War.app's 50/);
    assert.throws(() => readMapDetailsFile(file([...COMMANDS, COMMANDS[5]])), /Two bonuses are called "West Coast"/);
});

test("an empty map gets everything, and nothing is left once it's applied", () => {
    const { mapDetailsPlan, mapDetailsPlanLines } = setup();
    const map = mapOf([territory(1), territory(2)]);
    const plan = plain(mapDetailsPlan(COMMANDS, map));
    assert.deepEqual(plan.commands, COMMANDS);
    assert.deepEqual(plan.notes, []);
    assert.deepEqual(plain(mapDetailsPlanLines(plan)), ["Name 2 territories", "Place 2 center points", "Add 1 connection", "Add 1 bonus", "Put territories in bonuses (2)"]);
    apply(map, plan.commands);
    const again = plain(mapDetailsPlan(COMMANDS, map));
    assert.deepEqual([again.commands, again.notes], [[], []]);
});

test("a bonus made by hand isn't added twice: it gets its missing territories, and a note when its armies differ", () => {
    const { mapDetailsPlan } = setup();
    const plan = plain(mapDetailsPlan(COMMANDS, mapOf([territory(1), territory(2)], [bonus(1, "West Coast", 1, [1])])));
    assert.equal(plan.bonuses, 0);
    assert.deepEqual(plan.commands.filter((c) => /Bonus/.test(c.command)), [COMMANDS[7]]);
    assert.deepEqual(plan.notes, ["Set the armies of these bonuses yourself, in the designer: \"West Coast\" (1 on the map, 3 in the file)."]);
});

test("connections are compared both ways, and repeats in the file are sent once", () => {
    const { mapDetailsPlan } = setup();
    const link = (id1, id2) => ({ command: "addTerritoryConnection", id1, id2, wrap: "Normal" });
    const map = mapOf([territory(1, [2]), territory(2, [1]), territory(3)]);
    assert.deepEqual(plain(mapDetailsPlan([link(2, 1), link(2, 3), link(3, 2)], map)).commands, [link(2, 3)]);
});

test("what the API can't undo becomes a note, and names already given are counted", () => {
    const { mapDetailsPlan } = setup();
    const map = mapOf([territory(1, [3], { name: "Lima" }), territory(2), territory(3, [1])], [bonus(1, "West Coast", 3), bonus(2, "West Coast", 3), bonus(3, "Old", 2)]);
    const plan = plain(mapDetailsPlan(COMMANDS, map));
    assert.equal(plan.renamed, 1);
    assert.equal(plan.members, 0);
    assert.deepEqual(plan.notes, [
        "The map has 2 bonuses called \"West Coast\", so its territories are left alone. Delete the extra ones in the designer.",
        "The map has 1 connection the file doesn't. They stay; remove them in the designer if they're wrong.",
        "These bonuses aren't in the file and stay: Old.",
        "The file says nothing about 1 territory of this map."
    ]);
});

test("another map's file, and a map that isn't in Development, are refused", () => {
    const { mapDetailsPlan } = setup();
    assert.throws(() => mapDetailsPlan(COMMANDS, mapOf([territory(1)])), /territories this map doesn't \(2\)/);
    assert.throws(() => mapDetailsPlan(COMMANDS, mapOf([territory(1), territory(2)], [], 3)), /Development mode/);
});

test("details go to war.app in batches, in order, and stop at the first refusal without showing the token", async () => {
    const calls = [];
    let refuseAt = 0;
    const fetch = async (url, options) => {
        calls.push([url, options]);
        if (url === "/API/GetAPIToken") return { ok: true, json: async () => ({ APIToken: TOKEN }) };
        const refuse = calls.length - 1 === refuseAt;
        return { ok: true, text: async () => JSON.stringify(refuse ? { termsOfUse: "x", error: `Permission denied for ${TOKEN}` } : { success: true }) };
    };
    const ctx = setup({ fetch });
    const commands = Array.from({ length: 1100 }, (_, i) => ({ command: "setTerritoryName", id: i + 1, name: "T" + i }));
    await ctx.sendMapDetails(MAP_ID, EMAIL, commands, () => { });
    const bodies = calls.slice(1).map(([url, options]) => (assert.equal(url, "/API/SetMapDetails"), JSON.parse(options.body)));
    assert.deepEqual(bodies.map((b) => b.commands.length), [500, 500, 100]);
    assert.deepEqual(bodies.flatMap((b) => b.commands), commands);
    assert.deepEqual([bodies[0].email, bodies[0].APIToken, bodies[0].mapID], [EMAIL, TOKEN, MAP_ID]);
    calls.length = 0;
    refuseAt = 2;
    await assert.rejects(ctx.sendMapDetails(MAP_ID, EMAIL, commands, () => { }), (e) => e.message === "War.app refused: Permission denied for …");
    assert.equal(calls.length, 3);
});

test("without a token nothing is sent", async () => {
    const calls = [];
    const ctx = setup({ fetch: async (url) => (calls.push(url), { ok: true, json: async () => ({ error: "No auth found" }) }) });
    await assert.rejects(ctx.sendMapDetails(MAP_ID, EMAIL, COMMANDS, () => assert.fail("sent")), /nothing was sent/);
    assert.deepEqual(calls, ["/API/GetAPIToken"]);
});

function designer(map, { refuse = false } = {}) {
    const { dom, $ } = createDom(`<div id="scene"><a class="ujsBtnInner" href="/DownloadWarzoneMap.svg?ID=${MAP_ID}" download="Test.svg"></a></div>`);
    dom.window.HTMLElement.prototype.getBoundingClientRect = () => ({ left: 10, top: 440, right: 214, bottom: 466, width: 204, height: 26 });
    dom.window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    const calls = [];
    const visited = [];
    const fetch = async (url, options) => {
        calls.push(url);
        if (url === "/API/GetAPIToken") return { ok: true, json: async () => ({ APIToken: TOKEN }) };
        if (url === "/API/SetMapDetails") {
            if (refuse) return { ok: true, text: async () => JSON.stringify({ error: "Auth failed" }) };
            apply(map, JSON.parse(options.body).commands);
            return { ok: true, text: async () => "{}" };
        }
        assert.equal(options.body, HEAD + le(76) + EXTRAS + le(MAP_ID));
        return { ok: true, text: async () => mapReply(map) };
    };
    const ctx = setup({ ...domGlobals(dom, $), fetch, location: { assign: (url) => visited.push(url) } });
    ctx.mapDesignerRequest = designerRequest();
    const settle = async () => { for (let i = 0; i < 40; i++) await flush(); };
    const choose = async (content) => {
        Object.defineProperty($("#tuydMapDetails input")[0], "files", { configurable: true, value: [{ size: content.length, text: async () => content }] });
        $("#tuydMapDetails input").trigger("change");
        await settle();
    };
    return { $, ctx, calls, visited, settle, choose, dialog: () => $("#tuydMapDetails") };
}

test("the button shows beside the designer's Download SVG and goes with it", () => {
    const { $, ctx } = designer(mapOf([]));
    ctx.placeMapDetailsButton();
    ctx.placeMapDetailsButton();
    assert.equal($("#tuydMapDetailsBtn").length, 1);
    assert.equal($("#tuydMapDetailsBtn")[0].style.left, "234px");
    $("#scene").css("display", "none");
    ctx.placeMapDetailsButton();
    assert.equal($("#tuydMapDetailsBtn").length, 0);
});

test("nothing is sent before Fill in is pressed; then the map is checked and opened again", async () => {
    const map = mapOf([territory(1), territory(2)], [bonus(1, "West Coast", 3)]);
    const { $, ctx, calls, visited, settle, choose, dialog } = designer(map);
    ctx.placeMapDetailsButton();
    $("#tuydMapDetailsBtn").trigger("click");
    await choose(file());
    assert.match(dialog().text(), /This will change map 123456.*Name 2 territories/s);
    assert.deepEqual(calls, ["/Services?m=GetMapDetails&js=1"]);
    $(".tuydSend").trigger("click");
    await settle();
    assert.deepEqual(calls.slice(1), ["/API/GetAPIToken", "/API/SetMapDetails", "/Services?m=GetMapDetails&js=1"]);
    assert.match(dialog().text(), /Done: the map on War.app now has everything/);
    assert.deepEqual(Object.values(map.bonuses).map((b) => [b.name, b.territories]), [["West Coast", [1, 2]]]);
    assert.ok(!dialog().html().includes(TOKEN) && !dialog().html().includes(EMAIL));
    $(".tuydClose").trigger("click");
    assert.deepEqual(visited, ["/MultiPlayer?DesignSpecificMapID=123456"]);
});

test("a refusal is shown, and a bad file can't be sent", async () => {
    const { $, ctx, calls, settle, choose, dialog } = designer(mapOf([territory(1), territory(2)]), { refuse: true });
    ctx.openMapDetailsDialog(MAP_ID);
    await choose("{}");
    assert.match(dialog().find(".tuydFailed").text(), /isn't a details file/);
    assert.equal($(".tuydSend").prop("disabled"), true);
    await choose(file());
    $(".tuydSend").trigger("click");
    await settle();
    assert.match(dialog().find(".tuydFailed").text(), /War.app refused: Auth failed/);
    assert.equal(calls.filter((url) => url === "/API/SetMapDetails").length, 1);
});

test("cancelling before anything was sent just closes the dialog", () => {
    const { $, ctx, visited, dialog } = designer(mapOf([]));
    ctx.openMapDetailsDialog(MAP_ID);
    $(".tuydClose").trigger("click");
    assert.equal(dialog().length, 0);
    assert.deepEqual(visited, []);
});

test("names from the file and the map are shown as text", async () => {
    const payload = `"><img src=x onerror="alert(1)">`;
    const { ctx, choose, dialog } = designer(mapOf([territory(1), territory(2)], [bonus(1, payload, 3)]));
    ctx.openMapDetailsDialog(MAP_ID);
    await choose(file());
    assert.ok(dialog().text().includes(payload));
    assert.equal(dialog().find("img, [onerror]").length, 0);
    await choose(file([{ command: "setTerritoryName", id: 1, name: payload + "x".repeat(50) }]));
    assert.equal(dialog().find("img, [onerror]").length, 0);
});

test("the request watcher's switch is the feature's own name", () => {
    const name = source.match(/^var MAP_DETAILS_FEATURE = "([^"]+)";$/m)[1];
    assert.ok(source.includes(`{ name: "${name}", section: "Maps & levels"`));
});
