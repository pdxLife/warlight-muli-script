var TOURNAMENT_INVITE_WAIT_MS = 20000;
var TOURNAMENT_INVITE_PER_PAGE = 50;

function inviteRowLevel(text) {
    var match = /^\s*L(\d+)\b/.exec(String(text || ""));
    return match ? Number(match[1]) : null;
}

// Row indexes from the top of the list down. Players without a level go last; equals keep war.app's order.
function inviteLevelOrder(rows, direction) {
    var byTop = rows.map(function (row, index) {
        return index;
    }).sort(function (a, b) {
        return rows[b].bottom - rows[a].bottom;
    });
    var place = {};
    byTop.forEach(function (index, i) {
        place[index] = i;
    });
    return byTop.slice().sort(function (a, b) {
        var la = rows[a].level;
        var lb = rows[b].level;
        if (la !== lb) {
            if (la === null) {
                return 1;
            }
            if (lb === null) {
                return -1;
            }
            return direction === "asc" ? la - lb : lb - la;
        }
        return place[a] - place[b];
    });
}

function inviteRowPart(row, name, suffix) {
    var pattern = new RegExp("^ujs_" + name + "(?:_\\d+)?" + (suffix || "") + "$");
    return $(row).find("[id^='ujs_" + name + "']").filter(function () {
        return pattern.test(this.id);
    })[0] || null;
}

// A row of war.app's Tournament Invite Players screen. War.app hides a row's Invite button once the player is
// invited or can't join tournaments, and shows "....." in its status while the invite is on its way. The status
// label keeps its default "(Already Invited)" while it's hidden, so only a shown label counts. For offline
// players war.app hides the online dot, inside a container that stays shown.
function inviteRowInfo(row) {
    var profile = $(row).find("a[href*='Profile?p=']").attr("href") || "";
    var id = /[?&]p=(\d+)/.exec(profile);
    var name = $(row).find("[id^='ujs_Text'][id$='_tmp']").first().text().replace(/\s+/g, " ").trim();
    var button = inviteRowPart(row, "InviteBtn");
    var label = inviteRowPart(row, "StatusLabel");
    var status = label && label.style.display !== "none" ? $(inviteRowPart(label, "StatusLabel", "_tmp")).text().trim() : "";
    var container = inviteRowPart(row, "OnlineImageContainer");
    var dot = container && inviteRowPart(container, "OnlineImage");
    return {
        id: id ? id[1] : null,
        name: name.replace(/^L\d+\s*/, ""),
        level: inviteRowLevel(name),
        invitable: !!button && button.style.display !== "none" && !status,
        status: status,
        online: !!dot && container.style.display !== "none" && dot.style.display !== "none",
        link: button ? inviteRowPart(button, "InviteBtn", "_btn") : null
    };
}

function inviteOutcome(info) {
    if (!info) {
        return "failed";
    }
    if (info.status === "Invited") {
        return "invited";
    }
    if (info.status === ".....") {
        return "waiting";
    }
    return info.invitable ? "waiting" : "failed";
}

// Clicks the players' own Invite buttons, a few at a time: war.app sends each invite as a request of its own.
// War.app shows its own message when an invite fails (the tournament is full, for one); no more are started
// then, and the run ends once those already sent are answered. Stop works the same way.
function runTournamentInvites(ids, deps) {
    var done = 0;
    var next = 0;
    var running = 0;
    var failed = null;
    var stopping = false;
    var ended = false;
    var limit = deps.parallel || 1;
    var settle = function () {
        if (ended || running) {
            return;
        }
        if (failed || stopping || next >= ids.length) {
            ended = true;
            var result = { invited: done, total: ids.length };
            if (failed) {
                result.failed = failed;
            } else if (stopping) {
                result.stopped = true;
            }
            deps.end(result);
        }
    };
    var watch = function (id, name) {
        var started = deps.now();
        var check = function () {
            var outcome = inviteOutcome(deps.row(id));
            if (outcome === "waiting" && deps.now() - started <= TOURNAMENT_INVITE_WAIT_MS) {
                deps.wait(deps.poll, check);
                return;
            }
            running -= 1;
            if (outcome === "invited") {
                done += 1;
            } else if (!failed && !stopping) {
                failed = name;
            }
            launch();
        };
        deps.wait(deps.poll, check);
    };
    var launch = function () {
        while (!failed && !stopping && running < limit && next < ids.length) {
            var id = ids[next];
            next += 1;
            var info = deps.row(id);
            if (!info || !info.invitable || !info.link) {
                continue;
            }
            running += 1;
            info.link.click();
            watch(id, info.name);
        }
        if (!ended) {
            deps.progress(done, ids.length);
        }
        settle();
    };
    launch();
    return {
        stop: function () {
            stopping = true;
            settle();
        }
    };
}

