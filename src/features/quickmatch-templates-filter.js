var QUICKMATCH_TEMPLATES_FILTER_KEY = "tidyUpYourDashboard.quickmatchTemplatesFilter";

// "Average game length: 1 hour 5 minutes", as war.app writes a time span: days, hours, minutes or seconds.
function quickmatchTemplateMinutes(text) {
    var units = { day: 1440, hour: 60, minute: 1, second: 1 / 60 };
    var pattern = /(\d+)\s+(day|hour|minute|second)s?\b/g;
    var minutes = null;
    var match;
    while ((match = pattern.exec(String(text || "")))) {
        minutes = (minutes || 0) + Number(match[1]) * units[match[2]];
    }
    return minutes;
}

// A row of war.app's Quickmatch Templates screen. War.app doesn't say how many players a template's games
// have: a team template has the Teams icon, and FFA is told by its name.
function quickmatchTemplateFromRow(row) {
    var name = String(row.name || "").replace(/\s+/g, " ").trim();
    if (!name) {
        return null;
    }
    var rating = /Your rating:\s*([\d,.]+)/.exec(row.rating || "");
    var record = /(\d+)\s*W\s*–\s*(\d+)\s*L/.exec(row.record || "");
    var wins = record ? Number(record[1]) : 0;
    var losses = record ? Number(record[2]) : 0;
    return {
        name: name,
        rating: rating ? Number(rating[1].replace(/,/g, "")) : null,
        minutes: quickmatchTemplateMinutes(row.length),
        wins: wins,
        losses: losses,
        games: wins + losses,
        checked: !!row.checked,
        kind: row.teams ? "teams" : /\bFFA\b/i.test(name) ? "ffa" : "1v1",
        order: row.order
    };
}

// The templates to show, in order. Sorting keeps war.app's order (checked first, then by rating) among
// equals, and puts templates with nothing to sort by last.
function quickmatchTemplatesView(templates, prefs) {
    prefs = prefs || {};
    var played = function (template) {
        return template.rating > 0 || template.games > 0;
    };
    var shown = templates.filter(function (template) {
        return quickmatchNameHasWords(template.name, prefs.query)
            && (!prefs.checked || prefs.checked === "all" || template.checked === (prefs.checked === "checked"))
            && (!prefs.played || prefs.played === "all" || played(template) === (prefs.played === "played"))
            && (!prefs.kind || prefs.kind === "all" || template.kind === prefs.kind);
    });
    var rate = function (template) {
        return template.games ? template.wins / template.games : null;
    };
    var keys = {
        name: function (a, b) {
            return a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true });
        },
        rating: function (a, b) {
            return (b.rating || 0) - (a.rating || 0);
        },
        record: function (a, b) {
            return rate(a) === rate(b) ? b.games - a.games : rate(a) === null ? 1 : rate(b) === null ? -1 : rate(b) - rate(a);
        },
        games: function (a, b) {
            return b.games - a.games;
        },
        length: function (a, b) {
            return a.minutes === b.minutes ? 0 : a.minutes === null ? 1 : b.minutes === null ? -1 : a.minutes - b.minutes;
        }
    };
    var key = keys[prefs.sort];
    return shown.sort(function (a, b) {
        return (key ? key(a, b) : 0) || a.order - b.order;
    });
}

// War.app stacks the rows by `bottom` (the last at 0) with a small gap. The rows in `order` go from the top
// of the stack down, below `reserve` px kept for the toolbar; `low` is where the last of them ends.
function quickmatchTemplatesStack(rows, order, reserve) {
    var top = 0;
    rows.forEach(function (row) {
        top = Math.max(top, row.bottom + row.height);
    });
    var byTop = rows.slice().sort(function (a, b) {
        return b.bottom - a.bottom;
    });
    var gap = null;
    byTop.forEach(function (row, i) {
        var below = byTop[i + 1];
        if (below) {
            gap = Math.min(gap === null ? Infinity : gap, row.bottom - below.bottom - below.height);
        }
    });
    gap = gap === null ? 6 : Math.max(0, gap);
    var y = top - reserve;
    var places = order.map(function (index, i) {
        var bottom = y - rows[index].height - (i ? gap : 0);
        y = bottom;
        return { index: index, bottom: bottom };
    });
    return { top: top, low: y, places: places };
}

