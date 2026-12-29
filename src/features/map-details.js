var MAP_DETAILS_BATCH = 500;
var MAP_DETAILS_MAX_BYTES = 5e6;
var MAP_DETAILS_MAX_COMMANDS = 50000;

var mapDesignerRequest = null;

// The designer asks for the open map's metadata each time it opens, with the header war.app's other requests need and
// the email of the signed-in account. Only the latest request is kept, in memory.
function watchMapDesignerRequests() {
    var open = XMLHttpRequest.prototype.open;
    var send = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url) {
        this.tuydMapDesigner = /[?&]m=GetMapDesignMetadata(?:&|$)/.test(String(url));
        return open.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function (body) {
        if (this.tuydMapDesigner && typeof body === "string") {
            mapDesignerRequest = body;
        }
        return send.apply(this, arguments);
    };
}

function mapDesignerRequestParts(body) {
    var hex = String(body || "").trim().toUpperCase();
    if (!/^(?:[0-9A-F]{2})+$/.test(hex) || hex.substr(4, 8) !== "39F1475A") {
        return null;
    }
    var bytes = hexBytes(hex);
    var r = binaryReader(bytes);
    try {
        r.p = 14;
        r.optional(function () {
            r.dict(r.int, r.text);
        });
        r.text();
        r.int();
        r.int();
        r.double();
        r.double();
        r.int();
        var account = r.p;
        var end = bytes.length - 4;
        var email = null;
        for (var p = account + 1; bytes[account] === 1 && p < end && !email; p++) {
            r.p = p;
            try {
                var text = r.text();
                email = r.p === end && /^[^\s@]+@[^\s@]+$/.test(text || "") ? text : null;
            } catch (e) {
                email = null;
            }
        }
        return email ? { head: hex.slice(0, 20), extras: hex.slice(28, account * 2), email: email } : null;
    } catch (e) {
        return null;
    }
}

function parseMapDetails(hex) {
    return readServiceReply(hex, serviceOp("GetMapDetails"), function (r) {
        var map = readMapDetailsHead(r);
        map.territories = r.map(r.int, function () {
            return r.optional(function () {
                var next = Object.keys(r.map(r.int, function () {
                    return r.optional(function () {
                        r.int();
                        r.byte();
                        return true;
                    });
                })).map(Number);
                return { next: next, id: r.int(), x: r.double(), y: r.double(), name: r.text() || "", bonuses: r.optional(function () {
                    return r.list(r.int);
                }) || [] };
            });
        });
        r.int();
        r.text();
        r.int();
        return map;
    });
}

function fetchMapDetails(mapId) {
    return loadWarappNames().then(function () {
        var parts = mapDesignerRequestParts(mapDesignerRequest);
        var op = serviceOp("GetMapDetails");
        if (!parts || !op) {
            throw new Error("Couldn't read this map from War.app. Reload the page, open the map again and retry; if that doesn't help, the script needs an update.");
        }
        return fetch("/Services?m=GetMapDetails&js=1", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
            body: parts.head + littleEndianHex(op) + parts.extras + littleEndianHex(mapId)
        });
    }).then(function (response) {
        if (!response.ok) {
            throw new Error("War.app answered " + response.status + " when asked for this map.");
        }
        return response.text();
    }).then(function (hex) {
        var map = parseMapDetails(hex);
        if (!map || map.id !== mapId) {
            throw new Error("Couldn't read this map from War.app, so nothing was changed.");
        }
        return map;
    });
}

