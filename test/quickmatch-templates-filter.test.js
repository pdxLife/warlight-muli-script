const { test } = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./harness");

const plain = (value) => JSON.parse(JSON.stringify(value));

test("every word of a search has to be in the name, in any order", () => {
    const ctx = load(["quickmatchNameHasWords"]);
    assert.equal(ctx.quickmatchNameHasWords("Four Castles FFA Commerce", "ffa  CASTLES"), true);
    assert.equal(ctx.quickmatchNameHasWords("Four Castles FFA Commerce", "ffa europe"), false);
    assert.equal(ctx.quickmatchNameHasWords("Small Earth 1v1", "  "), true);
});

test("war.app's average game length reads as minutes", () => {
    const ctx = load(["quickmatchTemplateMinutes"]);
    assert.equal(ctx.quickmatchTemplateMinutes("Average game length: 12 minutes"), 12);
    assert.equal(ctx.quickmatchTemplateMinutes("Average game length: 1 minute"), 1);
    assert.equal(ctx.quickmatchTemplateMinutes("Average game length: 1 hour 5 minutes"), 65);
    assert.equal(ctx.quickmatchTemplateMinutes("Average game length: 2 hours"), 120);
    assert.equal(ctx.quickmatchTemplateMinutes("Average game length: 3 days 4 hours"), 3 * 1440 + 240);
    assert.equal(ctx.quickmatchTemplateMinutes("Average game length: 0 minutes"), 0);
    assert.equal(ctx.quickmatchTemplateMinutes(""), null);
});

test("a Templates row reads as name, rating, length, record and kind", () => {
    const ctx = load(["quickmatchTemplateFromRow", "quickmatchTemplateMinutes"]);
    assert.deepEqual(plain(ctx.quickmatchTemplateFromRow({
        name: " Medium Earth  Traditional ", rating: "Your rating: 1,657.41", length: "Average game length: 12 minutes",
        record: "· 99 W – 13 L (88.4%)", checked: true, teams: false, order: 0
    })), { name: "Medium Earth Traditional", rating: 1657.41, minutes: 12, wins: 99, losses: 13, games: 112, checked: true, kind: "1v1", order: 0 });
    const kabix = ctx.quickmatchTemplateFromRow({ name: "Kabix | 2v2| 0 income", rating: "Your rating: 0", length: "", record: "", checked: false, teams: true, order: 6 });
    assert.deepEqual(plain(kabix), { name: "Kabix | 2v2| 0 income", rating: 0, minutes: null, wins: 0, losses: 0, games: 0, checked: false, kind: "teams", order: 6 });
    assert.equal(ctx.quickmatchTemplateFromRow({ name: "Four Castles FFA Commerce", rating: "", checked: false, teams: false, order: 1 }).kind, "ffa");
    assert.equal(ctx.quickmatchTemplateFromRow({ name: "Staffa Island", rating: "", checked: false, teams: false, order: 1 }).kind, "1v1");
    assert.equal(ctx.quickmatchTemplateFromRow({ name: " ", rating: "", checked: false, teams: false, order: 1 }), null);
});

const templates = [
    { name: "Medium Earth Traditional", rating: 657.41, minutes: 12, wins: 99, losses: 13, games: 112, checked: true, kind: "1v1", order: 0 },
    { name: "Kabix 2v2", rating: 0, minutes: 24, wins: 0, losses: 0, games: 0, checked: true, kind: "teams", order: 1 },
    { name: "Small Earth 1v1 Auto Dist", rating: 175.33, minutes: 6, wins: 3, losses: 0, games: 3, checked: false, kind: "1v1", order: 2 },
    { name: "Fight of Europa", rating: 10, minutes: 24, wins: 0, losses: 0, games: 0, checked: false, kind: "teams", order: 3 },
    { name: "duel lotto 1.0", rating: 0, minutes: 0, wins: 0, losses: 0, games: 0, checked: false, kind: "1v1", order: 4 },
    { name: "Four Castles FFA Commerce", rating: 0, minutes: 30, wins: 0, losses: 1, games: 1, checked: false, kind: "ffa", order: 5 },
    { name: "1v1 LD Siege", rating: 0, minutes: null, wins: 0, losses: 0, games: 0, checked: false, kind: "1v1", order: 6 }
];

