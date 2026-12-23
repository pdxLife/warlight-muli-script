const { test } = require("node:test");
const assert = require("node:assert/strict");
const { source, createDom, load, domGlobals, flush } = require("./harness");

const plain = (value) => JSON.parse(JSON.stringify(value));
const NOW = Date.parse("2026-12-01T18:00:00Z");
const LOOKUP_GLOBALS = { CLAN_ACTIVITY_MAX_AGE_MS: 3 * 24 * 3600 * 1000, CLAN_LIST_TAGS: ["Competitive", "Diplo", "Social"] };

function clansData(clans, updated = "2026-12-01T17:09:40Z") {
    return { activity_window_days: 30, activity_updated_at: updated, clans };
}

const mythBusters = { name: "Myth Busters", id: 662, tags: ["Clan Wars", "Competitive"], activity: { active_members: 15, last_played_at: "2026-12-01T13:32:54Z", by_source: { series: 8, ladders: 7, awp: 5, mtl: 0 }, player_ids: ["1101", "1102"] } };
const harmonyMoon = { name: "Harmony Moon", id: 1037, activity: { active_members: 0, last_played_at: null } };
const phoenixA = { name: "Phoenix", id: 10, activity: { active_members: 3 } };
const phoenixB = { name: "Phoenix", id: 11, activity: { active_members: 0 } };
const camp = { name: "Camp Chaos", id: 5678, tags: ["Social", "Inactive"], activity: { active_members: 2 } };

// A row of war.app's Tournament Invite From Clan screen, as its client code (6.09) builds it.
function clanRowHtml(n, name, id) {
    const s = n ? `_${n}` : "";
    const icon = id ? `<div class="ujsGameObject ujsBtn ujsImg" id="ujs_ClanIcon${s}"><a class="btn ujsInner ujsBtnInner" href="/Clans/?ID=${id}" id="ujs_ClanIcon${s}_btn"></a></div>` : "";
    return `<div class="ujsGameObject" id="ujs_ClanRow${s}" style="left: 3px; bottom: ${1000 - 30 * n}px;">${icon}
        <div class="ujsGameObject ujsText" id="ujs_NameLabel${s}"><div class="ujsInner ujsTextInner" id="ujs_NameLabel${s}_tmp">${name}</div></div>
        <div class="ujsGameObject" id="ujs_Spacer${s}"></div>
        <div class="ujsGameObject ujsBtn ujsImg" id="ujs_Button_${700 + n}" style="left: 380px;"><a class="btn ujsInner ujsBtnInner" href="#" id="ujs_Button_${700 + n}_btn">Invite from Clan</a></div></div>`;
}

test("the lookup keys clans by ID, and by name only where no other clan has that name", () => {
    const ctx = load(["clanActivityLookup", "clanEntryFor"], LOOKUP_GLOBALS);
    const lookup = ctx.clanActivityLookup(clansData([mythBusters, harmonyMoon, phoenixA, phoenixB, camp]), NOW);
    assert.equal(lookup.days, 30);
    const myth = ctx.clanEntryFor(lookup, { id: "662", name: "Myth Busters" });
    assert.equal(myth.activity.active_members, 15);
    assert.deepEqual(plain(myth.tags), ["Clan Wars", "Competitive"]);
    assert.equal(ctx.clanEntryFor(lookup, { id: null, name: "Camp Chaos" }).activity.active_members, 2);
    assert.equal(ctx.clanEntryFor(lookup, { id: null, name: "Phoenix" }), null, "a shared name matches neither clan");
    assert.equal(ctx.clanEntryFor(lookup, { id: "10", name: "Phoenix" }).activity.active_members, 3);
    assert.deepEqual(plain(ctx.clanEntryFor(lookup, { id: "1037", name: "Harmony Moon" }).tags), [], "a clan without tags has an empty list");
    assert.equal(ctx.clanEntryFor(lookup, { id: "999", name: "Camp Chaos" }), null, "a row with an ID never falls back to its name");
    assert.equal(ctx.clanEntryFor(lookup, { id: null, name: "Unknown" }), null);
});

