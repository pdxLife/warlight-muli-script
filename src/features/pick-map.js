// The Map button opens the wl-tools map page with the game's map, its wastelands, the territories you could pick and
// your pick list on it. Everything is found in war.app's game data by class name; the only minified names are the
// IDs (aa), a territory's owner (Bb) and the history's standings (Eq), which Pick combinations reads too.

// The map's ID (war.app/Map/<id>) is its MapFamily's; MapDetails' own aa is the drawing's storage folder.
function pickMapId(hooks) {
    var family = ujsMember(ujsMember(ujsMember(hooks, "warlight.unity.viewmodels.liveandlobby.GameLinks"), "warlight.shared.MapDetails"), "warlight.shared.MapFamily");
    var id = family ? family.aa : null;
    return typeof id === "number" && id > 0 && id % 1 === 0 ? id : null;
}

// Territory IDs by name (a territory's only string field). A name two territories share gives null.
function pickMapTerritoryIds(hooks) {
    var territories = ujsDictionaryOf(ujsMember(ujsMember(hooks, "warlight.unity.viewmodels.liveandlobby.GameLinks"), "warlight.shared.MapDetails"), "warlight.shared.TerritoryDetails");
    var byName = {};
    (territories ? territories.keys : []).forEach(function (id) {
        var name = ujsOnlyValue(territories.Ca(id), "string");
        if (typeof name === "string" && name.trim()) {
            name = name.trim();
            byName[name] = Object.prototype.hasOwnProperty.call(byName, name) ? null : id;
        }
    });
    return byName;
}

// Your pick list as IDs, up to the first name that isn't one territory's.
function pickMapIds(names, byName) {
    var ids = [];
    for (var i = 0; i < names.length; i++) {
        var id = Object.prototype.hasOwnProperty.call(byName, names[i]) ? byName[names[i]] : null;
        if (typeof id !== "number") {
            break;
        }
        ids.push(id);
    }
    return ids;
}

function pickMapMostCommon(values) {
    var counts = {};
    var best = null;
    values.forEach(function (value) {
        counts[value] = (counts[value] || 0) + 1;
        if (best === null || counts[value] > counts[best] || (counts[value] === counts[best] && value < best)) {
            best = value;
        }
    });
    return best;
}

// From a GameStanding: the territories you can pick (owner -2), the armies most neutral territories (owner 0) have,
// and the wastelands, the neutrals with other armies, at their most common size. Wastelands the size of the other
// neutrals can't be told apart, so none are sent then.
function pickMapStanding(standing) {
    var rows = ujsDictionaryOf(standing, "warlight.shared.TerritoryStanding");
    if (!rows) {
        return null;
    }
    var pickable = [];
    var neutrals = [];
    rows.keys.forEach(function (id) {
        var row = rows.Ca(id);
        if (row && row.Bb === -2) {
            pickable.push(id);
        } else if (row && row.Bb === 0) {
            var armies = ujsOnlyValue(ujsMember(row, "warlight.shared.Armies"), "number");
            if (armies !== null) {
                neutrals.push({ id: id, armies: armies });
            }
        }
    });
    var neutral = pickMapMostCommon(neutrals.map(function (row) {
        return row.armies;
    }));
    var wastelands = neutrals.filter(function (row) {
        return row.armies !== neutral;
    });
    var byId = function (a, b) {
        return a - b;
    };
    return {
        pickable: pickable.sort(byId),
        neutral: neutral,
        wastelands: wastelands.map(function (row) {
            return row.id;
        }).sort(byId),
        wasteArmies: pickMapMostCommon(wastelands.map(function (row) {
            return row.armies;
        }))
    };
}

// Past picking: the standing while picking (-1 among the HistoryManager's standings), or else the one at the start of
// turn 1 (0), which has the wastelands but no longer the territories you could pick.
function pickMapHistoryStanding(history) {
    var standings = history && history.Eq;
    if (!standings || !Array.isArray(standings.keys) || typeof standings.Ca !== "function") {
        return null;
    }
    var key = standings.keys.indexOf(-1) !== -1 ? -1 : standings.keys.indexOf(0) !== -1 ? 0 : null;
    return key === null ? null : standings.Ca(key);
}

