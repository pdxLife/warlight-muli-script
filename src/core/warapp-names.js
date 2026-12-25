// war.app's code (ujs.js) is minified, and every build renames its fields and methods and can renumber its Services
// messages. The names and numbers the script needs are looked up in that file, by what each part does: a rule is
// where to look (a class, a mod API table or a text war.app logs) and a pattern whose last group is the name. A rule
// that finds nothing, or more than one name, leaves its features off rather than guessing.
var WARAPP_NAME_RULES = {
    classText: ["class", "warlight.shared.TeammateOrders", /;[\w$]+\.([\w$]+)="warlight\.shared\.TeammateOrders"/],
    classProto: ["class", "warlight.shared.TeammateOrders", /\.prototype=\{([\w$]+):[\w$]+\}/],
    get: ["class", "system.collections.generic.Dictionary", /([\w$]+):function\([\w$]+\)\{(?:(?!function).)*?"Key does not exist/],

    territoryName: ["table", "TerritoryDetails", /case "Name":return null==[\w$]+\.([\w$]+)\?/],
    bonusName: ["table", "BonusDetails", /case "Name":return null==[\w$]+\.([\w$]+)\?/],
    mapId: ["table", "MapFamily", /case "ID":return [\w$.]+\([\w$]+\.([\w$]+)\);/],
    owner: ["table", "TerritoryStanding", /case "OwnerPlayerID":return [\w$.]+\([\w$]+\.([\w$]+)\);/],
    moveOrder: ["table", "GameSettings", /case "MoveOrder":return [\w$.]+\([\w$]+\.([\w$]+)\);/],
    autoDistribution: ["table", "GameSettings", /case "AutomaticTerritoryDistribution":return [\w$.]+\([\w$]+\.([\w$]+)\);/],
    gameId: ["table", "GameWL", /case "ID":return [\w$.]+\([\w$]+\.([\w$]+)\);/],
    turns: ["table", "GameWL", /case "NumberOfTurns":return [\w$.]+\([\w$]+\.([\w$]+)\);/],
    state: ["table", "GameWL", /case "State":return [\w$.]+\([\w$]+\.([\w$]+)\);/],
    playerId: ["table", "GamePlayer", /case "ID":return [\w$.]+\([\w$]+\.([\w$]+)\(\)\);/],
    committed: ["table", "GamePlayer", /case "HasCommittedOrders":return [\w$.]+\([\w$]+\.([\w$]+)\);/],
    displayName: ["table", "GamePlayer", /case "DisplayName":return (?:(?!case ").)*?;([\w$]+)=[\w$]+\.([\w$]+)\([\w$]+,[\w$]+\);return null==\1\?/],
    pickTerritory: ["class", "warlight.unity.viewmodels.live.GameOrderPick", /case "TerritoryID":return [\w$.]+\([\w$]+\.([\w$]+)\);/],

    us: ["class", "warlight.unity.viewmodels.liveandlobby.GameLinks", /([\w$]+):function\(\)\{(?:(?!function).)*?"GameDetails\.Players is null"/],
    standings: ["class", "warlight.unity.viewmodels.live.HistoryManager", /null!=this\.([\w$]+),"Standings is null"/],
    ownPicks: ["class", "warlight.shared.LatestGameInfo", /function\(\)\{return [\w$]+\.[\w$]+\([\w$]+\)\}\):null;[\w$]+\.([\w$]+)=/],
    teammatePicks: ["class", "warlight.shared.TeammateOrders", /function\(\)\{return [\w$]+\.[\w$]+\([\w$]+\)\}\):null;[\w$]+\.([\w$]+)=/],
    teammateOrders: ["class", "warlight.shared.TeammateOrders", /\([\w$]+,[\w$]+,[\w$]+\):null\}\):null;[\w$]+\.([\w$]+)=/],
    turnOrders: ["class", "warlight.unity.live.livestates.buildingturn.BuildingTurnStateImplementation", /\(this\.([\w$]+),function\([\w$]+\)\{return [\w$]+\.[\w$]+ instanceof/],
    wrappedOrder: ["class", "warlight.unity.live.livestates.buildingturn.BuildingTurnStateImplementation", /\(this\.[\w$]+,function\(([\w$]+)\)\{return \1\.([\w$]+) instanceof/],

    loadOrders: ["after", "Mod failed to set orders", /throw [\w$]+;\}[\w$.]+\.([\w$]+)\([\w$]+\);/],
    ordersChanged: ["after", "Mod failed to set orders", /throw [\w$]+;\}[\w$.]+\([\w$]+\);[\w$.]+\.([\w$]+)\(\)\}/],
    highlightTerritory: ["after", "\"ChatMessage\",\"Clicked territory ", /^[^;]*;[\w$.]+\.([\w$]+)\([\w$]+\[0\]\);/],
    mapView: ["after", "\"ChatMessage\",\"Clicked territory ", /^[^;]*;[^;]*;[\w$.]+\.([\w$]+)\.[\w$]+\([\w$]+\[0\]\./],
    centerTerritory: ["after", "\"ChatMessage\",\"Clicked territory ", /^[^;]*;[^;]*;[\w$.]+\.([\w$]+)\([\w$]+\[0\]\./],
    territoryCenter: ["after", "\"ChatMessage\",\"Clicked territory ", /^[^;]*;[^;]*;[\w$.]+\([\w$]+\[0\]\.([\w$]+)\(\)\)/],
    highlightBonus: ["after", "\"ChatMessage\",\"Clicked bonus ", /^[^;]*;[\w$.]+\.([\w$]+)\([\w$]+\[0\]\);/],
    centerBonus: ["after", "\"ChatMessage\",\"Clicked bonus ", /^[^;]*;[^;]*;[\w$.]+\.([\w$]+)\([\w$]+\[0\]\)/]
};

var WARAPP_SERVICES = ["GetMapDetails", "GetMyTournaments", "GetClanWar", "GetClanWarMap", "GetClanWarClan", "GetClanWarGames", "GetClanWarTimeslots", "GetClanWarTimeslot"];

// The names each feature needs, all of them or none.
var WARAPP_NAME_GROUPS = {
    classes: ["classText", "classProto", "get"],
    places: ["classText", "classProto", "get", "territoryName", "bonusName", "highlightTerritory", "mapView", "centerTerritory", "territoryCenter", "highlightBonus", "centerBonus"],
    moveOrder: ["classText", "classProto", "moveOrder"],
    afterPicking: ["classText", "classProto", "get", "us", "playerId", "state", "turns", "gameId", "autoDistribution", "ownPicks", "territoryName", "standings", "owner"],
    map: ["classText", "classProto", "get", "mapId", "owner"],
    teamPicks: ["classText", "classProto", "get", "us", "playerId", "state", "committed", "displayName", "pickTerritory", "teammatePicks", "teammateOrders", "turnOrders", "wrappedOrder", "loadOrders", "ordersChanged"]
};

function findWarappNames(source) {
    var parts = {};
    // The file is wrapped at about 500 characters, where a space would be or between tokens.
    var unwrap = function (text) {
        return text.replace(/([\w$])\r?\n(?=[\w$"])/g, "$1 ").replace(/\r?\n/g, "");
    };
    var classSource = function (name) {
        var start = source.indexOf('["' + name + '"]=');
        if (start === -1) {
            return "";
        }
        var next = /[\w$]\s*\["[\w.]+"\]=\s*[\w$]+;/g;
        next.lastIndex = start + name.length;
        var end = next.exec(source);
        return unwrap(source.slice(start, end ? end.index : source.length));
    };
    // ModProxies, the mod API, has a table for each of war.app's types, from the names mods use to the minified ones.
    var tableSource = function (type) {
        var all = partOf("class", "warlight.shared.mods.ModProxies");
        var marker = 'case "proxyType":return"' + type + '"';
        var tables = [];
        for (var at = all.indexOf(marker); at !== -1; at = all.indexOf(marker, at + 1)) {
            tables.push(all.slice(all.lastIndexOf("switch(", at), at));
        }
        return tables.join("\n");
    };
    var afterText = function (text) {
        var at = source.indexOf(text);
        return at === -1 || source.indexOf(text, at + 1) !== -1 ? "" : unwrap(source.slice(at + text.length, at + text.length + 600));
    };
    var partOf = function (kind, name) {
        var key = kind + ":" + name;
        if (!(key in parts)) {
            parts[key] = kind === "class" ? classSource(name) : kind === "table" ? tableSource(name) : afterText(name);
        }
        return parts[key];
    };
    var only = function (text, pattern) {
        var found = [];
        var all = new RegExp(pattern.source, "g");
        for (var match = all.exec(text); match; match = all.exec(text)) {
            var name = match[match.length - 1];
            if (found.indexOf(name) === -1) {
                found.push(name);
            }
        }
        return found.length === 1 ? found[0] : null;
    };
    var names = {};
    Object.keys(WARAPP_NAME_RULES).forEach(function (key) {
        var rule = WARAPP_NAME_RULES[key];
        names[key] = only(partOf(rule[0], rule[1]), rule[2]);
    });
    var services = {};
    WARAPP_SERVICES.forEach(function (name) {
        var marker = 'return"' + name + '"';
        var at = source.indexOf(marker);
        var number = at === -1 ? null : only(unwrap(source.slice(Math.max(0, at - 20), at + marker.length)), new RegExp("case (\\d+):" + marker));
        services[name] = number === null ? null : Number(number);
    });
    return { names: names, services: services };
}

var warappFound = null;
var warappFoundLoad = null;

// The lookup runs once for each war.app build, the first time a feature asks for a name. The page has just loaded
// ujs.js itself, so it comes from the browser's cache.
function loadWarappNames() {
    if (warappFoundLoad) {
        return warappFoundLoad;
    }
    var tag = document.querySelector("script[src*='/ujs.js']");
    if (!tag) {
        return Promise.reject(new Error("war.app's ujs.js isn't on this page"));
    }
    var build = version + " " + tag.src;
    try {
        var stored = JSON.parse(localStorage.getItem(WARAPP_NAMES_KEY));
        if (stored && stored.build === build) {
            warappFound = stored;
            warappFoundLoad = Promise.resolve(stored);
            return warappFoundLoad;
        }
    } catch (e) {
        log("Couldn't read the stored war.app names: " + e);
    }
    warappFoundLoad = fetch(tag.src, { cache: "force-cache" }).then(function (response) {
        if (!response.ok) {
            throw new Error("answered " + response.status);
        }
        return response.text();
    }).then(function (source) {
        var found = findWarappNames(source);
        warappFound = { build: build, names: found.names, services: found.services };
        var missing = [found.names, found.services].map(function (list) {
            return Object.keys(list).filter(function (key) {
                return list[key] === null;
            });
        });
        missing = missing[0].concat(missing[1]);
        if (missing.length) {
            logError("Not found in war.app's code, so what needs them is off: " + missing.join(", "));
        }
        try {
            localStorage.setItem(WARAPP_NAMES_KEY, JSON.stringify(warappFound));
        } catch (e) {
            log("Couldn't store the war.app names: " + e);
        }
        return warappFound;
    });
    warappFoundLoad.catch(function (e) {
        logError("Couldn't look up names in war.app's code: " + e);
    });
    return warappFoundLoad;
}

// war.app's current names, when every one in the group was found; null otherwise, and until the lookup is done.
function warappNames(group) {
    if (!warappFound) {
        loadWarappNames().catch(function () {
        });
    }
    return warappFound && WARAPP_NAME_GROUPS[group].every(function (key) {
        return !!warappFound.names[key];
    }) ? warappFound.names : null;
}

// For a feature that would be on the screen now: says once why it isn't when its names weren't found in this build
// of war.app. Closing it hides it until war.app's next build.
function noteMissingNames(group) {
    if (warappFound && !warappNames(group)) {
        showWarappNote();
    }
}

function showWarappNote() {
    if ($("#tuydWarappNote").length) {
        return;
    }
    try {
        if (localStorage.getItem(WARAPP_NOTE_KEY) === warappFound.build) {
            return;
        }
    } catch (e) {
        return;
    }
    addCSS(`
        #tuydWarappNote {
            position: fixed;
            left: 50%;
            top: 60px;
            transform: translateX(-50%);
            z-index: 60;
            padding: 4px 10px;
            border: 1px solid #555;
            border-radius: 4px;
            background: #1c1c1c;
            color: #ddd;
            font-size: 13px;
            pointer-events: auto;
        }
        #tuydWarappNote a {
            margin-left: 8px;
            color: #ddd;
        }
    `);
    var note = $('<div id="tuydWarappNote">Muli\'s Userscript: a feature here is waiting for a script update after war.app\'s change.<a href="#" title="Hide until war.app\'s next update">✕</a></div>').appendTo("body");
    note.on("pointerdown mousedown touchstart", function (event) {
        event.stopPropagation();
    });
    note.find("a").on("click", function (event) {
        event.preventDefault();
        note.hide();
        try {
            localStorage.setItem(WARAPP_NOTE_KEY, warappFound.build);
        } catch (e) {
            log("Couldn't remember the closed note: " + e);
        }
    });
}
