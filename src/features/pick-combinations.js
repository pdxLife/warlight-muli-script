// While you pick, everything here is read from the text war.app shows (the Orders list, the Players panel, the
// picking hint and the Settings window), not from its game data, whose names change with each war.app update.
// After distribution your picks are no longer on screen, so they come from its game data (pickCombinationsAfter()).

// During picking every order is a pick, labelled with the territory's name, in pick order.
function pickCombinationsPicks(contents) {
    return $(contents).children().filter(function () {
        return /^ujs_OrdersListItem(?:_\d+)?$/.test(this.id);
    }).map(function () {
        return $(this).find("[id^='ujs_Label']").filter(function () {
            return /^ujs_Label(?:_\d+)?_tmp$/.test(this.id);
        }).first().text().replace(/\s+/g, " ").trim();
    }).get().filter(Boolean);
}

// Players grouped by team: one group when there are no teams, one per player with teams of one.
function pickCombinationsGame(panel) {
    var teams = $(panel).find("[id^='ujs_PlayersSummaryTeam']").map(function () {
        return $(this).find("[id^='ujs_PlayersSummaryPlayer']").filter(function () {
            return /^ujs_PlayersSummaryPlayer(?:_\d+)?$/.test(this.id);
        }).length;
    }).get().filter(function (size) {
        return size > 0;
    });
    if (!teams.length) {
        return null;
    }
    var players = teams.reduce(function (sum, size) {
        return sum + size;
    }, 0);
    var size = teams.length === 1 ? 1 : teams[0];
    if (teams.length > 1 && teams.some(function (count) {
        return count !== size;
    })) {
        return null;
    }
    if (size === 1) {
        return players === 2 ? "1v1" : players >= 3 && players <= 6 ? "ffa" + players : null;
    }
    return teams.length === 2 && size <= 3 ? size + "v" + size : null;
}

function pickCombinationsStarts(hint) {
    var match = /You will be given (\d+) territor/i.exec(hint || "");
    return match ? Number(match[1]) : null;
}

// The Settings window's "Label:" lines with their values, only those the picks page reads, so the game's name
// and the host's message stay out of the link. Its Link box (a textarea) ties them to the game.
function pickCombinationsSettings(dialog) {
    if (!dialog) {
        return null;
    }
    var link = $(dialog).find("textarea, input").map(function () {
        var match = /[?&]GameID=(\d+)/i.exec(this.value || "");
        return match ? match[1] : null;
    }).get()[0];
    if (!link) {
        return null;
    }
    var lines = $(dialog).find(".ujsTextInner").map(function () {
        return $(this).text().replace(/\s+/g, " ").trim();
    }).get().filter(function (line) {
        return line && line !== "?";
    });
    var wanted = ["Template Used", "Teams", "Automatic or Manual distribution", "Territory limit per player", "Move order"];
    var kept = [];
    lines.forEach(function (line, i) {
        var label = line.replace(/:$/, "");
        if (label !== line && wanted.indexOf(label) !== -1 && i + 1 < lines.length && !/:$/.test(lines[i + 1])) {
            kept.push(line, lines[i + 1]);
        }
    });
    return { gameId: link, text: kept.join("\n") };
}

function pickCombinationsUrl(read) {
    var parts = [];
    if (read.game) {
        parts.push("g=" + encodeURIComponent(read.game));
    }
    if (read.starts) {
        parts.push("s=" + read.starts);
    }
    if (read.picks.length) {
        parts.push("p=" + encodeURIComponent(read.picks.map(function (name) {
            return name.replace(/\|/g, "");
        }).join("|")));
    }
    if (read.got && read.got.length) {
        parts.push("got=" + read.got.join("-"));
    }
    if (read.settings) {
        parts.push("settings=" + encodeURIComponent(read.settings));
    }
    return PICK_TOOL_URL + (parts.length ? "#" + parts.join("&") : "");
}

// After a manual distribution: your committed picks in their order (LatestGameInfo's jL, territory ids), their names,
// and the game's HistoryManager, which holds the standings. Only the class names are stable; the other names are
// minified and change with war.app updates, and this is null then, as it is for spectators.
function pickCombinationsAfter(hooks) {
    try {
        var links = ujsMember(hooks, "warlight.unity.viewmodels.liveandlobby.GameLinks");
        var history = ujsMember(ujsLiveGame(hooks), "warlight.unity.viewmodels.live.HistoryManager");
        if (!links || !history || typeof links.kb !== "function" || typeof links.uc !== "function") {
            return null;
        }
        var game = links.kb();
        var us = links.uc();
        var picks = links.vd && links.vd.jL;
        var territories = links.Map && links.Map.Ja;
        if (!game || game.Wa === 5 || !(game.Qc >= 0) || !links.Fa || links.Fa.ug !== false || !us || typeof us.eb !== "function"
            || !Array.isArray(picks) || !picks.length || !territories || typeof territories.Aa !== "function") {
            return null;
        }
        return {
            self: us.eb(),
            picks: picks.slice(),
            names: picks.map(function (id) {
                var territory = territories.Aa(id);
                return territory && typeof territory.Va === "string" && territory.Va.trim() ? territory.Va.trim() : "#" + id;
            }),
            history: history
        };
    } catch (e) {
        return null;
    }
}