// The map page keeps each game's plan (notes, arrows, pick order) for a week by this ID.
function pickMapGameId(href) {
    var match = /[?&]GameID=(\d+)/i.exec(href || "");
    return match ? match[1] : null;
}

function pickMapUrl(read) {
    var parts = ["m=" + read.map];
    if (/^\d+$/.test(read.gameId || "")) {
        parts.push("gid=" + read.gameId);
    }
    var standing = read.standing;
    if (read.game) {
        parts.push("g=" + read.game);
    }
    if (read.starts) {
        parts.push("s=" + read.starts);
    }
    if (standing && standing.neutral !== null) {
        parts.push("na=" + standing.neutral);
    }
    if (standing && standing.wastelands.length) {
        parts.push("wa=" + standing.wasteArmies);
    }
    if (read.picks && read.picks.length) {
        parts.push("p=" + read.picks.join("-"));
    }
    if (standing && standing.wastelands.length) {
        parts.push("w=" + standing.wastelands.join("-"));
    }
    if (standing && standing.pickable.length) {
        parts.push("pk=" + standing.pickable.join("-"));
    }
    return PICK_MAP_URL + "#" + parts.join("&");
}

// Shown with Pick combinations, in the same games, right of it.
function setupPickMap() {
    var warned = false;
    var open = function (event) {
        event.preventDefault();
        var hooks = window.UJS_Hooks;
        var read = { map: pickMapId(hooks), gameId: pickMapGameId(location.href), game: pickCombinationsGame(ujsElement("PlayersSummary")) };
        if (!read.map) {
            return;
        }
        var byName = pickMapTerritoryIds(hooks);
        var after = pickCombinationsAfter(hooks);
        if (!after) {
            read.starts = pickCombinationsStarts($(ujsElement("PicksBalloon")).text());
            read.picks = pickMapIds(pickCombinationsPicks(ujsElement("OrdersListItemContents")), byName);
            read.standing = pickMapStanding(ujsMember(ujsMember(ujsMember(hooks, "warlight.unity.viewmodels.liveandlobby.GameLinks"),
                "warlight.shared.LatestGameInfo"), "warlight.shared.GameStanding"));
            window.open(pickMapUrl(read), "_blank", "noopener");
            return;
        }
        // Your picks or the history may have to be fetched first, and browsers only allow a new tab during the click.
        var tab = window.open("", "_blank");
        var send = function (ids) {
            var owned = pickCombinationsStartingTerritories(after.history, after.self);
            read.starts = owned ? owned.length : null;
            read.picks = ids || [];
            read.standing = pickMapStanding(pickMapHistoryStanding(after.history));
            if (tab && !tab.closed) {
                tab.opener = null;
                tab.location.replace(pickMapUrl(read));
            }
        };
        var withPicks = function (ids) {
            var standings = after.history.Eq;
            if (standings && Array.isArray(standings.keys) && standings.keys.indexOf(-1) !== -1 && pickCombinationsStartingTerritories(after.history, after.self)) {
                send(ids);
                return;
            }
            pickCombinationsLoadHistory(after.history, function () {
                send(ids);
            });
        };
        if (after.picks) {
            withPicks(after.picks);
            return;
        }
        var remembered = null;
        try {
            remembered = pickCombinationsRemembered(localStorage.getItem(PICK_LISTS_KEY), after.gameId);
        } catch (e) {
            remembered = null;
        }
        if (remembered) {
            withPicks(pickMapIds(remembered, byName));
            return;
        }
        pickCombinationsRequestPicks(after.state, after.self, after.gameId, withPicks);
    };
    addPickButton({
        id: "tuydPickMap",
        order: 2,
        create: function () {
            return $('<a href="#" id="tuydPickMap" class="btn btn-primary btn-sm" title="Plan your picks on the map (Muli\'s Userscript)">Map</a>').on("click", open);
        },
        update: function (button) {
            if (!button.length) {
                return;
            }
            var known = pickMapId(window.UJS_Hooks) !== null;
            button.toggle(known);
            if (!known && !warned) {
                warned = true;
                log("Map button: couldn't find the map's ID in war.app's game data");
            }
        }
    });
}
