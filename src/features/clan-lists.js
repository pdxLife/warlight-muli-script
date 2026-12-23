var CLAN_ACTIVITY_MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000;
var CLAN_ACTIVITY_CACHE_MS = 24 * 60 * 60 * 1000;
// Hidden for now; the lists were "Competitive", "Diplo", "Social".
var CLAN_LIST_TAGS = [];

// War.app puts a clan's ID on the page only as its icon's link, so a clan without an icon is matched by name,
// unless two clans share that name.
function clanActivityLookup(data, now) {
    var updated = data && Date.parse(data.activity_updated_at);
    if (!data || !Array.isArray(data.clans) || !updated || now - updated > CLAN_ACTIVITY_MAX_AGE_MS) {
        return null;
    }
    var byId = {};
    var byName = {};
    var used = {};
    var players = false;
    data.clans.forEach(function (clan) {
        if (!clan) {
            return;
        }
        var entry = { activity: clan.activity || null, tags: Array.isArray(clan.tags) ? clan.tags : [] };
        players = players || !!(entry.activity && entry.activity.player_ids);
        entry.tags.forEach(function (tag) {
            used[tag] = true;
        });
        if (clan.id != null) {
            byId[clan.id] = entry;
        }
        var name = String(clan.name || "").trim();
        if (name) {
            byName[name] = Object.prototype.hasOwnProperty.call(byName, name) ? null : entry;
        }
    });
    return {
        byId: byId,
        byName: byName,
        days: data.activity_window_days || 30,
        players: players,
        tags: CLAN_LIST_TAGS.filter(function (tag) {
            return used[tag];
        })
    };
}

function clanEntryFor(lookup, info) {
    if (!lookup || !info) {
        return null;
    }
    if (info.id) {
        return lookup.byId[info.id] || null;
    }
    return Object.prototype.hasOwnProperty.call(lookup.byName, info.name) ? lookup.byName[info.name] : null;
}

// An answer kept from before custom.wl-stats.com sent the active players' IDs is fetched again.
function fetchClanLookup() {
    var fetchLookup = function (maxAgeMs) {
        return fetchWlStats(CUSTOM_SITE + "/api/v1/clans", maxAgeMs, localStorage).then(function (data) {
            return clanActivityLookup(data, Date.now());
        });
    };
    return fetchLookup(CLAN_ACTIVITY_CACHE_MS).then(function (lookup) {
        return lookup && !lookup.players ? fetchLookup(1) : lookup;
    }).then(null, function (xhr) {
        log("Error loading custom.wl-stats.com clan activity: " + (xhr && xhr.statusText));
        return $.Deferred().reject(xhr);
    });
}

function clanLists(lookup) {
    return [
        ["active", "Active", "Clans whose members played outside Clan Wars in the last " + (lookup ? lookup.days : 30) + " days first, most active first"],
        ["clanwars", "Clan Wars", "War.app's own order"]
    ].concat((lookup ? lookup.tags : []).map(function (tag) {
        return [tag, tag, "Clans tagged " + tag + " on custom.wl-stats.com first, most active first"];
    }));
}

// The clan's name is the row's first text: war.app calls it ujs_Text_5 since 6.10, ujs_NameLabel before.
function clanRowName(row) {
    return $(row).children("[id^='ujs_Text'], [id^='ujs_NameLabel']").first().find(".ujsTextInner")[0] || null;
}

function clanRowInfo(row) {
    var link = $(row).find("a[href*='Clans/?ID=']").attr("href") || "";
    var id = /[?&]ID=(\d+)/i.exec(link);
    var name = $(clanRowName(row)).text().replace(/\s+/g, " ").trim();
    return { id: id ? id[1] : null, name: name };
}

function clanRowKey(info) {
    return info.id || "name:" + info.name;
}

// Row indexes from the top of the list down. "active" puts clans with active members first; a tag puts the
// clans with that tag first. Either way the most active lead, and the rest keep war.app's order.
function clanListOrder(rows, list) {
    var byTop = rows.map(function (row, index) {
        return index;
    }).sort(function (a, b) {
        return rows[b].bottom - rows[a].bottom;
    });
    var place = {};
    byTop.forEach(function (index, i) {
        place[index] = i;
    });
    var active = function (row) {
        return row.activity && row.activity.active_members > 0 ? row.activity.active_members : 0;
    };
    var last = function (row) {
        return (row.activity && Date.parse(row.activity.last_played_at)) || 0;
    };
    var leads = function (row) {
        return list === "active" ? active(row) > 0 : (row.tags || []).indexOf(list) >= 0;
    };
    return byTop.slice().sort(function (a, b) {
        var ra = rows[a];
        var rb = rows[b];
        if (leads(ra) !== leads(rb)) {
            return leads(ra) ? -1 : 1;
        }
        if (leads(ra)) {
            if (active(ra) !== active(rb)) {
                return active(rb) - active(ra);
            }
            if (last(ra) !== last(rb)) {
                return last(rb) - last(ra);
            }
        }
        return place[a] - place[b];
    });
}

