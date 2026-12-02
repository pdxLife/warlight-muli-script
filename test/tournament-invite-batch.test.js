const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createDom, load, domGlobals } = require("./harness");

const plain = (value) => JSON.parse(JSON.stringify(value));

// A row of war.app's Tournament Invite Players screen, as war.app 6.09 draws it. War.app hides the online dot
// itself, not its container.
function rowHtml(n, id, level, name, state, online = false) {
    const s = n ? `_${n}` : "";
    const hidden = state === "open" ? "" : "display: none; ";
    const status = state === "invited" ? "(already invited)" : state === "closed" ? "(cannot join tournaments)" : "(Already Invited)";
    const label = state === "open" ? "display: none; " : "";
    return `<div class="ujsGameObject" id="ujs_TournamentInvitePlayer${s}" style="left: 3px; bottom: ${1000 - 34 * n}px;">
        <div class="ujsGameObject" id="ujs_OnlineImageContainer${s}" style="left: 0px; bottom: 0px;"><div class="ujsGameObject ujsImg" id="ujs_OnlineImage${s}" style="${online ? "" : "display: none; "}"><img class="ujsInner ujsImgInner" id="ujs_OnlineImage${s}_img"></div></div>
        <div class="ujsGameObject" id="ujs_PlayerContainer${s}"><div id="ujs_Button_${900 + n}"><a class="btn ujsInner ujsBtnInner" href="/Profile?p=${id}&amp;u=x" id="ujs_Button_${900 + n}_btn"></a></div>
            <div class="ujsGameObject ujsText" id="ujs_Text_${1800 + n}"><div class="ujsInner ujsTextInner" id="ujs_Text_${1800 + n}_tmp"><span><span style="color: yellow">L${level}</span> ${name} </span></div></div></div>
        <div class="ujsGameObject" id="ujs_RightColumn${s}" style="left: 272px; bottom: 0px;">
            <div class="ujsGameObject ujsBtn ujsImg" id="ujs_InviteBtn${s}" style="${hidden}left: 0px; bottom: 0px;"><a class="btn ujsInner ujsBtnInner" href="#" id="ujs_InviteBtn${s}_btn"></a></div>
            <div class="ujsGameObject ujsText" id="ujs_StatusLabel${s}" style="${label}left: 0px; bottom: 0px;"><div class="ujsInner ujsTextInner" id="ujs_StatusLabel${s}_tmp">${status}</div></div></div></div>`;
}

