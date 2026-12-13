function mailThreadPlayers(row) {
    return $(row).find(".text-muted").map(function () {
        return $(this).text().trim().replace(/^by\s+/, "");
    }).get();
}

function parseMailRange(text) {
    var match = /Threads\s+(\d+)\s*-\s*(\d+)\s+of\s+(\d+)/.exec(text);
    return match ? { from: Number(match[1]), to: Number(match[2]), total: Number(match[3]) } : null;
}

function mailThreadSubject(row) {
    return $(row).find("a[href*='/Discussion/?ID=']").first().text().trim();
}

function mailThreadDay(row) {
    var match = /\d{4}-\d{2}-\d{2}/.exec($(row).children("td").last().text());
    return match ? match[0] : null;
}

function mailWords(text) {
    return String(text || "").toLowerCase().split(/\s+/).filter(function (word) {
        return word.length > 0;
    });
}

function readMailFilters() {
    return {
        player: $("#MailSearchInput").val() || "",
        words: $("#MailWordsInput").val() || "",
        mode: $("#MailWordsMode").val() || "subject",
        from: $("#MailFromInput").val() || "",
        to: $("#MailToInput").val() || ""
    };
}

function mailThreadPosts(row) {
    return $(row).children("td").not(".tuydMailPlayers").eq(2).text().trim();
}

// previews: thread id -> the first words of its opening message, for the "first 15 words" mode.
// players: thread id -> { posts, names } of everyone in the thread, as far as it has been read.
function filterMailThreads(filters, previews, players) {
    var rows = $("table.region tr[data-threadid]");
    var player = filters.player.trim().toLowerCase();
    var words = mailWords(filters.words);
    var active = player !== "" || words.length > 0 || filters.from !== "" || filters.to !== "";
    var matches = rows.filter(function () {
        var known = (players || {})[$(this).attr("data-threadid")];
        if (player && !mailThreadPlayers(this).concat(known ? known.names : []).some(function (name) {
            return name.toLowerCase().indexOf(player) !== -1;
        })) {
            return false;
        }
        if (words.length) {
            var text = filters.mode === "preview" ? (previews || {})[$(this).attr("data-threadid")] : mailThreadSubject(this);
            if (text == null) {
                return false;
            }
            text = text.toLowerCase();
            if (!words.every(function (word) {
                return text.indexOf(word) !== -1;
            })) {
                return false;
            }
        }
        var day = mailThreadDay(this);
        return !(filters.from && (!day || day < filters.from)) && !(filters.to && (!day || day > filters.to));
    });
    rows.not(matches).hide();
    matches.show();
    return active ? matches.length + " of " + rows.length + " threads" : "";
}

function mailPreviewText(page) {
    var post = page.querySelector("[id^='PostForDisplay_']");
    if (!post) {
        return null;
    }
    $(post).find("br").replaceWith(" ");
    return String(post.textContent).trim().split(/\s+/).slice(0, MAIL_PREVIEW_WORDS).join(" ");
}

// A thread page lists everyone in it right after its heading: "Only these players are able to read or reply to this thread: A, B <br>".
function mailThreadPage(html) {
    var page = new DOMParser().parseFromString(html, "text/html");
    var names = [];
    var node = page.querySelector("h1");
    while (node && (node = node.nextSibling) && node.nodeName !== "BR") {
        if (node.nodeName === "A" && /[?&]p=\d/.test(node.getAttribute("href") || "")) {
            names.push(node.textContent.trim());
        }
    }
    return { players: names, preview: mailPreviewText(page) };
}

function storedMailJson(key) {
    try {
        var stored = JSON.parse(localStorage.getItem(key));
        return stored && typeof stored === "object" ? stored : {};
    } catch (e) {
        return {};
    }
}

function storedMailPreviews() {
    return storedMailJson(MAIL_PREVIEWS_KEY);
}

function storedMailPlayers() {
    return storedMailJson(MAIL_PLAYERS_KEY);
}

