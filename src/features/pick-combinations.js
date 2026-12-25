// While you pick, everything here is read from the text war.app shows (the Orders list, the Players panel, the
// picking hint and the Settings window), not from its game data, whose names change with each war.app update.
// After distribution your picks are no longer on screen: they're the ones remembered while you picked, or else
// war.app's own answer to its View picks (pickCombinationsRequestPicks()), and the rest comes from its game data.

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
    if (read.moveOrder === "random") {
        parts.push("m=r");
    }
    if (read.got && read.got.length) {
        parts.push("got=" + read.got.join("-"));
    }
    if (read.settings) {
        parts.push("settings=" + encodeURIComponent(read.settings));
    }
    return PICK_TOOL_URL + (parts.length ? "#" + parts.join("&") : "");
}

// GameSettings' MoveOrder: 0 random, 1 cycle, 2 no-luck cycle.
function pickCombinationsMoveOrder(hooks) {
    try {
        var settings = ujsMember(ujsMember(hooks, "warlight.unity.viewmodels.liveandlobby.GameLinks"), "warlight.shared.GameSettings");
        var names = warappNames("moveOrder");
        var order = settings && names ? settings[names.moveOrder] : null;
        return order === 0 ? "random" : order === 1 || order === 2 ? "cyclic" : null;
    } catch (e) {
        return null;
    }
}

// After a manual distribution: you, the game, your committed picks in their order (in LatestGameInfo, territory ids)
// with their names, the game's HistoryManager, which holds the standings, and its HistoryState, which can ask for
// your picks. War.app keeps your picks there only while picking, so picks and names are null after that. null for
// spectators, and when war.app's names weren't found (warappNames()).
function pickCombinationsAfter(hooks) {
    try {
        var names = warappNames("afterPicking");
        var live = ujsLiveGame(hooks);
        var links = ujsMember(hooks, "warlight.unity.viewmodels.liveandlobby.GameLinks");
        var history = ujsMember(live, "warlight.unity.viewmodels.live.HistoryManager");
        if (!names || !links || !history || typeof links[names.us] !== "function") {
            return null;
        }
        var game = ujsMember(links, "warlight.shared.GameWL");
        var settings = ujsMember(links, "warlight.shared.GameSettings");
        var latest = ujsMember(links, "warlight.shared.LatestGameInfo");
        var territories = ujsDictionaryOf(ujsMember(links, "warlight.shared.MapDetails"), "warlight.shared.TerritoryDetails");
        var us = links[names.us]();
        var picks = latest && latest[names.ownPicks];
        if (!game || game[names.state] === 5 || !(game[names.turns] >= 0) || !settings || settings[names.autoDistribution] !== false
            || !us || typeof us[names.playerId] !== "function" || !territories) {
            return null;
        }
        var nameOf = function (id) {
            var territory = ujsGet(territories, id);
            var name = territory && territory[names.territoryName];
            return typeof name === "string" && name.trim() ? name.trim() : "#" + id;
        };
        var known = Array.isArray(picks) && picks.length > 0;
        return {
            self: us[names.playerId](),
            gameId: String(game[names.gameId]),
            picks: known ? picks.slice() : null,
            names: known ? picks.map(nameOf) : null,
            nameOf: nameOf,
            history: history,
            state: ujsMember(live, "warlight.unity.viewmodels.live.livestates.HistoryState")
        };
    } catch (e) {
        return null;
    }
}

// Your pick list per game while you pick, the latest 100 games, as JSON; null when there's nothing new to keep.
function pickCombinationsRemember(stored, gameId, picks, now) {
    var games = {};
    try {
        games = JSON.parse(stored) || {};
    } catch (e) {
        games = {};
    }
    var kept = games[gameId];
    if (kept ? JSON.stringify(kept.p) === JSON.stringify(picks) : !picks.length) {
        return null;
    }
    if (picks.length) {
        games[gameId] = { p: picks, t: now };
    } else {
        delete games[gameId];
    }
    var ids = Object.keys(games).sort(function (a, b) {
        return games[b].t - games[a].t;
    });
    ids.slice(100).forEach(function (id) {
        delete games[id];
    });
    return JSON.stringify(games);
}