// The territories you held at the start of turn 1: standing 0 among the HistoryManager's standings (tq), by owner
// (zb). null while war.app hasn't got that standing.
function pickCombinationsStartingTerritories(history, self) {
    try {
        var standings = history && history.tq;
        if (!standings || !Array.isArray(standings.keys) || standings.keys.indexOf(0) === -1 || typeof standings.Aa !== "function") {
            return null;
        }
        var territories = standings.Aa(0) && standings.Aa(0).Ja;
        if (!territories || !Array.isArray(territories.keys) || typeof territories.Aa !== "function") {
            return null;
        }
        return territories.keys.filter(function (id) {
            var territory = territories.Aa(id);
            return !!territory && territory.zb === self;
        });
    } catch (e) {
        return null;
    }
}

// Past the first turns war.app keeps only the latest standings until it downloads the game's history, which it does
// for its Statistics window the same way: fD(show a wait dialog, on failure, when done).
function pickCombinationsLoadHistory(history, done) {
    if (typeof history.fD !== "function") {
        done();
        return;
    }
    try {
        history.fD(true, done, done);
    } catch (e) {
        log("Couldn't load the game's history for Pick combinations: " + e);
        done();
    }
}

// The positions in your pick list of the territories you started with, as the picks page reads them (1 to 16).
// Starts that weren't on the list were random: the page counts them as your starts minus these.
function pickCombinationsGot(picks, owned) {
    return picks.map(function (id, index) {
        return owned.indexOf(id) !== -1 ? index + 1 : 0;
    }).filter(function (position) {
        return position >= 1 && position <= 16;
    });
}

// A button under war.app's Distributing box while you pick, and left of the Orders panel once picks are handed out.
// The game's settings go along once you've opened its Settings window in this tab; they're kept per game, since the
// window is gone once closed.
function setupPickCombinations() {
    addCSS(`
        #tuydPickCombinations {
            position: fixed;
            z-index: 50;
            pointer-events: auto;
            transition: none;
        }
    `);
    var update = function () {
        var dialog = ujsElement("SettingsDialog");
        var settings = dialog && shownUjsElement(dialog) ? pickCombinationsSettings(dialog) : null;
        if (settings && settings.text) {
            try {
                sessionStorage.setItem("tuydPickSettings_" + settings.gameId, settings.text);
            } catch (e) {
                log("Couldn't keep the game's settings for Pick combinations: " + e);
            }
        }
        var box = ujsElement("PickingContainer", "_img");
        var hint = ujsElement("PicksBalloon");
        var button = $("#tuydPickCombinations");
        var picking = box && shownUjsElement(box) && hint && shownUjsElement(hint) && pickCombinationsStarts($(hint).text()) !== null
            ? box.getBoundingClientRect() : null;
        var panel = !picking && pickCombinationsAfter(window.UJS_Hooks) ? ujsElement("OrdersList", "_pch") : null;
        var orders = panel && shownUjsElement(panel) ? panel.getBoundingClientRect() : null;
        if (picking ? picking.width <= 0 : !orders || orders.width <= 0 || orders.height <= 0) {
            button.remove();
            return;
        }
        if (!button.length) {
            button = $('<a href="#" id="tuydPickCombinations" class="btn btn-primary btn-sm">Pick combinations</a>').appendTo("body");
            button.on("pointerdown mousedown touchstart", function (event) {
                event.stopPropagation();
            });
            button.on("click", open);
        }
        var stored = storedSettings();
        button.attr("title", (picking
            ? "Open your picks in Pick combinations (pdxlife.github.io/wl-tools), which shows what you can end up with and what it tells you. "
            : "Open your picks and the ones you got in Pick combinations (pdxlife.github.io/wl-tools), which shows what that tells you about the pick order. ")
            + (stored ? "This game's settings go too." : "Open Game → Game Settings → Show Full Settings first to send the move order too.") + " (Muli's Userscript)");
        button.css(picking ? { left: Math.round(picking.left), top: Math.round(picking.bottom + 6) } : teamPicksSpot(orders, button.outerWidth()));
    };
    var storedSettings = function () {
        var match = /[?&]GameID=(\d+)/i.exec(location.href);
        try {
            return match ? sessionStorage.getItem("tuydPickSettings_" + match[1]) : null;
        } catch (e) {
            return null;
        }
    };
    var open = function (event) {
        event.preventDefault();
        var read = { game: pickCombinationsGame(ujsElement("PlayersSummary")), settings: storedSettings() };
        var after = pickCombinationsAfter(window.UJS_Hooks);
        if (!after) {
            read.picks = pickCombinationsPicks(ujsElement("OrdersListItemContents"));
            read.starts = pickCombinationsStarts($(ujsElement("PicksBalloon")).text());
            window.open(pickCombinationsUrl(read), "_blank", "noopener");
            return;
        }
        read.picks = after.names;
        var urlWith = function (owned) {
            read.starts = owned ? owned.length : null;
            read.got = owned ? pickCombinationsGot(after.picks, owned) : null;
            return pickCombinationsUrl(read);
        };
        var owned = pickCombinationsStartingTerritories(after.history, after.self);
        if (owned) {
            window.open(urlWith(owned), "_blank", "noopener");
            return;
        }
        // The history downloads after the click, and browsers only allow a new tab during it.
        var tab = window.open("", "_blank");
        pickCombinationsLoadHistory(after.history, function () {
            var url = urlWith(pickCombinationsStartingTerritories(after.history, after.self));
            if (tab && !tab.closed) {
                tab.opener = null;
                tab.location.replace(url);
            }
        });
    };
    setInterval(update, 1000);
}