// With a minimum level, a player below it, or without a level, counts as one who can't be invited.
function inviteEligible(player, minLevel) {
    return !!player && player.invitable && (!minLevel || player.level !== null && player.level >= minLevel);
}

// players: { id: { page, invitable, online, level } }. "online" ticks only those online, in place of the ticks
// before; "all" ticks everyone, or clears them when everyone is ticked.
function inviteSelection(players, selected, which, minLevel) {
    var ids = Object.keys(players).filter(function (id) {
        return inviteEligible(players[id], minLevel) && (which !== "online" || players[id].online);
    });
    var next = {};
    if (which !== "online") {
        Object.keys(selected).forEach(function (id) {
            if (selected[id]) {
                next[id] = true;
            }
        });
    }
    var all = which !== "online" && ids.length && ids.every(function (id) {
        return next[id];
    });
    ids.forEach(function (id) {
        if (all) {
            delete next[id];
        } else {
            next[id] = true;
        }
    });
    return next;
}

function invitePlan(players, selected, minLevel) {
    var pages = [];
    var count = 0;
    Object.keys(players).forEach(function (id) {
        if (selected[id] && inviteEligible(players[id], minLevel)) {
            count += 1;
            if (pages.indexOf(players[id].page) < 0) {
                pages.push(players[id].page);
            }
        }
    });
    return {
        count: count,
        pages: pages.sort(function (a, b) {
            return a - b;
        })
    };
}

// War.app draws only the page shown and forgets a row's "....." once the page changes, so the page turns only
// when every invite sent from it is answered.
function runTournamentInvitePages(pages, deps) {
    var invited = 0;
    var current = null;
    var stopping = false;
    var finish = function (extra) {
        var result = { invited: invited, total: deps.total };
        if (extra.failed) {
            result.failed = extra.failed;
        } else if (extra.stopped) {
            result.stopped = true;
        }
        deps.end(result);
    };
    var visit = function (i) {
        if (stopping || i >= pages.length) {
            finish({ stopped: stopping });
            return;
        }
        deps.show(pages[i], function () {
            if (stopping) {
                finish({ stopped: true });
                return;
            }
            var ended = false;
            var page = runTournamentInvites(deps.ticked(), {
                row: deps.row,
                now: deps.now,
                wait: deps.wait,
                poll: deps.poll,
                parallel: deps.parallel,
                progress: function (done) {
                    deps.progress(invited + done, deps.total);
                },
                end: function (result) {
                    ended = true;
                    current = null;
                    invited += result.invited;
                    if (result.failed || result.stopped) {
                        finish(result);
                    } else {
                        visit(i + 1);
                    }
                }
            });
            if (!ended) {
                current = page;
            }
        });
    };
    visit(0);
    return {
        stop: function () {
            stopping = true;
            if (current) {
                current.stop();
            }
        }
    };
}

function inviteRunText(result) {
    var invited = result.invited + " of " + result.total + " invited";
    if (result.failed) {
        return "Stopped at " + result.failed + ": " + invited + ".";
    }
    return result.stopped ? "Stopped: " + invited + "." : "Done: " + invited + ".";
}

