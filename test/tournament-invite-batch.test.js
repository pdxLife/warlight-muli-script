const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createDom, load, domGlobals } = require("./harness");

const plain = (value) => JSON.parse(JSON.stringify(value));

// A row of war.app's Tournament Invite Players screen, as war.app 6.09 draws it.
function rowHtml(n, id, level, name, state) {
    const s = n ? `_${n}` : "";
    const hidden = state === "open" ? "" : "display: none; ";
    const status = state === "invited" ? "(already invited)" : state === "closed" ? "(cannot join tournaments)" : "(Already Invited)";
    const label = state === "open" ? "display: none; " : "";
    return `<div class="ujsGameObject" id="ujs_TournamentInvitePlayer${s}" style="left: 3px; bottom: ${1000 - 34 * n}px;">
        <div class="ujsGameObject" id="ujs_PlayerContainer${s}"><div id="ujs_Button_${900 + n}"><a class="btn ujsInner ujsBtnInner" href="/Profile?p=${id}&amp;u=x" id="ujs_Button_${900 + n}_btn"></a></div>
            <div class="ujsGameObject ujsText" id="ujs_Text_${1800 + n}"><div class="ujsInner ujsTextInner" id="ujs_Text_${1800 + n}_tmp"><span><span style="color: yellow">L${level}</span> ${name} </span></div></div></div>
        <div class="ujsGameObject" id="ujs_RightColumn${s}" style="left: 272px; bottom: 0px;">
            <div class="ujsGameObject ujsBtn ujsImg" id="ujs_InviteBtn${s}" style="${hidden}left: 0px; bottom: 0px;"><a class="btn ujsInner ujsBtnInner" href="#" id="ujs_InviteBtn${s}_btn"></a></div>
            <div class="ujsGameObject ujsText" id="ujs_StatusLabel${s}" style="${label}left: 0px; bottom: 0px;"><div class="ujsInner ujsTextInner" id="ujs_StatusLabel${s}_tmp">${status}</div></div></div></div>`;
}

function invitePage(rows) {
    const { dom, $ } = createDom(`<div id="ujs_PlayersContainer">${rows.join("")}</div>`, "https://war.app/MultiPlayer/Tournaments/Forward?ID=66890");
    const ctx = load(["inviteRowInfo", "inviteRowPart", "inviteRowLevel", "inviteOutcome", "runTournamentInvites", "inviteRunText"], {
        ...domGlobals(dom, $), TOURNAMENT_INVITE_WAIT_MS: 20000
    });
    return { ctx, dom, $ };
}

test("a row's level is the L number war.app writes before the name", () => {
    const ctx = load(["inviteRowLevel"]);
    assert.equal(ctx.inviteRowLevel("L59 Jolly's Return"), 59);
    assert.equal(ctx.inviteRowLevel("  L8 Heartless"), 8);
    assert.equal(ctx.inviteRowLevel("Lucian"), null);
    assert.equal(ctx.inviteRowLevel("L5x"), null);
});

test("the level sort puts the highest first, or the lowest, keeps war.app's order among equals and players without a level last", () => {
    const ctx = load(["inviteLevelOrder"]);
    const rows = [
        { level: 59, bottom: 1000 },
        { level: 64, bottom: 966 },
        { level: null, bottom: 932 },
        { level: 59, bottom: 898 },
        { level: 68, bottom: 864 }
    ];
    assert.deepEqual(plain(ctx.inviteLevelOrder(rows, "desc")), [4, 1, 0, 3, 2]);
    assert.deepEqual(plain(ctx.inviteLevelOrder(rows, "asc")), [0, 3, 1, 4, 2]);
    const shuffled = [rows[3], rows[0], rows[4]];
    assert.deepEqual(plain(ctx.inviteLevelOrder(shuffled, "desc")), [2, 1, 0], "war.app's order is by bottom, not by element order");
});

test("a row reads as the player, their level, and whether they can still be invited", () => {
    const { ctx, $ } = invitePage([rowHtml(0, "52161397628", 59, "Jolly's Return", "invited"), rowHtml(1, "100", 64, "Norme", "open"), rowHtml(2, "200", 50, "Lucian", "closed")]);
    const info = (n) => {
        const row = ctx.inviteRowInfo($(n ? `#ujs_TournamentInvitePlayer_${n}` : "#ujs_TournamentInvitePlayer")[0]);
        return { id: row.id, name: row.name, level: row.level, invitable: row.invitable, status: row.status, link: row.link && row.link.id };
    };
    assert.deepEqual(info(0), { id: "52161397628", name: "Jolly's Return", level: 59, invitable: false, status: "(already invited)", link: "ujs_InviteBtn_btn" });
    assert.deepEqual(info(1), { id: "100", name: "Norme", level: 64, invitable: true, status: "", link: "ujs_InviteBtn_1_btn" });
    assert.equal(info(2).invitable, false);
});