// A details file can come from anyone, so each command is checked and copied field by field.
function readMapDetailsFile(text) {
    var data;
    try {
        data = JSON.parse(text);
    } catch (e) {
        data = null;
    }
    if (!data || data.format !== "wl-tools-map" || !Array.isArray(data.commands)) {
        throw new Error("This isn't a details file from Map maker. Its name ends in .details.json.");
    }
    if (data.version !== 1) {
        throw new Error("This details file is from a newer Map maker. Update the script first.");
    }
    if (data.commands.length > MAP_DETAILS_MAX_COMMANDS) {
        throw new Error("This details file is too large.");
    }
    var bonuses = Object.create(null);
    var fail = function (i) {
        throw new Error("Entry " + (i + 1) + " of the details file isn't valid, so nothing was read from it.");
    };
    var commands = data.commands.map(function (entry, i) {
        var id = function (value) {
            return Number.isInteger(value) && value > 0 && value <= 1e6 ? value : fail(i);
        };
        var name = function (value) {
            if (typeof value !== "string" || !value.trim()) {
                fail(i);
            }
            if (value.length > 50) {
                throw new Error("\"" + value.slice(0, 50) + "…\" is longer than War.app's 50 characters. Shorten it in Map maker and export again.");
            }
            return value;
        };
        var coordinate = function (value) {
            return typeof value === "string" && /^\d{1,5}(?:\.\d{1,10})?$/.test(value) ? value : fail(i);
        };
        switch (entry && entry.command) {
            case "setTerritoryName":
                return { command: "setTerritoryName", id: id(entry.id), name: name(entry.name) };
            case "setTerritoryCenterPoint":
                return { command: "setTerritoryCenterPoint", id: id(entry.id), x: coordinate(entry.x), y: coordinate(entry.y) };
            case "addTerritoryConnection":
                if (entry.wrap !== "Normal" || entry.id1 === entry.id2) {
                    fail(i);
                }
                return { command: "addTerritoryConnection", id1: id(entry.id1), id2: id(entry.id2), wrap: "Normal" };
            case "addBonus":
                if (!Number.isInteger(entry.armies) || Math.abs(entry.armies) > 1000 || !/^#[0-9a-f]{6}$/i.test(entry.color)) {
                    fail(i);
                }
                if (bonuses[name(entry.name)]) {
                    throw new Error("Two bonuses are called \"" + entry.name + "\". Rename one in Map maker and export again.");
                }
                bonuses[entry.name] = true;
                return { command: "addBonus", name: entry.name, armies: entry.armies, color: entry.color };
            case "addTerritoryToBonus":
                return { command: "addTerritoryToBonus", id: id(entry.id), bonusName: bonuses[name(entry.bonusName)] ? entry.bonusName : fail(i) };
            default:
                return fail(i);
        }
    });
    if (!commands.length) {
        throw new Error("This details file is empty.");
    }
    return { name: typeof data.name === "string" ? data.name : "", commands: commands };
}

