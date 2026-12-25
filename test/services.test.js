const { test } = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./harness");

const le = (n) => { const b = Buffer.alloc(4); b.writeInt32LE(n); return b.toString("hex").toUpperCase(); };
const request = (op) => "F200" + "39F1475A" + le(4) + le(op) + "00";
const services = (globals = {}) => load(["noteServiceOp", "serviceOp", "serviceName"], { seenServiceOps: {}, ...globals });

test("serviceOp gives the message numbers in war.app's code", () => {
    const ctx = services();
    assert.equal(ctx.serviceOp("GetClanWar"), 319);
    assert.equal(ctx.serviceOp("GetMyTournaments"), 91);
    assert.equal(ctx.serviceName(322), "GetClanWarGames");
    assert.equal(ctx.serviceOp("NoSuchCall"), null);
});

test("the numbers war.app's own requests carry come first, and are enough before the lookup is done", () => {
    const ctx = services({ warappFound: null });
    assert.equal(ctx.serviceOp("GetClanWar"), null);
    ctx.noteServiceOp("GetClanWar", request(330).toLowerCase());
    assert.equal(ctx.serviceOp("GetClanWar"), 330);
    assert.equal(ctx.serviceName(330), "GetClanWar");
    assert.equal(ctx.serviceName(322), null);
    ctx.noteServiceOp("GetClanWar", "not hex");
    ctx.noteServiceOp("GetClanWar", request(319).replace("39F1475A", "39F1475B"));
    assert.equal(ctx.serviceOp("GetClanWar"), 330);
});
