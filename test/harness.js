const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const acorn = require("acorn");
const { JSDOM } = require("jsdom");
const jqueryFactory = require("jquery");
const { SRC, build } = require("../tools/build");

const source = build();

// The userscript runs page setup at load time, so tests evaluate individual
// top-level functions instead of the whole file.
const functionSources = new Map();
for (const node of acorn.parse(source, { ecmaVersion: "latest" }).body) {
    if (node.type === "FunctionDeclaration") {
        functionSources.set(node.id.name, source.slice(node.start, node.end));
    }
}

function createDom(html = "", url = "https://war.app/MultiPlayer/") {
    const dom = new JSDOM(`<!doctype html><html><body>${html}</body></html>`, { url });
    // jsdom has no layout, so jQuery's :visible would treat every element as hidden.
    Object.defineProperty(dom.window.HTMLElement.prototype, "offsetWidth", {
        get() {
            for (let el = this; el; el = el.parentElement) {
                if (el.style.display === "none") return 0;
            }
            return 1;
        }
    });
    const $ = jqueryFactory(dom.window);
    $.fx.off = true;
    return { dom, $ };
}

// Short extracts of war.app's ujs.js, with what the script's lookup reads in it.
function warappSource(version) {
    return fs.readFileSync(path.join(__dirname, "fixtures", `ujs-${version}.txt`), "utf8");
}

function lookup(text) {
    const context = vm.createContext({ text });
    vm.runInContext(fs.readFileSync(path.join(SRC, "core/warapp-names.js"), "utf8"), context);
    return JSON.parse(vm.runInContext("JSON.stringify(findWarappNames(text))", context));
}

// The tests' copies of war.app's game data use 6.11's names, so that's what the script finds in them.
const warapp = lookup(warappSource("6.11"));

function load(names, globals = {}) {
    const context = vm.createContext({
        console, atob, btoa, structuredClone, warappNames: () => warapp.names, noteMissingNames: () => {}, warappFound: warapp,
        WARAPP_SERVICES: Object.keys(warapp.services), ...globals
    });
    vm.runInContext(functionSources.get("ujsGet"), context);
    vm.runInContext("globalThis.window = globalThis;", context);
    for (const name of names) {
        const fn = functionSources.get(name);
        if (!fn) throw new Error(`Function ${name} not found in userscript`);
        vm.runInContext(fn, context, { filename: `${name}.js` });
    }
    return context;
}

function domGlobals(dom, $) {
    return {
        $,
        jQuery: $,
        document: dom.window.document,
        MutationObserver: dom.window.MutationObserver,
        sessionStorage: dom.window.sessionStorage
    };
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

module.exports = { source, functionSources, warapp, warappSource, lookup, createDom, load, domGlobals, flush };