// War.app's Tournament Invite Players screen (Forward Invites → Invite from a Clan, or Invite Friends) has one
// Invite button per player. Beside the list, in the room right of war.app's dialog, the script adds a level
// sort, tick boxes and "Invite selected". Sorting shifts war.app's rows with `translate`, within the page shown,
// so war.app's own `bottom` stays the truth when it lays the list out again. War.app pages the list 50 at a
// time on the client, so the other pages are read by turning war.app's own pages.
function setupTournamentInviteBatch() {
    addTournamentButtonStyles();
    addCSS(`
        .tuydInviteBar { position: absolute; width: 170px; display: flex; flex-direction: column; gap: 6px; pointer-events: auto; color: #babbbb; font-size: 13px; }
        .tuydInviteBar .tuydPtButton { position: static; text-align: center; }
        .tuydInviteBar .tuydPtButton.tuydInviteOff { opacity: 0.5; cursor: default; filter: none; }
        .tuydInviteBar .tuydInviteStatus:empty { display: none; }
        .tuydInviteMin { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
        .tuydInviteMin input { width: 64px; padding: 2px 4px; background: #1f1f1f; color: #e0e0e0; border: 1px solid #555; border-radius: 3px; font-size: 13px; }
        .tuydInviteTick { position: absolute; bottom: 4px; width: 16px; height: 16px; margin: 0; pointer-events: auto; cursor: pointer; accent-color: #2f8f3a; }
    `);
    var selected = {};
    var sort = null;
    var run = null;
    var timer = null;
    var watched = null;
    var drawn = null;
    var nameSortAsked = false;
    var roster = null;
    var reading = false;
    var minLevel = null;
    var parts = function () {
        var scene = ujsElement("TournamentInvitePlayersScene");
        if (!scene || !shownUjsElement(scene)) {
            return null;
        }
        var container = $(inviteRowPart(scene, "PlayersContainer"));
        var scroller = container.closest("[id^='ujs_MessageScroller']");
        var viewport = scroller.children("[id^='ujs_Viewport']");
        if (!container.length || !viewport.length) {
            return null;
        }
        var rows = container.children().filter(function () {
            return /^ujs_TournamentInvitePlayer(?:_\d+)?$/.test(this.id);
        }).get();
        var pager = $(scene).find("[id^='ujs_PagingContainer']").first();
        return { scene: scene, rows: rows, scroller: scroller, viewport: viewport, pager: pager };
    };
    var place = function (element, prop, value) {
        if (element.style[prop] === "" || Math.abs(parseFloat(element.style[prop]) - value) > 0.5) {
            element.style[prop] = value + "px";
        }
    };
    var bar = function () {
        return $(".tuydInviteBar");
    };
    var shown = function (found) {
        return found.rows.map(function (row) {
            return { element: row, info: inviteRowInfo(row) };
        });
    };
    var pageCount = function (found) {
        var state = ujsPagerState(found.pager);
        return state ? Math.max(1, Math.ceil(state.total / TOURNAMENT_INVITE_PER_PAGE)) : 1;
    };
    // Every player seen, on any page. War.app draws its pager afresh when it sorts the list, which moves
    // players to other pages, so a new pager starts the roster over.
    var record = function (found, rows) {
        var key = found.pager.children("[id^='ujs_Paging']")[0] || null;
        if (!roster || roster.key !== key) {
            roster = { key: key, read: false, players: {} };
        }
        var page = ujsPageOf(ujsPagerState(found.pager), TOURNAMENT_INVITE_PER_PAGE);
        rows.forEach(function (row) {
            if (row.info.id) {
                roster.players[row.info.id] = { page: page, invitable: row.info.invitable, online: row.info.online, level: row.info.level };
            }
        });
    };
    var complete = function (found) {
        return pageCount(found) <= 1 || roster.read;
    };
    var refresh = function (found) {
        var rows = shown(found);
        record(found, rows);
        var busy = !!run || reading;
        var everyone = Object.keys(roster.players).filter(function (id) {
            return inviteEligible(roster.players[id], minLevel);
        });
        var count = invitePlan(roster.players, selected, minLevel).count;
        var host = found.scroller.parent();
        var panel = host.children(".tuydInviteBar");
        if (!panel.length) {
            bar().remove();
            panel = $('<div class="tuydInviteBar">' +
                '<a href="#" class="tuydPtButton tuydInviteSort" title="Sort this list by level (Muli\'s Userscript)">Sort by level</a>' +
                '<label class="tuydInviteMin" title="Players below this level get no tick box and are never invited (Muli\'s Userscript)">Min. level' +
                '<input type="number" min="1" step="1" placeholder="any"></label>' +
                '<a href="#" class="tuydPtButton tuydInviteAll" title="Tick every player who can still be invited, on every page (Muli\'s Userscript)">Select all</a>' +
                '<a href="#" class="tuydPtButton tuydInviteOnline" title="Tick only the players war.app shows as online, on every page (Muli\'s Userscript)">Select online</a>' +
                '<a href="#" class="tuydPtButton tuydInviteGo" title="Invite the ticked players, page by page (Muli\'s Userscript)">Invite selected</a>' +
                '<div class="tuydInviteStatus"></div></div>').appendTo(host);
            var art = warappArt(found.scene);
            if (art["--tuyd-button"]) {
                panel[0].style.setProperty("--tuyd-button", art["--tuyd-button"]);
            }
        }
        place(panel[0], "left", (parseFloat(found.scroller[0].style.left) || 0) + (parseFloat(found.viewport[0].style.width) || 0) + 12);
        place(panel[0], "top", -((parseFloat(found.scroller[0].style.bottom) || 0) + (parseFloat(found.viewport[0].style.height) || 0)));
        var sortText = sort === "desc" ? "Level: highest first" : sort === "asc" ? "Level: lowest first" : "Sort by level";
        var allText = complete(found) && everyone.length && count === everyone.length ? "Select none" : "Select all";
        var goText = run ? "Stop" : "Invite selected (" + count + ")";
        [[".tuydInviteSort", sortText], [".tuydInviteAll", allText], [".tuydInviteGo", goText]].forEach(function (pair) {
            var link = panel.find(pair[0]);
            if (link.text() !== pair[1]) {
                link.text(pair[1]);
            }
        });
        var online = everyone.filter(function (id) {
            return roster.players[id].online;
        });
        panel.find(".tuydInviteAll").toggleClass("tuydInviteOff", !everyone.length && complete(found) || busy);
        panel.find(".tuydInviteOnline").toggleClass("tuydInviteOff", !online.length && complete(found) || busy);
        panel.find(".tuydInviteGo").toggleClass("tuydInviteOff", reading || !run && !count);
        panel.find(".tuydInviteMin input").prop("disabled", busy);
        rows.forEach(function (row) {
            var tick = $(row.element).children(".tuydInviteTick");
            if (!row.info.id || !inviteEligible(roster.players[row.info.id], minLevel)) {
                tick.remove();
                return;
            }
            if (!tick.length) {
                tick = $('<input type="checkbox" class="tuydInviteTick" title="Tick to invite with Invite selected (Muli\'s Userscript)">').attr("data-player", row.info.id).appendTo(row.element);
            }
            var column = inviteRowPart(row.element, "RightColumn");
            place(tick[0], "left", (column ? parseFloat(column.style.left) || 0 : 272) - 21);
            tick.prop("checked", !!selected[row.info.id]).prop("disabled", busy);
        });
        var slots = found.rows.map(function (row) {
            return parseFloat(row.style.bottom) || 0;
        });
        var order = sort ? inviteLevelOrder(rows.map(function (row, i) {
            return { level: row.info.level, bottom: slots[i] };
        }), sort) : null;
        var tops = slots.slice().sort(function (a, b) {
            return b - a;
        });
        found.rows.forEach(function (row, i) {
            var up = order ? tops[order.indexOf(i)] - slots[i] : 0;
            var translate = up ? "0px " + -up + "px" : "";
            if (row.style.translate !== translate) {
                row.style.translate = translate;
            }
        });
    };
    var check = function () {
        timer = null;
        var found = parts();
        if (!found) {
            bar().remove();
            if (run) {
                run.stop();
            }
            sort = null;
            selected = {};
            watched = null;
            roster = null;
            return;
        }
        if (watched !== found.scene) {
            watched = found.scene;
            styleObserver.disconnect();
            styleObserver.observe(found.scene, { attributes: true, attributeFilter: ["style"], subtree: true });
        }
        if (found.rows[0] !== drawn) {
            drawn = found.rows[0];
            if (nameSortAsked) {
                sort = null;
            }
            nameSortAsked = false;
        }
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
    var findRow = function (id) {
        var found = parts();
        var row = found && found.rows.filter(function (element) {
            return inviteRowInfo(element).id === id;
        })[0];
        return row ? inviteRowInfo(row) : null;
    };
    var setStatus = function (text) {
        bar().find(".tuydInviteStatus").text(text);
    };
    var readPages = function (found) {
        var key = roster.key;
        var pages = pageCount(found);
        var start = ujsPageOf(ujsPagerState(found.pager), TOURNAMENT_INVITE_PER_PAGE);
        var step = function (page) {
            setStatus("Reading the list: page " + page + " of " + pages + "…");
            return goToUjsPage(found.pager, page, TOURNAMENT_INVITE_PER_PAGE).then(function () {
                var now = parts();
                if (now) {
                    record(now, shown(now));
                }
                return page < pages ? step(page + 1) : null;
            });
        };
        reading = true;
        check();
        var done = $.Deferred();
        var walk = step(1).then(function () {
            return goToUjsPage(found.pager, start, TOURNAMENT_INVITE_PER_PAGE);
        });
        walk.always(function () {
            reading = false;
            var now = parts();
            if (walk.state() === "resolved" && now && roster && roster.key === key) {
                roster.read = true;
                setStatus("");
                done.resolve();
            } else {
                setStatus("War.app's list changed while it was being read. Try again.");
                done.reject();
            }
            check();
        });
        return done.promise();
    };
    // The other pages are read first, the first time they're needed.
    var withRoster = function (action) {
        var found = parts();
        if (!found || run || reading) {
            return;
        }
        check();
        if (complete(found)) {
            action();
        } else {
            readPages(found).done(action);
        }
    };
    var ticked = function () {
        var found = parts();
        return found ? shown(found).filter(function (row) {
            return row.info.id && inviteEligible(roster.players[row.info.id], minLevel) && selected[row.info.id];
        }).sort(function (a, b) {
            return a.element.getBoundingClientRect().top - b.element.getBoundingClientRect().top;
        }).map(function (row) {
            return row.info.id;
        }) : [];
    };
    var invite = function () {
        var plan = invitePlan(roster.players, selected, minLevel);
        if (!plan.count || !window.confirm("Invite " + plan.count + " player" + (plan.count === 1 ? "" : "s") + " to this tournament?")) {
            return;
        }
        setStatus("");
        var ended = false;
        var current = runTournamentInvitePages(plan.pages, {
            total: plan.count,
            ticked: ticked,
            show: function (page, fn) {
                check();
                var found = parts();
                if (!found) {
                    fn();
                    return;
                }
                goToUjsPage(found.pager, page, TOURNAMENT_INVITE_PER_PAGE).always(function () {
                    fn();
                });
            },
            row: findRow,
            now: Date.now,
            wait: function (ms, fn) {
                setTimeout(fn, ms);
            },
            poll: 50,
            parallel: 4,
            progress: function (done, total) {
                setStatus("Inviting… " + done + " of " + total + " invited");
            },
            end: function (result) {
                ended = true;
                run = null;
                setStatus(inviteRunText(result));
                check();
            }
        });
        run = ended ? null : current;
        check();
    };
    $(document).on("click", ".tuydInviteSort", function (event) {
        event.preventDefault();
        nameSortAsked = false;
        sort = sort === "desc" ? "asc" : "desc";
        check();
    }).on("click", ".tuydInviteAll, .tuydInviteOnline", function (event) {
        event.preventDefault();
        var which = $(this).hasClass("tuydInviteOnline") ? "online" : "all";
        withRoster(function () {
            var next = inviteSelection(roster.players, selected, which, minLevel);
            if (which === "online" && !Object.keys(next).length) {
                setStatus("No one who can still be invited is online.");
                return;
            }
            selected = next;
            check();
        });
    }).on("input", ".tuydInviteMin input", function () {
        var level = parseInt(this.value, 10);
        minLevel = level > 0 ? level : null;
        check();
    }).on("change", ".tuydInviteTick", function () {
        selected[$(this).attr("data-player")] = this.checked;
        check();
    }).on("click", ".tuydInviteGo", function (event) {
        event.preventDefault();
        if (run) {
            run.stop();
            return;
        }
        withRoster(invite);
    });
    // war.app's own Sort asks first, then sorts by name and draws the list again; the level sort gives way to
    // it when that redraw comes, and stays when the question is cancelled.
    // While the script turns the pages, the player's own clicks on them, or on war.app's Sort, wait.
    document.addEventListener("click", function (event) {
        var target = event.target && event.target.closest ? event.target : null;
        if (!target) {
            return;
        }
        var scene = target.closest("[id^='ujs_TournamentInvitePlayersScene']");
        var paging = scene && target.closest("[id^='ujs_PagingContainer'], [id^='ujs_SortBtn']");
        if (paging && (run || reading) && event.isTrusted) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        if (target.closest("[id^='ujs_SortBtn']")) {
            nameSortAsked = true;
        }
    }, true);
    new MutationObserver(function () {
        schedule(200);
    }).observe(document.body, { childList: true, subtree: true });
    check();
}
