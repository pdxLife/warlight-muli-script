var CLAN_INVITE_WAIT_MS = 20000;

// The clans to go through, most active first, so those lead if war.app's limit on a tournament's invites is reached.
function clanInvitePlan(rows, unticked) {
    var clans = clanListOrder(rows, "active").map(function (index) {
        return rows[index];
    }).filter(function (row) {
        return row.activity && (row.activity.player_ids || []).length && !unticked[row.key];
    }).map(function (row) {
        return { key: row.key, name: row.name, players: row.activity.player_ids };
    });
    return {
        clans: clans,
        count: clans.reduce(function (sum, clan) {
            return sum + clan.players.length;
        }, 0)
    };
}

// Goes through the clans one at a time: opens the clan's player list, invites its active players page by page with
// war.app's own Invite buttons, and closes it again. The run ends at the first invite war.app turns down.
function runClanInvites(plan, deps) {
    var invited = 0;
    var current = null;
    var stopping = false;
    var finish = function (extra) {
        var result = { invited: invited, total: plan.count, clans: plan.clans.length };
        Object.keys(extra || {}).forEach(function (key) {
            result[key] = extra[key];
        });
        deps.end(result);
    };
    var visit = function (i) {
        if (stopping || i >= plan.clans.length) {
            finish(stopping ? { stopped: true } : null);
            return;
        }
        var clan = plan.clans[i];
        var report = function (done) {
            deps.progress({ clan: clan.name, index: i + 1, clans: plan.clans.length, invited: invited + done });
        };
        var leave = function () {
            deps.close().then(function () {
                visit(i + 1);
            }, function () {
                finish({ failedClan: clan.name });
            });
        };
        report(0);
        deps.open(clan).then(function (pages) {
            if (stopping) {
                leave();
                return;
            }
            var ended = false;
            var run = runTournamentInvitePages(pages, {
                total: clan.players.length,
                show: deps.show,
                ticked: function () {
                    return deps.ticked(clan);
                },
                row: deps.row,
                now: deps.now,
                wait: deps.wait,
                poll: deps.poll,
                parallel: deps.parallel,
                progress: report,
                end: function (result) {
                    ended = true;
                    current = null;
                    invited += result.invited;
                    if (result.failed) {
                        finish({ failed: result.failed, failedClan: clan.name });
                    } else {
                        leave();
                    }
                }
            });
            current = ended ? null : run;
        }, function () {
            finish({ failedClan: clan.name });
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

function clanInviteRunText(result) {
    var invited = result.invited + (result.invited === 1 ? " player" : " players") + " invited";
    if (result.failed) {
        return "Stopped at " + result.failed + " (" + result.failedClan + "): " + invited + ".";
    }
    if (result.failedClan) {
        return "Stopped: war.app's list for " + result.failedClan + " didn't open or close. " + invited + ".";
    }
    if (result.stopped) {
        return "Stopped: " + invited + ".";
    }
    var skipped = result.total - result.invited;
    return "Done: " + invited + " from " + result.clans + (result.clans === 1 ? " clan" : " clans") + "." +
        (skipped > 0 ? " " + skipped + " skipped: already invited, can't join or left the clan." : "");
}

// War.app's own screens, driven through its own buttons.
function clanInviteScreens() {
    var clansScene = function () {
        var scene = ujsElement("TournamentInviteFromClanScene");
        return scene && shownUjsElement(scene) ? scene : null;
    };
    var playersScene = function () {
        var scene = ujsElement("TournamentInvitePlayersScene");
        return scene && shownUjsElement(scene) ? scene : null;
    };
    var pager = function () {
        return $(playersScene()).find("[id^='ujs_PagingContainer']").first();
    };
    var playerRows = function () {
        return $(inviteRowPart(playersScene(), "PlayersContainer")).children().filter(function () {
            return /^ujs_TournamentInvitePlayer(?:_\d+)?$/.test(this.id);
        }).get().map(inviteRowInfo);
    };
    var until = function (ready) {
        var waiting = $.Deferred();
        var started = Date.now();
        var look = function () {
            if (ready()) {
                waiting.resolve();
            } else if (Date.now() - started > CLAN_INVITE_WAIT_MS) {
                waiting.reject();
            } else {
                setTimeout(look, 50);
            }
        };
        look();
        return waiting.promise();
    };
    return {
        open: function (clan) {
            var row = $(inviteRowPart(clansScene(), "ClansContainer")).children().filter(function () {
                return /^ujs_ClanRow(?:_\d+)?$/.test(this.id) && clanRowKey(clanRowInfo(this)) === clan.key;
            }).first();
            var link = row.children().filter(function () {
                return /Invite from Clan/.test($(this).text());
            }).first().children(".ujsBtnInner")[0];
            if (!link) {
                return $.Deferred().reject().promise();
            }
            link.click();
            return until(playersScene).then(function () {
                var state = ujsPagerState(pager());
                var pages = [];
                for (var page = 1; page <= (state ? Math.ceil(state.total / TOURNAMENT_INVITE_PER_PAGE) : 1); page++) {
                    pages.push(page);
                }
                return pages;
            });
        },
        close: function () {
            var link = playersScene() && inviteRowPart(playersScene(), "CloseBtn", "_btn");
            if (link) {
                link.click();
            }
            return until(function () {
                return !playersScene() && clansScene();
            });
        },
        show: function (page, fn) {
            goToUjsPage(pager(), page, TOURNAMENT_INVITE_PER_PAGE).always(function () {
                fn();
            });
        },
        ticked: function (clan) {
            return playerRows().filter(function (info) {
                return info.id && info.invitable && clan.players.indexOf(info.id) >= 0;
            }).map(function (info) {
                return info.id;
            });
        },
        row: function (id) {
            return playerRows().filter(function (info) {
                return info.id === id;
            })[0] || null;
        }
    };
}

// Shown over war.app's screens, as they change under it while the invites go out. The player's own clicks on them wait.
function startClanInvites(plan, onEnd) {
    $(".tuydClanRun").remove();
    var panel = $('<div class="tuydClanRun"><span class="tuydClanRunText"></span><a href="#" class="tuydPtButton tuydClanRunButton">Stop</a></div>').appendTo("body");
    var say = function (text) {
        panel.find(".tuydClanRunText").text(text);
    };
    var block = function (event) {
        if (event.isTrusted && event.target.closest && event.target.closest("[id^='ujs_']")) {
            event.preventDefault();
            event.stopPropagation();
        }
    };
    var ended = false;
    var run = null;
    document.addEventListener("click", block, true);
    panel.find(".tuydClanRunButton").on("click", function (event) {
        event.preventDefault();
        if (ended) {
            panel.remove();
        } else {
            $(this).text("Stopping…");
            run.stop();
        }
    });
    var deps = clanInviteScreens();
    deps.now = Date.now;
    deps.wait = function (ms, fn) {
        setTimeout(fn, ms);
    };
    deps.poll = 50;
    deps.parallel = 4;
    deps.progress = function (step) {
        say("Inviting active players… clan " + step.index + " of " + step.clans + ", " + step.clan + ": " + step.invited + " invited so far");
    };
    deps.end = function (result) {
        ended = true;
        document.removeEventListener("click", block, true);
        say(clanInviteRunText(result));
        panel.find(".tuydClanRunButton").text("Close");
        onEnd();
    };
    run = runClanInvites(plan, deps);
}