// war.app's Invite button hides itself, shows "....." and, when its request comes back, "Invited" or, after an
// error it explains in a message, nothing.
function warappInvites(dom, $, answers) {
    const clicked = [];
    $("[id^='ujs_InviteBtn'][id$='_btn']").each(function () {
        this.addEventListener("click", () => {
            const n = /_(\d+)_btn$/.exec(this.id);
            const s = n ? `_${n[1]}` : "";
            const id = /p=(\d+)/.exec($(this).closest("[id^='ujs_TournamentInvitePlayer']").find("a[href*='p=']").attr("href"))[1];
            clicked.push(id);
            dom.window.document.getElementById(`ujs_InviteBtn${s}`).style.display = "none";
            dom.window.document.getElementById(`ujs_StatusLabel${s}`).style.display = "";
            $(`#ujs_StatusLabel${s}_tmp`).text(".....");
            setImmediate(() => $(`#ujs_StatusLabel${s}_tmp`).text(answers[id] === "error" ? "" : "Invited"));
        });
    });
    return clicked;
}

function runInvites(ctx, $, ids, now = () => 0) {
    const steps = [];
    return new Promise((resolve) => {
        const run = ctx.runTournamentInvites(ids, {
            row: (id) => {
                const row = $(`[id^='ujs_TournamentInvitePlayer']`).filter(function () {
                    return /^ujs_TournamentInvitePlayer(_\d+)?$/.test(this.id) && ctx.inviteRowInfo(this).id === id;
                })[0];
                return row ? ctx.inviteRowInfo(row) : null;
            },
            now,
            wait: (ms, fn) => setImmediate(fn),
            poll: 200,
            gap: 300,
            progress: (done, total, name) => steps.push(`${done + 1}/${total} ${name}`),
            end: (result) => resolve({ result: plain(result), steps, run })
        });
    });
}

test("Invite selected clicks each ticked player's own Invite button in turn, after war.app answers the one before", async () => {
    const { ctx, dom, $ } = invitePage([rowHtml(0, "1", 64, "Norme", "open"), rowHtml(1, "2", 59, "Roch", "invited"), rowHtml(2, "3", 61, "Garrech", "open"), rowHtml(3, "4", 58, "Tower", "open")]);
    const clicked = warappInvites(dom, $, {});
    const { result, steps } = await runInvites(ctx, $, ["1", "2", "3", "4"]);
    assert.deepEqual(clicked, ["1", "3", "4"], "an already invited player is skipped");
    assert.deepEqual(steps, ["1/4 Norme", "2/4 Garrech", "3/4 Tower"]);
    assert.deepEqual(result, { invited: 3, total: 4 });
    assert.equal(ctx.inviteRunText(result), "Done: 3 of 4 invited.");
});

test("the run stops at the first invite war.app turns down, and when it gets no answer", async () => {
    const { ctx, dom, $ } = invitePage([rowHtml(0, "1", 64, "Norme", "open"), rowHtml(1, "3", 61, "Garrech", "open"), rowHtml(2, "4", 58, "Tower", "open")]);
    const clicked = warappInvites(dom, $, { 3: "error" });
    const { result } = await runInvites(ctx, $, ["1", "3", "4"]);
    assert.deepEqual(clicked, ["1", "3"]);
    assert.deepEqual(result, { invited: 1, total: 3, failed: "Garrech" });
    assert.equal(ctx.inviteRunText(result), "Stopped at Garrech: 1 of 3 invited.");

    const silent = invitePage([rowHtml(0, "1", 64, "Norme", "open"), rowHtml(1, "3", 61, "Garrech", "open")]);
    silent.$("#ujs_InviteBtn_btn")[0].addEventListener("click", () => {
        silent.dom.window.document.getElementById("ujs_StatusLabel").style.display = "";
        silent.$("#ujs_StatusLabel_tmp").text(".....");
    });
    let time = 0;
    const late = await runInvites(silent.ctx, silent.$, ["1", "3"], () => (time += 5000));
    assert.deepEqual(late.result, { invited: 0, total: 2, failed: "Norme" });
});

test("Stop ends the run before the next invite", async () => {
    const { ctx, dom, $ } = invitePage([rowHtml(0, "1", 64, "Norme", "open"), rowHtml(1, "3", 61, "Garrech", "open")]);
    const clicked = warappInvites(dom, $, {});
    let ended = null;
    const run = ctx.runTournamentInvites(["1", "3"], {
        row: (id) => ctx.inviteRowInfo($(id === "1" ? "#ujs_TournamentInvitePlayer" : "#ujs_TournamentInvitePlayer_1")[0]),
        now: () => 0,
        wait: (ms, fn) => setImmediate(fn),
        poll: 200,
        gap: 300,
        progress: () => {},
        end: (result) => { ended = plain(result); }
    });
    run.stop();
    run.stop();
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.deepEqual(clicked, ["1"]);
    assert.deepEqual(ended, { invited: 0, total: 2, stopped: true });
    assert.equal(ctx.inviteRunText(ended), "Stopped: 0 of 2 invited.");
});