// What the map still lacks. War.app's API makes a second bonus when one is added twice, and can't remove a connection
// or change a bonus's armies, so those differences become notes.
function mapDetailsPlan(commands, map) {
    if (map.state !== 0) {
        throw new Error("War.app only lets you change maps in Development mode, and this one isn't.");
    }
    var unknown = [];
    commands.forEach(function (c) {
        [c.id, c.id1, c.id2].forEach(function (id) {
            if (id !== undefined && !map.territories[id] && unknown.indexOf(id) === -1) {
                unknown.push(id);
            }
        });
    });
    if (unknown.length) {
        throw new Error("The file has territories this map doesn't (" + unknown.slice(0, 5).join(", ") + (unknown.length > 5 ? "…" : "") + "). Upload the drawing exported together with this file first.");
    }
    var existing = Object.create(null);
    Object.keys(map.bonuses).forEach(function (key) {
        var bonus = map.bonuses[key];
        (existing[bonus.name] = existing[bonus.name] || []).push(bonus);
    });
    var plan = { commands: [], names: 0, renamed: 0, centers: 0, connections: 0, bonuses: 0, members: 0, notes: [] };
    var seen = Object.create(null);
    var inFile = Object.create(null);
    var named = Object.create(null);
    var otherArmies = [];
    var add = function (kind, c) {
        var key = JSON.stringify(c);
        if (!seen[key]) {
            seen[key] = true;
            plan[kind]++;
            plan.commands.push(c);
        }
    };
    commands.forEach(function (c) {
        var territory = map.territories[c.id];
        var bonus = existing[c.name || c.bonusName];
        if (c.command === "setTerritoryName") {
            named[c.id] = true;
            if (territory.name !== c.name) {
                add("names", c);
                plan.renamed += territory.name && territory.name !== "Unnamed" ? 1 : 0;
            }
        } else if (c.command === "setTerritoryCenterPoint") {
            if (Math.abs(territory.x - Number(c.x)) > 0.01 || Math.abs(territory.y - Number(c.y)) > 0.01) {
                add("centers", c);
            }
        } else if (c.command === "addTerritoryConnection") {
            var pair = Math.min(c.id1, c.id2) + "-" + Math.max(c.id1, c.id2);
            if (!inFile[pair] && map.territories[c.id1].next.indexOf(c.id2) === -1) {
                add("connections", c);
            }
            inFile[pair] = true;
        } else if (c.command === "addBonus") {
            named["bonus " + c.name] = true;
            if (!bonus) {
                add("bonuses", c);
            } else if (bonus.length > 1) {
                plan.notes.push("The map has " + bonus.length + " bonuses called \"" + c.name + "\", so its territories are left alone. Delete the extra ones in the designer.");
            } else if (bonus[0].armies !== c.armies) {
                otherArmies.push("\"" + c.name + "\" (" + bonus[0].armies + " on the map, " + c.armies + " in the file)");
            }
        } else if (!bonus || bonus.length === 1 && bonus[0].territories.indexOf(c.id) === -1) {
            add("members", c);
        }
    });
    if (otherArmies.length) {
        plan.notes.push("Set the armies of these bonuses yourself, in the designer: " + otherArmies.join(", ") + ".");
    }
    var extraConnections = 0;
    Object.keys(map.territories).forEach(function (id) {
        map.territories[id].next.forEach(function (other) {
            extraConnections += Number(id) < other && !inFile[id + "-" + other] ? 1 : 0;
        });
    });
    var extraBonuses = Object.keys(existing).filter(function (name) {
        return !named["bonus " + name];
    });
    var unnamed = Object.keys(map.territories).filter(function (id) {
        return !named[id];
    }).length;
    if (extraConnections) {
        plan.notes.push("The map has " + countOf(extraConnections, "connection") + " the file doesn't. They stay; remove them in the designer if they're wrong.");
    }
    if (extraBonuses.length) {
        plan.notes.push("These bonuses aren't in the file and stay: " + extraBonuses.join(", ") + ".");
    }
    if (unnamed) {
        plan.notes.push("The file says nothing about " + countOf(unnamed, "territory", "territories") + " of this map.");
    }
    return plan;
}

function countOf(count, one, many) {
    return count + " " + (count === 1 ? one : many || one + "s");
}

function mapDetailsPlanLines(plan) {
    return [
        plan.names && "Name " + countOf(plan.names, "territory", "territories") + (plan.renamed ? " (" + plan.renamed + " already named, which this replaces)" : ""),
        plan.centers && "Place " + countOf(plan.centers, "center point"),
        plan.connections && "Add " + countOf(plan.connections, "connection"),
        plan.bonuses && "Add " + countOf(plan.bonuses, "bonus", "bonuses"),
        plan.members && "Put territories in bonuses (" + plan.members + ")"
    ].filter(Boolean);
}

// The token works like a password: it's read for this one job, sent back to war.app only, and never kept or logged.
function fetchApiToken() {
    return fetch("/API/GetAPIToken", { credentials: "same-origin", cache: "no-store" }).then(function (response) {
        return response.json();
    }).catch(function () {
        return null;
    }).then(function (reply) {
        var key = Object.keys(reply || {}).filter(function (name) {
            return /token/i.test(name) && typeof reply[name] === "string" && reply[name];
        })[0];
        if (!key) {
            throw new Error("War.app didn't give access to your account, so nothing was sent. Sign in again and retry.");
        }
        return reply[key];
    });
}