// A label counts as shown up to the row: the script hides rows itself. A template is checked when any of
// its boxes is: the one box, or, with "Different templates for real-time versus multi-day", RT or MD.
function quickmatchTemplateRowFields(element) {
    var label = function (name) {
        var text = $(element).find("[id^='ujs_" + name + "']").filter(function () {
            return /_tmp$/.test(this.id);
        })[0];
        for (var node = text; node && node !== element; node = node.parentElement) {
            if (node.style.display === "none") {
                return "";
            }
        }
        return text ? $(text).text() : "";
    };
    return {
        name: label("TemplateNameLabel"),
        rating: label("YourRatingLabel"),
        length: label("TemplateLengthLabel"),
        record: $(element).find(".tuydQmTemplateRecord").text(),
        checked: $(element).find("input.ujsToggle").filter(function () {
            return this.checked;
        }).length > 0,
        teams: $(element).find("[id^='ujs_Icon_Teams']").length > 0
    };
}

function readQuickmatchTemplatesFilter() {
    try {
        var stored = JSON.parse(localStorage.getItem(QUICKMATCH_TEMPLATES_FILTER_KEY));
        return stored && typeof stored === "object" ? stored : {};
    } catch (e) {
        return {};
    }
}

function saveQuickmatchTemplatesFilter(prefs) {
    try {
        localStorage.setItem(QUICKMATCH_TEMPLATES_FILTER_KEY, JSON.stringify({ checked: prefs.checked, played: prefs.played, kind: prefs.kind, sort: prefs.sort }));
    } catch (e) {
    }
}