test("only tags some clan has get a list, in a fixed order, and tags the script doesn't know are left out", () => {
    const ctx = load(["clanActivityLookup"], LOOKUP_GLOBALS);
    assert.deepEqual(plain(ctx.clanActivityLookup(clansData([camp, mythBusters]), NOW).tags), ["Competitive", "Social"], "Inactive isn't a list");
    assert.deepEqual(plain(ctx.clanActivityLookup(clansData([harmonyMoon]), NOW).tags), [], "no tags yet: no tag lists");
});

test("counts older than 3 days, or a response without them, give no lookup", () => {
    const ctx = load(["clanActivityLookup"], LOOKUP_GLOBALS);
    assert.equal(ctx.clanActivityLookup(clansData([mythBusters], "2026-11-27T12:00:00Z"), NOW), null);
    assert.equal(ctx.clanActivityLookup({ clans: [{ name: "Myth Busters", players: 44 }] }, NOW), null);
    assert.equal(ctx.clanActivityLookup(null, NOW), null);
    assert.ok(ctx.clanActivityLookup(clansData([mythBusters], "2026-11-29T19:00:00Z"), NOW));
});

test("a row reads as the clan's ID from its icon link, and its name", () => {
    const { dom, $ } = createDom(`<div id="ujs_ClansContainer">${clanRowHtml(0, "Myth Busters", 662)}${clanRowHtml(1, "Camp Chaos", null)}</div>`,
        "https://war.app/MultiPlayer/Tournament?ID=66890");
    const ctx = load(["clanRowInfo", "clanRowName"], domGlobals(dom, $));
    assert.deepEqual(plain(ctx.clanRowInfo($("#ujs_ClanRow")[0])), { id: "662", name: "Myth Busters" });
    assert.deepEqual(plain(ctx.clanRowInfo($("#ujs_ClanRow_1")[0])), { id: null, name: "Camp Chaos" });
    $("[id^='ujs_NameLabel']").each(function (i) {
        this.id = "ujs_Text_" + (43 + i);
    });
    assert.equal(ctx.clanRowInfo($("#ujs_ClanRow")[0]).name, "Myth Busters", "the name's element as war.app 6.10 calls it");
    assert.deepEqual(plain(ctx.clanRowInfo($("#ujs_ClanRow_1")[0])), { id: null, name: "Camp Chaos" });
});

test("the Active list puts clans with active members first, most first, then latest played; the rest keep war.app's order", () => {
    const ctx = load(["clanListOrder"]);
    const rows = [
        { activity: null, bottom: 1000 },
        { activity: { active_members: 4, last_played_at: "2026-12-01T10:00:00Z" }, bottom: 970 },
        { activity: { active_members: 0 }, bottom: 940 },
        { activity: { active_members: 15 }, bottom: 910 },
        { activity: { active_members: 4, last_played_at: "2026-12-01T16:00:00Z" }, bottom: 880 },
        { activity: null, bottom: 850 }
    ];
    assert.deepEqual(plain(ctx.clanListOrder(rows, "active")), [3, 4, 1, 0, 2, 5]);
    assert.deepEqual(plain(ctx.clanListOrder([rows[5], rows[0], rows[3]], "active")), [2, 1, 0], "war.app's order is by bottom, not by element order");
});

test("a tag list puts the clans with that tag first, most active first, even those with no active members", () => {
    const ctx = load(["clanListOrder"]);
    const rows = [
        { activity: { active_members: 20 }, tags: ["Clan Wars"], bottom: 1000 },
        { activity: { active_members: 0 }, tags: ["Diplo"], bottom: 970 },
        { activity: null, tags: [], bottom: 940 },
        { activity: { active_members: 5 }, tags: ["Diplo", "Social"], bottom: 910 },
        { activity: { active_members: 8 }, tags: [], bottom: 880 }
    ];
    assert.deepEqual(plain(ctx.clanListOrder(rows, "Diplo")), [3, 1, 0, 2, 4]);
    assert.deepEqual(plain(ctx.clanListOrder(rows, "Social")), [3, 0, 1, 2, 4]);
});

