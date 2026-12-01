var TOURNAMENT_INVITE_WAIT_MS = 20000;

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
// label keeps its default "(Already Invited)" while it's hidden, so only a shown label counts.
function inviteRowInfo(row) {
    var profile = $(row).find("a[href*='Profile?p=']").attr("href") || "";
    var id = /[?&]p=(\d+)/.exec(profile);
    var name = $(row).find("[id^='ujs_Text'][id$='_tmp']").first().text().replace(/\s+/g, " ").trim();
    var button = inviteRowPart(row, "InviteBtn");
    var label = inviteRowPart(row, "StatusLabel");
    var status = label && label.style.display !== "none" ? $(inviteRowPart(label, "StatusLabel", "_tmp")).text().trim() : "";
    return {
        id: id ? id[1] : null,
        name: name.replace(/^L\d+\s*/, ""),
        level: inviteRowLevel(name),
        invitable: !!button && button.style.display !== "none" && !status,
        status: status,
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
// so war.app's own `bottom` stays the truth when it lays the list out again.
function setupTournamentInviteBatch() {
    addTournamentButtonStyles();
    addCSS(`
        .tuydInviteBar { position: absolute; width: 170px; display: flex; flex-direction: column; gap: 6px; pointer-events: auto; color: #babbbb; font-size: 13px; }
        .tuydInviteBar .tuydPtButton { position: static; text-align: center; }
        .tuydInviteBar .tuydPtButton.tuydInviteOff { opacity: 0.5; cursor: default; filter: none; }
        .tuydInviteBar .tuydInviteStatus:empty { display: none; }
        .tuydInviteTick { position: absolute; bottom: 4px; width: 16px; height: 16px; margin: 0; pointer-events: auto; cursor: pointer; accent-color: #2f8f3a; }
    `);
    var selected = {};
    var sort = null;
    var run = null;
    var timer = null;
    var watched = null;
    var drawn = null;
    var nameSortAsked = false;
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
        return { scene: scene, rows: rows, scroller: scroller, viewport: viewport };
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
    var refresh = function (found) {
        var rows = shown(found);
        var invitable = rows.filter(function (row) {
            return row.info.invitable && row.info.id;
        });
        var ticked = invitable.filter(function (row) {
            return selected[row.info.id];
        });
        var host = found.scroller.parent();
        var panel = host.children(".tuydInviteBar");
        if (!panel.length) {
            bar().remove();
            panel = $('<div class="tuydInviteBar">' +
                '<a href="#" class="tuydPtButton tuydInviteSort" title="Sort this list by level (Muli\'s Userscript)">Sort by level</a>' +
                '<a href="#" class="tuydPtButton tuydInviteAll" title="Tick every player who can still be invited (Muli\'s Userscript)">Select all</a>' +
                '<a href="#" class="tuydPtButton tuydInviteGo" title="Invite the ticked players one by one (Muli\'s Userscript)">Invite selected</a>' +
                '<div class="tuydInviteStatus"></div></div>').appendTo(host);
            var art = warappArt(found.scene);
            if (art["--tuyd-button"]) {
                panel[0].style.setProperty("--tuyd-button", art["--tuyd-button"]);
            }
        }
        place(panel[0], "left", (parseFloat(found.scroller[0].style.left) || 0) + (parseFloat(found.viewport[0].style.width) || 0) + 12);
        place(panel[0], "top", -((parseFloat(found.scroller[0].style.bottom) || 0) + (parseFloat(found.viewport[0].style.height) || 0)));
        var sortText = sort === "desc" ? "Level: highest first" : sort === "asc" ? "Level: lowest first" : "Sort by level";
        var allText = invitable.length && ticked.length === invitable.length ? "Select none" : "Select all";
        var goText = run ? "Stop" : "Invite selected (" + ticked.length + ")";
        [[".tuydInviteSort", sortText], [".tuydInviteAll", allText], [".tuydInviteGo", goText]].forEach(function (pair) {
            var link = panel.find(pair[0]);
            if (link.text() !== pair[1]) {
                link.text(pair[1]);
            }
        });
        panel.find(".tuydInviteAll").toggleClass("tuydInviteOff", !invitable.length || !!run);
        panel.find(".tuydInviteGo").toggleClass("tuydInviteOff", !run && !ticked.length);
        rows.forEach(function (row) {
            var tick = $(row.element).children(".tuydInviteTick");
            if (!row.info.invitable || !row.info.id) {
                tick.remove();
                return;
            }
            if (!tick.length) {
                tick = $('<input type="checkbox" class="tuydInviteTick" title="Tick to invite with Invite selected (Muli\'s Userscript)">').attr("data-player", row.info.id).appendTo(row.element);
            }
            var column = inviteRowPart(row.element, "RightColumn");
            place(tick[0], "left", (column ? parseFloat(column.style.left) || 0 : 272) - 21);
            tick.prop("checked", !!selected[row.info.id]).prop("disabled", !!run);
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
    $(document).on("click", ".tuydInviteSort", function (event) {
        event.preventDefault();
        nameSortAsked = false;
        sort = sort === "desc" ? "asc" : "desc";
        check();
    }).on("click", ".tuydInviteAll", function (event) {
        event.preventDefault();
        var found = parts();
        if (!found || run) {
            return;
        }
        var invitable = shown(found).filter(function (row) {
            return row.info.invitable && row.info.id;
        });
        var all = invitable.length && invitable.every(function (row) {
            return selected[row.info.id];
        });
        invitable.forEach(function (row) {
            selected[row.info.id] = !all;
        });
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
        var found = parts();
        var ids = found ? shown(found).filter(function (row) {
            return row.info.invitable && row.info.id && selected[row.info.id];
        }).sort(function (a, b) {
            return a.element.getBoundingClientRect().top - b.element.getBoundingClientRect().top;
        }).map(function (row) {
            return row.info.id;
        }) : [];
        if (!ids.length || !window.confirm("Invite " + ids.length + " player" + (ids.length === 1 ? "" : "s") + " to this tournament?")) {
            return;
        }
        setStatus("");
        var ended = false;
        var current = runTournamentInvites(ids, {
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
    });
    // war.app's own Sort asks first, then sorts by name and draws the list again; the level sort gives way to
    // it when that redraw comes, and stays when the question is cancelled.
    document.addEventListener("click", function (event) {
        if (event.target && event.target.closest && event.target.closest("[id^='ujs_SortBtn']")) {
            nameSortAsked = true;
        }
    }, true);
    new MutationObserver(function () {
        schedule(200);
    }).observe(document.body, { childList: true, subtree: true });
    check();
}
