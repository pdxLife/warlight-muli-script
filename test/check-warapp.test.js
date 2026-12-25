const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { ANSWERS, GROUP_FEATURES, checkSource, readLayouts } = require("../tools/check-warapp");
const { warappSource } = require("./harness");
const known = require("../tools/warapp-layouts.json");

// A small stand-in for ujs.js: `n` gives each build its own minified names, `extra` adds a field to GameInfoPlayer.
function client(n, extra = "") {
    const reader = ["a", "b", "c", "int", "short", "d", "e", "text", "bool", "double", "f", "byte", "g"].map((name) => `${name}${n}:function(){return this.x${n}.r()}`).join(",");
    const Q = "Q" + n;
    const type = (name, i, body) => `W["${name}"]=T${i}${n};T${i}${n}.ba="${name}";T${i}${n}.La${n}=function(a,b,d){null==d&&(d=24${n.length});return T${i}${n}.h${n}(a,d)};T${i}${n}.h${n}=function(a,b){var d=new T${i}${n};${body}return d};`;
    const player = `a.bool${n}()?${Q}.list${n}(a,function(){return a.bool${n}()?T9${n}.La${n}(a,d,b):null}):null`;
    return `W["system.io.BinaryReader"]=B${n};B${n}.prototype={${reader}};` +
        `W["warlight.shared.Serializer"]=${Q};${Q}.int${n}=function(a){return a.int${n}()};${Q}.list${n}=function(a,b){a=a.int${n}();if(-1==a)return null;for(var d=[],e=0;e<a;)d.push(b()),++e;return d};` +
        type("warlight.shared.GameInfoPlayer", 9, `d.id=${Q}.int${n}(a);${extra.replace("INT", `${Q}.int${n}(a)`)}d.n=a.bool${n}()?a.text${n}():null;`) +
        ANSWERS.map((answer, i) => type(answer.type, i, answer.until ? `d.z=a.byte${n}();` : `d.q=${Q}.int${n}(a);var e=${player};d.p=e;`)).join("") +
        `W["the.End"]=Z${n};`;
}

test("an answer's layout is read through war.app's helpers and the types inside it", () => {
    assert.equal(readLayouts(client("k"))["warlight.shared.GameInfo"], "int bool ?(int each(bool ?(<GameInfoPlayer> int bool ?(text) </GameInfoPlayer>)))");
});

test("renamed code has the same layouts, and an added field names the feature and the type it's in", () => {
    const names = warappSource("2026-12-25");
    const layouts = readLayouts(client("k"));
    assert.deepEqual(readLayouts(client("zz")), layouts);
    assert.deepEqual(checkSource(names + client("zz"), layouts), []);
    const problems = checkSource(names + client("zz", "d.w=INT;"), layouts);
    assert.equal(problems.length, ANSWERS.length - 1);
    assert.match(problems[0], /^Past Games filters.*GameInfo changed, in GameInfoPlayer, was ".*", now ".*int int bool/);
});

test("a name, a message number or an answer that's gone is reported with its feature", () => {
    const layouts = readLayouts(client("k"));
    const source = warappSource("2026-12-25").replace("Mod failed to set orders", "x").replace('return"GetMyTournaments"', 'return"x"') + client("k").replace('"warlight.shared.MapDetails"]', '"x"]');
    const problems = checkSource(source, layouts).join("\n");
    assert.match(problems, /Copy a teammate's picks: not found in war\.app's code: loadOrders, ordersChanged/);
    assert.match(problems, /Past Tournaments search: the number of GetMyTournaments/);
    assert.match(problems, /MapDetails wasn't found/);
});

test("the stored layouts cover every answer, and every name group has a feature", () => {
    assert.deepEqual(Object.keys(known), ["BinaryReader"].concat(ANSWERS.map((answer) => answer.type)));
    assert.ok(Object.values(known).every((text) => text && !/unknown|again/.test(text)));
    const groups = fs.readFileSync(path.join(__dirname, "../src/core/warapp-names.js"), "utf8").match(/WARAPP_NAME_GROUPS = \{([\s\S]*?)\n\};/)[1];
    assert.deepEqual([...groups.matchAll(/^    (\w+):/gm)].map((match) => match[1]), Object.keys(GROUP_FEATURES));
});