test("a clan's hover text says what its members play", () => {
    const ctx = load(["clanActivityTitle"], { CLAN_ACTIVITY_SOURCES: [["series", "community series"], ["tournaments", "tournaments"], ["ladders", "war.app ladders"],
        ["seasonal", "Seasonal Ladder"], ["mtl", "MTL"], ["awp", "AWP World Tour"]] });
    assert.equal(ctx.clanActivityTitle(mythBusters.activity, 30),
        "15 members played outside Clan Wars in the last 30 days (community series 8, war.app ladders 7, AWP World Tour 5). Counts from custom.wl-stats.com.");
    assert.equal(ctx.clanActivityTitle({ active_members: 1 }, 30), "1 member played outside Clan Wars in the last 30 days. Counts from custom.wl-stats.com.");
});

const SOURCES = [["series", "community series"], ["tournaments", "tournaments"], ["ladders", "war.app ladders"],
    ["seasonal", "Seasonal Ladder"], ["mtl", "MTL"], ["awp", "AWP World Tour"]];

test("the tag lists are hidden for now: only Active and Clan Wars, whatever tags clans have", () => {
    const tags = JSON.parse(/var CLAN_LIST_TAGS = (\[[^\]]*\]);/.exec(source)[1]);
    const ctx = load(["clanActivityLookup", "clanLists"], { ...LOOKUP_GLOBALS, CLAN_LIST_TAGS: tags });
    const lookup = ctx.clanActivityLookup(clansData([mythBusters, camp, { name: "Diplo Club", id: 2, tags: ["Diplo"] }]), NOW);
    assert.deepEqual(plain(ctx.clanLists(lookup).map((item) => item[0])), ["active", "clanwars"]);
});

test("the lists are Active, Clan Wars, then each tag some clan has", () => {
    const ctx = load(["clanLists"]);
    assert.deepEqual(plain(ctx.clanLists({ days: 30, tags: ["Diplo"] }).map((item) => item.slice(0, 2))),
        [["active", "Active"], ["clanwars", "Clan Wars"], ["Diplo", "Diplo"]]);
    assert.deepEqual(plain(ctx.clanLists(null).map((item) => item[0])), ["active", "clanwars"]);
});

// war.app's Clans page, /Clans/List.
function clansPage(clans) {
    const items = clans.map((clan) => `<li>
            <a href="/Clans/?ID=${clan.id}">
                <img src="https://warappcdn.com/s3/Data/Clans/${clan.id}/Icon/1.png">
                ${clan.name}
            </a>
        </li>`).join("");
    const { dom, $ } = createDom(`<div class="container bg-gray p-4 mt-3 mb-5" id="AutoContainer"><h1>Clans</h1>
        <a href="Join">Join a clan</a> | <a href="Create">Create your own clan</a><ul>${items}</ul></div>`, "https://war.app/Clans/List");
    return { dom, $ };
}