const shown = (ctx, prefs) => Array.from(ctx.quickmatchTemplatesView(templates, prefs).map((t) => t.name));

test("the filters narrow the templates, in war.app's order by default", () => {
    const ctx = load(["quickmatchTemplatesView", "quickmatchNameHasWords"]);
    assert.deepEqual(shown(ctx, {}), templates.map((t) => t.name));
    assert.deepEqual(shown(ctx, { query: "earth" }), ["Medium Earth Traditional", "Small Earth 1v1 Auto Dist"]);
    assert.deepEqual(shown(ctx, { checked: "checked" }), ["Medium Earth Traditional", "Kabix 2v2"]);
    assert.deepEqual(shown(ctx, { checked: "unchecked", kind: "teams" }), ["Fight of Europa"]);
    assert.deepEqual(shown(ctx, { played: "played" }), ["Medium Earth Traditional", "Small Earth 1v1 Auto Dist", "Fight of Europa", "Four Castles FFA Commerce"]);
    assert.deepEqual(shown(ctx, { played: "unplayed" }), ["Kabix 2v2", "duel lotto 1.0", "1v1 LD Siege"]);
    assert.deepEqual(shown(ctx, { kind: "1v1", query: "1v1" }), ["Small Earth 1v1 Auto Dist", "1v1 LD Siege"]);
    assert.deepEqual(shown(ctx, { kind: "ffa" }), ["Four Castles FFA Commerce"]);
});

test("the sorts put unknown values last and keep war.app's order among equals", () => {
    const ctx = load(["quickmatchTemplatesView", "quickmatchNameHasWords"]);
    assert.deepEqual(shown(ctx, { sort: "name" }), ["1v1 LD Siege", "duel lotto 1.0", "Fight of Europa", "Four Castles FFA Commerce", "Kabix 2v2", "Medium Earth Traditional", "Small Earth 1v1 Auto Dist"]);
    assert.deepEqual(shown(ctx, { sort: "rating" }).slice(0, 3), ["Medium Earth Traditional", "Small Earth 1v1 Auto Dist", "Fight of Europa"]);
    assert.deepEqual(shown(ctx, { sort: "record" }), ["Small Earth 1v1 Auto Dist", "Medium Earth Traditional", "Four Castles FFA Commerce", "Kabix 2v2", "Fight of Europa", "duel lotto 1.0", "1v1 LD Siege"]);
    assert.deepEqual(shown(ctx, { sort: "games" }).slice(0, 4), ["Medium Earth Traditional", "Small Earth 1v1 Auto Dist", "Four Castles FFA Commerce", "Kabix 2v2"]);
    assert.deepEqual(shown(ctx, { sort: "length" }), ["duel lotto 1.0", "Small Earth 1v1 Auto Dist", "Medium Earth Traditional", "Kabix 2v2", "Fight of Europa", "Four Castles FFA Commerce", "1v1 LD Siege"]);
});

test("the shown rows stack from the top of the list with war.app's gap, under the room kept for the toolbar", () => {
    const ctx = load(["quickmatchTemplatesStack"]);
    const rows = [{ bottom: 332, height: 160 }, { bottom: 166, height: 160 }, { bottom: 0, height: 160 }];
    assert.deepEqual(plain(ctx.quickmatchTemplatesStack(rows, [2, 0], 0)), { top: 492, low: 166, places: [{ index: 2, bottom: 332 }, { index: 0, bottom: 166 }] });
    assert.deepEqual(plain(ctx.quickmatchTemplatesStack(rows, [2, 0], 30)), { top: 492, low: 136, places: [{ index: 2, bottom: 302 }, { index: 0, bottom: 136 }] });
    const uneven = [{ bottom: 311, height: 145 }, { bottom: 145, height: 160 }, { bottom: 0, height: 139 }];
    assert.deepEqual(plain(ctx.quickmatchTemplatesStack(uneven, [1, 2, 0], 0)).places, [{ index: 1, bottom: 296 }, { index: 2, bottom: 151 }, { index: 0, bottom: 0 }]);
    assert.deepEqual(plain(ctx.quickmatchTemplatesStack(rows, [], 30)), { top: 492, low: 462, places: [] });
});