function pickCombinationsRemembered(stored, gameId) {
    try {
        var kept = (JSON.parse(stored) || {})[gameId];
        return kept && Array.isArray(kept.p) && kept.p.length ? kept.p : null;
    } catch (e) {
        return null;
    }
}

// War.app's View picks: its HistoryState's method that shows "Getting territory picks...", found by that text since
// its name is minified, asks the server and keeps the answer in one of the state's dictionaries, by player. If your
// picks are already kept, from this tab's View picks or from picking (on the class, by "game_player"), they're read
// from there instead: the method would draw them rather than ask. done(territory ids) or done(null).
function pickCombinationsRequestPicks(state, self, gameId, done, waitMs) {
    var keptIn = function (owner, key) {
        for (var name in owner) {
            var value;
            try {
                value = owner[name];
            } catch (e) {
                continue;
            }
            if (value && ujsClassName(value) === "system.collections.generic.Dictionary" && Array.isArray(value.keys)
                && value.keys.indexOf(key) !== -1 && Array.isArray(ujsGet(value, key))) {
                return ujsGet(value, key).slice();
            }
        }
        return null;
    };
    var proto = state && typeof state === "object" ? Object.getPrototypeOf(state) : null;
    var kept = function () {
        var names = warappNames("classes");
        var stateClass = proto && names && proto[names.classProto];
        return keptIn(state, self) || (stateClass ? keptIn(stateClass, gameId + "_" + self) : null);
    };
    var found = proto && kept();
    if (found) {
        done(found);
        return;
    }
    var ask = null;
    for (var name in proto || {}) {
        try {
            if (typeof proto[name] === "function" && String(proto[name]).indexOf("Getting territory picks") !== -1) {
                ask = name;
                break;
            }
        } catch (e) {
            continue;
        }
    }
    if (!ask) {
        done(null);
        return;
    }
    try {
        state[ask](self);
    } catch (e) {
        log("Couldn't ask war.app for your picks for Pick combinations: " + e);
        done(null);
        return;
    }
    var until = Date.now() + (waitMs || 10000);
    var check = function () {
        var picks = kept();
        if (picks || Date.now() >= until) {
            done(picks);
            return;
        }
        setTimeout(check, 200);
    };
    check();
}

// One of the HistoryManager's standings (GameStanding): -1 while picking, 0 at the start of turn 1. null while war.app
// hasn't got it.
function gameHistoryStanding(history, turn) {
    var names = warappNames("afterPicking");
    var standings = history && names ? history[names.standings] : null;
    return standings && Array.isArray(standings.keys) && standings.keys.indexOf(turn) !== -1 ? ujsGet(standings, turn) : null;
}

// The territories you held at the start of turn 1. null while war.app hasn't got that standing.
function pickCombinationsStartingTerritories(history, self) {
    try {
        var names = warappNames("afterPicking");
        var territories = ujsDictionaryOf(gameHistoryStanding(history, 0), "warlight.shared.TerritoryStanding");
        if (!names || !territories) {
            return null;
        }
        return territories.keys.filter(function (id) {
            var territory = ujsGet(territories, id);
            return !!territory && territory[names.owner] === self;
        });
    } catch (e) {
        return null;
    }
}