test("the Clans page tags active clans, puts them first, and switches between lists", () => {
    const quiet = { name: "Quiet", id: 1, activity: { active_members: 0 } };
    const diplo = { name: "Diplo Club", id: 2, tags: ["Diplo"], activity: { active_members: 1 } };
    const { dom, $ } = clansPage([quiet, mythBusters, diplo, camp]);
    const globals = { ...domGlobals(dom, $), ...LOOKUP_GLOBALS, CLAN_ACTIVITY_SOURCES: SOURCES };
    const lookup = load(["clanActivityLookup"], globals).clanActivityLookup(clansData([quiet, mythBusters, diplo, camp]), NOW);
    const ctx = load(["setupClanListLists", "clanEntryFor", "clanListOrder", "clanActivityTitle", "clanLists"], {
        ...globals, fetchClanLookup: () => $.Deferred().resolve(lookup).promise()
    });
    ctx.setupClanListLists();
    const names = () => $("#AutoContainer li").map(function () {
        return $(this).find("a").text().trim() + ($(this).find(".tuydClanListActive").length ? " · " + $(this).find(".tuydClanListActive").text() : "");
    }).get();
    const buttons = () => $(".tuydClanListBtn").map(function () {
        return $(this).text() + ($(this).hasClass("btn-primary") ? "*" : "");
    }).get();
    assert.deepEqual(names(), ["Myth Busters · 15 active", "Camp Chaos · 2 active", "Diplo Club · 1 active", "Quiet"]);
    assert.deepEqual(buttons(), ["Active*", "Clan Wars", "Competitive", "Diplo", "Social"]);
    assert.match($(".tuydClanListActive").first().attr("title"), /^15 members played outside Clan Wars/);
    $(".tuydClanListBtn[data-list='clanwars']")[0].click();
    assert.deepEqual(names(), ["Quiet", "Myth Busters · 15 active", "Diplo Club · 1 active", "Camp Chaos · 2 active"]);
    $(".tuydClanListBtn[data-list='Diplo']")[0].click();
    assert.deepEqual(names().slice(0, 2), ["Diplo Club · 1 active", "Quiet"]);
    assert.deepEqual(buttons(), ["Active", "Clan Wars", "Competitive", "Diplo*", "Social"]);
});

