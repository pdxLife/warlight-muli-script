// The box is added at once, before the right column's sort runs, so the sort can place or hide it.
function setupCustomPuzzlesTable() {
    var quickmatch = $(".SideColumn > table.dataTable").filter(function () {
        return /Quickmatch/.test($(this).children("thead").text());
    }).first();
    var table = $('<table class="dataTable" id="CustomPuzzlesTable" cellspacing="0" width="100%" style="text-align: left">' +
        '<thead><tr><td style="text-align: center">Today\'s Puzzles</td></tr></thead><tbody><tr><td class="text-muted">Loading…</td></tr></tbody></table>');
    if (quickmatch.length) {
        table.insertAfter(quickmatch);
    } else if ($(".SideColumn").length) {
        $(".SideColumn").first().append(table);
    } else {
        return;
    }
    signedInPlayerId().done(function (playerId) {
        var load = function () {
            if (!$("#CustomPuzzlesTable").length) {
                return;
            }
            loadCustomPuzzles(playerId).done(function (list, mine) {
                if (!list || !Array.isArray(list.games) || !list.games.length) {
                    $("#CustomPuzzlesTable").remove();
                    return;
                }
                $("#CustomPuzzlesTable > tbody").html(customPuzzleRows(list, mine, Date.now()));
            });
        };
        load();
        document.addEventListener("visibilitychange", function () {
            if (document.visibilityState !== "hidden") {
                load();
            }
        });
    });
}

function loadCustomPuzzles(playerId) {
    return $.when(
        settleRequest(fetchWlStats(CUSTOM_SITE + "/api/v1/games", PUZZLES_CACHE_MS), "the custom.wl-stats.com puzzles"),
        playerId ? settleRequest(fetchWlStats(CUSTOM_SITE + "/api/v1/games/players/" + playerId, PUZZLE_RESULTS_CACHE_MS), "your custom.wl-stats.com puzzle results") : null
    );
}

function customPuzzleRows(list, mine, now) {
    var results = {};
    (mine && Array.isArray(mine.games) ? mine.games : []).forEach(function (game) {
        results[game.key] = game.today;
    });
    var link = function (url, text) {
        return '<a target="_blank" rel="noopener" href="' + htmlEscape(safeUrl(url)) + '">' + htmlEscape(text) + '</a>';
    };
    var rows = list.games.map(function (game) {
        var status = customPuzzleStatus(results[game.key]);
        var others = game.today && game.today.summary;
        return '<tr><td>' + link(game.url, game.name + (game.number ? " #" + game.number : "")) +
            (status ? " " + status : "") +
            (others ? ' <span class="text-muted">' + htmlEscape(others) + '</span>' : "") + '</td></tr>';
    });
    var nextSet = timeUntil(list.next_day_at, now);
    rows.push('<tr><td>' + link(list.url || CUSTOM_SITE + "/games", "All puzzles") +
        (nextSet ? ' <span class="text-muted">· new set ' + htmlEscape(nextSet) + '</span>' : "") + '</td></tr>');
    return rows.join("");
}

function customPuzzleStatus(today) {
    if (!today) {
        return "";
    }
    if (today.state === "not_played") {
        return '<span class="text-warning">not played yet</span>';
    }
    if (today.state === "in_progress") {
        return '<span class="text-warning">in progress</span>';
    }
    if (today.state === "done" && today.summary) {
        return '<span' + (today.perfect ? ' class="text-success"' : "") + '>' + htmlEscape(today.summary) + '</span>';
    }
    return "";
}

// A setting rather than a feature switch, so that it can start off.
function setupCustomPuzzlesProfileIfEnabled() {
    ifSettingIsEnabled("customPuzzlesProfile", setupCustomPuzzlesProfile);
}

function setupCustomPuzzlesProfile() {
    var match = location.href.match(/[?&]p=(\d+)/i);
    if (!match) {
        return;
    }
    fetchWlStats(CUSTOM_SITE + "/api/v1/games/players/" + match[1], PUZZLE_RESULTS_CACHE_MS).done(function (player) {
        var html = player && renderCustomPuzzlesProfile(player);
        if (html && !$("#customPuzzles").length) {
            placeProfileBox("customPuzzles", html);
        }
    }).fail(function (xhr) {
        log("Error loading custom.wl-stats.com puzzle results: " + (xhr && xhr.statusText));
    });
}

function renderCustomPuzzlesProfile(player) {
    var played = (Array.isArray(player.games) ? player.games : []).filter(function (game) {
        return game && game.overall;
    });
    if (!played.length) {
        return "";
    }
    return '<div class="profileBox" id="customPuzzles"><h3>Puzzles</h3><table class="table table-sm" style="width: auto"><tbody>' +
        played.map(function (game) {
            return '<tr><td><a target="_blank" rel="noopener" href="' + htmlEscape(safeUrl(game.url)) + '">' + htmlEscape(game.name) + '</a></td>' +
                '<td>' + htmlEscape(game.overall.summary) +
                (game.overall.rank ? '<br><span class="text-muted">#' + htmlEscape(game.overall.rank) + ' on the leaderboard</span>' : "") + '</td></tr>';
        }).join("") +
        customPuzzlesTotalRow(player.all_games, played.length) +
        '</tbody></table><a target="_blank" rel="noopener" href="' + htmlEscape(safeUrl(CUSTOM_SITE + "/games")) + '">More on custom.wl-stats.com</a></div>';
}

// With one game played the total only repeats that game's line.
function customPuzzlesTotalRow(total, gamesPlayed) {
    if (gamesPlayed < 2 || !total || typeof total.points !== "number") {
        return "";
    }
    return '<tr><td>All games</td><td>' + htmlEscape(total.points + (total.points === 1 ? " point" : " points")) +
        (total.rank ? '<br><span class="text-muted">#' + htmlEscape(total.rank) + ' across all games</span>' : "") + '</td></tr>';
}
