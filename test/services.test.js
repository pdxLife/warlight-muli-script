const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { source, load } = require("./harness");

const le = (n) => { const b = Buffer.alloc(4); b.writeInt32LE(n); return b.toString("hex").toUpperCase(); };
const request = (op) => "F200" + "39F1475A" + le(4) + le(op) + "00";

function services() {
    const ctx = load(["noteServiceOp", "serviceOp", "serviceName"]);
    vm.runInContext(source.match(/^var WARAPP_SERVICE_OPS = \{[\s\S]*?^\};/m)[0] + "\nvar seenServiceOps = {};", ctx);
    return ctx;
}

test("serviceOp gives war.app's current message numbers, and the ones war.app's own requests carry", () => {
    const ctx = services();
    assert.equal(ctx.serviceOp("GetClanWar"), 319);
    assert.equal(ctx.serviceOp("GetMyTournaments"), 91);
    assert.equal(ctx.serviceName(322), "GetClanWarGames");
    assert.equal(ctx.serviceOp("NoSuchCall"), null);
    ctx.noteServiceOp("GetClanWar", request(319).toLowerCase());
    assert.equal(ctx.serviceOp("GetClanWarMap"), 320);
    ctx.noteServiceOp("GetClanWars", request(326));
    assert.equal(ctx.serviceOp("GetClanWarGames"), 322, "a call the table doesn't list says nothing about the table");
    ctx.noteServiceOp("GetClanWar", "not hex");
    ctx.noteServiceOp("GetClanWar", request(319).replace("39F1475A", "39F1475B"));
    assert.equal(ctx.serviceOp("GetClanWar"), 319);
});

test("after war.app renumbers its messages, serviceOp only gives the numbers it has seen war.app use", () => {
    const ctx = services();
    ctx.noteServiceOp("GetClanWar", request(330));
    assert.equal(ctx.serviceOp("GetClanWar"), 330);
    assert.equal(ctx.serviceName(330), "GetClanWar");
    assert.equal(ctx.serviceOp("GetClanWarGames"), null);
    assert.equal(ctx.serviceName(322), null);
    ctx.noteServiceOp("GetClanWarGames", request(327));
    assert.equal(ctx.serviceOp("GetClanWarGames"), 327);
});