test("the Clans page says so when the clan activity can't be loaded", () => {
    const { dom, $ } = clansPage([mythBusters]);
    const ctx = load(["setupClanListLists"], { ...domGlobals(dom, $), fetchClanLookup: () => $.Deferred().resolve(null).promise() });
    ctx.setupClanListLists();
    assert.match($("#clanListLists").text(), /couldn't be loaded/);
    assert.equal($(".tuydClanListBtn").length, 0);
});

// war.app's Tournament Invite From Clan screen, with the parts the script reads.
function inviteFromClanScene(clans) {
    const rows = clans.map(([name, id], i) => {
        const s = i ? `_${i}` : "";
        return `<div class="ujsGameObject" id="ujs_ClanRow${s}" style="left: 3px; bottom: ${1000 - 37 * i}px;">
            <div class="ujsGameObject" id="ujs_ClanIcon${s}"><a class="btn ujsInner ujsBtnInner" href="/Clans/?ID=${id}"></a></div>
            <div class="ujsGameObject ujsText" id="ujs_NameLabel${s}"><div class="ujsInner ujsTextInner">${name}</div></div>
            <div class="ujsGameObject ujsBtn" id="ujs_Button_${700 + i}" style="left: 380px;"><a class="btn ujsInner ujsBtnInner" href="#">Invite from Clan</a></div></div>`;
    }).join("");
    return createDom(`<div id="ujs_TournamentInviteFromClanScene"><div id="ujs_Center"><div id="ujs_MessageScroller" style="left: 2px; bottom: 2px;">
        <div id="ujs_Viewport" style="width: 500px; height: 400px;"><div id="ujs_Content"><div id="ujs_ClansContainer">${rows}</div></div></div></div></div></div>`,
    "https://war.app/MultiPlayer/Tournament?ID=66890");
}

test("the clan activity starts loading on the Forward Invites screen, while war.app still fetches its clans", () => {
    const { dom, $ } = createDom(`<div id="ujs_TournamentForwardInvitesScene"><div id="ujs_Center"><div id="ujs_AddClanBtn">
        <a class="btn ujsInner ujsBtnInner" id="ujs_AddClanBtn_btn" href="#">Invite from a Clan</a></div></div></div>`,
    "https://war.app/MultiPlayer/Tournaments/Forward?ID=66906");
    let fetches = 0;
    const ctx = load(["setupInviteClanLists", "ujsElement", "shownUjsElement", "inviteRowPart", "warappArt", "addCSS", "addTournamentButtonStyles",
        "clanLists", "clanEntryFor", "clanRowInfo", "clanRowName", "clanRowKey", "clanListOrder", "clanActivityTitle", "clanInvitePlan"], {
        ...domGlobals(dom, $), setTimeout, log: () => {}, CLAN_ACTIVITY_SOURCES: SOURCES,
        fetchClanLookup: () => {
            fetches += 1;
            return $.Deferred().promise();
        }
    });
    ctx.setupInviteClanLists();
    assert.equal(fetches, 1);
    assert.equal($(".tuydClanBar").length, 0);
});

test("the clan activity is kept for a day, shared by every tab", async () => {
    const { dom, $ } = createDom("", "https://war.app/Clans/List");
    const url = "https://custom.wl-stats.com/api/v1/clans";
    const requests = [];
    $.ajax = (options) => {
        requests.push(options.url);
        return $.Deferred().resolve(clansData([mythBusters], new Date().toISOString())).promise();
    };
    const day = Function("return " + /var CLAN_ACTIVITY_CACHE_MS = ([^;]+);/.exec(source)[1])();
    assert.equal(day, 24 * 60 * 60 * 1000);
    const ctx = load(["fetchClanLookup", "fetchWlStats", "clanActivityLookup"], {
        ...domGlobals(dom, $), ...LOOKUP_GLOBALS, localStorage: dom.window.localStorage, log: () => {},
        CUSTOM_SITE: "https://custom.wl-stats.com", WL_STATS_CACHE_MS: 60 * 60 * 1000, CLAN_ACTIVITY_CACHE_MS: day
    });
    let found;
    ctx.fetchClanLookup().done((lookup) => { found = lookup; });
    await flush();
    assert.ok(found && found.byId[662], "the answer is read");
    const key = "tidyUpYourDashboard.wlStats:" + url;
    assert.equal(dom.window.sessionStorage.getItem(key), null, "not kept in this tab alone");
    const entry = JSON.parse(dom.window.localStorage.getItem(key));
    dom.window.localStorage.setItem(key, JSON.stringify({ ...entry, at: Date.now() - 23 * 60 * 60 * 1000 }));
    ctx.fetchClanLookup();
    await flush();
    assert.equal(requests.length, 1, "a 23-hour-old answer is used");
    dom.window.localStorage.setItem(key, JSON.stringify({ ...entry, at: Date.now() - day - 1 }));
    ctx.fetchClanLookup();
    await flush();
    assert.equal(requests.length, 2, "a day-old answer is fetched again");
});

test("the Invite from Clan screen draws its lists when the clan activity is already cached", async () => {
    const { dom, $ } = inviteFromClanScene([["Quiet", 1], ["Myth Busters", 662]]);
    const lookup = load(["clanActivityLookup"], LOOKUP_GLOBALS).clanActivityLookup(clansData([{ name: "Quiet", id: 1, activity: { active_members: 0 } }, mythBusters]), NOW);
    let fetches = 0;
    const ctx = load(["setupInviteClanLists", "ujsElement", "shownUjsElement", "inviteRowPart", "warappArt", "addCSS", "addTournamentButtonStyles",
        "clanLists", "clanEntryFor", "clanRowInfo", "clanRowName", "clanRowKey", "clanListOrder", "clanActivityTitle", "clanInvitePlan"], {
        ...domGlobals(dom, $), setTimeout, log: () => {}, CLAN_ACTIVITY_SOURCES: SOURCES,
        fetchClanLookup: () => {
            fetches += 1;
            return $.Deferred().resolve(lookup).promise();
        }
    });
    ctx.setupInviteClanLists();
    assert.equal(fetches, 1);
    assert.deepEqual($(".tuydClanList").map(function () {
        return $(this).text() + ($(this).hasClass("tuydClanPicked") ? "*" : "");
    }).get(), ["Active*", "Clan Wars", "Competitive"]);
    assert.equal($("#ujs_ClanRow_1 .tuydClanActive").text(), "15 active");
    assert.equal($("#ujs_ClanRow_1")[0].style.translate, "0px -37px", "Myth Busters moves up to the top row");
    assert.equal($("#ujs_ClanRow")[0].style.translate, "0px 37px");
    $(".tuydClanList[data-list='clanwars']")[0].click();
    assert.equal($("#ujs_ClanRow_1")[0].style.translate, "");
});

// War.app gives a name a box a little wider than its text, and sets pre-wrap on the element itself. A box made
// narrower than its text wraps it, unless it is kept on one line.
test("a clan name too long for the room left of its count is cut short, stays so, and only that one", async (t) => {
    const { dom, $ } = inviteFromClanScene([["Harmony Real Time Ninjas", 1], ["Myth Busters", 662], ["Fifth Column", 3]]);
    const lookup = load(["clanActivityLookup"], LOOKUP_GLOBALS).clanActivityLookup(clansData([
        { name: "Harmony Real Time Ninjas", id: 1, activity: { active_members: 10 } }, mythBusters, { name: "Fifth Column", id: 3, activity: { active_members: 3 } }]), NOW);
    const { HTMLElement, Range } = dom.window;
    const rect = (left, width) => ({ left, right: left + width, width, top: 0, bottom: 18, height: 18 });
    const natural = { "Harmony Real Time Ninjas": 163, "Myth Busters": 90, "Fifth Column": 153 };
    const names = $(".ujsTextInner").filter((i, el) => natural[el.textContent]);
    names.each((i, el) => {
        el.style.width = natural[el.textContent] + 3 + "px";
        el.style.whiteSpace = "pre-wrap";
    });
    const boxWidth = (el) => Math.min(parseFloat(el.style.width), parseFloat(el.style.maxWidth) || Infinity);
    const textWidth = (el) => el.classList.contains("tuydClanNameCut") ? natural[el.textContent] : Math.min(natural[el.textContent], boxWidth(el));
    HTMLElement.prototype.getBoundingClientRect = function () {
        if (this.classList.contains("tuydClanActive")) return rect(200, 60);
        return names.is(this) ? rect(40, boxWidth(this)) : rect(0, 0);
    };
    Range.prototype.getBoundingClientRect = function () {
        return rect(40, textWidth(this.startContainer));
    };
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get() { return names.is(this) ? Math.ceil(boxWidth(this)) : 0; } });
    let ended = false;
    t.after(() => { ended = true; });
    let css = "";
    const ctx = load(["setupInviteClanLists", "ujsElement", "shownUjsElement", "inviteRowPart", "warappArt", "addTournamentButtonStyles",
        "clanLists", "clanEntryFor", "clanRowInfo", "clanRowName", "clanRowKey", "clanListOrder", "clanActivityTitle", "clanInvitePlan"], {
        ...domGlobals(dom, $), log: () => {}, CLAN_ACTIVITY_SOURCES: SOURCES,
        setTimeout: (run, ms) => setTimeout(() => ended || run(), ms), addCSS: (text) => { css += text; },
        fetchClanLookup: () => $.Deferred().resolve(lookup).promise()
    });
    ctx.setupInviteClanLists();
    const [long, short, fits] = names.get();
    let changes = 0;
    new dom.window.MutationObserver((records) => { changes += records.length; }).observe(long, { attributes: true, attributeFilter: ["class"] });
    for (let i = 0; i < 4; i++) {
        long.parentElement.style.zIndex = String(i);
        await new Promise((resolve) => setTimeout(resolve, 70));
        assert.ok(long.classList.contains("tuydClanNameCut"), "still cut after check " + i);
    }
    assert.equal(changes, 0, "it doesn't flicker between cut and whole");
    assert.equal(long.style.maxWidth, "154px", "it ends 6px before the count");
    assert.equal(long.title, "Harmony Real Time Ninjas");
    assert.match(css, /\.tuydClanNameCut \{[^}]*white-space: nowrap !important/, "war.app's own pre-wrap would win otherwise");
    [short, fits].forEach((name) => {
        assert.ok(!name.classList.contains("tuydClanNameCut"), name.textContent + " has room");
        assert.equal(name.style.maxWidth, "");
    });
});

