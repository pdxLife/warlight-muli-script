#!/usr/bin/env node
// Checks war.app's current ujs.js against what the script relies on: every name and message number that
// src/core/warapp-names.js looks up, and the layout of the binary answers the script reads.
//   node tools/check-warapp.js [saved ujs.js]            exits 1 and lists the affected features when something changed
//   node tools/check-warapp.js [saved ujs.js] --update   stores the layouts as the ones the script's parsers follow
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");
const acorn = require("acorn");

const ROOT = path.join(__dirname, "..");
const SOURCE_URL = "https://warappcdn.com/js/Release/ujs.js";
const LAYOUTS_FILE = path.join(__dirname, "warapp-layouts.json");

const GROUP_FEATURES = {
    classes: "Everything read from a game page",
    places: "Game notes: the place buttons",
    moveOrder: "Pick combinations: the move order",
    afterPicking: "Pick combinations and Map after picking",
    map: "Map button",
    teamPicks: "Copy a teammate's picks"
};

const SERVICE_FEATURES = {
    GetMapDetails: "Clan War map names and territory counts",
    GetMyTournaments: "Past Tournaments search"
};

// `until` is the class at which the script's own parser stops reading.
const ANSWERS = [
    { type: "warlight.shared.GameInfo", feature: "Past Games filters, Quickmatch record and stats (parsePastGamesData)" },
    { type: "warlight.shared.MyTournamentsReturn", feature: "Past Tournaments search (parseMyTournamentsReply)" },
    { type: "warlight.shared.MapDetails", until: "TerritoryDetails", feature: "Clan War map names and territory counts (parseMapDetailsSummary)" },
    { type: "warlight.shared.clanwars.GetClanWarReturn", feature: "Clan War page (parseClanWarReply)" },
    { type: "warlight.shared.clanwars.GetClanWarMapReturn", feature: "Clan War records (parseClanWarMapReply)" },
    { type: "warlight.shared.clanwars.GetClanWarGamesReturn", feature: "Clan War records (parseClanWarGamesReply)" }
];

// BinaryReader's methods in the order war.app defines them.
const READER_KINDS = ["7bit", "bytes", "int64", "int", "short", "ushort", "uint", "text", "bool", "double", "float", "byte", "rawbyte"];