function sendMapDetails(mapId, email, commands, onSend) {
    return fetchApiToken().then(function (token) {
        var sendFrom = function (start) {
            if (start >= commands.length) {
                return Promise.resolve();
            }
            onSend(start);
            return fetch("/API/SetMapDetails", {
                method: "POST",
                credentials: "same-origin",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email, APIToken: token, mapID: mapId, commands: commands.slice(start, start + MAP_DETAILS_BATCH) })
            }).then(function (response) {
                return response.text().then(function (text) {
                    var reply = null;
                    try {
                        reply = JSON.parse(text);
                    } catch (e) {
                        reply = null;
                    }
                    if (reply && reply.error) {
                        throw new Error("War.app refused: " + String(reply.error).split(token).join("…").slice(0, 200));
                    }
                    if (!response.ok) {
                        throw new Error("War.app answered " + response.status + ".");
                    }
                });
            }).then(function () {
                return sendFrom(start + MAP_DETAILS_BATCH);
            });
        };
        return sendFrom(0);
    });
}

function mapDesignerLink() {
    return $("a[href^='/DownloadWarzoneMap.svg?ID=']").filter(function () {
        return shownUjsElement(this) && this.getBoundingClientRect().width > 0;
    }).last()[0] || null;
}

function mapDesignerMapId(link) {
    var match = /[?&]ID=(\d+)(?:&|$)/.exec(link ? link.getAttribute("href") : "");
    return match ? Number(match[1]) : null;
}

function mapDetailsList(lines) {
    return $("<ul>").append(lines.map(function (line) {
        return $("<li>").text(line)[0];
    }));
}

function openMapDetailsDialog(mapId) {
    var sending = false;
    var sent = false;
    var plan = null;
    var commands = null;
    var picked = 0;
    var dialog = $('<dialog id="tuydMapDetails"><h3>Fill in from Map maker</h3>'
        + '<p>Choose the details file you downloaded in <a href="https://pdxlife.github.io/wl-tools/maker/" target="_blank" rel="noopener">Map maker</a>. Upload its drawing to this map first.</p>'
        + '<p><input type="file" accept=".json,application/json" aria-label="Details file"></p>'
        + '<div class="tuydMapDetailsPlan" role="status"></div>'
        + '<div class="tuydMapDetailsButtons"><button type="button" class="btn btn-primary btn-sm tuydSend" disabled>Fill in</button> <button type="button" class="btn btn-secondary btn-sm tuydClose">Cancel</button></div></dialog>').appendTo("body");
    var input = dialog.find("input");
    var send = dialog.find(".tuydSend");
    var close = dialog.find(".tuydClose");
    var area = dialog.find(".tuydMapDetailsPlan");
    var say = function (text, failed) {
        area.empty().append($("<p>").text(text).toggleClass("tuydFailed", !!failed));
    };
    var finished = function () {
        sending = false;
        dialog.children("p").hide();
        send.hide();
        close.text("Open the map again").prop("disabled", false);
    };
    var leave = function () {
        if (sending) {
            return;
        }
        if (sent) {
            location.assign("/MultiPlayer?DesignSpecificMapID=" + mapId);
            return;
        }
        picked++;
        dialog.remove();
    };
    dialog.on("keydown keyup keypress pointerdown mousedown mouseup touchstart wheel", function (event) {
        event.stopPropagation();
    }).on("cancel", function (event) {
        event.preventDefault();
        leave();
    });
    close.on("click", leave);
    input.on("change", function () {
        var file = input[0].files[0];
        var turn = ++picked;
        plan = null;
        send.prop("disabled", true);
        if (!file) {
            area.empty();
            return;
        }
        if (file.size > MAP_DETAILS_MAX_BYTES) {
            say("This file is too large to be a details file from Map maker.", true);
            return;
        }
        say("Comparing the file with the map…");
        file.text().then(function (text) {
            commands = readMapDetailsFile(text).commands;
            return fetchMapDetails(mapId);
        }).then(function (map) {
            if (turn !== picked) {
                return;
            }
            var found = mapDetailsPlan(commands, map);
            if (found.commands.length) {
                plan = found;
                say("This will change map " + mapId + " on War.app:");
                mapDetailsList(mapDetailsPlanLines(plan)).appendTo(area);
            } else {
                say("The map already has everything in this file.");
            }
            if (found.notes.length) {
                $("<p>").text("Not changed:").appendTo(area);
                mapDetailsList(found.notes).appendTo(area);
            }
            if (plan) {
                $("<p>").text("If you changed anything in the designer, cancel and press its Save button first: the map is opened again afterwards, and unsaved changes are lost.").appendTo(area);
                send.prop("disabled", false);
            }
        }).catch(function (e) {
            if (turn === picked) {
                say(e.message, true);
            }
        });
    });
    send.on("click", function () {
        var parts = mapDesignerRequestParts(mapDesignerRequest);
        if (!plan || !parts || sending) {
            return;
        }
        sending = true;
        input.add(send).add(close).prop("disabled", true);
        say("Sending to War.app…");
        sendMapDetails(mapId, parts.email, plan.commands, function (start) {
            sent = true;
            say("Sending to War.app… " + start + " of " + plan.commands.length);
        }).then(function () {
            say("Checking the map…");
            return fetchMapDetails(mapId).then(function (map) {
                var left = mapDetailsPlan(commands, map);
                if (left.commands.length) {
                    say("War.app took the file, but these are still missing. Open the map again and repeat to send only them:", true);
                    mapDetailsList(mapDetailsPlanLines(left)).appendTo(area);
                } else {
                    say("Done: the map on War.app now has everything in the file.");
                }
            }, function () {
                say("War.app took the file, but the map couldn't be read back to check it. Open it again and have a look.", true);
            });
        }).then(finished, function (e) {
            if (sent) {
                say(e.message + " Part of the file may have arrived. Open the map again and repeat: only what's missing is sent.", true);
                finished();
                return;
            }
            sending = false;
            input.add(send).add(close).prop("disabled", false);
            say(e.message, true);
        });
    });
    dialog[0].showModal();
}