var CLAN_ACTIVITY_SOURCES = [
    ["series", "community series"],
    ["tournaments", "tournaments"],
    ["ladders", "war.app ladders"],
    ["seasonal", "Seasonal Ladder"],
    ["mtl", "MTL"],
    ["awp", "AWP World Tour"]
];

function clanActivityTitle(activity, days) {
    var count = activity.active_members;
    var sources = CLAN_ACTIVITY_SOURCES.filter(function (source) {
        return activity.by_source && activity.by_source[source[0]] > 0;
    }).map(function (source) {
        return source[1] + " " + activity.by_source[source[0]];
    });
    return count + (count === 1 ? " member" : " members") + " played outside Clan Wars in the last " + days + " days" +
        (sources.length ? " (" + sources.join(", ") + ")" : "") + ". Counts from custom.wl-stats.com.";
}

// War.app's Tournament Invite From Clan screen (Forward Invites → Invite from Clan). Rows move with `translate`,
// as in the level sort of the next screen, so war.app's own `bottom` stays the truth when it lays them out again.
// War.app's rows and button wrappers have no height (only a button's inner link has a size), so a tag is lined
// up with the row's Invite from Clan button by measuring that link.
function setupInviteClanLists() {
    var extra = 100;
    addTournamentButtonStyles();
    addCSS(`
        .tuydClanWide { translate: -${extra / 2}px; }
        .tuydClanWide [id^='ujs_ClanRow'] > [id^='ujs_Button'] { translate: ${extra}px; }
        .tuydClanBar { position: absolute; width: 170px; display: flex; flex-direction: column; gap: 6px; pointer-events: auto; color: #babbbb; font-size: 13px; }
        .tuydClanBar .tuydPtButton { position: static; text-align: center; }
        .tuydClanBar .tuydPtButton.tuydClanPicked { box-shadow: 0 0 0 2px #e8e8e8; }
        .tuydClanBar .tuydClanStatus:empty { display: none; }
        .tuydClanActive { position: absolute; transform: translateX(-100%); padding: 0 5px; border-radius: 3px; background: rgba(0, 0, 0, 0.6);
            color: #8fd17f; font-size: 12px; line-height: 18px; white-space: nowrap; pointer-events: auto; cursor: default; margin: 0; font-weight: normal; }
        .tuydClanActive input { width: 13px; height: 13px; margin: 0 5px 0 0; vertical-align: -2px; cursor: pointer; accent-color: #2f8f3a; }
        .tuydClanInvite { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
        .tuydClanBar .tuydPtButton.tuydClanInviteOff { opacity: 0.5; cursor: default; filter: none; }
        .tuydClanRun { position: fixed; top: 70px; left: 50%; transform: translateX(-50%); z-index: 2000; display: flex; align-items: center; gap: 12px;
            width: max-content; max-width: 90vw; padding: 8px 12px; border: 1px solid #555; border-radius: 4px; background: #1f1f1f; color: #e0e0e0; font-size: 14px; }
        .tuydClanRun .tuydPtButton { position: static; flex: none; }
        .tuydClanNameCut { overflow: hidden; white-space: nowrap !important; pointer-events: auto;
            -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 18px), transparent); mask-image: linear-gradient(to right, #000 calc(100% - 18px), transparent); }
    `);
    var lookup = null;
    var loading = null;
    var failed = false;
    var list = "active";
    var timer = null;
    var watched = null;
    var unticked = {};
    var listed = [];
    var inviting = false;
    var parts = function () {
        var scene = ujsElement("TournamentInviteFromClanScene");
        if (!scene || !shownUjsElement(scene)) {
            return null;
        }
        var container = $(inviteRowPart(scene, "ClansContainer"));
        var scroller = container.closest("[id^='ujs_MessageScroller']");
        var viewport = scroller.children("[id^='ujs_Viewport']");
        if (!container.length || !viewport.length) {
            return null;
        }
        var rows = container.children().filter(function () {
            return /^ujs_ClanRow(?:_\d+)?$/.test(this.id);
        }).get();
        return { scene: scene, rows: rows, container: container, scroller: scroller, viewport: viewport };
    };
    var place = function (element, prop, value) {
        if (element.style[prop] === "" || Math.abs(parseFloat(element.style[prop]) - value) > 0.5) {
            element.style[prop] = value + "px";
        }
    };
    var textWidth = function (element) {
        var range = document.createRange();
        range.selectNodeContents(element);
        return range.getBoundingClientRect().width;
    };
    // War.app's list is too narrow for long names beside their counts, so it's widened where the window has room
    // for it and the bar. War.app's own left and width stay as they are: it sets them again on every layout.
    var widen = function (found) {
        var left = parseFloat(found.scroller[0].style.left) || 0;
        var width = parseFloat(found.viewport[0].style.width) || 0;
        var right = found.scroller.parent()[0].getBoundingClientRect().left + left + width + extra / 2 + 12 + 170;
        var wide = right <= document.documentElement.clientWidth;
        var around = found.container.parentsUntil(found.viewport);
        found.scroller.toggleClass("tuydClanWide", wide);
        found.viewport.add(around.children("[id$='_img']")).add(around.children("[id^='ujs_DialogBackground']").children("[id$='_img']")).each(function () {
            if (wide) {
                place(this, "minWidth", (parseFloat(this.style.width) || 0) + extra);
            } else if (this.style.minWidth) {
                this.style.minWidth = "";
            }
        });
        return wide;
    };
    // A long clan name runs under its count. War.app's text is a flex box, which can't end in an ellipsis, so
    // the name fades out instead. The text itself is measured, as cutting changes its box and scrollWidth, and
    // a name that fits once cut would flicker between cut and whole.
    var fitName = function (row, tag) {
        var name = clanRowName(row);
        if (!name) {
            return;
        }
        var box = tag && name.getBoundingClientRect();
        var limit = tag && tag.getBoundingClientRect().left - 6;
        var cut = tag && box.width && box.left + textWidth(name) > limit;
        if (!cut) {
            if ($(name).hasClass("tuydClanNameCut")) {
                $(name).removeClass("tuydClanNameCut").removeAttr("title");
                name.style.maxWidth = "";
            }
            return;
        }
        if (!$(name).hasClass("tuydClanNameCut")) {
            $(name).addClass("tuydClanNameCut").attr("title", $(name).text().trim());
        }
        place(name, "maxWidth", Math.max(0, limit - box.left));
    };
    var setText = function (element, text) {
        if (element.text() !== text) {
            element.text(text);
        }
    };
    var load = function () {
        if (loading) {
            return;
        }
        // A cached answer comes back at once and calls check() again, so the flag goes up first.
        loading = true;
        fetchClanLookup().done(function (found) {
            lookup = found;
            failed = !lookup;
        }).fail(function () {
            failed = true;
        }).always(function () {
            check();
        });
    };
    var drawButtons = function (panel) {
        var wanted = clanLists(lookup);
        var key = wanted.map(function (item) {
            return item[0];
        }).join("|");
        var box = panel.find(".tuydClanLists");
        if (box.attr("data-lists") !== key) {
            box.attr("data-lists", key).empty();
            wanted.forEach(function (item) {
                $('<a href="#" class="tuydPtButton tuydClanList"></a>').attr("data-list", item[0]).text(item[1])
                    .attr("title", item[2] + " (Muli's Userscript)").appendTo(box);
            });
        }
        box.toggle(!!lookup);
        box.children().each(function () {
            $(this).toggleClass("tuydClanPicked", $(this).attr("data-list") === list);
        });
    };
    var refresh = function (found) {
        var wide = widen(found);
        var host = found.scroller.parent();
        var panel = host.children(".tuydClanBar");
        if (!panel.length) {
            $(".tuydClanBar").remove();
            panel = $('<div class="tuydClanBar"><div>Show first:</div><div class="tuydClanLists" style="display: contents"></div>' +
                '<div class="tuydClanInvite"><div>Active players:</div>' +
                '<a href="#" class="tuydPtButton tuydClanInviteAll" title="Tick every clan with active players, or none (Muli\'s Userscript)">Select none</a>' +
                '<a href="#" class="tuydPtButton tuydClanInviteGo" title="Invite the active players of the ticked clans to this tournament (Muli\'s Userscript)">Invite active</a></div>' +
                '<div class="tuydClanStatus"></div></div>').appendTo(host);
            var art = warappArt(found.scene);
            if (art["--tuyd-button"]) {
                panel[0].style.setProperty("--tuyd-button", art["--tuyd-button"]);
            }
        }
        place(panel[0], "left", (parseFloat(found.scroller[0].style.left) || 0) + (parseFloat(found.viewport[0].style.width) || 0) + 12 + (wide ? extra / 2 : 0));
        place(panel[0], "top", -((parseFloat(found.scroller[0].style.bottom) || 0) + (parseFloat(found.viewport[0].style.height) || 0)));
        if (lookup && list !== "active" && list !== "clanwars" && lookup.tags.indexOf(list) < 0) {
            list = "active";
        }
        drawButtons(panel);
        panel.children().first().toggle(!!lookup);
        setText(panel.find(".tuydClanStatus"), failed ? "Clan activity couldn't be loaded from custom.wl-stats.com." :
            lookup ? "" : "Loading clan activity…");
        var rows = found.rows.map(function (row) {
            var info = clanRowInfo(row);
            var entry = clanEntryFor(lookup, info);
            return { element: row, key: clanRowKey(info), name: info.name, activity: entry && entry.activity, tags: entry ? entry.tags : [], bottom: parseFloat(row.style.bottom) || 0 };
        });
        var tagged = rows.filter(function (row) {
            var tag = $(row.element).children(".tuydClanActive");
            if (!row.activity || !(row.activity.active_members > 0)) {
                tag.remove();
                fitName(row.element, null);
                return false;
            }
            if (!tag.length) {
                tag = $('<label class="tuydClanActive"><span></span></label>').appendTo(row.element);
            }
            var tick = tag.children("input");
            if (!(row.activity.player_ids || []).length) {
                tick.remove();
            } else {
                if (!tick.length) {
                    tick = $('<input type="checkbox" class="tuydClanTick">').prependTo(tag);
                }
                tick.attr("data-clan", row.key).prop("checked", !unticked[row.key]);
            }
            setText(tag.children("span"), row.activity.active_members + " active");
            tag.attr("title", clanActivityTitle(row.activity, lookup.days));
            row.tag = tag[0];
            row.button = $(row.element).children().filter(function () {
                return /Invite from Clan/.test($(this).text());
            })[0];
            return true;
        });
        listed = rows;
        var plan = clanInvitePlan(rows, unticked);
        panel.find(".tuydClanInvite").toggle(!!lookup && lookup.players);
        setText(panel.find(".tuydClanInviteAll"), plan.count ? "Select none" : "Select all");
        setText(panel.find(".tuydClanInviteGo"), "Invite active (" + plan.count + ")");
        panel.find(".tuydClanInviteGo").toggleClass("tuydClanInviteOff", !plan.count || inviting);
        tagged.map(function (row) {
            var box = row.element.getBoundingClientRect();
            var link = row.button && $(row.button).children(".ujsBtnInner")[0];
            var button = link && link.getBoundingClientRect();
            return {
                row: row,
                left: row.button ? parseFloat(row.button.style.left) || 0 : (parseFloat(row.element.style.width) || 400) - 154,
                bottom: button && button.height ? box.bottom - button.bottom + (button.height - (row.tag.offsetHeight || 18)) / 2 : null
            };
        }).forEach(function (spot) {
            place(spot.row.tag, "left", spot.left - 8 + (wide ? extra : 0));
            if (spot.bottom !== null) {
                place(spot.row.tag, "bottom", spot.bottom);
            }
            fitName(spot.row.element, spot.row.tag);
        });
        var order = lookup && list !== "clanwars" ? clanListOrder(rows, list) : null;
        var tops = rows.map(function (row) {
            return row.bottom;
        }).sort(function (a, b) {
            return b - a;
        });
        var slot = {};
        (order || []).forEach(function (index, i) {
            slot[index] = tops[i];
        });
        rows.forEach(function (row, i) {
            var up = order ? slot[i] - row.bottom : 0;
            var translate = up ? "0px " + -up + "px" : "";
            if (row.element.style.translate !== translate) {
                row.element.style.translate = translate;
            }
        });
    };
    var check = function () {
        timer = null;
        var found = parts();
        if (!found) {
            $(".tuydClanBar").remove();
            watched = null;
            // War.app takes seconds to fetch and draw its clans after Invite from a Clan, so the activity loads meanwhile.
            if (shownUjsElement(ujsElement("TournamentForwardInvitesScene"))) {
                load();
            }
            return;
        }
        if (watched !== found.scene) {
            watched = found.scene;
            styleObserver.disconnect();
            styleObserver.observe(found.scene, { attributes: true, attributeFilter: ["style"], subtree: true });
        }
        load();
        refresh(found);
    };
    var schedule = function (delay) {
        if (!timer) {
            timer = setTimeout(check, delay);
        }
    };
    var styleObserver = new MutationObserver(function () {
        schedule(50);
    });
    $(document).on("click", ".tuydClanList", function (event) {
        event.preventDefault();
        list = $(this).attr("data-list");
        check();
    }).on("change", ".tuydClanTick", function () {
        unticked[$(this).attr("data-clan")] = !this.checked;
        check();
    }).on("click", ".tuydClanInviteAll", function (event) {
        event.preventDefault();
        var none = clanInvitePlan(listed, unticked).count > 0;
        listed.forEach(function (row) {
            unticked[row.key] = none;
        });
        check();
    }).on("click", ".tuydClanInviteGo", function (event) {
        event.preventDefault();
        var plan = clanInvitePlan(listed, unticked);
        if (inviting || !plan.count || !window.confirm("Invite up to " + plan.count + " active player" + (plan.count === 1 ? "" : "s") + " from " +
            plan.clans.length + " clan" + (plan.clans.length === 1 ? "" : "s") + " to this tournament? Each one is notified by war.app.")) {
            return;
        }
        inviting = true;
        startClanInvites(plan, function () {
            inviting = false;
            check();
        });
    });
    new MutationObserver(function () {
        schedule(200);
    }).observe(document.body, { childList: true, subtree: true });
    check();
}

