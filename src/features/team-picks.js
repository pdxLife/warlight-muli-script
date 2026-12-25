// war.app's game data (window.UJS_Hooks) holds the turn being built (ujsTurn()), the game (GameLinks) and its
// GameOrderPick class, found by their class names; the rest are names warappNames() looks up, and this is null
// without them. A teammate's picks reach you once they commit, as territory ids in their order (TeammateOrders, in
// LatestGameInfo).
function teamPicksState(hooks) {
    try {
        var names = warappNames("teamPicks");
        var turn = ujsTurn(hooks);
        var links = ujsMember(hooks, "warlight.unity.viewmodels.liveandlobby.GameLinks");
        var Pick = ujsMember(hooks, "warlight.unity.viewmodels.live.GameOrderPick");
        if (!names || !turn || typeof turn[names.loadOrders] !== "function" || typeof turn[names.ordersChanged] !== "function" || typeof Pick !== "function"
            || !links || typeof links[names.us] !== "function") {
            return null;
        }
        var game = ujsMember(links, "warlight.shared.GameWL");
        var us = links[names.us]();
        var sent = ujsDictionaryOf(ujsMember(links, "warlight.shared.LatestGameInfo"), "warlight.shared.TeammateOrders");
        if (!game || game[names.state] !== 5 || !us || us[names.committed] !== false || typeof us[names.playerId] !== "function"
            || ujsGetter(ujsLiveGame(hooks), "get_CurrentState") !== turn || !sent) {
            return null;
        }
        var players = ujsDictionaryOf(game, "warlight.shared.GamePlayer");
        var self = us[names.playerId]();
        var picksOf = function (orders) {
            return (orders || []).filter(function (order) {
                return order instanceof Pick;
            }).map(function (order) {
                return order[names.pickTerritory];
            });
        };
        var teammates = sent.keys.map(function (id) {
            var orders = ujsGet(sent, id) || {};
            var player = players && players.keys.indexOf(id) !== -1 ? ujsGet(players, id) : null;
            var picks = orders[names.teammatePicks];
            return {
                id: id,
                name: player && typeof player[names.displayName] === "function" ? String(player[names.displayName](null) || "") : "",
                picks: Array.isArray(picks) ? picks.slice() : picksOf(orders[names.teammateOrders])
            };
        }).filter(function (teammate) {
            return teammate.id !== self && teammate.picks.length > 0;
        });
        if (!teammates.length) {
            return null;
        }
        return {
            self: self,
            own: picksOf((turn[names.turnOrders] || []).map(function (wrapped) {
                return wrapped && wrapped[names.wrappedOrder];
            })),
            teammates: teammates
        };
    } catch (e) {
        return null;
    }
}

// Replaces your picks with the teammate's, in their order, the way war.app's mod API sets orders: load them,
// then the orders-changed refresh, which saves them as unfinished orders. Nothing is committed.
function copyTeammatePicks(hooks, self, picks) {
    var names = warappNames("teamPicks");
    var Pick = ujsMember(hooks, "warlight.unity.viewmodels.live.GameOrderPick");
    var turn = ujsTurn(hooks);
    turn[names.loadOrders](picks.map(function (territory, index) {
        return new Pick(self, territory, index);
    }));
    turn[names.ordersChanged]();
}

function teamPicksReplaceQuestion(own, teammate) {
    if (!own.length || own.join(",") === teammate.picks.join(",")) {
        return null;
    }
    return "Replace your " + own.length + (own.length === 1 ? " pick" : " picks") + " with " + (teammate.name || "your teammate") + "'s "
        + teammate.picks.length + "? Nothing is committed: you can still change them before you commit.";
}

function teamPicksHtml(teammates) {
    return teammates.map(function (teammate) {
        var name = teammate.name || "teammate";
        return '<a href="#" class="btn btn-primary btn-sm tuydTeamPicksBtn" data-player="' + htmlEscape(String(teammate.id)) + '" title="'
            + htmlEscape("Put " + name + "'s " + teammate.picks.length + " picks, in their order, in place of yours. Nothing is committed (Muli's Userscript)")
            + '">Copy ' + htmlEscape(name) + "'s picks</a>";
    }).join("");
}

// Left of war.app's Orders panel, level with its top; null when the panel isn't shown.
function teamPicksSpot(panel, width) {
    if (!panel || panel.width <= 0 || panel.height <= 0) {
        return null;
    }
    return { left: Math.max(8, Math.round(panel.left - 8 - width)), top: Math.round(panel.top) };
}

function setupTeamPicksCopy() {
    addCSS(`
        #tuydTeamPicks {
            position: fixed;
            z-index: 50;
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            gap: 4px;
            pointer-events: auto;
        }
        #tuydTeamPicks .tuydTeamPicksBtn {
            max-width: 220px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            transition: none;
        }
    `);
    var state = null;
    var shown = "";
    var flash = null;
    var update = function () {
        var box = $("#tuydTeamPicks");
        var panel = ujsElement("OrdersList", "_pch");
        state = panel && shownUjsElement(panel) ? teamPicksState(window.UJS_Hooks) : null;
        if (!state) {
            if (panel && shownUjsElement(panel) && ujsElement("PicksBalloon") && /^[23]v/.test(pickCombinationsGame(ujsElement("PlayersSummary")) || "")) {
                noteMissingNames("teamPicks");
            }
            box.remove();
            shown = "";
            return;
        }
        var key = JSON.stringify(state.teammates);
        if (!box.length) {
            box = $('<div id="tuydTeamPicks"></div>').appendTo("body");
            box.on("pointerdown mousedown touchstart", function (event) {
                event.stopPropagation();
            });
            box.on("click", ".tuydTeamPicksBtn", copy);
        }
        if (key !== shown && !flash) {
            shown = key;
            box.html(teamPicksHtml(state.teammates));
        }
        var spot = teamPicksSpot(panel.getBoundingClientRect(), box.outerWidth());
        if (spot) {
            box.css(spot);
        }
    };
    var copy = function (event) {
        event.preventDefault();
        var button = $(this);
        var current = teamPicksState(window.UJS_Hooks);
        var id = String(button.attr("data-player"));
        var teammate = current && current.teammates.filter(function (candidate) {
            return String(candidate.id) === id;
        })[0];
        if (!teammate) {
            update();
            return;
        }
        var question = teamPicksReplaceQuestion(current.own, teammate);
        if (question && !window.confirm(question)) {
            return;
        }
        try {
            copyTeammatePicks(window.UJS_Hooks, current.self, teammate.picks);
        } catch (e) {
            logError("Couldn't copy " + teammate.name + "'s picks: " + e);
            return;
        }
        clearTimeout(flash);
        button.text("Copied: check, then commit");
        flash = setTimeout(function () {
            flash = null;
            shown = "";
            update();
        }, 4000);
    };
    setInterval(update, 1000);
}