// Two readers can run on the mail page, so each merges only what it read into what is stored.
function saveMailPlayers(read) {
    var all = storedMailPlayers();
    Object.keys(read).forEach(function (id) {
        all[id] = read[id];
    });
    try {
        localStorage.setItem(MAIL_PLAYERS_KEY, JSON.stringify(all));
    } catch (e) {
    }
}

// Players can be added to a thread, so a thread is read again once its post count changes. The opening message never changes.
function mailThreadsToRead(rows, previews, players) {
    return $(rows).map(function () {
        return { id: $(this).attr("data-threadid"), posts: mailThreadPosts(this) };
    }).get().filter(function (thread) {
        var known = players[thread.id];
        return (previews && previews[thread.id] == null) || !known || known.posts !== thread.posts;
    });
}

// Reads threads 3 at a time. Players are kept for every thread, the opening words only when previews is given.
function readMailThreads(threads, previews, players, onProgress) {
    var done = $.Deferred();
    var next = 0;
    var finished = 0;
    var failed = 0;
    var read = {};
    var save = function () {
        if (previews) {
            try {
                localStorage.setItem(MAIL_PREVIEWS_KEY, JSON.stringify(previews));
            } catch (e) {
            }
        }
        saveMailPlayers(read);
    };
    var work = function () {
        if (next >= threads.length) {
            return;
        }
        var thread = threads[next++];
        $.ajax({ url: "/Discussion/?ID=" + encodeURIComponent(thread.id), dataType: "text" }).done(function (html) {
            var page = mailThreadPage(html);
            if (page.preview == null) {
                failed++;
                return;
            }
            if (previews) {
                previews[thread.id] = page.preview;
            }
            players[thread.id] = read[thread.id] = { posts: thread.posts, names: page.players };
        }).fail(function (xhr) {
            failed++;
            log("Error reading mail thread " + thread.id + ": " + (xhr && xhr.statusText));
        }).always(function () {
            finished++;
            if (onProgress) {
                onProgress(finished, threads.length);
            }
            if (finished === threads.length) {
                save();
                done.resolve(failed);
            } else {
                if (finished % 20 === 0) {
                    save();
                }
                work();
            }
        });
    };
    if (!threads.length) {
        return done.resolve(0).promise();
    }
    for (var i = 0; i < 3; i++) {
        work();
    }
    return done.promise();
}

function loadAllMailThreads() {
    var tbody = $("table.region tbody").first();
    var range = parseMailRange($("body").text());
    if (!range || (range.from === 1 && range.to >= range.total)) {
        return $.Deferred().resolve().promise();
    }
    var known = {};
    tbody.find("tr[data-threadid]").each(function () {
        known[$(this).attr("data-threadid")] = true;
    });
    var loadFrom = function (offset) {
        return $.ajax({ url: "/Discussion/MyMail?Offset=" + offset, dataType: "text" }).then(function (html) {
            var page = new DOMParser().parseFromString(html, "text/html");
            $(page).find("table.region tr[data-threadid]").each(function () {
                var id = $(this).attr("data-threadid");
                if (!known[id]) {
                    known[id] = true;
                    tbody.append(document.importNode(this, true));
                }
            });
            var pageRange = parseMailRange(page.body ? page.body.textContent : "");
            if (!pageRange) {
                return null;
            }
            var next = pageRange.to === range.from - 1 ? range.to : pageRange.to;
            return next > offset && next < pageRange.total ? loadFrom(next) : null;
        });
    };
    return loadFrom(range.from === 1 ? range.to : 0);
}

function setupMailSearch() {
    var table = $("table.region").first();
    if (table.length === 0 || table.find("tr[data-threadid]").length === 0) {
        return;
    }
    readSettingValue("mailPreviewSearch", true, function (previewOn) {
        readSettingValue("mailPreviewAsked", false, function (asked) {
            buildMailSearch(table, previewOn, asked);
        });
    });
}