// war.app's Clans page (/Clans/List) is plain HTML: one list item per clan, each a link with the clan's ID.
function setupClanListLists() {
    var list = $("#AutoContainer ul, .container ul").filter(function () {
        return $(this).children("li").find("a[href*='/Clans/?ID=']").length > 0;
    }).first();
    if (!list.length || $("#clanListLists").length) {
        return;
    }
    var items = list.children("li").get();
    var bar = $('<div id="clanListLists" style="margin: 0 0 12px; display: flex; flex-wrap: wrap; align-items: center; gap: 6px">' +
        '<span>Show first:</span><span class="tuydClanListStatus text-muted">Loading clan activity…</span></div>');
    if ($("#clanSearchBar").length) {
        bar.insertAfter("#clanSearchBar");
    } else {
        bar.insertBefore(list);
    }
    fetchClanLookup().done(function (lookup) {
        if (!lookup) {
            bar.find(".tuydClanListStatus").text("Clan activity couldn't be loaded from custom.wl-stats.com.");
            return;
        }
        bar.find(".tuydClanListStatus").remove();
        var rows = items.map(function (item, i) {
            var link = $(item).find("a[href*='/Clans/?ID=']").first();
            var id = /[?&]ID=(\d+)/i.exec(link.attr("href") || "");
            var entry = clanEntryFor(lookup, { id: id ? id[1] : null, name: link.text().replace(/\s+/g, " ").trim() });
            var activity = entry && entry.activity;
            if (activity && activity.active_members > 0) {
                $('<span class="tuydClanListActive" style="margin-left: 8px; color: #8fd17f; font-size: 12px"></span>')
                    .text(activity.active_members + " active").attr("title", clanActivityTitle(activity, lookup.days)).appendTo(item);
            }
            return { element: item, activity: activity, tags: entry ? entry.tags : [], bottom: items.length - i };
        });
        var show = function (key) {
            var order = key === "clanwars" ? rows.map(function (row, i) {
                return i;
            }) : clanListOrder(rows, key);
            order.forEach(function (i) {
                list[0].appendChild(rows[i].element);
            });
            bar.find(".tuydClanListBtn").each(function () {
                var picked = $(this).attr("data-list") === key;
                $(this).toggleClass("btn-primary", picked).toggleClass("btn-outline-secondary", !picked);
            });
        };
        clanLists(lookup).forEach(function (item) {
            $('<a href="#" class="btn btn-sm tuydClanListBtn"></a>').attr("data-list", item[0]).text(item[1])
                .attr("title", item[2] + " (Muli's Userscript)").appendTo(bar);
        });
        bar.on("click", ".tuydClanListBtn", function (event) {
            event.preventDefault();
            show($(this).attr("data-list"));
        });
        show("active");
    }).fail(function () {
        bar.find(".tuydClanListStatus").text("Clan activity couldn't be loaded from custom.wl-stats.com.");
    });
}
