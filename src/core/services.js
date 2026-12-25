// war.app's Services calls carry a message number, and its updates renumber them (6.11: GetClanWar 315 → 319). The
// numbers are the ones war.app's own requests carry, once seen, or else the ones in its code (findWarappNames()).
var seenServiceOps = {};

function noteServiceOp(name, body) {
    var hex = String(body || "").trim();
    if (!/^(?:[0-9a-f]{2})+$/i.test(hex) || hex.length < 28 || hex.substr(4, 8).toUpperCase() !== "39F1475A") {
        return;
    }
    seenServiceOps[name] = parseInt(hex.substr(26, 2) + hex.substr(24, 2) + hex.substr(22, 2) + hex.substr(20, 2), 16);
}

function serviceOp(name) {
    return seenServiceOps[name] || (warappFound && warappFound.services[name]) || null;
}

function serviceName(op) {
    return WARAPP_SERVICES.filter(function (name) {
        return serviceOp(name) === op;
    })[0] || null;
}