function buildMailSearch(table, previewOn, asked) {
    addCSS(`
        #MailSearch {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 6px 10px;
            margin: 8px 0;
        }
        #MailSearch input, #MailSearch select {
            padding: 4px 8px;
            background: #222;
            color: #ddd;
            border: 1px solid #555;
            color-scheme: dark;
        }
        #MailSearch input[type=text] {
            width: 170px;
        }
        #MailSearch > span {
            white-space: nowrap;
        }
        #MailSearch label {
            margin: 0;
            font-weight: normal;
        }
        #MailPreviewNotice {
            flex-basis: 100%;
            max-width: 720px;
            padding: 8px 12px;
            border: 1px solid #555;
            border-radius: 4px;
            background: #1b1b1b;
            color: #ccc;
        }
        #MailPreviewNotice .btn {
            margin: 6px 6px 0 0;
        }
    `);
    table.before(`<div id="MailSearch">
        <input type="text" id="MailSearchInput" placeholder="Filter by player">
        <span><input type="text" id="MailWordsInput" placeholder="Filter by words">
        <select id="MailWordsMode" title="Where to look for the words"><option value="subject">in subject</option>` +
        (previewOn ? `<option value="preview">in first ${MAIL_PREVIEW_WORDS} words</option>` : "") + `</select></span>
        <span><label>Last post from <input type="date" id="MailFromInput"></label>
        <label>to <input type="date" id="MailToInput"></label></span>
        <span id="MailSearchCount" class="text-muted"></span></div>`);
    var allLoaded = null;
    var previews = null;
    var players = null;
    var reading = null;
    var progress = "";
    var searchTimer;
    var show = function () {
        var filters = readMailFilters();
        if (filters.mode === "preview" && !asked) {
            filters.words = "";
        }
        if (!reading) {
            players = storedMailPlayers();
        }
        var count = filterMailThreads(filters, previews, players);
        $("#MailSearchCount").text([progress, count].filter(Boolean).join(" · "));
    };
    var startReading = function () {
        previews = storedMailPreviews();
        players = storedMailPlayers();
        var threads = mailThreadsToRead($("table.region tr[data-threadid]"), previews, players);
        reading = readMailThreads(threads, previews, players, function (done, total) {
            progress = done < total ? "Reading mail " + done + " of " + total + "..." : "";
            show();
        }).done(function (failed) {
            progress = failed ? failed + (failed === 1 ? " thread" : " threads") + " couldn't be read" : "";
            show();
            $(document).trigger("tuyd:mailPlayersRead");
        });
    };
    // Reading mail opens every thread, so the first time the user is told and can say no.
    var askFirst = function () {
        if ($("#MailPreviewNotice").length) {
            return;
        }
        var threads = $("table.region tr[data-threadid]").length;
        $("#MailSearch").append(`<div id="MailPreviewNotice">To search everyone in a thread and its first ${MAIL_PREVIEW_WORDS} words, the script opens each of your ${threads} mail threads once
            (about ${Math.max(5, Math.round(threads / 14 / 5) * 5)} seconds) and keeps what it finds in this browser, so later searches are instant.<br>
            <button type="button" class="btn btn-primary btn-sm" id="MailPreviewContinue">Continue</button><button type="button" class="btn btn-secondary btn-sm" id="MailPreviewOff">Turn off</button></div>`);
        $("#MailPreviewContinue").on("click", function () {
            asked = true;
            Database.update(Database.Table.Settings, { name: "mailPreviewAsked", value: true });
            $("#MailPreviewNotice").remove();
            startReading();
            show();
        });
        $("#MailPreviewOff").on("click", function () {
            asked = true;
            Database.update(Database.Table.Settings, { name: "mailPreviewAsked", value: true });
            Database.update(Database.Table.Settings, { name: "mailPreviewSearch", value: false });
            previewOn = false;
            try {
                localStorage.removeItem(MAIL_PREVIEWS_KEY);
            } catch (e) {
            }
            $("#MailWordsMode option[value=preview]").remove();
            $("#MailWordsMode").val("subject");
            $("#MailPreviewNotice").html("Turned off. You can turn it back on in the settings menu, under Other.");
            show();
        });
    };
    var update = function () {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
            var filters = readMailFilters();
            var inMail = filters.mode === "preview";
            var readsMail = inMail || (previewOn && filters.player.trim() !== "");
            if (!allLoaded) {
                if (!inMail && !filters.player.trim() && !filters.words.trim() && !filters.from && !filters.to) {
                    return show();
                }
                $("#MailSearchCount").text("Loading all threads...");
                allLoaded = loadAllMailThreads().fail(function (xhr) {
                    log("Error loading mail threads: " + (xhr && xhr.statusText));
                });
            }
            allLoaded.always(function () {
                if (readsMail && !asked) {
                    askFirst();
                } else if (readsMail && !reading) {
                    startReading();
                }
                show();
            });
        }, 150);
    };
    $("#MailSearch").on("input change", "input, select", update);
}

