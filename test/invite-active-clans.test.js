const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createDom, load, domGlobals } = require("./harness");

const plain = (value) => JSON.parse(JSON.stringify(value));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(ready) {
    for (let i = 0; i < 400 && !ready(); i++) await wait(10);
    assert.ok(ready(), "timed out");
}

const NAMES = ["setupInviteClanLists", "ujsElement", "shownUjsElement", "inviteRowPart", "warappArt", "addCSS", "addTournamentButtonStyles",
    "clanLists", "clanEntryFor", "clanRowInfo", "clanRowName", "clanRowKey", "clanListOrder", "clanActivityTitle", "clanInvitePlan", "clanActivityLookup",
    "startClanInvites", "clanInviteScreens", "runClanInvites", "clanInviteRunText", "runTournamentInvitePages", "runTournamentInvites",
    "inviteOutcome", "inviteRowInfo", "inviteRowLevel", "goToUjsPage", "pressUjsPager", "ujsPagerState", "ujsPageOf", "ladderFriendsPagerState"];

const CLANS = [
    { id: 1, name: "Quiet", members: [["900", "open"]], active: [] },
    { id: 2, name: "Small", members: [["201", "open"], ["202", "open"]], active: ["202"] },
    { id: 3, name: "Big", members: [["301", "open"], ["302", "invited"], ["303", "closed"], ["304", "open"], ["305", "open"]], active: ["301", "302", "303", "304", "399"] }
];

// War.app's Invite From Clan screen and the player list each clan opens, answering like war.app does. No request is made.
function warapp({ refuse, dead } = {}) {
    const rows = CLANS.map((clan, i) => `<div id="ujs_ClanRow_${i}" style="left: 3px; bottom: ${1000 - 37 * i}px;">
        <div id="ujs_ClanIcon_${i}"><a href="/Clans/?ID=${clan.id}"></a></div>
        <div id="ujs_Text_${i}"><div class="ujsTextInner">${clan.name}</div></div>
        <div id="ujs_Button_${700 + i}" style="left: 380px;"><a class="btn ujsBtnInner" href="#" data-open="${i}">Invite from Clan</a></div></div>`).join("");
    const { dom, $ } = createDom(`<div id="ujs_TournamentInviteFromClanScene"><div id="ujs_MessageScroller" style="left: 2px; bottom: 2px;">
        <div id="ujs_Viewport" style="width: 500px; height: 400px;"><div id="ujs_ClansContainer">${rows}</div></div></div></div>`,
    "https://war.app/MultiPlayer/Tournaments/Forward?ID=66890");
    const log = [];
    const invited = new Set();
    const asked = [];
    const answer = { yes: true };
    $("[data-open]").on("click", function () {
        const clan = CLANS[Number($(this).attr("data-open"))];
        log.push("open " + clan.name);
        if (dead === clan.name) return;
        setTimeout(() => {
            $("#ujs_TournamentInviteFromClanScene").hide();
            const players = clan.members.map(([id, state], n) => {
                const open = state === "open" && !invited.has(id);
                return `<div id="ujs_TournamentInvitePlayer_${n}"><a href="/Profile?p=${id}"></a><div id="ujs_Text_${n}_tmp">L50 P${id}</div>
                    <div id="ujs_InviteBtn_${n}" style="${open ? "" : "display: none"}"><a href="#" id="ujs_InviteBtn_${n}_btn" data-player="${id}" data-n="${n}"></a></div>
                    <div id="ujs_StatusLabel_${n}" style="${open ? "display: none" : ""}"><div id="ujs_StatusLabel_${n}_tmp">(${state})</div></div></div>`;
            }).join("");
            const scene = $(`<div id="ujs_TournamentInvitePlayersScene"><div id="ujs_CloseBtn"><a href="#" id="ujs_CloseBtn_btn"></a></div>
                <div id="ujs_Header"><div id="ujs_Header_tmp">${clan.name}</div></div>
                <div id="ujs_PlayersContainer">${players}</div><div id="ujs_PagingContainer"></div></div>`).appendTo("body");
            scene.find("#ujs_CloseBtn_btn").on("click", () => {
                log.push("close " + clan.name);
                scene.remove();
                $("#ujs_TournamentInviteFromClanScene").show();
            });
            scene.find("[data-player]").on("click", function () {
                const id = $(this).attr("data-player");
                const n = $(this).attr("data-n");
                log.push(id);
                $(`#ujs_InviteBtn_${n}`).hide();
                $(`#ujs_StatusLabel_${n}`).show();
                $(`#ujs_StatusLabel_${n}_tmp`).text(".....");
                setTimeout(() => {
                    invited.add(id);
                    $(`#ujs_StatusLabel_${n}_tmp`).text(refuse === id ? "" : "Invited");
                }, 5);
            });
        }, 5);
    });
    const confirm = (text) => {
        asked.push(text);
        return answer.yes;
    };
    const ctx = load(NAMES, {
        ...domGlobals(dom, $), confirm, setTimeout, log: () => {}, CLAN_ACTIVITY_SOURCES: [], CLAN_ACTIVITY_MAX_AGE_MS: 1e9, CLAN_LIST_TAGS: [],
        TOURNAMENT_INVITE_WAIT_MS: 1000, TOURNAMENT_INVITE_PER_PAGE: 50, CLAN_INVITE_WAIT_MS: 300,
        fetchClanLookup: () => $.Deferred().resolve(ctx.clanActivityLookup({
            activity_window_days: 30, activity_updated_at: new Date().toISOString(),
            clans: CLANS.map((clan) => ({ id: clan.id, name: clan.name, activity: { active_members: clan.active.length, ...(clan.active.length ? { player_ids: clan.active } : {}) } }))
        }, Date.now())).promise()
    });
    ctx.setupInviteClanLists();
    return { $, log, asked, answer, status: () => $(".tuydClanRunText").text(), ended: () => $(".tuydClanRunButton").text() === "Close" };
}

