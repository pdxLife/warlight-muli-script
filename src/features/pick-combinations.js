// Everything here is read from the text war.app shows (the Orders list, the Players panel, the picking hint and
// the Settings window), not from its game data, whose names change with each war.app update.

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
    if (read.settings) {
        parts.push("settings=" + encodeURIComponent(read.settings));
    }
    return PICK_TOOL_URL + (parts.length ? "#" + parts.join("&") : "");
}

// A button under war.app's Distributing box while you pick. The game's settings go along once you've opened its
// Settings window in this tab; they're kept per game, since the window is gone once closed.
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
        var spot = box && shownUjsElement(box) && hint && shownUjsElement(hint) ? box.getBoundingClientRect() : null;
        if (!spot || spot.width <= 0 || pickCombinationsStarts($(hint).text()) === null) {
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
        button.attr("title", "Open your picks in Pick combinations (pdxlife.github.io/wl-tools), which shows what you can end up with and what it tells you. "
            + (stored ? "This game's settings go too." : "Open Game → Game Settings → Show Full Settings first to send the move order too.") + " (Muli's Userscript)");
        button.css({ left: Math.round(spot.left), top: Math.round(spot.bottom + 6) });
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
        var url = pickCombinationsUrl({
            picks: pickCombinationsPicks(ujsElement("OrdersListItemContents")),
            game: pickCombinationsGame(ujsElement("PlayersSummary")),
            starts: pickCombinationsStarts($(ujsElement("PicksBalloon")).text()),
            settings: storedSettings()
        });
        window.open(url, "_blank", "noopener");
    };
    setInterval(update, 1000);
}