function placeMapDetailsButton() {
    var link = mapDesignerLink();
    var button = $("#tuydMapDetailsBtn");
    if (!link || !mapDesignerMapId(link)) {
        button.remove();
        return;
    }
    if (!button.length) {
        button = $('<button type="button" id="tuydMapDetailsBtn" class="btn btn-primary btn-sm" title="Enter names, center points, connections and bonuses from a Map maker details file (Muli\'s Userscript)">Fill in from Map maker</button>').appendTo("body");
        button.on("pointerdown mousedown touchstart", function (event) {
            event.stopPropagation();
        }).on("click", function () {
            var mapId = mapDesignerMapId(mapDesignerLink());
            if (mapId && !$("#tuydMapDetails").length) {
                openMapDetailsDialog(mapId);
            }
        });
    }
    var rect = link.getBoundingClientRect();
    button.css({ left: Math.round(rect.right + 20), top: Math.round(rect.top) });
}

function setupMapDetails() {
    addCSS(`
        #tuydMapDetailsBtn {
            position: fixed;
            z-index: 40;
            pointer-events: auto;
        }
        #tuydMapDetails {
            width: 460px;
            max-width: calc(100vw - 32px);
            max-height: calc(100vh - 32px);
            overflow: auto;
            padding: 16px 20px;
            border: 1px solid #555;
            border-radius: 6px;
            background: #1c1c1c;
            color: #ddd;
            font-size: 14px;
            overflow-wrap: anywhere;
        }
        #tuydMapDetails::backdrop {
            background: rgba(0, 0, 0, .6);
        }
        #tuydMapDetails h3 {
            margin: 0 0 10px;
            font-size: 20px;
        }
        #tuydMapDetails p {
            margin: 0 0 10px;
        }
        #tuydMapDetails ul {
            margin: 0 0 10px;
            padding-left: 20px;
        }
        #tuydMapDetails a {
            color: #6db3f2;
        }
        #tuydMapDetails .tuydFailed {
            color: #ff9d8a;
        }
    `);
    setInterval(placeMapDetailsButton, 1000);
}