test("the clan list is widened where the window has room for it, and goes back to war.app's width where it hasn't", async (t) => {
    const { dom, $ } = inviteFromClanScene([["Quiet", 1], ["Myth Busters", 662]]);
    const lookup = load(["clanActivityLookup"], LOOKUP_GLOBALS).clanActivityLookup(clansData([mythBusters]), NOW);
    $("#ujs_ClansContainer").before('<div id="ujs_DialogBackgroundForDropShadow"><div id="ujs_DialogBackgroundForDropShadow_img" style="width: 487px;"></div></div>');
    let windowWidth = 1000;
    Object.defineProperty(dom.window.document.documentElement, "clientWidth", { configurable: true, get: () => windowWidth });
    let ended = false;
    t.after(() => { ended = true; });
    const ctx = load(["setupInviteClanLists", "ujsElement", "shownUjsElement", "inviteRowPart", "warappArt", "addCSS", "addTournamentButtonStyles",
        "clanLists", "clanEntryFor", "clanRowInfo", "clanRowName", "clanRowKey", "clanListOrder", "clanActivityTitle", "clanInvitePlan"], {
        ...domGlobals(dom, $), log: () => {}, CLAN_ACTIVITY_SOURCES: SOURCES,
        setTimeout: (run, ms) => setTimeout(() => ended || run(), ms),
        fetchClanLookup: () => $.Deferred().resolve(lookup).promise()
    });
    ctx.setupInviteClanLists();
    const state = () => [$("#ujs_MessageScroller").hasClass("tuydClanWide"), $("#ujs_Viewport")[0].style.minWidth,
        $("#ujs_DialogBackgroundForDropShadow_img")[0].style.minWidth, $(".tuydClanBar")[0].style.left, $(".tuydClanActive")[0].style.left];
    assert.deepEqual(state(), [true, "600px", "587px", "564px", "472px"]);
    assert.equal($("#ujs_Viewport")[0].style.width, "500px", "war.app's own width is left alone");
    let changes = 0;
    new dom.window.MutationObserver((records) => { changes += records.length; })
        .observe($("#ujs_TournamentInviteFromClanScene")[0], { attributes: true, attributeFilter: ["style"], subtree: true });
    await new Promise((resolve) => setTimeout(resolve, 150));
    assert.equal(changes, 0, "it settles");

    windowWidth = 733;
    $("#ujs_MessageScroller")[0].style.bottom = "3px";
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.deepEqual(state(), [false, "", "", "514px", "372px"]);
});

test("an answer kept from before the site sent the active players' IDs is fetched again", async () => {
    const { dom, $ } = createDom("", "https://war.app/Clans/List");
    const url = "https://custom.wl-stats.com/api/v1/clans";
    const updated = new Date().toISOString();
    dom.window.localStorage.setItem("tidyUpYourDashboard.wlStats:" + url, JSON.stringify({ at: Date.now() - 60000, data: clansData([phoenixA], updated) }));
    let requests = 0;
    $.ajax = () => {
        requests += 1;
        return $.Deferred().resolve(clansData([mythBusters], updated)).promise();
    };
    const ctx = load(["fetchClanLookup", "fetchWlStats", "clanActivityLookup"], {
        ...domGlobals(dom, $), ...LOOKUP_GLOBALS, localStorage: dom.window.localStorage, log: () => {},
        CUSTOM_SITE: "https://custom.wl-stats.com", WL_STATS_CACHE_MS: 60 * 60 * 1000, CLAN_ACTIVITY_CACHE_MS: 24 * 60 * 60 * 1000
    });
    let found;
    ctx.fetchClanLookup().done((lookup) => { found = lookup; });
    await flush();
    assert.equal(requests, 1);
    assert.equal(found.players, true);
});