test("every clan with active players starts ticked, and the button counts the ticked clans' players", () => {
    const { $ } = warapp();
    assert.deepEqual($(".tuydClanTick").map(function () { return this.checked; }).get(), [true, true]);
    assert.equal($("#ujs_ClanRow_0 .tuydClanTick").length, 0, "no tick without active players");
    assert.equal($(".tuydClanInviteGo").text(), "Invite active (6)");
    $("#ujs_ClanRow_2 .tuydClanTick")[0].click();
    assert.equal($(".tuydClanInviteGo").text(), "Invite active (1)");
    $(".tuydClanInviteAll")[0].click();
    assert.equal($(".tuydClanInviteGo").text(), "Invite active (0)");
    assert.equal($(".tuydClanTick:checked").length, 0);
    assert.equal($(".tuydClanInviteAll").text(), "Select all");
    $(".tuydClanInviteAll")[0].click();
    assert.equal($(".tuydClanInviteGo").text(), "Invite active (6)");
});

test("Invite active opens each ticked clan, most active first, and invites only its active players who can be invited", async () => {
    const app = warapp();
    app.$(".tuydClanInviteGo")[0].click();
    assert.match(app.asked[0], /^Invite up to 6 active players from 2 clans to this tournament\?/);
    await until(app.ended);
    assert.deepEqual(app.log, ["open Big", "301", "304", "close Big", "open Small", "202", "close Small"]);
    assert.equal(app.status(), "Done: 3 players invited from 2 clans. 3 skipped: already invited, can't join or left the clan.");
    app.$(".tuydClanRunButton")[0].click();
    assert.equal(app.$(".tuydClanRun").length, 0);
});

test("nothing is sent when the question is cancelled, or from an unticked clan", async () => {
    const app = warapp();
    app.answer.yes = false;
    app.$(".tuydClanInviteGo")[0].click();
    await wait(50);
    assert.deepEqual(app.log, []);
    app.answer.yes = true;
    app.$("#ujs_ClanRow_2 .tuydClanTick")[0].click();
    app.$(".tuydClanInviteGo")[0].click();
    await until(app.ended);
    assert.deepEqual(app.log, ["open Small", "202", "close Small"]);
});

test("the run ends at the first invite war.app turns down, leaving its message on screen", async () => {
    const app = warapp({ refuse: "304" });
    app.$(".tuydClanInviteGo")[0].click();
    await until(app.ended);
    assert.deepEqual(app.log, ["open Big", "301", "304"]);
    assert.equal(app.status(), "Stopped at P304 (Big): 1 player invited.");
});

test("a clan whose list doesn't open ends the run", async () => {
    const app = warapp({ dead: "Big" });
    app.$(".tuydClanInviteGo")[0].click();
    await until(app.ended);
    assert.deepEqual(app.log, ["open Big"]);
    assert.equal(app.status(), "Stopped: war.app's list for Big didn't open or close. 0 players invited.");
});

test("Stop ends the run after the invites already sent, and goes back to the clans", async () => {
    const app = warapp();
    app.$(".tuydClanInviteGo")[0].click();
    await until(() => app.log.includes("304"));
    app.$(".tuydClanRunButton")[0].click();
    await until(app.ended);
    assert.deepEqual(app.log, ["open Big", "301", "304", "close Big"]);
    assert.equal(app.status(), "Stopped: 2 players invited.");
});

test("a site that doesn't send the players yet gets no ticks and no button", () => {
    const ctx = load(["clanInvitePlan", "clanListOrder"]);
    const row = { key: "5", name: "Old", bottom: 0, activity: { active_members: 4 } };
    assert.deepEqual(plain(ctx.clanInvitePlan([row], {})), { clans: [], count: 0 });
});
