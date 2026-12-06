const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createDom, load, domGlobals } = require("./harness");

// The Open Games header as war.app draws it: View All | Have a code? | Filter.
const header = (filter = true) => `<table id="OpenGamesTable"><thead><tr><td><div><h2>Open Games</h2>
    <a href="/MultiPlayer/OpenGames" id="ViewAllOpenGamesLink">View All</a> | 
    <a href="/MultiPlayer?GameInviteCode=1">Have a code?</a>${filter ? ` | <a href="#" id="OpenGamesFilterLink">Filter▶</a><span id="OpenGamesFilterCount"></span>` : ""}
    <br>11 games are being hidden due to prerequisites. <a href="/MultiPlayer/FilteredOpenGames">View Them</a></div></td></tr></thead></table>`;

function setup(html) {
    const { dom, $ } = createDom(html);
    const ctx = load(["hideInviteCodeLink"], domGlobals(dom, $));
    return { ctx, $ };
}

const line = ($) => $("#OpenGamesTable thead div").text().replace(/\s+/g, " ").trim();

test("Have a code? goes from Open Games with one of the bars beside it", () => {
    const { ctx, $ } = setup(header());
    ctx.hideInviteCodeLink();
    assert.equal(line($), "Open Games View All | Filter▶ 11 games are being hidden due to prerequisites. View Them");
    ctx.hideInviteCodeLink();
    assert.equal(line($), "Open Games View All | Filter▶ 11 games are being hidden due to prerequisites. View Them");
});

test("when it's last on the line, the bar before it goes", () => {
    const { ctx, $ } = setup(header(false));
    ctx.hideInviteCodeLink();
    assert.equal(line($), "Open Games View All 11 games are being hidden due to prerequisites. View Them");
});