function layoutReader(source) {
    const classes = [];
    for (const match of source.matchAll(/[\w$]+\s*\["([\w.]+)"\]=\s*([\w$]+);/g)) {
        classes.push({ name: match[1], id: match[2], start: match.index });
    }
    classes.forEach((item, i) => {
        item.end = i + 1 < classes.length ? classes[i + 1].start : source.length;
    });
    const byId = new Map(classes.map((item) => [item.id, item]));
    const byName = new Map(classes.map((item) => [item.name, item]));
    const functions = new Map();

    const classText = (item) => source.slice(item.start, item.end);

    function staticFunction(id, method) {
        const key = id + "." + method;
        if (!functions.has(key)) {
            const item = byId.get(id);
            const match = item && new RegExp("(?<![\\w$.])" + escapeRegExp(key) + "=\\s*(?=function\\b)").exec(classText(item));
            functions.set(key, match ? acorn.parseExpressionAt(source, item.start + match.index + match[0].length, { ecmaVersion: "latest" }) : null);
        }
        return functions.get(key);
    }

    const binary = byName.get("system.io.BinaryReader");
    if (!binary) {
        throw new Error("system.io.BinaryReader isn't in ujs.js");
    }
    const prototypeAt = /\.prototype=\s*(?=\{)/.exec(classText(binary));
    const methods = acorn.parseExpressionAt(source, binary.start + prototypeAt.index + prototypeAt[0].length, { ecmaVersion: "latest" }).properties
        .filter((property) => property.value.type === "FunctionExpression");
    const kinds = new Map(methods.map((property, i) => [property.key.name, READER_KINDS[i]]).filter((pair) => pair[1]));
    const readerCode = methods.map((property) => shapeOf(source.slice(property.value.start, property.value.end))).join("\n");
    const readerShape = crypto.createHash("sha256").update(readerCode).digest("hex").slice(0, 16);

    const gameInfo = byName.get("warlight.shared.GameInfo");
    const deserialize = gameInfo && /\.([\w$]+)=function\([\w$]+,[\w$]+,[\w$]+\)\{\s*null==[\w$]+&&\(/.exec(classText(gameInfo).replace(/\r?\n/g, ""));
    if (!deserialize) {
        throw new Error("warlight.shared.GameInfo's reader wasn't found");
    }

    function layout(type) {
        const root = byName.get(type);
        const start = root && staticFunction(root.id, deserialize[1]);
        if (!start) {
            return null;
        }
        const tokens = [];
        const running = [];

        const lookup = (env, name) => {
            for (let scope = env; scope; scope = scope.parent) {
                if (scope.values.has(name)) {
                    return scope.values.get(name);
                }
            }
            return undefined;
        };

        const call = (fn, args, env) => {
            const scope = { parent: env, values: new Map() };
            fn.params.forEach((param, i) => scope.values.set(param.name, args[i]));
            visit(fn.body, scope);
        };

        const branch = (node, env) => {
            const at = tokens.length;
            visit(node, env);
            return tokens.splice(at).join(" ");
        };

        const isStream = (node, env) => node.type === "Identifier" && lookup(env, node.name) === "stream";

        function visitCall(node, env) {
            const callee = node.callee;
            const args = node.arguments.map((arg) => visit(arg, env));
            if (callee.type === "Identifier") {
                const target = lookup(env, callee.name);
                if (target && target.fn) {
                    call(target.fn, args, target.env);
                }
                return;
            }
            if (callee.type !== "MemberExpression" || callee.computed) {
                visit(callee, env);
                return;
            }
            if (isStream(callee.object, env)) {
                tokens.push(kinds.get(callee.property.name) || "unknown");
                return;
            }
            if (!args.includes("stream")) {
                visit(callee.object, env);
                return;
            }
            const item = callee.object.type === "Identifier" && lookup(env, callee.object.name) === undefined ? byId.get(callee.object.name) : null;
            const fn = item && staticFunction(item.id, callee.property.name);
            const short = item && item.name.split(".").pop();
            const isType = item && /^warlight\.shared\./.test(item.name) && !/\.(Serializer|SharedUtility|EnumSerialization_\w+)$/.test(item.name);
            if (!fn) {
                tokens.push("unknown");
            } else if (isType && running.some((entry) => entry.fn === fn)) {
                tokens.push("<" + short + " again>");
            } else {
                const current = running[running.length - 1].item;
                const outside = isType && item !== current;
                running.push({ fn, item: isType ? item : current });
                if (outside) {
                    tokens.push("<" + short + ">");
                }
                call(fn, args, null);
                if (outside) {
                    tokens.push("</" + short + ">");
                }
                running.pop();
            }
        }

        function visit(node, env) {
            if (!node || typeof node.type !== "string") {
                return undefined;
            }
            switch (node.type) {
                case "Identifier":
                    return lookup(env, node.name);
                case "FunctionExpression":
                    return { fn: node, env };
                case "CallExpression":
                    visitCall(node, env);
                    return undefined;
                case "AssignmentExpression": {
                    const value = visit(node.right, env);
                    if (node.left.type === "Identifier") {
                        let scope = env;
                        while (scope && !scope.values.has(node.left.name)) {
                            scope = scope.parent;
                        }
                        (scope || env).values.set(node.left.name, value);
                    }
                    return value;
                }
                case "VariableDeclarator":
                    env.values.set(node.id.name, visit(node.init, env));
                    return undefined;
                case "ConditionalExpression":
                case "IfStatement": {
                    visit(node.test, env);
                    const yes = branch(node.consequent, env);
                    const no = branch(node.alternate, env);
                    if (yes || no) {
                        tokens.push("?(" + yes + (no ? " : " + no : "") + ")");
                    }
                    return undefined;
                }
                case "SwitchStatement":
                    visit(node.discriminant, env);
                    for (const item of node.cases) {
                        const read = item.consequent.map((statement) => branch(statement, env)).filter(Boolean).join(" ");
                        if (read) {
                            tokens.push("case " + (item.test ? source.slice(item.test.start, item.test.end) : "default") + "(" + read + ")");
                        }
                    }
                    return undefined;
                case "ForStatement":
                case "WhileStatement":
                case "DoWhileStatement": {
                    visit(node.init, env);
                    const read = [node.test, node.body, node.update].map((part) => branch(part, env)).filter(Boolean).join(" ");
                    if (read) {
                        tokens.push("each(" + read + ")");
                    }
                    return undefined;
                }
                default:
                    for (const key of Object.keys(node)) {
                        const child = node[key];
                        for (const part of Array.isArray(child) ? child : [child]) {
                            if (part && typeof part === "object") {
                                visit(part, env);
                            }
                        }
                    }
                    return undefined;
            }
        }

        running.push({ fn: start, item: root });
        call(start, ["stream"], null);
        return tokens.join(" ");
    }

    return { layout, readerShape };
}

function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function shapeOf(code) {
    return Array.from(acorn.tokenizer("(" + code + ")", { ecmaVersion: "latest" }), (token) => token.type.label === "name" ? "_" : token.type.label + (token.value === undefined ? "" : ":" + token.value)).join(" ");
}

function readLayouts(source) {
    const reader = layoutReader(source);
    const layouts = { BinaryReader: reader.readerShape };
    for (const answer of ANSWERS) {
        let text = reader.layout(answer.type);
        if (text && answer.until) {
            const at = text.indexOf("<" + answer.until + ">");
            text = at === -1 ? text : text.slice(0, at).trim();
        }
        layouts[answer.type] = text;
    }
    return layouts;
}

function lookUpNames(source) {
    const context = vm.createContext({});
    vm.runInContext(fs.readFileSync(path.join(ROOT, "src/core/warapp-names.js"), "utf8"), context);
    return JSON.parse(vm.runInContext("(function (source) { return JSON.stringify({ found: findWarappNames(source), groups: WARAPP_NAME_GROUPS }); })", context)(source));
}

function firstDifference(before, after) {
    const old = before.split(" ");
    const now = after.split(" ");
    let at = 0;
    while (at < old.length && old[at] === now[at]) {
        at++;
    }
    const inside = [];
    for (const token of old.slice(0, at).join(" ").matchAll(/<(\/?)(\w+)>/g)) {
        if (token[1]) {
            inside.pop();
        } else {
            inside.push(token[2]);
        }
    }
    const part = (list) => list.slice(Math.max(0, at - 3), at + 6).join(" ") || "(nothing)";
    return (inside.length ? "in " + inside.join(" > ") + ", " : "") + "was \"" + part(old) + "\", now \"" + part(now) + "\"";
}

function checkSource(source, known) {
    const problems = [];
    const { found, groups } = lookUpNames(source);
    for (const [group, names] of Object.entries(groups)) {
        const missing = names.filter((name) => !found.names[name]);
        if (missing.length) {
            problems.push(GROUP_FEATURES[group] + ": not found in war.app's code: " + missing.join(", ") + " (WARAPP_NAME_RULES)");
        }
    }
    for (const [name, number] of Object.entries(found.services)) {
        if (number === null) {
            problems.push((SERVICE_FEATURES[name] || "Clan War records") + ": the number of " + name + " wasn't found (WARAPP_SERVICES)");
        }
    }
    let layouts;
    try {
        layouts = readLayouts(source);
    } catch (e) {
        problems.push("The layouts of war.app's answers couldn't be read, so they are unchecked: " + e.message);
        return problems;
    }
    if (layouts.BinaryReader !== known.BinaryReader) {
        problems.push("war.app's BinaryReader changed, so the layouts below may be misread (READER_KINDS)");
    }
    for (const answer of ANSWERS) {
        const now = layouts[answer.type];
        if (!now) {
            problems.push(answer.feature + ": " + answer.type + " wasn't found");
        } else if (now !== known[answer.type]) {
            problems.push(answer.feature + ": " + answer.type + " changed, " + firstDifference(known[answer.type], now));
        }
    }
    return problems;
}

async function download() {
    const response = await fetch(SOURCE_URL);
    if (!response.ok) {
        throw new Error(SOURCE_URL + " answered " + response.status);
    }
    return { source: await response.text(), modified: response.headers.get("last-modified") };
}

async function main(args) {
    const file = args.find((arg) => !arg.startsWith("--"));
    const { source, modified } = file ? { source: fs.readFileSync(file, "utf8"), modified: null } : await download();
    if (args.includes("--update")) {
        fs.writeFileSync(LAYOUTS_FILE, JSON.stringify(readLayouts(source), null, 4) + "\n");
        console.log("Stored the layouts in " + path.relative(ROOT, LAYOUTS_FILE));
        return;
    }
    const problems = checkSource(source, JSON.parse(fs.readFileSync(LAYOUTS_FILE, "utf8")));
    const which = "war.app's ujs.js" + (modified ? " of " + modified : "") + ", " + source.length + " characters";
    const lines = problems.length ? ["Affected by " + which + ":", ""].concat(problems.map((problem) => "- " + problem), "", "See WARAPP-UPDATES.md.") : ["Everything the script relies on is still in " + which + "."];
    console.log(lines.join("\n"));
    if (process.env.GITHUB_STEP_SUMMARY) {
        fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n");
    }
    process.exitCode = problems.length ? 1 : 0;
}

if (require.main === module) {
    main(process.argv.slice(2)).catch((e) => {
        console.error("The check itself failed: " + e.message);
        process.exitCode = 1;
    });
}

module.exports = { ANSWERS, GROUP_FEATURES, checkSource, readLayouts };
