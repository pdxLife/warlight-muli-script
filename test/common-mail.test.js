const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createDom, load, domGlobals } = require("./harness");

// Mirrors the links under a player's photo on war.app's profile page; on your own profile there is no Send Mail.
function profile(sendMail = true) {
    return `<div class="fill text-center bg-black p-3"><a class="text-muted" href="Report?p=705116466">Report</a>
        <table border="0" style="margin: 0 auto"><tbody>
        <tr><td><a href="#" id="InviteListLink"></a></td><td>${sendMail ? '<a href="/Discussion/SendMail?PlayerID=51164" id="SendMailBtn">Send Mail</a>' : ""}</td></tr>
        <tr><td><a href="#" id="BlockListLink"></a></td><td><a href="/Discussion/Notes?p=51164">Private Notes</a></td></tr>
        </tbody></table><div id="FeedbackMsg"></div></div>`;
}

function setup(html) {
    const { dom, $ } = createDom(html, "https://war.app/Profile?p=705116466");
    const ctx = load(["setupCommonMailLink"], domGlobals(dom, $));
    return { ctx, $ };
}

test("adds a Common Mail link under Private Notes that opens war.app's mail search for that player", () => {
    const { ctx, $ } = setup(profile());
    ctx.setupCommonMailLink();
    ctx.setupCommonMailLink();
    const link = $("#tuydCommonMail");
    assert.equal(link.length, 1);
    assert.equal(link.text(), "Common Mail");
    assert.equal(link.attr("href"), "/Discussion/SearchPrivateDiscussions?PlayerID=51164");
    assert.equal(link.closest("tr").prev().find("a[href^='/Discussion/Notes']").length, 1);
});

test("adds nothing on your own profile", () => {
    const { ctx, $ } = setup(profile(false));
    ctx.setupCommonMailLink();
    assert.equal($("#tuydCommonMail").length, 0);
});