// Until a thread is read, its starter and last poster are the players known to be in it.
// Names stop once they pass MAIL_PLAYERS_CHARS, so "+N more" stays on the same line; war.app calls a removed account "(deleted)".
function showMailThreadPlayers(row, known, me) {
    var cell = $(row).children("td.tuydMailPlayers");
    if (!cell.length) {
        var subject = $(row).children("td").eq(1).addClass("tuydMailSubject");
        subject.children("a").first().attr("title", function () {
            return $(this).text().trim();
        });
        cell = $('<td class="tuydMailPlayers"></td>').insertAfter($(row).children("td").eq(1));
    }
    var names = (known ? known.names : mailThreadPlayers(row)).filter(function (name, i, all) {
        return name !== me && name !== "(deleted)" && all.indexOf(name) === i;
    });
    var shown = names.slice(0, 1);
    while (shown.length < Math.min(MAIL_PLAYERS_SHOWN, names.length) && shown.concat(names[shown.length]).join(", ").length <= MAIL_PLAYERS_CHARS) {
        shown.push(names[shown.length]);
    }
    var more = names.length - shown.length;
    if (more > 0 && $(row).hasClass("tuydMailAllPlayers")) {
        cell.html(htmlEscape(names.join(", ")) + ' <a href="#" class="tuydMailMore">less</a>');
        return;
    }
    cell.html(htmlEscape(shown.join(", ")) +
        (more > 0 ? ' <a href="#" class="tuydMailMore" title="' + htmlEscape(names.join(", ")) + '">+' + more + " more</a>" : ""));
}

function setupMailThreadPlayers() {
    var tbody = $("table.region tbody").first();
    var rows = tbody.children("tr[data-threadid]");
    if (!rows.length) {
        return;
    }
    addCSS(`
        .tuydMailSubject > br, .tuydMailSubject > .text-muted {
            display: none;
        }
        .tuydMailSubject > a {
            display: -webkit-box;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 2;
            overflow: hidden;
        }
        table.region > tbody > tr > td, table.region > tbody > tr > th {
            padding-left: 10px;
            padding-right: 10px;
        }
        table.region tr[data-threadid] > td:last-child {
            white-space: nowrap;
        }
        table.region th.tuydMailPlayers {
            width: 30%;
            text-align: left;
        }
        table.region td.tuydMailPlayers {
            text-align: left;
            color: #bbb;
        }
        .tuydMailMore {
            white-space: nowrap;
        }
    `);
    var header = tbody.find("> tr > th").eq(1);
    if (!header.siblings(".tuydMailPlayers").length) {
        header.after('<th class="tuydMailPlayers">Players</th>');
    }
    var me;
    var render = function () {
        if (me === undefined) {
            return;
        }
        var players = storedMailPlayers();
        tbody.children("tr[data-threadid]").each(function () {
            showMailThreadPlayers(this, players[$(this).attr("data-threadid")], me);
        });
    };
    $.when(window.playerDataReady).always(function () {
        me = window.WlPlayer && WlPlayer.Name || null;
        render();
    });
    tbody.on("click", ".tuydMailMore", function (event) {
        event.preventDefault();
        var row = $(this).closest("tr").toggleClass("tuydMailAllPlayers");
        showMailThreadPlayers(row[0], storedMailPlayers()[row.attr("data-threadid")], me);
    });
    readMailThreads(mailThreadsToRead(rows, null, storedMailPlayers()), null, {}).always(render);
    // The mail search adds the other pages' threads to this table.
    new MutationObserver(render).observe(tbody[0], { childList: true });
    $(document).on("tuyd:mailPlayersRead", render);
}