test("a style the script moves keeps war.app's own value to start from, and takes war.app's new one after a re-layout", () => {
    const ctx = load(["shiftUjsStyle", "ujsOwnStyle"]);
    const element = { style: { bottom: "100px" }, attrs: {}, getAttribute(name) { return name in this.attrs ? this.attrs[name] : null; }, setAttribute(name, value) { this.attrs[name] = String(value); } };
    ctx.shiftUjsStyle(element, "bottom", 30.004);
    assert.equal(element.style.bottom, "130px");
    ctx.shiftUjsStyle(element, "bottom", -20);
    assert.equal(element.style.bottom, "80px");
    element.style.bottom = "250px";
    ctx.shiftUjsStyle(element, "bottom", -20);
    assert.equal(element.style.bottom, "230px");
    ctx.shiftUjsStyle(element, "bottom", 0);
    assert.equal(element.style.bottom, "250px");
});

test("a row the script has hidden still reads in full, but a label war.app hides reads as empty", () => {
    const { createDom, domGlobals } = require("./harness");
    const row = (n, length, extra) => `<div class="ujsGameObject ujsImg" id="ujs_TemplatesSceneTemplate${n}" style="display: none; left: 0px; bottom: 0px;">
        <div class="ujsInner ujsImgInner" id="ujs_TemplatesSceneTemplate${n}_img" style="width: 560px; height: 86px;"></div>
        <div id="ujs_MainToggle${n}"><input class="ujsToggle ujsInner" id="ujs_MainToggle${n}_toggle" type="checkbox"></div>
        <div id="ujs_MainToggleRT${n}" style="display: none;"><input class="ujsToggle ujsInner" id="ujs_MainToggleRT${n}_toggle" type="checkbox" checked></div>
        <div class="ujsText" id="ujs_TemplateNameLabel${n}"><div class="ujsTextInner" id="ujs_TemplateNameLabel${n}_tmp">Final Earth 2v2</div></div>
        <div id="ujs_SettingsIconsContainer${n}"><div class="ujsImg" id="ujs_Icon_Teams${n}"><div id="ujs_Icon_Teams${n}_img"></div></div></div>
        <div class="ujsText" id="ujs_YourRatingLabel${n}"><div class="ujsTextInner" id="ujs_YourRatingLabel${n}_tmp">Your rating: 1,234.5</div><span class="tuydQmTemplateRecord">· 4 W – 1 L (80.0%)</span></div>
        <div class="ujsText" id="ujs_TemplateLengthLabel${n}" ${length}><div class="ujsTextInner" id="ujs_TemplateLengthLabel${n}_tmp">Average game length: 21 minutes</div></div>
        ${extra || ""}</div>`;
    const { dom, $ } = createDom(`<div id="ujs_TemplatesContainer">${row("", "")}${row("_2", 'style="display: none;"')}</div>`);
    const ctx = load(["quickmatchTemplateRowFields"], domGlobals(dom, $));
    assert.deepEqual(plain(ctx.quickmatchTemplateRowFields(dom.window.document.getElementById("ujs_TemplatesSceneTemplate"))), {
        name: "Final Earth 2v2", rating: "Your rating: 1,234.5", length: "Average game length: 21 minutes", record: "· 4 W – 1 L (80.0%)", checked: true, teams: true
    });
    assert.equal(ctx.quickmatchTemplateRowFields(dom.window.document.getElementById("ujs_TemplatesSceneTemplate_2")).length, "");
});