// Past the first turns war.app keeps only the latest standings until it downloads the game's history, which it does
// for its Statistics window the same way: (show a wait dialog, on failure, when done), found by the "LoadAllTurns" it
// logs since its name is minified.
function pickCombinationsLoadHistory(history, done) {
    var load = null;
    for (var name in history) {
        try {
            if (typeof history[name] === "function" && String(history[name]).indexOf("LoadAllTurns") !== -1) {
                load = name;
                break;
            }
        } catch (e) {
            continue;
        }
    }
    if (!load) {
        done();
        return;
    }
    try {
        history[load](true, done, done);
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

// Past picking, the button's spot in the game's title bar, ending at end; null where it would run into what's before it.
function pickCombinationsBarSpot(bar, end, before, width, height) {
    if (!bar || bar.width <= 0 || bar.height <= 0) {
        return null;
    }
    var left = Math.round(end - width);
    return left < before + 12 ? null : { left: left, top: Math.round(bar.top + (bar.height - height) / 2) };
}

// Where the buttons end in the title bar: before war.app's clocks and its Next Game button (there when a game is opened
// from the dashboard), whichever is first, else at the bar's end.
function pickButtonsBarEnd(bar, ahead) {
    var lefts = ahead.filter(function (rect) {
        return rect && rect.width > 0;
    }).map(function (rect) {
        return rect.left;
    });
    return lefts.length ? Math.min.apply(null, lefts) - 12 : bar.right - 8;
}

// The buttons for a game's picks (Pick combinations, Map) sit side by side: under war.app's Distributing box while you
// pick. Once picks are handed out they sit in the title bar (pickButtonsBarEnd), and left of the Orders panel when the
// window is too narrow for that. Each entry has an id,
// an order, create() for its button and update(button, picking), run every second with an empty button while hidden.
var pickButtons = [];

function addPickButton(entry) {
    pickButtons.push(entry);
    pickButtons.sort(function (a, b) {
        return a.order - b.order;
    });
    if (pickButtons.length > 1) {
        return;
    }
    addCSS(`
        #tuydPickButtons {
            position: fixed;
            z-index: 50;
            display: flex;
            gap: 6px;
            width: max-content;
            pointer-events: auto;
        }
        #tuydPickButtons .btn {
            flex: none;
            white-space: nowrap;
            transition: none;
        }
        #tuydPickButtons.tuydPickButtonsBar .btn {
            padding: 0 8px;
            font-size: 13px;
            line-height: 22px;
        }
    `);
    setInterval(placePickButtons, 1000);
}

function placePickButtons() {
    var shownRect = function (element) {
        return element && shownUjsElement(element) ? element.getBoundingClientRect() : null;
    };
    var box = ujsElement("PickingContainer", "_img");
    var hint = ujsElement("PicksBalloon");
    var picking = box && shownUjsElement(box) && hint && shownUjsElement(hint) && pickCombinationsStarts($(hint).text()) !== null
        ? box.getBoundingClientRect() : null;
    var shown = picking ? picking.width > 0 : !!pickCombinationsAfter(window.UJS_Hooks);
    var group = $("#tuydPickButtons");
    if (!shown) {
        group.remove();
        if (!picking && gameTitleBarRects()) {
            noteMissingNames("afterPicking");
        }
    } else if (!group.length) {
        group = $('<div id="tuydPickButtons"></div>').appendTo("body");
        group.on("pointerdown mousedown touchstart", function (event) {
            event.stopPropagation();
        });
        pickButtons.forEach(function (entry) {
            entry.create().appendTo(group);
        });
    }
    pickButtons.forEach(function (entry) {
        entry.update($("#" + entry.id), picking);
    });
    if (!shown) {
        return;
    }
    group.toggleClass("tuydPickButtonsBar", !picking);
    var spot = picking ? { left: Math.round(picking.left), top: Math.round(picking.bottom + 6) } : null;
    if (!picking) {
        var title = gameTitleBarRects();
        var ahead = [shownRect(ujsElement("ClockContainer", "_img")), shownRect(ujsElement("NextGameBtn", "_img"))];
        var notes = $("#tuydGameNotesBtn").filter(":visible")[0];
        var notesRect = notes ? notes.getBoundingClientRect() : null;
        var before = title && notesRect && notesRect.top < title.bar.bottom && notesRect.bottom > title.bar.top ? Math.max(title.after.right, notesRect.right) : title && title.after.right;
        spot = title ? pickCombinationsBarSpot(title.bar, pickButtonsBarEnd(title.bar, ahead), before, group.outerWidth(), group.outerHeight()) : null;
    }
    if (!spot) {
        group.removeClass("tuydPickButtonsBar");
        spot = teamPicksSpot(shownRect(ujsElement("OrdersList", "_pch")), group.outerWidth());
    }
    if (!spot) {
        group.remove();
        return;
    }
    group.css(spot);
}

// The game's settings go along once you've opened its Settings window in this tab; they're kept per game, since the
// window is gone once closed.
function setupPickCombinations() {
    var rememberPicks = function () {
        var match = /[?&]GameID=(\d+)/i.exec(location.href);
        if (!match) {
            return;
        }
        try {
            var next = pickCombinationsRemember(localStorage.getItem(PICK_LISTS_KEY), match[1], pickCombinationsPicks(ujsElement("OrdersListItemContents")), Date.now());
            if (next !== null) {
                localStorage.setItem(PICK_LISTS_KEY, next);
            }
        } catch (e) {
            log("Couldn't remember your picks for Pick combinations: " + e);
        }
    };
    var rememberedPicks = function (gameId) {
        try {
            return pickCombinationsRemembered(localStorage.getItem(PICK_LISTS_KEY), gameId);
        } catch (e) {
            return null;
        }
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
        var read = { game: pickCombinationsGame(ujsElement("PlayersSummary")), settings: storedSettings(), moveOrder: pickCombinationsMoveOrder(window.UJS_Hooks) };
        var after = pickCombinationsAfter(window.UJS_Hooks);
        if (!after) {
            read.picks = pickCombinationsPicks(ujsElement("OrdersListItemContents"));
            read.starts = pickCombinationsStarts($(ujsElement("PicksBalloon")).text());
            window.open(pickCombinationsUrl(read), "_blank", "noopener");
            return;
        }
        // Your picks or the history may have to be fetched first, and browsers only allow a new tab during the click.
        var tab = window.open("", "_blank");
        var send = function (names, owned) {
            read.picks = names || [];
            read.starts = owned ? owned.length : null;
            read.got = names && owned ? pickCombinationsGot(names, owned.map(after.nameOf)) : null;
            if (tab && !tab.closed) {
                tab.opener = null;
                tab.location.replace(pickCombinationsUrl(read));
            }
        };
        var withPicks = function (names) {
            var owned = pickCombinationsStartingTerritories(after.history, after.self);
            if (owned) {
                send(names, owned);
                return;
            }
            pickCombinationsLoadHistory(after.history, function () {
                send(names, pickCombinationsStartingTerritories(after.history, after.self));
            });
        };
        var remembered = after.names || rememberedPicks(after.gameId);
        if (remembered) {
            withPicks(remembered);
            return;
        }
        pickCombinationsRequestPicks(after.state, after.self, after.gameId, function (ids) {
            withPicks(ids ? ids.map(after.nameOf) : null);
        });
    };
    addPickButton({
        id: "tuydPickCombinations",
        order: 1,
        create: function () {
            return $('<a href="#" id="tuydPickCombinations" class="btn btn-primary btn-sm">Pick combinations</a>').on("click", open);
        },
        update: function (button, picking) {
            var dialog = ujsElement("SettingsDialog");
            var settings = dialog && shownUjsElement(dialog) ? pickCombinationsSettings(dialog) : null;
            if (settings && settings.text) {
                try {
                    sessionStorage.setItem("tuydPickSettings_" + settings.gameId, settings.text);
                } catch (e) {
                    log("Couldn't keep the game's settings for Pick combinations: " + e);
                }
            }
            if (picking) {
                rememberPicks();
            }
            if (!button.length) {
                return;
            }
            var stored = storedSettings();
            button.attr("title", (picking
                ? "Open your picks in Pick combinations (pdxlife.github.io/wl-tools), which shows what you can end up with and what it tells you. "
                : "Open your picks and the ones you got in Pick combinations (pdxlife.github.io/wl-tools), which shows what that tells you about the pick order. ")
                + (stored ? "This game's settings go too." : pickCombinationsMoveOrder(window.UJS_Hooks) ? "The move order goes too." : "Open Game → Game Settings → Show Full Settings first to send the move order too.") + " (Muli's Userscript)");
        }
    });
}