// War.app's Quickmatch Templates screen lists every unlocked template in one long list. A toolbar above it
// searches the names and filters and sorts the rows: war.app's own rows are hidden or moved, and the scroll
// area is fitted to the rows shown. The script only reads the checkboxes, never ticks one.
function setupQuickmatchTemplatesFilter() {
    addCSS(`
        .tuydTemplatesBar { position: absolute; z-index: 5; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; pointer-events: auto; color: #babbbb; font-size: 13px; }
        .tuydTemplatesBar .tuydTemplatesFind { display: flex; align-items: center; gap: 6px; flex: 1 1 200px; min-width: 160px; }
        .tuydTemplatesBar .tuydTemplatesPick { display: flex; gap: 6px; flex: 0 0 auto; }
        .tuydTemplatesBar .tuydTemplatesSearch { position: relative; flex: 1 1 auto; min-width: 0; }
        .tuydTemplatesBar input { width: 100%; box-sizing: border-box; padding: 2px 22px 2px 6px; border: 1px solid #555; border-radius: 4px; background: #111; color: #eee; }
        .tuydTemplatesBar input::-webkit-search-cancel-button { -webkit-appearance: none; appearance: none; }
        .tuydTemplatesBar .tuydTemplatesClear { position: absolute; top: 50%; right: 6px; transform: translateY(-50%); color: #babbbb; text-decoration: none; line-height: 1; }
        .tuydTemplatesBar .tuydTemplatesClear:hover { color: #fff; }
        .tuydTemplatesBar select { padding: 1px 2px; border: 1px solid #555; border-radius: 4px; background: #111; color: #eee; color-scheme: dark; font-size: 13px; }
        .tuydTemplatesBar .tuydTemplatesCount { flex: 0 0 auto; white-space: nowrap; color: #8d8d8d; font-size: 12px; }
        .tuydTemplatesBar .tuydTemplatesCount:empty { display: none; }
    `);
    var prefs = $.extend({ checked: "all", played: "all", kind: "all", sort: "warapp" }, readQuickmatchTemplatesFilter(), { query: "" });
    var timer = null;
    var watched = null;
    var layoutKey = null;
    var view = null;
    var select = function (name, title, options) {
        return '<select name="' + name + '" title="' + title + '">' + options.map(function (option) {
            return '<option value="' + option[0] + '"' + (prefs[name] === option[0] ? " selected" : "") + ">" + option[1] + "</option>";
        }).join("") + "</select>";
    };
    var barHtml = function () {
        return '<div class="tuydTemplatesBar"><span class="tuydTemplatesFind">'
            + '<span class="tuydTemplatesSearch"><input type="search" placeholder="Search templates" title="Every word you type has to be in the name, in any order (Muli\'s Userscript)">'
            + '<a href="#" class="tuydTemplatesClear" title="Clear the search" aria-label="Clear the search" hidden>✕</a></span>'
            + '<span class="tuydTemplatesCount"></span></span><span class="tuydTemplatesPick">'
            + select("checked", "Checked or not (Muli's Userscript)", [["all", "Checked or not"], ["checked", "Checked"], ["unchecked", "Unchecked"]])
            + select("played", "Played: a rating above 0, or games in your Quickmatch record (Muli's Userscript)", [["all", "Played or not"], ["played", "Played"], ["unplayed", "Not played"]])
            + select("kind", "1v1, team or FFA: team templates have war.app's Teams icon, FFA ones have FFA in the name (Muli's Userscript)", [["all", "Any kind"], ["1v1", "1v1"], ["teams", "Teams"], ["ffa", "FFA"]])
            + select("sort", "Sort (Muli's Userscript)", [["warapp", "War.app's order"], ["name", "Name"], ["rating", "Rating"], ["record", "Win %"], ["games", "Games played"], ["length", "Game length"]])
            + "</span></div>";
    };
    var place = function (element, prop, value) {
        if (element.style[prop] === "" || Math.abs(parseFloat(element.style[prop]) - value) > 0.05) {
            element.style[prop] = value + "px";
        }
    };
    var parts = function () {
        var scene = ujsElement("TemplatesScene");
        if (!scene || !shownUjsElement(scene)) {
            return null;
        }
        var container = $(scene).find("[id^='ujs_TemplatesContainer']").filter(function () {
            return /^ujs_TemplatesContainer(?:_\d+)?$/.test(this.id);
        }).first();
        var foreground = container.parent();
        var viewport = container.closest("[id^='ujs_Viewport']");
        var content = container.closest("[id^='ujs_Content']");
        var spacer = viewport.children(".ujsContentSpacer");
        var backing = foreground.parent().children("[id^='ujs_DialogBackgroundForDropShadow']").children("[id$='_img']");
        if (!container.length || !viewport.length || !content.length || content.parent()[0] !== viewport[0] || spacer.length !== 1 || backing.length !== 1) {
            return null;
        }
        return { scene: scene, container: container, foreground: foreground, viewport: viewport, content: content, spacer: spacer, backing: backing };
    };
    var rows = function (found) {
        var list = found.container.children().filter(function () {
            return /^ujs_TemplatesSceneTemplate(?:_\d+)?$/.test(this.id);
        }).get().map(function (element) {
            return { element: element, bottom: ujsOwnStyle(element, "bottom"), height: parseFloat($(element).children(".ujsImgInner").first().css("height")) || 0 };
        });
        list.slice().sort(function (a, b) {
            return b.bottom - a.bottom;
        }).forEach(function (row, order) {
            row.template = quickmatchTemplateFromRow($.extend(quickmatchTemplateRowFields(row.element), { order: order }));
        });
        return list.filter(function (row) {
            return row.template;
        });
    };
    // The check boxes aren't part of the key, so ticking a template leaves the list as it is until the
    // filters change: rows don't move away under the mouse.
    var layout = function (found) {
        var list = rows(found);
        var bar = found.container.children(".tuydTemplatesBar");
        if (!list.length) {
            bar.remove();
            return;
        }
        if (!bar.length) {
            bar = $(barHtml()).appendTo(found.container);
            bar.find("input").val(prefs.query);
            bar.find(".tuydTemplatesClear").prop("hidden", !prefs.query);
        }
        var key = JSON.stringify([prefs.query, prefs.checked, prefs.played, prefs.kind, prefs.sort]) + list.map(function (row) {
            return row.element.id + "|" + row.template.name + "|" + row.template.games;
        }).join(",");
        if (key !== layoutKey) {
            layoutKey = key;
            view = quickmatchTemplatesView(list.map(function (row) {
                return row.template;
            }), prefs).map(function (template) {
                return template.order;
            });
        }
        var byOrder = {};
        list.forEach(function (row, index) {
            byOrder[row.template.order] = index;
        });
        var order = view.map(function (position) {
            return byOrder[position];
        }).filter(function (index) {
            return index !== undefined;
        });
        var filtered = order.length < list.length;
        var count = !order.length ? "No template matches" : filtered ? order.length + " of " + list.length : "";
        if (bar.find(".tuydTemplatesCount").text() !== count) {
            bar.find(".tuydTemplatesCount").text(count);
        }
        place(bar[0], "left", 0);
        place(bar[0], "width", parseFloat($(list[0].element).children(".ujsImgInner").first().css("width")) || 0);
        var barHeight = bar[0].offsetHeight;
        var stack = quickmatchTemplatesStack(list, order, barHeight + 8);
        var shrink = stack.low;
        var shown = {};
        stack.places.forEach(function (place) {
            shown[place.index] = true;
            shiftUjsStyle(list[place.index].element, "bottom", place.bottom - shrink - list[place.index].bottom);
        });
        list.forEach(function (row, index) {
            var display = shown[index] ? "" : "none";
            if (row.element.style.display !== display) {
                row.element.style.display = display;
            }
        });
        place(bar[0], "bottom", stack.top - barHeight - shrink);
        shiftUjsStyle(found.content[0], "bottom", shrink);
        shiftUjsStyle(found.spacer[0], "height", -shrink);
        shiftUjsStyle(found.backing[0], "height", -shrink);
        found.foreground.children().not(found.container).each(function () {
            shiftUjsStyle(this, "bottom", -shrink);
        });
    };
    var check = function () {
        timer = null;
        var found = parts();
        if (found && watched !== found.scene) {
            watched = found.scene;
            layoutKey = null;
            styleObserver.disconnect();
            styleObserver.observe(found.scene, { attributes: true, attributeFilter: ["style"], subtree: true });
        }
        if (found) {
            layout(found);
        }
    };
    var schedule = function (delay) {
        if (!timer) {
            timer = setTimeout(check, delay);
        }
    };
    // War.app moves the rows and sizes the scroll area again on a re-layout (a resize) without adding
    // elements, so the scene's style changes are watched too; when nothing needs moving, nothing is written.
    var styleObserver = new MutationObserver(function () {
        schedule(50);
    });
    var update = function (bar) {
        var found = parts();
        bar.find(".tuydTemplatesClear").prop("hidden", !prefs.query);
        if (found) {
            layout(found);
        }
    };
    $(document).on("input", ".tuydTemplatesBar input", function () {
        prefs.query = $(this).val();
        update($(this).closest(".tuydTemplatesBar"));
    }).on("keydown", ".tuydTemplatesBar input", function (event) {
        event.stopPropagation();
        if (event.key === "Escape") {
            prefs.query = "";
            $(this).val("");
            update($(this).closest(".tuydTemplatesBar"));
        }
    }).on("change", ".tuydTemplatesBar select", function () {
        prefs[this.name] = $(this).val();
        saveQuickmatchTemplatesFilter(prefs);
        update($(this).closest(".tuydTemplatesBar"));
    }).on("click", ".tuydTemplatesClear", function (event) {
        event.preventDefault();
        var bar = $(this).closest(".tuydTemplatesBar");
        prefs.query = "";
        bar.find("input").val("").trigger("focus");
        update(bar);
    });
    new MutationObserver(function () {
        schedule(200);
    }).observe(document.body, { childList: true, subtree: true });
    check();
}
