const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createDom, load, domGlobals } = require("./harness");

// Mirrors war.app's All Forum Posts table (/Forum/Forum); thread ids and titles are invented.
const threadRow = (category, id, title) => `<tr><td>${category}</td><td></td><td><a href="/Forum/${id}-${title}">${title}</a></td><td>3</td><td>2026-11-19</td></tr>`;

function forumOverview(rows) {
    const { dom, $ } = createDom(`<table class="table"><thead><tr><th>Forum</th><th></th><th>Thread</th><th>Posts</th><th>Last Post</th></tr></thead><tbody>${rows.join("")}</tbody></table>`, "https://war.app/Forum/Forum");
    const ctx = load(["hideFeatureRequestThreads"], domGlobals(dom, $));
    const shown = () => Array.from($(".table tbody tr:visible a").map(function () { return $(this).text(); }).get());
    return { $, ctx, shown };
}

test("hides only Feature Requests threads on All Forum Posts", () => {
    const { ctx, shown } = forumOverview([
        threadRow("Classic", 1, "ban"),
        threadRow("Feature Requests", 2, "rename"),
        threadRow("Idle", 3, "cache"),
        threadRow(" Feature Requests ", 4, "cup")
    ]);
    ctx.hideFeatureRequestThreads();
    assert.deepEqual(shown(), ["ban", "cache"]);
});

test("leaves a thread whose title mentions Feature Requests", () => {
    const { ctx, shown } = forumOverview([threadRow("Help", 5, "Feature Requests")]);
    ctx.hideFeatureRequestThreads();
    assert.deepEqual(shown(), ["Feature Requests"]);
});

test("the Idle setting hides war.app's Idle threads and saves them as hidden", () => {
    const { dom, $ } = createDom(`<table class="table"><tbody>${[threadRow("Classic", 1, "ban"), threadRow("Idle", 443235, "cache"), threadRow("Feature Requests", 2, "rename")].join("")}</tbody></table>`, "https://war.app/Forum/Forum");
    const saved = [];
    const Database = { Table: { BlacklistedForumThreads: "BlacklistedForumThreads" }, add: (table, row, cb) => { saved.push(row.threadId); cb(); } };
    load(["hideWarzoneIdleThreads"], { ...domGlobals(dom, $), Database }).hideWarzoneIdleThreads();
    assert.deepEqual(Array.from($(".table tbody tr:visible a").map(function () { return $(this).text(); }).get()), ["ban", "rename"]);
    assert.deepEqual(saved, ["443235"]);
});