function invitePage(rows) {
    const { dom, $ } = createDom(`<div id="ujs_PlayersContainer">${rows.join("")}</div>`, "https://war.app/MultiPlayer/Tournaments/Forward?ID=66890");
    const ctx = load(["inviteRowInfo", "inviteRowPart", "inviteRowLevel", "inviteOutcome", "runTournamentInvites", "runTournamentInvitePages", "inviteRunText"], {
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

test("a row is online when war.app shows its online dot", () => {
    const { ctx, $ } = invitePage([rowHtml(0, "100", 64, "Norme", "open", true), rowHtml(1, "200", 50, "Lucian", "open")]);
    assert.equal(ctx.inviteRowInfo($("#ujs_TournamentInvitePlayer")[0]).online, true);
    assert.equal(ctx.inviteRowInfo($("#ujs_TournamentInvitePlayer_1")[0]).online, false);
});

const players = {
    1: { page: 1, invitable: true, online: true, level: 60 },
    2: { page: 1, invitable: false, online: true, level: 70 },
    3: { page: 2, invitable: true, online: false, level: 45 },
    4: { page: 3, invitable: true, online: true, level: 54 },
    5: { page: 3, invitable: true, online: false, level: null }
};

test("Select all ticks every player who can still be invited on every page, and clears them when all are ticked", () => {
    const ctx = load(["inviteSelection", "inviteEligible"]);
    const all = plain(ctx.inviteSelection(players, { 3: true }, "all"));
    assert.deepEqual(all, { 1: true, 3: true, 4: true, 5: true });
    assert.deepEqual(plain(ctx.inviteSelection(players, all, "all")), {});
});

test("Select online ticks only the players war.app shows online who can still be invited, in place of the ticks before", () => {
    const ctx = load(["inviteSelection", "inviteEligible"]);
    assert.deepEqual(plain(ctx.inviteSelection(players, { 3: true, 5: true }, "online")), { 1: true, 4: true });
});

test("with a minimum level, players below it, or without a level, are never ticked, counted or invited", () => {
    const ctx = load(["inviteSelection", "invitePlan", "inviteEligible"]);
    assert.deepEqual(plain(ctx.inviteSelection(players, {}, "all", 55)), { 1: true });
    assert.deepEqual(plain(ctx.inviteSelection(players, {}, "online", 50)), { 1: true, 4: true });
    assert.deepEqual(plain(ctx.inviteSelection(players, { 1: true }, "all", 55)), {}, "everyone at the level is ticked, so Select none");
    assert.deepEqual(plain(ctx.invitePlan(players, { 1: true, 3: true, 4: true, 5: true }, 50)), { count: 2, pages: [1, 3] });
    assert.deepEqual(plain(ctx.invitePlan(players, { 1: true, 3: true, 4: true, 5: true }, null)), { count: 4, pages: [1, 2, 3] });
});

test("the ticked players who can still be invited are counted, with the pages they're on, first page first", () => {
    const ctx = load(["invitePlan", "inviteEligible"]);
    assert.deepEqual(plain(ctx.invitePlan(players, { 5: true, 2: true, 1: true, 9: true, 3: false })), { count: 2, pages: [1, 3] });
    assert.deepEqual(plain(ctx.invitePlan(players, {})), { count: 0, pages: [] });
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

function runInvites(ctx, $, ids, now = () => 0, parallel = 1) {
    const steps = [];
    return new Promise((resolve) => {
        ctx.runTournamentInvites(ids, {
            row: (id) => {
                const row = $(`[id^='ujs_TournamentInvitePlayer']`).filter(function () {
                    return /^ujs_TournamentInvitePlayer(_\d+)?$/.test(this.id) && ctx.inviteRowInfo(this).id === id;
                })[0];
                return row ? ctx.inviteRowInfo(row) : null;
            },
            now,
            wait: (ms, fn) => setImmediate(fn),
            poll: 50,
            parallel,
            progress: (done, total) => steps.push(`${done}/${total}`),
            end: (result) => resolve({ result: plain(result), steps })
        });
    });
}

test("Invite selected clicks each ticked player's own Invite button in turn, after war.app answers the one before", async () => {
    const { ctx, dom, $ } = invitePage([rowHtml(0, "1", 64, "Norme", "open"), rowHtml(1, "2", 59, "Roch", "invited"), rowHtml(2, "3", 61, "Garrech", "open"), rowHtml(3, "4", 58, "Tower", "open")]);
    const clicked = warappInvites(dom, $, {});
    const { result, steps } = await runInvites(ctx, $, ["1", "2", "3", "4"]);
    assert.deepEqual(clicked, ["1", "3", "4"], "an already invited player is skipped");
    assert.deepEqual(steps, ["0/4", "1/4", "2/4", "3/4"]);
    assert.deepEqual(result, { invited: 3, total: 4 });
    assert.equal(ctx.inviteRunText(result), "Done: 3 of 4 invited.");
});

test("with several in flight, the next invite starts as soon as one is answered, never more than the limit at once", async () => {
    const rows = ["1", "2", "3", "4", "5", "6"].map((id, n) => rowHtml(n, id, 60, "P" + id, "open"));
    const { ctx, dom, $ } = invitePage(rows);
    const clicked = warappInvites(dom, $, {});
    let busiest = 0;
    $("[id^='ujs_InviteBtn'][id$='_btn']").each(function () {
        this.addEventListener("click", () => {
            const waiting = $("[id^='ujs_StatusLabel'][id$='_tmp']").filter(function () {
                return $(this).text() === ".....";
            }).length;
            busiest = Math.max(busiest, waiting);
        });
    });
    const { result } = await runInvites(ctx, $, ["1", "2", "3", "4", "5", "6"], () => 0, 4);
    assert.deepEqual(clicked, ["1", "2", "3", "4", "5", "6"]);
    assert.equal(busiest, 4);
    assert.deepEqual(result, { invited: 6, total: 6 });
});

test("a run that skips every player ends at once", async () => {
    const { ctx, $ } = invitePage([rowHtml(0, "2", 59, "Roch", "invited")]);
    const { result } = await runInvites(ctx, $, ["2"], () => 0, 4);
    assert.deepEqual(result, { invited: 0, total: 1 });
});

test("the run stops at the first invite war.app turns down, and when it gets no answer", async () => {
    const { ctx, dom, $ } = invitePage([rowHtml(0, "1", 64, "Norme", "open"), rowHtml(1, "3", 61, "Garrech", "open"), rowHtml(2, "4", 58, "Tower", "open")]);
    const clicked = warappInvites(dom, $, { 3: "error" });
    const { result } = await runInvites(ctx, $, ["1", "3", "4"]);
    assert.deepEqual(clicked, ["1", "3"]);
    assert.deepEqual(result, { invited: 1, total: 3, failed: "Garrech" });
    assert.equal(ctx.inviteRunText(result), "Stopped at Garrech: 1 of 3 invited.");

    const four = invitePage(["1", "2", "3", "4", "5", "6"].map((id, n) => rowHtml(n, id, 60, "P" + id, "open")));
    const sent = warappInvites(four.dom, four.$, { 2: "error" });
    const parallel = await runInvites(four.ctx, four.$, ["1", "2", "3", "4", "5", "6"], () => 0, 4);
    assert.deepEqual(sent, ["1", "2", "3", "4", "5"], "5 started when 1 was answered, before 2 failed; none after that");
    assert.deepEqual(parallel.result, { invited: 4, total: 6, failed: "P2" });

    const silent = invitePage([rowHtml(0, "1", 64, "Norme", "open"), rowHtml(1, "3", 61, "Garrech", "open")]);
    silent.$("#ujs_InviteBtn_btn")[0].addEventListener("click", () => {
        silent.dom.window.document.getElementById("ujs_StatusLabel").style.display = "";
        silent.$("#ujs_StatusLabel_tmp").text(".....");
    });
    let time = 0;
    const late = await runInvites(silent.ctx, silent.$, ["1", "3"], () => (time += 5000));
    assert.deepEqual(late.result, { invited: 0, total: 2, failed: "Norme" });
});

test("Stop starts no more invites and ends once those sent are answered", async () => {
    const { ctx, dom, $ } = invitePage([rowHtml(0, "1", 64, "Norme", "open"), rowHtml(1, "3", 61, "Garrech", "open")]);
    const clicked = warappInvites(dom, $, {});
    let ended = null;
    const run = ctx.runTournamentInvites(["1", "3"], {
        row: (id) => ctx.inviteRowInfo($(id === "1" ? "#ujs_TournamentInvitePlayer" : "#ujs_TournamentInvitePlayer_1")[0]),
        now: () => 0,
        wait: (ms, fn) => setImmediate(fn),
        poll: 50,
        progress: () => {},
        end: (result) => { ended = plain(result); }
    });
    run.stop();
    run.stop();
    assert.equal(ended, null, "the invite already sent is still on its way");
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.deepEqual(clicked, ["1"]);
    assert.deepEqual(ended, { invited: 1, total: 2, stopped: true });
    assert.equal(ctx.inviteRunText(ended), "Stopped: 1 of 2 invited.");
});

// Two pages of players as war.app draws them: only the page shown has rows, and a row's "....." is lost when
// the page changes.
function pagedPlayers(pages, answers = {}) {
    const state = { shown: 1, status: {}, log: [] };
    const info = (id) => ({ id, name: "P" + id, invitable: !state.status[id] && answers[id] !== "gone", status: state.status[id] || "", link: { click: () => {
        state.log.push(id);
        state.status[id] = ".....";
        setImmediate(() => { state.status[id] = answers[id] === "error" ? "" : "Invited"; if (answers[id] === "error") state.status[id] = "failed"; });
    } } });
    return {
        state,
        deps: {
            row: (id) => {
                if (!pages[state.shown].includes(id)) return null;
                const row = info(id);
                if (state.status[id] === "failed") return { ...row, invitable: false, status: "" };
                return row;
            },
            ticked: () => pages[state.shown].filter((id) => !state.status[id]),
            show: (page, fn) => {
                const waiting = Object.keys(state.status).filter((id) => state.status[id] === ".....");
                state.log.push(`page ${page}` + (waiting.length ? ` while ${waiting} waiting` : ""));
                setImmediate(() => { state.shown = page; fn(); });
            },
            now: () => 0,
            wait: (ms, fn) => setImmediate(fn),
            poll: 50,
            parallel: 4
        }
    };
}

function runPages(ctx, model, pages, total) {
    const steps = [];
    return new Promise((resolve) => {
        const run = ctx.runTournamentInvitePages(pages, { ...model.deps, total, progress: (done, all) => steps.push(`${done}/${all}`), end: (result) => resolve({ result: plain(result), steps, run }) });
        model.run = run;
    });
}

test("Invite selected goes through the pages with ticked players, turning the page only once every invite sent from it is answered", async () => {
    const { ctx } = invitePage([]);
    const model = pagedPlayers({ 1: ["1", "2"], 2: ["3", "4", "5"], 3: ["6"] });
    const { result, steps } = await runPages(ctx, model, [1, 3], 3);
    assert.deepEqual(model.state.log, ["page 1", "1", "2", "page 3", "6"]);
    assert.deepEqual(result, { invited: 3, total: 3 });
    assert.equal(steps.at(-1), "3/3");
});

test("a run across pages stops at the first invite war.app turns down, without turning the page", async () => {
    const { ctx } = invitePage([]);
    const model = pagedPlayers({ 1: ["1", "2"], 2: ["3"] }, { 2: "error" });
    const { result } = await runPages(ctx, model, [1, 2], 3);
    assert.deepEqual(model.state.log, ["page 1", "1", "2"]);
    assert.deepEqual(result, { invited: 1, total: 3, failed: "P2" });
});

test("Stop during a run across pages ends it before the next page, also while the page is turning", async () => {
    const { ctx } = invitePage([]);
    const model = pagedPlayers({ 1: ["1"], 2: ["2"] });
    const ended = runPages(ctx, model, [1, 2], 2);
    model.run.stop();
    const { result } = await ended;
    assert.deepEqual(model.state.log, ["page 1"]);
    assert.deepEqual(result, { invited: 0, total: 2, stopped: true });

    const second = pagedPlayers({ 1: ["1"], 2: ["2"] });
    const running = runPages(ctx, second, [1, 2], 2);
    await new Promise((resolve) => setImmediate(resolve));
    second.run.stop();
    const late = await running;
    assert.deepEqual(second.state.log, ["page 1", "1"]);
    assert.deepEqual(late.result, { invited: 1, total: 2, stopped: true });
});

test("a page whose ticked players were all invited already is passed over at once, and Stop still reaches the next page's run", async () => {
    const { ctx } = invitePage([]);
    const model = pagedPlayers({ 1: ["1"], 2: ["2", "3"] }, { 1: "gone" });
    model.deps.ticked = () => ({ 1: ["1"], 2: ["2", "3"] })[model.state.shown];
    model.deps.parallel = 1;
    const running = runPages(ctx, model, [1, 2], 3);
    while (!model.state.log.includes("2")) {
        await new Promise((resolve) => setImmediate(resolve));
    }
    model.run.stop();
    const { result } = await running;
    assert.deepEqual(model.state.log.filter((step) => step.startsWith("page")), ["page 1", "page 2"]);
    assert.ok(!model.state.log.includes("3"));
    assert.deepEqual(result, { invited: 1, total: 3, stopped: true });
});

// war.app's Tournament Invite Players screen with its client-side pager: 50 players a page, each page drawn
// afresh with new element numbers when the page changes.
function invitePlayersScene(players) {
    const { dom, $ } = createDom(`<div id="ujs_TournamentInvitePlayersScene"><div id="ujs_Center"><div id="ujs_MessageScroller" style="left: 2px; bottom: 2px;">
        <div id="ujs_Viewport" style="width: 500px; height: 400px;"><div id="ujs_Content"><div id="ujs_PlayersContainer"></div></div></div></div>
        <div id="ujs_PagingContainer"><div id="ujs_Paging"></div></div></div></div>`, "https://war.app/MultiPlayer/Tournaments/Forward?ID=66890");
    const invited = new Set(players.filter((p) => p.invited).map((p) => p.id));
    const clicked = [];
    let drawn = 0;
    let page = 1;
    const pages = Math.ceil(players.length / 50);
    const button = (text) => `<div class="ujsBtn"><a class="btn ujsInner ujsBtnInner" href="#"></a><div class="ujsTextInner">${text}</div></div>`;
    const draw = () => {
        const shown = players.slice((page - 1) * 50, page * 50);
        $("#ujs_PlayersContainer").html(shown.map((p, i) => rowHtml(++drawn, p.id, 60 - i, "P" + p.id, invited.has(p.id) ? "invited" : "open", p.online)).join(""));
        $("#ujs_PlayersContainer [id^='ujs_InviteBtn'][id$='_btn']").each(function () {
            this.addEventListener("click", () => {
                const row = $(this).closest("[id^='ujs_TournamentInvitePlayer']");
                const id = /p=(\d+)/.exec(row.find("a[href*='p=']").attr("href"))[1];
                clicked.push(id);
                row.find("[id^='ujs_InviteBtn']")[0].style.display = "none";
                row.find("[id^='ujs_StatusLabel']")[0].style.display = "";
                const label = row.find("[id^='ujs_StatusLabel'][id$='_tmp']");
                label.text(".....");
                setImmediate(() => { invited.add(id); label.text("Invited"); });
            });
        });
        const first = (page - 1) * 50 + 1;
        const buttons = [];
        if (page > 1) buttons.push(["<< Prev", page - 1]);
        for (let n = 1; n <= pages; n++) if (n !== page) buttons.push([String(n), n]);
        if (page < pages) buttons.push(["Next >>", page + 1]);
        $("#ujs_Paging").html(`<div class="ujsTextInner">Players ${first} - ${Math.min(page * 50, players.length)} of ${players.length}</div>` + buttons.map((b) => button(b[0])).join(""));
        $("#ujs_Paging a.ujsBtnInner").each(function (i) {
            $(this).on("click", () => { page = buttons[i][1]; draw(); });
        });
    };
    draw();
    return { dom, $, clicked, shownPage: () => page };
}

async function until(check, message = "timed out") {
    for (let i = 0; i < 300 && !check(); i++) {
        await new Promise((resolve) => setTimeout(resolve, 10));
    }
    assert.ok(check(), message);
}

test("Select online and Invite selected reach players on every page, through war.app's own pages", async () => {
    const players = Array.from({ length: 60 }, (_, i) => ({ id: String(i + 1), online: i + 1 === 3 || i + 1 === 55, invited: i + 1 === 2 }));
    const { dom, $, clicked, shownPage } = invitePlayersScene(players);
    const ctx = load(["setupTournamentInviteBatch", "ujsElement", "shownUjsElement", "inviteRowPart", "inviteRowInfo", "inviteRowLevel", "inviteLevelOrder",
        "inviteOutcome", "runTournamentInvites", "runTournamentInvitePages", "inviteSelection", "invitePlan", "inviteEligible", "inviteRunText", "warappArt", "addCSS",
        "addTournamentButtonStyles", "ujsPagerState", "ujsPageOf", "goToUjsPage", "pressUjsPager", "ladderFriendsPagerState"], {
        ...domGlobals(dom, $), setTimeout, setInterval, clearInterval, confirm: () => true,
        TOURNAMENT_INVITE_WAIT_MS: 20000, TOURNAMENT_INVITE_PER_PAGE: 50
    });
    ctx.setupTournamentInviteBatch();
    const text = (cls) => $(cls).text();
    assert.equal(text(".tuydInviteOnline"), "Select online");
    assert.equal(text(".tuydInviteGo"), "Invite selected (0)");

    $(".tuydInviteOnline")[0].click();
    await until(() => text(".tuydInviteGo") === "Invite selected (2)" && shownPage() === 1 && !text(".tuydInviteStatus"));
    assert.equal(text(".tuydInviteAll"), "Select all");
    assert.equal($(".tuydInviteTick[data-player='3']").prop("checked"), true);
    assert.equal($(".tuydInviteTick[data-player='4']").prop("checked"), false);

    $(".tuydInviteGo")[0].click();
    await until(() => text(".tuydInviteStatus") === "Done: 2 of 2 invited.");
    assert.deepEqual(clicked, ["3", "55"]);
    assert.equal(shownPage(), 2);

    $(".tuydInviteAll")[0].click();
    await until(() => text(".tuydInviteGo") === "Invite selected (57)");
    assert.equal(text(".tuydInviteAll"), "Select none", "every page was read before, so nothing is read again");

    $(".tuydInviteMin input").val("55").trigger("input");
    await until(() => text(".tuydInviteGo") === "Invite selected (9)", "levels 55–60 on each page, less the 3 invited");
    assert.equal(text(".tuydInviteAll"), "Select none");
    assert.equal($(".tuydInviteTick[data-player='56']").length, 1, "level 55 is in");
    assert.equal($(".tuydInviteTick[data-player='57']").length, 0, "level 54 is out");
});
