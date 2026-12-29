# Changelog

## 3.91.0

- **The Map button is now called Planner, and it's on for everyone.** It sits right of Pick combinations in games with manual distribution, and opens the [planner](https://pdxlife.github.io/wl-tools/map/) with the game's map, wastelands and your picks already on it. After picking it plans your expansion turn by turn. If you had turned the Map button off before 3.88.1, it may be off still. Settings → Games → "Planner button in games" turns it on or off.
- **Fill in a map's details from Map maker.** [Map maker](https://pdxlife.github.io/wl-tools/maker/) draws a map in your browser and gives you two files: the drawing and its details. Once you've uploaded the drawing in war.app's map designer, **Fill in from Map maker**, right of Download SVG, takes the details file and enters every territory name, center point, connection and bonus. It lists what it will change and sends nothing until you confirm. It sends only what the map still lacks, so a bonus you already made isn't added twice and an interrupted run can be repeated, then reads the map again to check that everything arrived. War.app's API can't remove connections or change a bonus's armies, so it lists those for you to do in the designer. Maps in Development mode only. Settings → Maps & levels turns it off.

## 3.90.0

- **War.app's updates should break far less.** War.app shortens the names in its code and changes them with every build, and several features used those names as they were on the day of a release. The script now finds the current names itself, the first time it needs them after war.app changes, in the copy of war.app's code your browser already has. This covers game notes' 🔗 buttons, Copy picks, Pick combinations, Map, the Clan War records and Past Tournaments' "You're still in".
- **Features broken since 25 December work again.** War.app changed its code again a day after 6.11, without an announcement. That stopped game notes' 🔗 buttons, "Copy picks" from a teammate, and Pick combinations and Map once picking was over.
- **A note when a feature has to wait.** If war.app changes so much that a name can't be found, only the features that need it stay off, and a small note at the top of the page says one is waiting for a script update. Closing it hides it until war.app's next build.

## 3.89.2

War.app 6.11 (24 December) broke several features. They work again:

- **Your Quickmatch record and stats, and the filters on Past Games.** War.app added a field to its game list, so the script said "Couldn't read your games".
- **Pick combinations and Map in a running game.** The Pick combinations button was missing once picking was over.
- **Game notes' 🔗 buttons, and "Copy picks" from a teammate.** War.app renamed the parts they use.
- **Clan War records.** Your clan's wins on the Clan War page, a clan's "Season N records" and the records on timeslots are back.

Also fixed:

- **The dashboard's game chat no longer says "Read only" in some team games.** When war.app opened a game's chat on its Team tab, the panel's Public tab had no box to write in.

## 3.89.1

- **Long clan names no longer flicker when inviting from a clan.** Names such as Harmony Real Time Ninjas kept switching between short and whole several times a second. They now stay on one line, and fade out before the clan's "N active" count if they don't fit.
- **The clan list is wider when inviting from a clan.** It is 100 pixels wider, enough for the longest names of active clans beside their counts. In a window too narrow for that it keeps war.app's width.

## 3.89.0

- **Invite the active players of many clans at once.** On a tournament's Invite from Clan screen, each clan with an "N active" tag now has a tick box, all ticked to start with. **Invite active** asks first, then opens each ticked clan in turn, most active first, and invites only its active players who can still be invited, with a Stop button. It stops at the first invite war.app turns down, such as when the tournament reaches its invite limit.
- **Clans without an icon show their "N active" count again when inviting.** Since war.app 6.10 the script couldn't read clan names on that screen, so those clans had no count, and long names ran under theirs.

## 3.88.1

- **The Map button is off by default for now.** The map planner is still being finished. Turn it on under Settings → Games → "Map button for your picks".

## 3.88.0

- **Map shows everyone's starts after picking, with an expansion planner.** From turn 1 on, the Map button sends every player's territories at the start of turn 1, their names and war.app colours, and the armies on your starts. The map planner shows the starts in each player's colour (starts the fog hid from you stay hidden) and adds a Take tool: click the neutrals you'd take each turn and it adds up your income, armies and bonuses turn by turn, flags takes you can't afford or reach, and lists the bonuses next to you with the armies to finish them.

## 3.87.3

- **Pick combinations ticks the picks you got again once a game is a few turns in, and Map shows your starts there again.** Since war.app 6.10 the script couldn't download the game's history, so in games past the first turns Pick combinations opened with "Nothing ticked yet" and Map without your starts.

## 3.87.2

- **Pick combinations and Map no longer cover war.app's Next Game button.** In a finished game opened from the dashboard, the two buttons sat over Next Game at the end of the title bar. They now stop just before it.

## 3.87.1

- **Manager League and Kabix P/R league move to the right on the Ladders page.** The panel's right-hand list is now called "Team leagues & cups" and has Clan League, Clan Cup, Nations Cup, Manager League and Kabix P/R league, in that order, so the two lists are about the same length.

## 3.87.0

- **A tournament invitation stands out on the dashboard.** War.app's "You have been invited to a tournament!" in the Tournaments box is now a gold badge in a gold-outlined box, like the invitation on the Tournaments page. The "Highlight a tournament invitation on the dashboard" switch under Dashboard turns it off.

## 3.86.3

- **Idle's question before a power you have run out of says it costs coins.** When you had none of a power left, as with Multi Level, the question read the coin price on its button and the count together ("You have 7000.") instead of warning that using it costs coins.

## 3.86.2

- **Game buttons work again after war.app 6.10.** War.app 6.10 renamed almost every part of its game the script reads, including how it labels its own objects, so the place buttons under game notes, "Copy *name*'s picks", the Map button, and the Pick combinations button once picking is over stopped showing.
- **Clan War boxes, Past Tournaments and map names ask war.app with its new message numbers.** War.app 6.10 renumbered its requests again (Clan War, My Tournaments, map details). The script stopped asking until war.app had sent the same request itself, so those boxes could stay empty.

## 3.86.1

- **Click "+N more" on My Mail to see everyone in a thread.** Besides the hover, clicking "+N more" in the Players column now lists all the players right in the row, and clicking "less" shortens it again. It works without a mouse hover, and you can select and copy the names.

## 3.86.0

- **My Mail has a Players column.** The other players in each thread are now in their own column between Subject and Posts, the thread's author included, instead of a grey "with …" line. A big thread lists up to 3, fewer when names are long so it stays on one line, and counts the rest ("+12 more"); hover over it to see them all. Deleted accounts are left out. War.app's "by …" line under each subject is gone, so each thread fits on one line and the empty space in the middle of the table is used. A long subject wraps to 2 lines at most and ends in "…"; hover over it to read it all. The "Players in each mail thread" switch under Other turns it off.

## 3.85.3

- **Puzzle results on profiles are off unless you turn them on.** The Puzzles box on profiles is now a setting that starts off: Settings menu → Profile → "Show custom.wl-stats.com Puzzle Results on Profiles". It's off for everyone after this update, including if you had it on. The Today's Puzzles box on the dashboard stays on.

## 3.85.2

- **War.app's Tournaments box can be moved and hidden again.** War.app shows a Tournaments box in the dashboard's right column while you have a tournament invitation. The script had dropped it from Sort Right Column Tables in 3.14.3, when the box was gone, so it always stayed at the top. It's back in the list, after Quickmatch unless you move it, and you can move or hide it even while the box isn't showing. Settings menu → Dashboard → Sort Right Column Tables.
- **The Discord link works again.** The old invite had expired. The settings menu's footer, the website and the README now point to https://discord.gg/HZW5gFnr2M.

## 3.85.1

- **The map planner keeps your plan for each game.** The Map button now also sends the game's ID. The planner keeps your notes, arrows and pick order for that game for 7 days, in your browser, so clicking Map again in the same game brings your plan back. The wastelands, territories to pick and armies still come fresh from the game.

## 3.85.0

- **A Map button for your picks.** In games with manual distribution, a **Map** button now sits right of Pick combinations, while you pick and afterwards. It opens the [map planner](https://pdxlife.github.io/wl-tools/map/) with the game's map already loaded. The territories you can pick, the wastelands with their armies, the armies on the other neutrals and your pick list are all marked, so you can number picks, add notes and draw arrows on a clean map. Once picks are handed out, it still shows the territories you could pick, and asks war.app for your pick list as Pick combinations does. A map the planner doesn't have yet opens with a note saying so. Settings menu → Games → "Map button for your picks" (on unless you turn it off).

## 3.84.2

- **Pick combinations gets the move order right in random-order games.** The picks page starts on cyclic, and the button only told it otherwise if you had opened the game's full settings first, so a game with a random move order opened as cyclic. The button now reads the move order from the game itself and always sends it.

## 3.84.1

- **Send works again in the dashboard's game chat.** War.app's game chat box is now an editable box rather than a plain text field, so the panel's text never reached it: Send did nothing and the message stayed in the panel. The panel now writes into war.app's box the way war.app reads it, new lines included.
- **The @ name list works again in game chat.** It read the text and caret of a plain text field, so in war.app's new chat box typing @ showed nothing. It now reads them from the editable box, and the picked name goes in where you're typing.

## 3.84.0

- **The My Games / Open Games / Past Games tabs line up with the games box.** With the scrollable dashboard, the tabs started about 11px left of the box under them, because their row lacked the padding war.app gives the games row. They now start at the box's left edge, and the row's right end matches the box too, so Chat and Refresh line up even before 3.83.4's fix.
- **No more "Have a code?" on Open Games.** The header now reads View All | Filter. To bring the link back, turn off Settings menu → Dashboard → Hide "Have a code?" on Open Games.

## 3.83.4

- **Chat and Refresh line up with the games box in wide windows.** With the scrollable dashboard, their row is at most 900px wide, a little narrower than the games box below it, so in a wide window Refresh ended about 9px short of the Filter button and of Open Games' Multi-Day / Real-Time / Both buttons. They now reach the same right edge.

## 3.83.3

- **The Pick combinations button stays in the title bar once a game is over.** A finished game has no clocks, so 3.83.2 moved the button back over the map, left of the Orders panel. It now sits at the right end of the title bar instead, and keeps clear of the Notes button there too.

## 3.83.2

- **The Pick combinations button sits next to the clocks after picking.** Once picks are handed out, it's in the game's title bar, left of the clocks (the time left for the turn and your banked time), sized to fit the bar, instead of over the map left of the Orders panel. In a window too narrow for it there, it goes back to its old spot left of the Orders panel.

## 3.83.1

- **The Pick combinations button shows after picking.** 3.83.0 read your pick list from war.app's game data, but war.app sends it only while you pick, so from turn 1 on the button never appeared. The script now remembers your picks while you pick, as it reads them from the Orders list, in this browser for your latest 100 games (about 300 bytes each). For a game you picked elsewhere or earlier, it asks war.app for them the way History → View picks does, so you may see war.app's "Getting territory picks..." for a moment. If you didn't pick in a game, war.app says so and the page opens with no picks.

## 3.83.0

- **Pick combinations after picks are handed out.** From turn 1 on, in a game with manual distribution, the Pick combinations button sits left of war.app's Orders panel. It opens the page with your pick list as you committed it, your number of starts and the picks you got already ticked, so its What you got card shows what that result tells you about your place in the pick order. Starts that weren't on your list count as random. Your picks and starts aren't on screen any more by then, so the script reads them from war.app's game data. If your game is past its first turns, war.app downloads its history first ("Downloading history..."), as its Statistics window does. A war.app update can stop this part until the script catches up. Same switch: Settings menu → Games → "Pick combinations button while picking".

## 3.82.0

- **A Pick combinations button while you pick.** Under war.app's Distributing box, it opens [Pick combinations](https://pdxlife.github.io/wl-tools/picks/) in a new tab with your picks so far, the game's size and your number of starts filled in, so you can see every set of picks you can end up with and what it tells you. Open the game's Settings window (Game → Game Settings → Show Full Settings) once, and the move order, template and territory limit go too, into the page's Read the settings of a game box. The script reads only what war.app shows on screen, not its game data, so war.app's updates shouldn't break it. Settings menu → Games → "Pick combinations button while picking" (on).

## 3.81.0

- **An MTL badge on My Games.** Multi-Template Ladder games ("MTL|A vs B") now get a purple "MTL" badge in their top-right corner, like the Seasonal Ladder and AWP World Tour games. It opens your MTL page on custom.wl-stats.com.

## 3.80.2

- **The clan activity is kept for a day, in every tab.** The script kept custom.wl-stats.com's clan counts for an hour and only in the tab that loaded them, so each new tab asked again. Now every war.app tab uses them for a day, so the Clans page and Invite from Clan show the counts at once after the first visit of the day.
- **The clan counts on Invite from Clan show up with war.app's list.** The script asked custom.wl-stats.com for the clan activity only once war.app had drawn its clans, which takes war.app about 4 seconds, so the first time in a tab the counts came later still. It now asks as soon as Forward Invites opens, while war.app is still loading.

## 3.80.1

- **No Competitive, Diplo or Social buttons for now.** The Invite from Clan screen and the Clans page show only Active and Clan Wars under "Show first", whatever tags custom.wl-stats.com gives clans.

## 3.80.0

- **See who's in each mail thread.** Your mail list shows only who started a thread and who answered last; now each thread also has a line with the other players in it, "with Alice, Carol" (a big thread lists 10 and counts the rest; hover for them all). The script opens the threads on the page once to read the names, keeps them in this browser, and opens a thread again only when it has new posts. Settings menu → Other → "Players in each mail thread" (on). Idea from JK_3's Mail recievers script.
- **Filter by player finds everyone in a thread.** It matched only the player who started a thread or posted last. Once the script has read your threads, the same reading the first-15-words search does, it finds every thread the player is in. The first time, it asks before reading, as the words search does; the setting is now called "Mail: Search Everyone in a Thread and Its First 15 Words".
- **A Common Mail link on profiles.** Under Private Notes on another player's profile, it opens war.app's own search of the mail you share with them, a page war.app has but doesn't link to. Settings menu → Profile → "Common Mail link" (on). Idea from JK_3's Common Mail Search button.

## 3.79.3

- **No Role-play list.** custom.wl-stats.com renamed its Role-play tag to Inactive, so the script drops its Role-play button, which would no longer show. The Competitive, Diplo and Social buttons now appear on the Invite from Clan screen and the Clans page, since some clans have those tags.

## 3.79.2

- **Long clan names on the Invite from Clan screen no longer run under their "N active" count.** A name like Harmony Real Time Ninjas now fades out just before the count; hover it for the whole name.
- The guide has pictures of the Invite from Clan screen and of the batch invite with Min. level and Select online.

## 3.79.1

- **Select online ticks only the players who are online.** It ticked everyone: for a player who is offline, war.app hides the online dot itself, and the script looked at the box around the dot, which war.app always shows.

## 3.79.0

- **Invite only players from a level up.** A **Min. level** box under Sort by level: type 55 and players below level 55 lose their tick box, and Select all, Select online and Invite selected leave them out, even if they were ticked before. Empty it to invite any level.
- **Invite only the players who are online, and invite across all pages.** War.app shows a clan's players 50 a page, and Select all and Invite selected only reached the page you were on, so a big clan took a run per page. Now **Select all** ticks every player who can still be invited on every page, and a new **Select online** ticks only those war.app shows as online (its online dot: seen in the last 5 minutes), in place of the ticks before. The first time either one needs the other pages, the script reads them by turning war.app's own pages and comes back to yours ("Reading the list: page 2 of 4…"). **Invite selected (N)** counts the ticks on every page and goes through them page by page, turning to the next page once every invite sent from the one before is answered. While it runs, war.app's page buttons and Sort wait. Settings menu → Tournaments → "Sort by level and invite in a batch" (on).

## 3.78.3

- **The dashboard is ready about 2 seconds sooner.** Each time it opened, the script downloaded the whole dashboard page a second time and swapped in My Games and Open Games from that copy, with My Games dimmed until it came. War.app takes 1–2 seconds to build that page, and the copy held the same games. The script now keeps the games war.app drew; R, the Refresh button, the 5-minute check while the tab is in the background, and coming back to the tab (when that setting is on) still fetch fresh ones.

## 3.78.2

- **The "N active" tags on the Invite from Clan screen line up with their clan.** They sat half a row low, between two clans, because war.app's button holder has no height of its own; the script now measures the button itself.

## 3.78.1

- **Invite selected is faster.** It sent one invite at a time and paused between them, so 50 players took half a minute or more. It now keeps 4 invites on their way at once and starts the next as soon as war.app answers one, without the pause, so 50 players take a few seconds. If war.app turns one down, no more are started, and those already sent still finish, so war.app's message can show more than once; Stop works the same way. The line under the buttons counts the invites as they come back.
- **The Show first buttons on the Invite from Clan screen came back.** Once the clan activity was saved for the hour (after a first visit to that screen or the Clans page), opening the screen again ran into a loop and drew neither the buttons nor the "N active" tags.

## 3.78.0

- **Clan lists when inviting from a clan.** War.app's Invite from Clan list gives no hint which clans play: clans that only meet for Clan Wars sit among clans whose members play every week. Now each clan whose members played outside Clan Wars in the last 30 days (community series, tournaments, war.app ladders, Seasonal Ladder, MTL, AWP World Tour) shows how many did, like "15 active", with what they played on hover. Buttons right of the list choose which clans come first: **Active** (the default) puts those clans on top, most active members first; **Clan Wars** is war.app's own order; and **Competitive**, **Diplo**, **Role-play** and **Social** put clans with that tag on top, once custom.wl-stats.com's staff have tagged some (until then those buttons don't show). The counts and tags come from custom.wl-stats.com and are matched by clan ID; a clan without an icon is matched by name, unless two clans share it. The Clans page (Community → Clans) gets the same tags and buttons, above its list. Settings menu → Tournaments → "Clan lists when inviting from a clan" and Clans → "Clan lists on the Clans page" (both on).

## 3.77.0

- **Sort by level and invite in a batch.** Forwarding a tournament's invites to a clan meant pressing Invite on each player, in war.app's order. On the Invite from a Clan list (and Invite Friends), three buttons now sit right of the list. **Sort by level** puts the highest level first, and a second click the lowest first. Each player who can still be invited gets a tick box: **Select all** ticks them all, and **Invite selected (N)** asks once, then presses each ticked player's own Invite button in turn, waiting for war.app's answer before the next, with a line saying how far it got and **Stop** to end it early. If war.app turns an invite down (the tournament is full, for one), it shows its message and the run stops there. War.app shows 50 players a page, so a clan of more than 50 is sorted a page at a time. Settings menu → Tournaments → "Sort by level and invite in a batch" (on).

## 3.76.1

- **Clan Wars history and Community events can be scrolled to on small clans.** When war.app's own boxes on a clan page fit in the window, war.app turns the page's scrolling off, so the boxes the script adds below Clan Wars were cut off at the bottom of the window with no way to reach them. This happened on clans with a short member list in a tall window. The page now keeps scrolling while one of these boxes is there. Clan War's boxes below the standings get the same fix.

## 3.76.0

- **Points across all puzzles on profiles.** A player with results in more than one of custom.wl-stats.com's puzzles gets an **All games** line at the bottom of the Puzzles box on their profile: their points across all the games ("14 points") and their place on custom.wl-stats.com's All games ranking ("#2 across all games"). A player with one game played gets no such line, since it would repeat that game's. Settings menu → Profile → "custom.wl-stats.com puzzle results" (on).

## 3.75.1

- **Game notes' place buttons and Copy a teammate's picks work again.** War.app 6.09 renamed the parts of its game the script uses to find and highlight a territory or bonus, and to read and set picks, so the place buttons under game notes and the "Copy *name*'s picks" button stopped showing.
- **Clan War boxes ask war.app with its new message numbers.** War.app 6.09 renumbered its Clan War requests. The script stopped asking until war.app had sent the same request itself, so some Clan War boxes stayed empty.
- **"React With a Button Instead of Clicking a Post" is gone.** War.app 6.09 gives forum posts, mail and Feature Requests posts their own React button, and clicking a post no longer opens React, so the setting had nothing left to do. Alt-click to react in chat stays: chat messages still open React on a click.

## 3.75.0

- **Today's Puzzles from custom.wl-stats.com.** custom.wl-stats.com now has daily puzzles on war.app's history (Trivia for now; Mystery player, Timeline, Grid and Higher or Lower follow as they open to everyone). A **Today's Puzzles** box in the dashboard's right column, under Quickmatch, lists each one with your result for today ("5/5" in green when perfect, "not played yet", "in progress") and how everyone did ("1 of 5 perfect today"), with a link to play it there and when the next set starts (00:00 UTC). Your result shows once you've played signed in with war.app on custom.wl-stats.com, and the box checks again when you come back to the tab. Move or hide it with the other right-column boxes in Sort dashboard tables. Settings menu → Dashboard → "Today's puzzles from custom.wl-stats.com" (on).
- **Puzzles on profiles.** A player who has played custom.wl-stats.com's puzzles signed in gets a **Puzzles** box below Community tournaments: a line per game they've played ("1 perfect day · average 5.0 · streak 1") and their place on its leaderboard. Settings menu → Profile → "custom.wl-stats.com puzzle results" (on).

## 3.74.0

- **Cup tournaments in Search your past tournaments.** War.app's new Cup tournaments split players into groups that each play a round robin, then send the top two of each group to a knockout. The search panel used to list a cup as an elimination tournament with the wrong size ("16-player single elimination" for 12 players in 4 groups). Now a cup reads "Cup, 12 players in 4 groups", the Kind menu has **Cup**, and the CSV's Kind column says Cup. Cups already in your stored list are read again from war.app the next time the list updates, so they get their real size without a Rescan. Open Tournaments' filter has no Cup choice, because war.app only allows cups as invite-only tournaments.

## 3.73.0

- **Search, filter and sort Quickmatch templates.** War.app's Templates screen (Quickmatch → Templates) lists every template you've unlocked in one long list. A toolbar now sits above it: **Search templates** shows the templates whose name has all the words you type, in any order; menus show only the templates you've checked or not, played or not (a rating above 0, or games in your Quickmatch record), and 1v1, Teams or FFA; and **Sort** orders them by name, rating, win %, games played or game length instead of war.app's order. "5 of 23" says how many are shown, and the list ends after the last one. Ticking a template doesn't move the rows; the list changes only when you change the toolbar. The menus are remembered, the search isn't. The script never ticks or unticks a template. Settings menu → Ladders & community → "Search and filter Quickmatch templates" (on).

## 3.72.0

- **Search templates in Quickmatch Voting.** War.app lists the Quickmatch templates 25 at a time, over 200 of them, with no search. A **Search templates** box now sits at the right of "All templates:". It lists every template whose name has all the words you type, in any order, on any page, with its rank, votes, your votes and page ("ffa commerce" finds "Four Castles FFA Commerce"). Click one, or press Enter, to go to its page, where its row is outlined in gold. The ✕ in the box clears it. The first search reads war.app's pages in about a second, without sending anything. Settings menu → Ladders & community → "Search templates in Quickmatch Voting" (on).

## 3.71.3

- **Most Losses and Most Wins group players with the same count.** On a tournament's Players tab, Most Losses now puts players with more wins first among those with the same number of losses, and Most Wins puts players with fewer losses first among those with the same number of wins. Before, equal counts stayed in name order, so a 1-win player could sit below a 0-win one.

## 3.71.2

- **Game notes' place buttons and "Copy teammate's picks" work again after war.app's update.** War.app renamed a few of its in-game functions on 18 November, so the buttons under your notes for the territories and bonuses they name stopped appearing, and so did the Copy picks buttons in team games.

## 3.71.1

- **Feature Requests threads no longer open React on every click.** War.app now draws Feature Requests threads itself, so "React With a Button Instead of Clicking a Post" didn't reach them, and any click in a post opened the React pop-up. With that setting on (the default), a plain click there now does nothing, and Alt-click (Option-click on a Mac) on a post opens the pop-up, as in chat. Links and vote buttons work as before.

## 3.71.0

- **Alt-click a chat message to react.** War.app opens its React pop-up when you click a message in game chat or the chat rooms. Now a plain click does nothing, so you can click around and select text without it popping up, and Alt-click (Option-click on a Mac) opens it. Links in messages and player names still work with a plain click. Settings menu → Games → "Alt-Click a Chat Message to React" (on; turn it off for war.app's single click).

## 3.70.4

- **The React link is bigger and lines up with Report.** It's a size up (14px, between Report and the post text), and its letters sit on the same line as Report's instead of about 2 pixels higher.

## 3.70.3

- **The React link is a little larger and in war.app's teal link colour** instead of grey, so it's easier to see and click at the bottom of each post.

## 3.70.2

- **"React With a Button Instead of Clicking a Post" is on by default**, so clicking a forum post or mail message no longer opens war.app's React pop-up unless you turn the setting off (Settings menu → Forum).
- **The React link sits level with Report**, in small grey text at the bottom left of the post's text box, instead of right under the post's reactions. On a long post, it's below the last line.

## 3.70.1

- **"Automatically Hide War.app Idle Threads" works again.** War.app renamed its Idle forum's label on All Forum Posts from "War.app Idle" to "Idle", so the setting stopped hiding anything. It hides Idle threads again.

## 3.70.0

- **Hide Feature Requests threads.** All Forum Posts can leave out the threads from the Feature Requests forum. Turning it off shows them again, and the Feature Requests forum itself still lists them. Settings menu → Forum → "Hide Feature Requests Threads" (off unless you turn it on).
- **React with a button instead of clicking a post.** War.app opens its React pop-up when you click anywhere in a forum post or mail message. With this on, clicking a post does nothing, and a small React link under each post opens the same pop-up. Settings menu → Forum → "React With a Button Instead of Clicking a Post" (off unless you turn it on).

## 3.69.0

- **AWP World Tour tournaments link to awp.wl-stats.com.** On an AWP tournament's war.app page, "awp.wl-stats.com (Masters 1000)" next to Bookmark opens the tournament there, the way community series already link to custom.wl-stats.com. Settings menu → Tournaments → "awp.wl-stats.com link".

## 3.68.1

War.app's latest update renamed and renumbered what these features read, so they stopped working. They work again:

- **Game notes:** names in your notes become map links again, and 🔗 and Ctrl/Cmd/Shift+click put territories and bonuses in your notes again.
- **Copy a teammate's picks:** the button shows again in team games' picking stage.
- **Clan War:** "Your clan in Season N", the players' win rates, the timeslot and clan records, and the dashboard's Clan War countdown.
- **Tournaments:** Search all your past tournaments, and the Open Tournaments filter's check of which tournaments you're still in.

The script now finds war.app's game objects by their class names, and follows the message numbers war.app's own requests use, so a future rename or renumbering should break less. When war.app's numbers no longer match the script's, it sends nothing it isn't sure of.

## 3.68.0

- **Idle: rubbing the sand off a dug-up artifact is back by default.** Showing the artifact at once is now an option, off unless you turn it on: Settings menu → Idle → "Idle: Show Dug-Up Artifacts Without Rubbing Off the Sand". It replaces 3.67.0's switch, which was on for everyone.
- **A countdown on Claim, with that option on.** War.app keeps the new artifact's Claim button disabled for 8 seconds after the window opens, and the script can't shorten that wait, so the button counts down ("8s", "7s"…) until it works.

## 3.67.0

- **Idle: a dug-up artifact shows at once, without rubbing off the sand.** After you claim a finished dig, the artifact's window opens with the artifact already in view instead of under sand you had to rub away with the mouse. Claim becomes clickable after a few seconds, when war.app's own timer ends, as before. Settings menu → Idle → "Show dug-up artifacts without rubbing off the sand in Idle".

## 3.66.0

- **Tournament invitations stand out.** On the Tournaments page, a tournament you're invited to gets a gold outline in My Tournaments (and in Past Tournaments, which lists it too), and its "Waiting for you to join or decline." line becomes a gold badge, so it no longer blends in with the gold entry fee, prize and chat lines. Settings menu → Tournaments → "Highlight tournament invitations".

## 3.65.1

- **Game notes: 🔗 and Ctrl/Cmd/Shift+click put territories and bonuses in your notes again,** and the buttons under the notes move the map to a territory again. War.app's latest update renamed what they use. The 🔗 now finds war.app's click hooks by what they do rather than by name, so the next rename shouldn't break it.

## 3.65.0

- **Copy a teammate's picks.** In a team game's picking stage, once a teammate has committed, a "Copy *name*'s picks" button left of the Orders panel puts their picks, in their order, in place of yours. It asks first if you'd already picked something else, and never commits: check the list, then commit yourself. Settings menu → Games → "Copy a teammate's picks".

## 3.64.0

All-time Clan Wars from custom.wl-stats.com, next to war.app's current season.

- **Clan Wars history on clan pages.** Below Clan Wars, above Community events: seasons played and won, the best finish, the clan's all-time record, and its last five seasons with place, points and record.
- **Clan Wars on profiles**, with the other stat boxes: the player's Clan Wars rating and place, games (free wins counted apart), seasons, the clans they played for, and their three most played templates with record and rating. Settings menu → Profile → "Clan Wars stats".
- **All time on the Clan War page.** "Your clan in Season N" adds the clan's best finish and seasons played. In a timeslot, each template also shows "All time: you 290–120, rating 2039 (1st); clan 220–110". A clan's season records show each template's and opponent's all-time record beside this season's.

## 3.63.7

- **Dashboard game chat: Show all for a chat with only older messages.** When war.app showed none of a game's messages yet and kept them all behind its "Load Older Messages", the panel said "No messages yet." with no way to load them. It now reads "No recent messages. Show all", and Show all loads them as it does elsewhere.

## 3.63.6

- **Open Games: the Multi-Day, Real-Time and Both buttons no longer flicker on hover.** Hover made the text bold, and the wider buttons jumped off the line and back; now only the colour changes.

## 3.63.5

- **Game notes: territory and bonus buttons are back**, and so is 🔗 (with Ctrl/Cmd/Shift+click) for putting a clicked territory or bonus in your notes. War.app's update 6.07 renamed what they use.

## 3.63.4

Fixes for war.app's update 6.07, which renamed its game data.

- **Lobby: each player's pace line is back** ("avg turn … · booted N%"), with the ⚠ for players over your limits.
- **Quickmatch stats read the templates of new games again.** Games played since 6.07 had stayed under "Template not read yet".

## 3.63.3

- **The Seasonal Ladder badge is darker**, the green war.app's ladder buttons actually show.

## 3.63.2

- **The Seasonal Ladder badge is war.app's own ladder green**, the green of the 1v1, Seasonal, 2v2 and 3v3 buttons on the Ladders page.

## 3.63.1

- **The Seasonal Ladder badge on My Games is green**, so it stands apart from the blue badges of the other community events.

## 3.63.0

- **Seasonal Ladder games have a badge on My Games.** War.app's "Season LXXII: A vs B" games get a blue "Seasonal Ladder" badge that opens the season on custom.wl-stats.com.

## 3.62.4

- **Idle: "Best value" says when you can buy it.** War.app's wait is easy to miss on a dimmed button, so the tag repeats it: "Best value · in 42m".

## 3.62.3

Fixes for war.app's update 6.07.

- **Idle: tech cost hints are back.** A tech's box shows "need N more ≈ ₩…" again. Where war.app now shows a wait beside an item, the hint is shorter and sits after it.
- **Idle: "Best value" works again**, whether or not you can pay for the camp yet. "Time to afford" is gone, because war.app now shows it on the Upgrade button.
- **Private chat list removed.** War.app now sorts this list itself, with Active Players and Inactive headings.

## 3.62.2

- **Clan War timeslots: your record no longer runs over a long template name.** "This season: …" now sits just below the name, beside the Enqueue button.

## 3.62.1

- **Ladders page: the Seasonal Ladder comes last in the Players list.** Manager League now sits above it, after Titled Tuesday.

## 3.62.0

- **Search the community ladders and leagues.** The Community ladders & leagues panel on the Ladders page has a search box at its top right. Rows narrow as you type, by a ladder's name or anything else a row shows, such as a leader or your clan.
- **War.app's four ladders in two rows.** On a wide window, the 1v1, Seasonal, 2v2 and 3v3 ladders sit two by two, so the community panel starts about 150px higher. On a narrower window they stay in one column. Settings menu → Community → "War.app's four ladders in two rows".

## 3.61.2

- **The Seasonal Ladder's custom.wl-stats.com button sits right after the title.** It was at the far right of the top bar, a long way from the page on a wide window.

## 3.61.1

- **The Seasonal Ladder's custom.wl-stats.com button can be clicked.** War.app's title sits over the top bar, so only the button's right end reacted.

## 3.61.0

- **The Seasonal Ladder links to custom.wl-stats.com.** War.app's Seasons list and season pages get a blue "custom.wl-stats.com" button at the right of the top bar. On a season it opens that season there, past ones too; on the Seasons list, the ladder's page, which lists every season. On a narrow window the button just says "custom".
- **A player's Seasonal Ladder record.** A player's page in a season gets a button to their page on custom.wl-stats.com and, when the window is wide enough, a small box beside war.app's own text: their wins and losses that season and over all their seasons, and how many seasons they've won or their best final place. War.app's 1v1, 2v2 and 3v3 ladders stay as they are.

## 3.60.2

- **Behind the scenes: the script's code is now organized by feature.** Nothing changes for players, and you still install the same single file. The code moved from one file of nearly 16,000 lines into smaller files in `src/`, which are joined into the installed script.

## 3.60.1

- **Clan War timeslots: the record no longer covers short template names' details.** Next to a short template name such as "French Brawl", "This season: you …, clan …" ran over war.app's "Average game length" line. It now sits right of where the longest names end, for every template.

## 3.60.0

- **Your clan's progress in Clan Wars.** The Clan War page gets a "Your clan in Season N" box below About Clan Wars: your clan's place and points, the rank rewards it's on course for and how far ahead it is of the next clan down, how many points short it is of the next better rewards, its wins this season and the next win reward, its territories and the points to the next one, and whether you've played today or how long until the next timeslot. War.app lists the rewards but never says how close your clan is to them.
- **When the Clan War season should end.** The same box counts the territories still left on the map and, from how many were taken in the last three days, says about when the season ends.
- **Who played today.** The box lists your clanmates who played a Clan War game today and how it went. On a clan's Clan War players list, each player gets their win rate this season and today's result.
- **Your record in Clan War timeslots.** In a timeslot, each template shows your record and your clan's on it this season, to help pick one.
- **Clan War records.** A clan's Clan War page gets a "Season N records" box: wins and losses this season by template and by opponent clan.
- **Clan War countdown on the dashboard.** Next to "My Games", the time to the next Clan War timeslot, or "played today ✓". It shows up once you've opened the Clan War page.

## 3.59.1

- **Past Tournaments and the Tournaments page have their own search filters.** Filters picked in Past Tournaments search, such as Round robin, carried over to Search on the Tournaments page, so it showed fewer than war.app's My Tournaments. Now Past Tournaments keeps its own filters, and the Tournaments page's start over on each visit, on You're still in and Not finished.

## 3.59.0

- **Tournament search: "You're still in".** A new choice under You in the tournament search lists the tournaments war.app's My Tournaments shows: the ones you're still playing in, a round robin where you have games left, and invitations you can still accept, without the ones you've been knocked out of. From the Tournaments page, Search now opens on it (with Not finished), so it shows the same tournaments as My Tournaments, searchable. On Past Tournaments the script asks war.app for that list when you pick it. War.app's tournament list doesn't say whether you were eliminated, so this is the only way to tell.

## 3.58.1

- **Search on the Tournaments page opens on the tournaments you're in.** By My Tournaments, Search now opens "Search your tournaments" (not "past") with **You joined** and **Not finished** picked, so it lists the open and in-progress tournaments you joined. Change either filter to see the others.

## 3.58.0

- **Filters on Open Tournaments.** With 6 or more open tournaments on the Tournaments page, a **Filter** button left of the "Open Tournaments" title opens filters: name or creator, kind (single or double elimination, round robin), players or teams, real-time or multi-day, coins (no entry fee, entry fee, coin prizes) and number of players. War.app's cards that don't match are hidden and the rest move up; the button turns gold while a filter is on, and the filter is remembered for next time. **Clear** shows them all again. Team sizes aren't on the cards, so the script reads them from war.app's own list once you use the filter.
- **Search on the Tournaments page.** The Past Tournaments **Search** button is now by My Tournaments too. There it opens the search panel on the tournaments not finished yet (a new **Not finished** state: open or in progress), and brings your list up to date only when you open it.
- **The search panel shows the filters in use when reopened.** Closing and reopening Past Tournaments search showed empty filters over a filtered list; the filters now show as they are.

## 3.57.0

- **Past Tournaments search: CSV.** A **CSV** link next to "N of M tournaments" in the Past Tournaments search panel downloads the tournaments that match your filters, in the order shown, as past-tournaments.csv: ID, name, series, creator, clan, kind, players, team size, boot time, real-time, entry fee, prizes, your part (joined, declined, not answered), state, start date, unread chat and a link to each.

## 3.56.0

- **Search all your past tournaments.** War.app's Past Tournaments lists every tournament you were invited to, 30 a page, with no search. A **Search** button next to its Filter and Sort now opens a panel that searches and filters the whole list: by name, creator or clan, series (Titled Tuesday, WGL…, found from the names your tournaments share), creator, whether you joined, declined or never answered, state, kind (single or double elimination, round robin), players or teams, speed (real-time or multi-day), coins (no entry fee, entry fee, coin prizes), number of players, start date and unread chat, newest or oldest first. Each tournament links to its page and shows its creator, kind, boot time, coins, your part and its state. It's off at first: the first click on Search explains it and offers **Turn on**, or turn on **Past Tournaments: Search Your Whole List** in the settings menu under Tournaments. Once on, the script reads your list from war.app with war.app's own request (about a second for each 1,000 tournaments), keeps it in this browser and, each time you open Past Tournaments, goes on reading until it has the whole list, then adds new tournaments and updates the ones still running. **Rescan** reads it all again; **Turn off** deletes it from this browser.

## 3.55.0

- **Quickmatch stats: your last 20 games.** A third tab in the Stats dialog, after Templates and Opponents, lists your 20 newest finished Quickmatch games, newest first: the date, template, opponents, your result and turns. Click the result to open the game. Boots follow **Count boot losses**: "Booted" in grey while they're left out of your record, "Lost (booted)" in red when they count. Click a heading to sort; Search looks through all your games, so searching for an opponent shows your last 20 games against them. The CSV now has a Date column too.
- **Quickmatch stats: a game just played counts at once, and all your games are read only when you ask.** Each time you come to the Quickmatch screen, after a game or on a reload, the script reads only your newest games (one request for 50) and adds them, so there's no need to click Rescan. Reading all your Past Games (about 8 seconds for 5,000 games) no longer starts by itself, on your first visit or every 10 minutes: only **Rescan** does it. Until you've done it once, the stats cover your newest 200 games, of every kind, read again on each visit; hovering the record says so ("in your newest 200 of 4,796 games"), and the dialog says how long Rescan will take. If you haven't been to Quickmatch for over 200 games, the stats go back to your newest 200 until you Rescan. Your profile only shows a record from a full read.

## 3.54.3

- **Notes in games war.app opens in place.** A game war.app opens without a page load, such as a Quickmatch game it starts from the Quickmatch page, now has its Notes button too. Before, the button only appeared after reloading the game.

## 3.54.2

- **The sound sliders are only behind the 🔔.** The extra chat sound slider by a game's Chat tab is gone: since 3.54.1 it covered the bottom row of the open chat (the message box, or "This game has been archived…"). So is the one in the chat rooms' bar. In a game or the chat rooms, the 🔔 next to war.app's speaker icon in the top bar opens the Chat and Turn sliders; click it again or anywhere else to close them.

## 3.54.1

- **The game chat's sound slider stays put.** The 🔔 slider right of a game's Chat tab no longer jumps up with the tab when you open the chat: it stays at the bottom, where the closed chat's tab is, and only moves sideways with the tab when the window is resized.

## 3.54.0

- **Sound sliders in the game and the chat.** In a game or the chat rooms, a 🔔 right of war.app's speaker icon in the top bar opens the Chat and Turn sound sliders; in a game's open chat, a 🔔 slider right of the Chat tab sets the chat sound, and so does one at the end of the chat rooms' bar. They take effect at once, without a reload, in every open war.app tab, and are saved as the settings menu's Chat Sound Volume and Turn Sound Volume; the menu's two sliders now take effect at once too, also in the other tabs.

## 3.53.0

- **Volumes for the chat and turn sounds.** Two sliders in the settings menu under Games, **Chat Sound Volume** and **Turn Sound Volume** (100% at first), set how loud each sound plays, as a share of war.app's own volume. The chat sound is war.app's ding for a new message in a game or a chat room; the turn sound plays when a game advances to the next turn, or a Quickmatch or another game you were waiting for starts. War.app's App Settings have one volume for all its sounds (Sounds) and one for important ones like the turn sound (Critical Sounds); with these you can quiet the chat without quieting the game, or the turn without the clock. 0% silences a sound. Settings menu → Games → "Volume of the chat and turn sounds".

## 3.52.4

- **A profile's best Seasonal Ladder place says which season.** The Seasonal Ladder row in a player's Ladders table now reads "9th final place (Season LVII)" under Best Rank: the best place a finished season ended with, and that season, so it can be found among war.app's Season rows below. It no longer shows a rating there: custom.wl-stats.com rates seasons on its own scale, about 200 below war.app's (3265 where war.app says 3468), so the figure matched none of war.app's rows. The season running now no longer counts, since it hasn't finished.

## 3.52.3

- **Quickmatch stats: clear the search.** The Search box in the Stats dialog has a ✕ that clears it, shown while there's a search; Esc in the box clears it too (a second Esc closes the dialog). A search you leave in place is shown in the box when you open Stats again; before, the box came back empty while the list stayed filtered.

## 3.52.2

- **Quickmatch stats find your games.** On the Quickmatch screen the record read "0 W – 0 L" and Past Games' result and "Your turn" filters found nothing: the script looked for you in war.app's game list by the number in your profile link (p=2921525624), which has two extra digits at each end of your player ID (215256), the number the game list uses. Your own profile's Quickmatch record didn't show for the same reason. After updating, open Quickmatch once to read your games again.

## 3.52.1

- **Game chats load as they do on war.app.** "Load the whole chat in games" is gone: the script no longer presses war.app's "Load Older Messages" by itself. Each press downloads a game's whole older chat at once, and with war.app's App Settings → Chat Dialog on (its default), a chat with more than 300 older messages opened war.app's chat dialog over the game, which the script then opened again with every new message. A game's chat now shows war.app's newest messages, and older ones load when you press its button. The dashboard's game chat keeps its **Show all**.

## 3.52.0

- **Past Games filters search all your games.** The filter bar on Past Games now covers your whole history, not just the page on screen: the first search reads every page of Past Games from war.app (about 8 seconds for 5,000 games, kept for the session), and the games that match replace war.app's list, "37 of 4,796 games", with each game's name, date and map, the other players (winners in bold), your result and its turns, 100 at a time, and "Back to war.app's list". New filters: your result (won, eliminated or surrendered, booted, ended by vote) and the kind of game (Quickmatch, tournament, Seasonal Ladder, other ladders, MTL, Clan War, other). The map list covers every map you've played on, and every game's map is known, so "Find the maps" is gone. The speed filter is gone, and the filters start empty on each visit. "Reverse order" is now "Oldest first".
- **Your Quickmatch record on the Quickmatch screen.** In the Settings dialog's header, "559 W – 117 L (82.7%)" and a **Stats** button; on war.app's Templates screen, each template you've played shows your record there next to "Your rating". Stats opens a dialog drawn like war.app's own, with Templates and Opponents tabs (games, won, lost, win % and average turns; sort, search, click a row for its games), Count boot losses, Rescan, Copy and CSV. Your games are read from Past Games while you're on the Quickmatch screen, again when they're over 10 minutes old; war.app's list doesn't say which template a game used, so "Read them" opens each game once in the background (about a second and a half a game) and remembers its template for good. Settings menu → Ladders & community → "Your Quickmatch record and stats". After Johnny Silverhand's Quickmatch Stats Extension for Chrome.
- **Your Quickmatch record on your profile.** Under war.app's Quickmatch ratings on your own profile, "Record: 559 W – 117 L (82.7%) in 676 games", from when you last opened Quickmatch. Settings menu → Profile → "Your Quickmatch record on your profile".

## 3.51.0

- **The Community page shows what's on.** war.app's Community Events box there was empty apart from "maintained by Kenny"; it now lists Titled Tuesday's last winner (or the event being played) with the next start in your time zone, P/R League's games played and leader, the Seasonal Ladder's leader, Clan League's progress and leader (or winner), and the stage Nations Cup is at, each linking to custom.wl-stats.com. Recent Blog Posts above it shows its 5 latest posts, so the two columns stay level. Settings menu → Community → "Community page: community events, the MTL top 10 and the 5 latest blog posts".
- **The MTL top 10 without maak.ch.** Above New Maps on the Community page, and below the reply box in MTL threads, the Multi-Template Ladder's top 10 in two columns, from custom.wl-stats.com's copy of warlight-mtl.com, with links to the full ladder and to warlight-mtl.com. Signed in, your row is bold, or your rank is under the table. When warlight-mtl.com is down it says how old the figures are. The forum one is under Settings menu → Forum → "MTL top 10 in MTL threads".
- The old maak.ch MTL tables are gone, and with them the recent-games list (custom.wl-stats.com has none) and the maak.ch HTTP→HTTPS proxy. The maak.ch setting is now "Load Community Level Records (via maak.ch)" and covers only that.
- MTL threads are found by the ladder's name in the title ("MTL", "MDL", "Multi-Template Ladder"), not by those letters inside other words.

## 3.50.0

- **Game notes: war.app's link shortcut.** In war.app's chat, Ctrl+click (Cmd+click on a Mac) or Shift+click on a territory links it. With your notes open, the same click puts the territory's name into the notes, with the chat open or closed, and does nothing else in the game; keep the key held to add several. Plain clicks work as usual. The 🔗 in the notes stays.

## 3.49.1

- **Game notes: 🔗 works with the chat closed.** The notes' 🔗 now uses war.app's own "next territory click" hook: click it, then a territory on the map (or a bonus link), and its name goes into your notes; the click does nothing else in the game. It says "Click a territory or bonus" while it waits; click 🔗 again, or close the notes, to stop waiting. Before, it pressed the chat's link button, which war.app only listens to while the chat is open. If war.app renames that hook, it falls back to the chat's button.

## 3.49.0

- **Game notes: link territories, as in the chat.** While your notes are open, war.app's chat link button (🔗 next to Send) puts the territory or bonus you click into your notes, at the cursor, instead of into the chat; with the notes closed it goes to the chat as before. The notes have a 🔗 of their own, in their title line, that starts the same war.app link mode, so the chat doesn't need to be open (war.app needs it to have been opened once in the game). In the notes the link is the territory's name, e.g. "Elos".
- **Game notes: territory and bonus names you can click.** Under each notes box, a small button for every territory or bonus of the game's map that the box names, linked with 🔗 or typed (blue for territories, gold for bonuses). Clicking one highlights it on the map and moves the map to it, as a chat link does. It uses war.app's own game functions, whose names can change with a war.app update; the buttons then don't appear, and the notes work as before.

## 3.48.3

- **Updating: "Reload to finish updating".** Clicking the gold "Update to …" label opens Tampermonkey's update screen in a new tab (which Tampermonkey leaves empty afterwards; it can be closed), while the war.app tab keeps running the old version. The label now turns into "Reload to finish updating", and clicking it reloads war.app with the new version.

## 3.48.2

- **No Notes button in a lobby you haven't joined.** In a game's lobby that war.app still offers you ("Join Game"), the button sat in the bottom-left corner with nothing to note. It now shows once you've joined, and in games you're in, as before.

## 3.48.1

- **Ladders page: a set order for the players' list.** AWP World Tour, then the Multi-Template Ladder, P/R League, Titled Tuesday and the Seasonal Ladder, whatever order custom.wl-stats.com sends its series in. The clans' list is unchanged (Clan League, Clan Cup, Nations Cup).

## 3.48.0

- **Seasonal Ladder from custom.wl-stats.com's new ladders API.** The Seasonal Ladder moved out of custom's series list into its own API (`/api/v1/ladders/seasonal`); the Ladders page and the Community Events cards now read it there, with the same season, leader and your place ("146th of 219 · 9–6 · rating 2,634"). While the series list still has its old copy, that copy is used if the new API doesn't answer.
- **Multi-Template Ladder on the Ladders page and on Community Events.** A new row in Community ladders & leagues, and lines on war.app's "Multi Template Ladder (MTL)" card ("You're ranked!" or "You took part" instead of "You can join!"), from custom.wl-stats.com's copy of warlight-mtl.com: how many players are ranked, the leader and their rating, and your rank or "not ranked", your rating and your best rank. When warlight-mtl.com is down, it says so and how old the figures are.
- **MTL and Seasonal Ladder on profiles, without maak.ch.** A player's Ladders table (Ladder, Best Rank, Current Rank) gets two more rows: **MTL** at the top, above war.app's 1v1, 2v2 and 3v3 (best and current rank with rating), and **Seasonal Ladder** at the bottom (best final place over all seasons, "champion ×6" for champions, and this season's place). A player with no war.app ladder gets a Ladders table of their own. These come from custom.wl-stats.com and need no setting; the old MTL row via maak.ch is gone, and that setting is now "Load MTL Tables and Community Level Records (via maak.ch)", for the MTL tables on the Community page and in MTL threads and for community level records. Settings menu → Profile → "MTL and Seasonal Ladder in the Ladders table".

## 3.47.1

- **Fix: the settings menu froze after "Sort Right Column Tables", "Export Settings" or "Import Settings".** Those windows opened on top of the menu, and closing them left the menu unable to scroll or take clicks, with clicking outside it the only way out. Now the menu steps aside while one of them is open and comes back when it closes.

## 3.47.0

- **My Games: time left before you're booted.** After "Your turn for 14 minutes." each of your games now says "· boots in 2d 23h": its boot time, with any banked time, minus how long it has been your turn. That's also what the your-turn games are sorted by, so a game that became your turn a few minutes ago can come first when its boot is short. Games without a boot say nothing. Settings menu → Dashboard → "Time left before boot on your-turn games".
- **New setting, off by default: "Sort Your-Turn Games by How Long They Have Waited".** It sorts your-turn games by "Your turn for …", the longest first, instead of by time left. To keep war.app's own order, turn off "Sort your-turn games by time left before boot".

## 3.46.3

- **Settings menu:** the footer now reads "Maintained by KKND · Forum thread · Discord". The Discord link (https://discord.gg/sc99xHNuE) is the other place to tell KKND when something breaks, and the website, guide and README list it too.

## 3.46.2

- **Fix: the Notes button no longer shows up over the game's name.** When a game opened, the button appeared at once and then slid up to the title bar (war.app animates its buttons), sometimes to a spot that war.app's name and setting icons hadn't reached yet. It now stays hidden for a moment, until war.app has laid out the title bar, and then appears straight in its place after the setting icons, without sliding.

## 3.46.1

- **Fix: Open Games filter, a 1v1 set up as a team game.** Players often make a 1v1 a team game so its chat stays the same. Such a game, with teams of one player, now counts as **1 v 1** (and a bigger one with teams of one as **FFA**) instead of a team game, so "show only 1 v 1" keeps it and "hide team games" no longer hides it.

## 3.46.0

- **Open Games filter: 1 v 1 in Game type.** Two more choices: **show only 1 v 1** (two seats, no teams) and **hide 1 v 1**, next to team games and FFA.
- **Open Games filter: boot times in minutes, hours or days.** Each of "boot time under …" and "over …" has its own unit, so real-time players can hide 1-minute games ("under 3 minutes") or keep only real-time ones ("over 10 minutes" hidden). A filter saved in hours stays in hours.

## 3.45.0

- **Open Games filter: many more choices.** All of them read what war.app already shows on each game:
  - **Boot time over … hours**, next to "under": e.g. only games that boot within a day.
  - **Open seats left, from … to …**: "1 to 1" leaves games about to start; "from 3" leaves room to join with friends.
  - **Team size**: only teams of 2 (2v2, 2v2v2…), of 3, or of 4 or more. Random teams say their size; set teams are counted from the gaps war.app leaves between them. A team game whose size can't be told is hidden while this is set.
  - **Hide maps whose name contains** any of your words ("earth, europe"). Map names come from war.app's map list, loaded once a week, the same one Past Games uses; it's only loaded when this box has words.
  - **Hide games with a player you muted** (the script's Muted list from the chat tools), including players invited but not yet joined.
  - **More settings to hide**: less fog than normal (no or light fog) or more (dense, heavy, complete) besides "fog other than normal"; changed luck or rounding, changed kill rates, changed minimum armies per turn, extra armies per territory, army cap, commanders, multi-attack, mods, custom scenarios and practice games.
  - **Hide games with any of these cards**: each of war.app's 13 cards on its own, so a game with Blockade cards can go while one with only Reinforcement stays.
  - The settings and cards lists **fold**, and say how many boxes are ticked while folded ("(2 ticked)"). The **Filter** link has an arrow that turns down while the panel is open.

## 3.44.0

- **Open Games filter: FFA games.** The filter's "Team games" choice is now **Game type**, with two more options: **show only FFA** (free-for-all: three or more seats and no teams) and **hide FFA**. Show only team games and hide team games are as before, and a saved choice is kept. 1 v 1 games are neither, so "Players: from 2 to 2" still picks those.

## 3.43.1

- **Fix: Idle's Mines tab, "time to afford" over the ore rates.** A mine that makes two or three ores shows a rate for each, side by side, and the script put its "in 9h 34m" right after the first one, on top of the second. It now goes after the last rate, or on a small line just under the rates when there's no room beside them. Army camps and hospitals, with one rate, are unchanged.

## 3.43.0

- **Reorder bookmarks two ways.** Hover a bookmark in the dashboard's Bookmarks box and ▲ ▼ and a ⋮⋮ grip appear at its right end: click ▲ or ▼ to move it one place, or drag the grip and drop it where you want it. The new order is saved at once. The right-click menu (Edit, Move up, Move down) still works too.
- **Fix:** a bookmark at the very top of the list (order 0, as the default one is) had no right-click menu, so it couldn't be moved or edited from there, and moving the second bookmark to the top could fail without a word.

## 3.42.3

- **Ladder team proposals: the friend search is instant, even with thousands of friends.** It now reads the friend list war.app already downloads when the proposal opens, instead of stepping through war.app's pages one by one, which took about two minutes for 3,000 friends and started over each time. Nothing is stored: the list is kept only while the page is open, as war.app keeps its own. If war.app's list can't be read, the search still reads the pages as before.
- **Fix:** the search misread war.app's pager ("Friends 1 - 40 of 98" ran into the page buttons "1 2 3" as "of 98123") and so went on stepping through pages long after the last one.

## 3.42.2

- **Settings menu:** the footer says "Maintained by KKND · Forum thread", linking KKND's profile and the script's current thread ([Muli's Userscript update](https://war.app/Forum/897130-mulis-userscript-update)), where problems and ideas go. Muli, the original creator, stays in the credits in the README, on the website and in the guide.

## 3.42.1

- **Game notes: the Notes button is in the game's title bar**, right after the name and setting icons, and the notes open just below it. It used to sit by war.app's Game button, moving beside the Chat tab while the chat was open, and in a game you aren't in (where war.app shows the chat differently) it stayed put and covered the chat. Where the title bar has no room (a long name in a narrow window), it falls back to its old place.

## 3.42.0

- **Search your friends when proposing a ladder team.** On a team ladder (2v2, 3v3) → Join Ladder → Join with Team, war.app lists your friends 40 at a time, with no search. A **Search your friends** box now sits at the right of "Friends": type part of a name and it lists every match across all pages, best match first, with its level and page ("L59 A slice of pie · page 3", "locked" for friends who haven't unlocked the ladder). Click one to go to its page, where its name turns gold and its Select button is outlined; Select it as usual. The first search reads your friends by stepping through war.app's own pager (under a second for 98 friends) and puts the list back on the page you were on; the proposal itself is unchanged and is only sent by war.app's own button.

## 3.41.5

- **Ladders: the Community ladders panel no longer covers a ladder you open.** Opening one of war.app's own ladders (Seasonal, 1v1, 2v2, 3v3) from the Ladders page left the panel on top of it, because war.app switches to the ladder without loading a new page. The panel now goes away when you open a ladder and comes back when you return to Ladders, without loading the standings again.

## 3.41.4

- **Player Search: a better best match.** New accounts (L1–2) now come after everyone else, so an L1 with exactly the name you typed no longer comes before an L66 whose name starts with it. A tag at the start of a name ("[ BTF] consequence777") no longer stops it counting as starting with what you typed. Searching "conseq" now lists CONSEQUENCER (L66), [ BTF] consequence777 (L47), consequences, Consequence7777, then the L1–2 accounts.
- **Player Search: "Hide L1–2" is on at first.** Untick it to see new accounts; your choice is remembered as before.

## 3.41.3

- **Chat buttons stay behind war.app's popups.** In the chat rooms and game chat, the 🔊 read-aloud and 🔇 mute buttons of the messages behind war.app's player card (opened by clicking a name) showed through it. They now stay under the card and any other war.app popup over the chat, and work as before on the messages.

## 3.41.2

- **No second chat bell from the script's hidden games.** The dashboard's 💬 Chat panel and Past Games' "Find the maps" open games in a hidden frame, and war.app played its sounds there too: with the chat panel open, every new message in that game rang a second bell (and your-turn sounds played twice). Those hidden games are now silent.

## 3.41.1

- **Game notes: "you move first / second" is for the turn being played.** Right after a turn ends, while war.app replays it or its history is open ("Turn 2 of 2"), the notes could name the turn that had just finished ("Turn 2: you move first" while turn 3 was being played). They now take the highest of war.app's turn numbers, which is always the turn being played.

## 3.41.0

- **Open Games refreshes by itself** every 5 minutes while it's on screen on the dashboard, so new games show up without pressing R. It waits while your pointer is over the list or the Filter panel is open, so the list doesn't change under you, and doesn't run while another tab (My Games, Past Games) is shown or the browser tab is in the background. A refresh by R, the Refresh button or coming back to the tab starts the 5 minutes again. Change the minutes, or 0 to turn it off, at the bottom of the Open Games **Filter** panel; settings menu → Dashboard → "Refresh Open Games every few minutes" switches it off altogether.

## 3.40.0

- **Lobby: flag players who are booted often.** The limit box beside "Players" reads "Flag: avg turn > 24 h · booted > 10 %" (in a real-time lobby, "avg turn > 3 min"): a player whose boot rate on their profile is over the percentage gets the red ⚠ too, and hovering the line says why ("Flagged: booted over 10%"). 0 turns either limit off; both are remembered.

## 3.39.1

- **Past Games: the maps of all your games.** War.app shows most finished games with a picture of the game instead of the map's picture, so 3.39.0 left them out of the map list (156 of 200 games on one page). They're now counted under "Map not shown (156)", and **Find the maps of 156 games**, next to the map list, opens each of them in the background, about a second and a half each, to read its map from war.app's own data ("Finding maps: 22 of 156 · Stop"). Found maps are remembered in this browser for good, since a game's map never changes, so it's needed once per game.

## 3.39.0

- **Past Games: filter by map and by number of players** (more from "Search/Sort Functionality for Past Games"). A second row on the Past Games bar: **Any map** lists the maps of the games on the page, by name, with how many games each ("Medium Earth (5)"); **1 v 1** or **More than 2 players**; and **Players from … to …**. Map names come from war.app's own map list, read once a week (about 1.4 MB) and matched to each game by its thumbnail; a map that isn't in war.app's list shows as "Map 74965". They're remembered with the other choices. Not possible from the Past Games page: a game's settings (No-Split, cards…) and its map's size, which the rows don't carry; and FFA versus team games, since the rows don't mark teams.

## 3.38.1

- **Real-time lobbies show real-time pace.** In a lobby whose boot time is an hour or less, each player's line now gives their real-time numbers: "avg turn 3m 20s · 59% over 2 min · booted 3%" (no multi-day games count, which says nothing about a real-time game), and the limit box reads "Flag average turn over 3 min". Multi-day and real-time limits are remembered separately.
- **Past Games:** "Real-time" now includes games with a boot time of exactly one hour, the same rule as the lobby: up to an hour is real-time, longer is multi-day.
- **The version number shows in lobbies.** It used to stay hidden on every game page so it doesn't cover the game's own buttons; now it's hidden only once the game has started.

## 3.38.0

- **Player pace in a game's lobby** (Feature Requests: "Additional filters for joining open games"). War.app decides who may join, so the script can't keep anyone out, but in a lobby each player now gets a line from their profile: "in 7 games · avg turn 1d 13h · 40% over a day · booted 3%" (how many multi-day games they're in, their average multi-day turn, the share of their turns that took over a day, and their boot rate). Hover it for the long version; click it for the profile. **Flag average turn over 24 h**, at the right of "Players", marks slower players with a red ⚠ (0 turns it off), so the host can remove them with war.app's Add/Remove Players. The games count is war.app's own figure, which doesn't always update in time, so it's never flagged. The turn times cover all of a player's multi-day games, not each game's boot time. Settings menu → Games → "Player pace in game lobbies".

## 3.37.1

- **A game's chat from the dashboard opens faster.** The panel now shows the last 20 messages, with "Showing the last 20 messages of 57. Show all" above them. **Show all** shows the rest, and where the game keeps older messages behind war.app's "Load Older Messages", the panel loads them too ("Loading older messages…"), keeping your place if you've scrolled up. The hidden game no longer loads the whole chat by itself first, which is what made long chats slow to appear.
- **The game chat panel stays below war.app's header** in a short window; the header used to cover its top.

## 3.37.0

- **A game's chat from the dashboard** (Feature Requests: "Add Button to Open Chat from MP Dashboard"; from the thread, to check whether a game's chat concerns you without going into the game). Each game in My Games has a **💬 Chat** button at its bottom right. It opens a panel on the dashboard with that game's chat, Public and, in team games, Team, and a box to write in: Enter sends (Shift+Enter for a new line), and the message goes out through the game's own Send button, as if you'd written it in the game. The game loads in a hidden frame behind the dashboard, since war.app sends a game's chat only along with the game itself, so the chat takes as long to appear as the game does to load, but you stay on the dashboard. Muted players show as a faint "muted" line; block-listed messages are left out, as in the game. Where you can't write (a finished game, or not your game), the panel says it's read only. Click the button again, ✕ or Escape to close it. Private chat stays in the game ("Open game" in the panel). Settings menu → Dashboard → "Game chat from the dashboard".

## 3.36.1

- **Dashboard:** Chat and Refresh (R) stay lined up above the games when you switch to Open Games or Past Games. They lined up with the My Games table, which the dashboard moves aside but keeps "visible", so on the other tabs they sat about 20px too far right.
- **Past Games:** the "18 of 25 shown" count no longer touches or runs past the table's right edge.
- **Community Events:** a card's lines no longer run over war.app's own text. Each line gets only the room left beside war.app's text at its height, shortened with "…" (the full text shows on hover) or left out when there's almost none: on a narrow window, Titled Tuesday's "Next: …" line steps aside for its long description.

## 3.36.0

- **Idle: the "View only" switch is gone.** It stopped clicks on the map so you couldn't conquer by accident, but it also stopped you looking at anything, and Idle has no way to show a tile's contents without taking it. The Log button moves next to the zoom buttons in its place. If View only was on, the map simply takes clicks again.

## 3.35.2

- **Dashboard:** Refresh (R) is a blue button like Chat on every account. Some dashboards (seen on an account with no games) get a Refresh button from war.app without its button style, and it showed as a plain white box.

## 3.35.1

- **Dashboard:** Chat and Refresh (R) moved from the top of the right column to the My / Open / Past Games row, their right edge lined up with Filter: Default below. They used to stay where war.app first puts its Refresh button, because the dashboard's layout ran before the script's Refresh button existed.
- **Chat rooms:** the Search chat / Hide events / Muted bar sits a little higher, in line with the tabs' labels.

## 3.35.0

- **Chat button on the dashboard** (Feature Requests: "Add Button to Open Chat from MP Dashboard"). A **Chat** button next to Refresh opens the chat rooms directly.
- **Search a chat.** A "Search chat" box on the chat rooms' bar keeps only the messages with that word or player name ("9 found"); clear it to see everything.
- **@name suggestions** (Feature Requests: "Tagging Players in Public Chat"). Typing @ in a chat box, in the chat rooms or a game, lists the players in that chat; pick one with the mouse, the arrow keys and Enter or Tab, and "@Name " goes in. While the list is open Enter picks a name rather than sending your message. Players you tag see it outlined in gold if they use the script (3.33.0); notifying them otherwise is up to war.app.

## 3.34.0

- **Read aloud in the chat rooms too.** Hover a message in Global, Clan or a group chat and click 🔊: it and the messages after it are read with your browser's voice, as in game chat (3.31.0). Hidden notices and muted players are skipped. The setting, now called **Read New Chat Messages Aloud**, also reads new messages in the chat room tab you're looking at.

## 3.33.0

War.app's chat rooms (Global, Clan, groups), from the chat requests on the forum:

- **Hide events.** War.app's automatic notices ("Joined the group", "Left the group", "Removed from the group due to inactivity", clan war rewards and territories) are hidden and the chat closes up, so the conversation is readable. A bar right of the tabs says how many ("23 hidden"); untick **Hide events** to see them.
- **Mute a player** (Feature Requests: "Mute Button"). Hover a message and click 🔇: that player's messages are hidden in chat rooms and game chats, without blocking them, and they never know. **Muted (N)** on the bar lists them with Unmute.
- **Mentions** (Feature Requests: "Tagging Players in Public Chat"). Messages that mention you, by name or @name, are outlined in gold in chat rooms and game chat, and a chat tab you're not looking at shows "@1" for each new one.

## 3.32.0

- **Idle: what a tech is missing, and what it would cost at the market** (Feature Requests: "Ability to click a tech and pay for it from market", 71 votes). Idle helpers never buy for you, so the script shows the numbers instead: in a tech's details box, beside each item you're short of, "need 5 more ≈ ₩221M", priced at the cheapest market on the level that sells it. The estimate follows Idle's own market rule (each one bought raises the price by the same step), read from Idle's save in this browser, and matches Idle's market box: 30M Copper Bar ≈ ₩1.57B where Idle says ₩1.56B. With two or more items short, the tech's name line shows the total ("all ≈ ₩248M"), in red when it's more than your money. Items no market sells say "no market sells it".

## 3.31.0

- **Read chat aloud** (Feature Requests: "Dorex's quality of life updates: Text to speech", 33 votes). In a game's chat, a faint 🔊 at the left of each message reads it and every message after it aloud, with your browser's built-in voice: who wrote it, then the text, with links read as "a link" and smileys as words. ■ stops. A new setting, **Read New Chat Messages Aloud in Games** (off by default, settings → Games), reads new messages from other players as they arrive, so you can listen while entering orders. Messages hidden by your block list are never read. Chrome only speaks after you've clicked somewhere on the page.
- **The whole chat in a game** now ends on the newest message even when war.app takes a few seconds to draw a long chat.

## 3.30.0

Two more Feature Requests:

- **Private chat list: players still in the game first** ("Dorex's quality of life updates: Border in PMs", 84 votes). In a game, the Private button's list of players to chat with now shows the players still in the game first, A to Z, then a gold line and the players who are out (eliminated, booted, surrendered, removed or declined), dimmed. Handy in big diplomacy and mega games.
- **Ask before committing orders** ("Are you sure you want to commit your orders?", 27 votes). A new setting, off by default (settings menu → Games): pressing Commit, or Autopilot's Run+Commit, first asks "Commit your orders for this turn?". Cancel keeps your orders as they are.

## 3.29.1

- The **Notes** button in a game no longer covers the chat's message box when the chat is open: it moves up beside war.app's "Chat" tab, and the notes open above it. With the chat closed it's back next to the Game button.
- **Notes no longer keep the keyboard.** After typing a note, a click on the map (or anywhere outside the notes) hands the keyboard back to war.app, so its shortcuts work again; the notes stay open to read, and a click in them lets you type again. Clicking the Notes button itself no longer holds on to the keyboard either.

## 3.29.0

Two more Feature Requests:

- **Your rank on Quickmatch leaderboards** ("Leaderboards: Include Rank with Rating"). On Quickmatch → Leaderboards, next to "Your rating: 1,309.8", the script now shows your place: "Rank #104 of 190,968". It works for Global and for every template category. war.app lists players 50 at a time, so the script finds your rating by halving the range each time, about a dozen requests, and remembers the answer for 10 minutes.
- **The whole chat in a game** ("Showing more posts in game chat windows"). When a game's chat has older messages, the script presses war.app's "Load Older Messages" / "Older Chat" for you until the whole chat is loaded, then scrolls back to the newest message. Tip from the thread: with App Settings → Chat Dialog unchecked, one press loads everything.
## 3.28.0

Three of the most-voted Feature Requests on the forum:

- **Notes in a game** ("Provide Space for In-Game Notes", 188 votes). A **Notes** button next to war.app's Game button on a game's page opens your private notes for that game: general notes, which turns you move first on (odd or even, after which the panel says "Turn 7: you move first"), and a note per player. They save as you type, a gold dot on the button shows the game has notes, and typing in them doesn't trigger war.app's game shortcuts. They're stored with your settings, so Export / Import carries them.
- **Past Games filters** (Feature Requests: better filtering and sorting on Past Games). A bar above the list: search by game or player name; show only games in progress, your turn, lobbies, finished games or games you're out of; only real-time or multi-day games; reverse the order. "12 of 25 shown". It works on the page war.app shows, so set "Number per page" to 200 to filter more at once. The choices are remembered, the search isn't.
- **More Open Games filters** ("add more open games filters"). The Filter panel can now hide games with fewer or more seats than you choose, show only team games or hide them, and hide games with settings you tick: Commerce, local deployments, manual or automatic distribution, cards, wastelands, fog other than normal, no-split, overridden bonuses, attack-only / transfer-only, one army must stand guard, pure skill and banked boot time. Map size isn't shown in the list, so it can't be filtered yet.

## 3.27.0

More Idle helpers, from the forum:

- **"View only" map** (Feature Requests, 14 votes). A "View only" switch next to the map's zoom buttons. While it's on, a click or tap on the map does nothing, so a stray click can't conquer a territory and spend the armies you were saving; dragging to look around and zooming still work. A short note at the click says the map ignores clicks. Remembered in this browser.
- **A log of Idle's pop-ups.** A "Log" button next to the zoom buttons lists the pop-ups Idle showed on the map (what you captured, digs, powers, caches), newest first, with the time: the last 100 for this tab, with Clear. Useful when pop-ups close after a few seconds.
- **Artifact storage** (Feature Requests: "storage" for artifacts you never want used). In the artifact List, "store" marks an artifact as stored: it's dimmed and tagged "Stored" in the artifact window, it's never suggested as the "Better" copy, and activating it says you marked it as stored. Click "stored" to take it out.

## 3.26.0

Player Search (Community → Player Search), whose results came in no useful order:

- **Sort.** Results now come as **Best match**: exact names first, then names starting with what you typed, then the rest, each by level, highest first. Searching "tornado" puts the L65 tornado first instead of second among a dozen L2 accounts. Also by level, by name, or war.app's own order. Remembered for the next search. (Feature Requests: "Sort players by level in Player Search results".)
- **Filter.** "Hide L1–2" (mostly new or abandoned accounts), "In a clan" and a minimum level; the count says "24 of 64 shown".
- **Tags.** Next to each name: "You", the player's AWP World Tour rank ("AWP #1", linking to their AWP page), and "Blocked" for players on your block list.
- **Paste a profile link.** Pasting a profile link or a player ID into the search box and pressing Search opens that profile. Clicking into an empty search box offers your last 8 searches.

## 3.25.0

First helpers for War.app Idle, picked from what Idle players ask for on the forum. Each has its own switch in the settings menu's new Idle section.

- **Volume slider.** A slider next to war.app's speaker icon sets how loud Idle's sounds are (battles, challenges and auto-conquer can get noisy), from 0 to 100%, remembered in this browser. war.app's own mute button still works; ads are left alone.
- **Check big market purchases.** When the number typed into a market is more than your money allows, Idle quietly buys as many as it can, so a typo like "121p" for "1210" (121 quadrillion) spends all your money. The script now asks first: "You typed 121p (121 quadrillion), more than you can afford. This buys 19M Copper Bar for ₩934M, as many as your money allows. Buy them?" Orders you can afford go through as before.
- **Better artifact copies are pointed out.** In the artifact window ("View All"), an equipped artifact gets a gold "Better: Epic" tag when a higher-rarity copy of it isn't equipped, and that copy is outlined in gold, so you see it before playing on with the weaker one (a Feature Requests idea). It updates as you drag cards.
- **A list of all your artifacts.** A "List" button next to the artifact window's Sort box opens a compact list of every artifact, sorted by rarity or by name, with copies counted and equipped ones marked: the overview players asked for once the window has more cards than it shows at once.
- **Time to afford.** Next to each upgrade you can't afford yet (army camps, mines, hospitals), how long until you can at your current ₩/sec: "in 17h 31m", "in 1d 3h".
- **Best army camp for the money.** The army camp that adds the most armies per ₩ of its upgrade cost is marked "Best value" in gold. Each army camp upgrade adds about the same share of what the camp makes (about 11% at the levels checked), so the camp making the most per ₩ of its upgrade cost gains the most.
- **What Idle needs you for, in the tab title.** "(2) Idle" when there are unclaimed powers, an artifact to claim, a tank ready to move, a battle, the daily bonus or the coin wheel waiting, so Idle can sit in a background tab. An optional desktop notification ("Idle: Desktop Notification When Idle Needs You", off by default) says what's new while the tab is in the background.
- **A warning when Idle is open in another tab of this browser.** Playing Idle in two places can lose progress; war.app asks about other devices, and now both tabs say so when Idle is open twice in the same browser.
- **Confirm before using powers and artifacts.** Clicking Use on a power or Activate on an artifact asks first, naming it: "Use Time Warp? You have 5.", "Activate Draft Boost (Epic)?", and says when a power would cost coins because you have none left.

## 3.24.1

- **Community Events cards for events you're in no longer say "You can join!"**: war.app's green line reads "You're in!" while it's running, "You're signed up!" during signups, "You took part" once it's finished, and "You're in the race!" on AWP World Tour, each in its own colour so they stand out from war.app's green: gold when you're in, light blue when signed up, grey once it's over. Cards for events you're not in keep the green "You can join!".

## 3.24.0

- **Mail filters by words and by date.** Next to "Filter by player" on your mail page:
  - **Filter by words** finds threads with all the words you type, in any order. A menu next to it chooses where to look: **in subject** (the default) or **in first 15 words** of each thread's opening message.
  - **Last post from … to …** keeps the threads whose last post falls in that range; either date can be left empty.
  - The filters combine, and the count shows how many threads match.
- The first time you pick "in first 15 words", a notice explains that the script will open each of your mail threads once to read them (about half a minute for 400 threads, with progress shown) and keep those words in this browser, so later searches are instant and only new threads are read. **Continue** goes ahead; **Turn off** removes the option and deletes any stored words. It's on by default, and the new setting "Mail: Search the First 15 Words of Each Thread" (settings menu → Other) turns it back on or off.

## 3.23.3

- **Nations Cup and Clan Cup show their stage instead of names.** On the Ladders panel, the Community Events cards and clan pages, a running cup shows the stage it's in ("Qualifiers ›", "Round 2 ›"), linking to it on custom.wl-stats.com, instead of every group leader. It appears once custom.wl-stats.com sends the stage's name.
- **Titled Tuesday shows its last event and the next one, not the winner:** "Last: 91st Titled Tuesday - AUL · 20 players" (linking to that event) and "Next: Wed, Oct 21, 12:00 AM (in 3 days)". While one is being played it says "Now: …" with its progress. On its Community Events card the bottom link opens the whole series ("All events on custom.wl-stats.com ›").
- A card no longer shows two links to the same page: where the stage or the last event already links there, the bottom "Full standings" link is left out.

## 3.23.2

- The Website and GitHub links in the settings menu's title are a little bigger and centered on the title line.

## 3.23.1

- **The AWP World Tour card on Community Events links to the rankings** ("Rankings: Top 16 ›", the 16 who qualify for the AWP Tour Finals) instead of to the race leader's page. Signed in but not in the race, the card says "You: not in the 2026 race yet"; signed out, it has no bottom line.

## 3.23.0

- **The settings menu is reorganized into foldable sections**, one per area (Dashboard, Tournaments, Ladders & community, Profile, Clans, Forum, Maps & levels, Other, Third-party data, Backup). Each holds that area's settings and its feature switches together, with a count; the menu remembers which sections you left open and starts with Dashboard. Your existing choices carry over.
- **Search** at the top of the menu finds any setting or feature by name and opens its section.
- **Website and GitHub links** in the menu's title, and the website is the script's homepage in Tampermonkey's dashboard.
- **Community Events cards show each event's standings for everyone**, not only where you take part: at the top right, the current edition (running or finished, its size and progress) and its leader or winner, Titled Tuesday's next start, and for AWP World Tour the race's size and leader. Beside war.app's "You can join!" is your place when you take part, or a link to the full standings on custom.wl-stats.com or awp.wl-stats.com (or to sign up, while signups are open). The lines never wrap over war.app's text; a cut line shows in full when you hover it.
- **Standings for events with no single leader.** On the Ladders panel, the Community Events cards and clan pages, custom.wl-stats.com's short standings replace the "Leader:" or "Winner:" line: Clan League's and P/R League's top division ("Division A: 1. Optimum 141 · 2. MASTER Clan 116 · 3. Harmony 116"), every Nations Cup group leader ("Group leaders: A Spain 21 · B Poland B 15 · …"), and the round a running Clan Cup is in ("Quarterfinals ›"), linking to its bracket. AWP World Tour keeps its leader.
- **Clan League is back on the Ladders page and Community Events** between seasons, with its last season's final standings.
- **Clan League leads the clan lists**, being the biggest clan event: first under Clans & nations on the Ladders page and first in the Community events box on clan pages, then Clan Cup and Nations Cup.

## 3.22.0

- **Event badges on My Games moved to the game's top-right corner and say just the series:** "Nations Cup", "AWP Tour", "P/R League", "Titled Tuesday". The full label ("Nations Cup 2026 · Group C") shows when you hover the badge, and the game's name wraps before running under it.
- **The Community ladders & leagues panel has two lists:** Players (AWP World Tour, P/R League, Seasonal Ladder, Titled Tuesday) and Clans & nations (Clan Cup, Clan League, Nations Cup). On a wide window the panel is wider than war.app's ladders, up to about 1,040px, and the lists sit side by side, so all the series fit without scrolling; on a narrower one they stack at the ladders' width.

## 3.21.1

- Hovering an option in the Open Games filter no longer turns it into a blue, bold bar. The dashboard's hover style for the Multi-Day / Real-Time / Both buttons applied to every label in the Open Games header, including the filter's options.

## 3.21.0

- **AWP World Tour badges on My Games.** Games in an AWP World Tour event get a gold badge after their name, such as "AWP World Tour · Grand Slam - Timid Land · Round of 64", linking to the tournament on awp.wl-stats.com. custom.wl-stats.com's events keep their blue badges. If one site is down, the other's badges still show.
- **Event badges no longer cover the game in My Games.** The dashboard makes a game's whole cell clickable by stretching its links over it, and it stretched the badge too, into a block over the game's details. Badges now sit on a line of their own under the game's name.
- **The Seasonal Ladder is now a row in the Community ladders panel**, like the other series. Its line inside war.app's own Seasonal row covered war.app's "Unlocked: You may join this ladder" text when signed in.
- **Clan pages show the clan's last Clan League and its titles.** The Community events box now includes the latest Clan League the clan played, even if it finished long ago ("Clan League 19 · finished · Winner: Optimum", then the clan's division, place, record and points). A clan that won Clan League or Clan Cup gets a gold "🏆 Champion ×2: Clan League 19, Clan League 18" line, linking to each edition. Only winning the top division counts as a Clan League title.
- **Clan Cup on clan pages shows the clan's best squad** only. A clan can enter up to five squads, which made the box cluttered.
- The "Community events" box on clan pages no longer hides under the member list when war.app shows the clan page in one column (a narrower window). It now goes below whatever is lowest in its column; in the usual two-column layout it stays right under Clan Wars.

## 3.20.0

- **New version notice.** Once a day the script checks GitHub for a newer version. When one is out, the small version label in the bottom-right corner becomes a gold **Update to …** link; clicking it opens Tampermonkey's update screen. Nothing else on the page changes. If GitHub can't be reached it tries again an hour later. Turn it off under Features → Other.

## 3.19.0

- **Community event badges on My Games.** Games that belong to a community event get a small blue badge after their name, such as "Nations Cup 2026 · Group C" or "P/R League · Season 38 · Group A2", linking to the event on custom.wl-stats.com. They follow every refresh and war.app's own Filter. Turn them off under Features → Dashboard.
- **Community events on clan pages.** A clan page gets a "Community events" box below Clan Wars with the clan's squads in each current custom.wl-stats.com series and how they stand. Turn it off under Features → Clans.
- The panels find war.app's dialog and button art by file name on any page, so the clan page's box wears the same frame and blue buttons as the Ladders panel.

## 3.18.0

- **Community tournament stats on profiles.** Players custom.wl-stats.com knows get a "Community tournaments" box below the AWP World Tour one: games, wins and losses, tournaments, titles and finals, best placement, tournaments organized, and their record in their three most played formats. It links to their page on custom.wl-stats.com. Turn it off under Features → Profile.
- The profile boxes (Private Notes, AWP World Tour, Community tournaments) now always appear in that order, whichever site answers first.

## 3.17.0

- **Community series on the Ladders page.** Under the AWP row, the panel now has a row for each series custom.wl-stats.com is running or finished in the last 30 days: Clan Cup, Nations Cup, P/R League, Titled Tuesday and others. Each shows the current season, how far it is, its leader or winner and, when you're signed in, your line: your place, record and points, or your clan's or country's. Titled Tuesday shows when the next one starts, in your time zone, with a countdown.
- **Signups.** A series taking signups says "Signups open until …" in gold and links to signing up on custom.wl-stats.com, or says you're signed up.
- **Seasonal Ladder.** war.app's own Seasonal Ladder row gets the current season, its leader and your place along its bottom edge, instead of a second Seasonal Ladder button. Where that row is too narrow, the panel shows it as a row of its own.
- **Your standing on Community Events.** The cards on war.app's Community Events page get your line for the events you take part in: your country in Nations Cup, your clan in Clan Cup or Clan League, your AWP race rank. Turn it off under Features → Community.
- One site being down no longer hides the other's rows: AWP and custom.wl-stats.com are loaded side by side.

## 3.16.0

- **Community ladders & leagues on the Ladders page.** A panel below war.app's four ladders, drawn with war.app's own dialog, row and button art, shows the AWP World Tour race: how many players are in it, and your rank and points when you're signed in. The script loads the whole ranking and finds you in it itself, so your player ID isn't sent anywhere. Its buttons are war.app's blue instead of the ladders' green, so it's clear which part the script adds. The panel follows war.app's layout when the window is resized and scrolls on its own when the window is short. Turn it off under Features → Community. P/R League, Nations Cup, Clan League and the other series on custom.wl-stats.com will join it once that site offers the data.

## 3.15.0

- **AWP World Tour stats on profiles.** A player who has played on the AWP World Tour gets a box on their profile with their place in this year's race and in the 12-month ranking, games, wins and losses, tournaments, titles and best placement, and a link to their page on awp.wl-stats.com. This brings back the AWP integration from Muli's original script. Turn it off under Features → Profile.
- **custom.wl-stats.com link on tournaments.** Tournaments that custom.wl-stats.com has read (Titled Tuesday, War Gaming Live, and P/R League groups played as war.app tournaments) show "custom.wl-stats.com (series)" next to "Created by". Turn it off under Features → Tournaments.
- Both read plain JSON from the wl-stats sites, without your war.app login, and keep the answers for an hour. A player or tournament those sites don't know, or a site that's down, leaves the page as it was.
- The script now runs only on war.app. Every warzone.com and warlight.net address redirects to war.app before a page loads, so the warzone.com entry did nothing. Bookmarks saved with those old addresses still open on war.app.

## 3.14.5

- Private notes on profiles load more safely: the script now reads only your note from the notes page, instead of loading the whole page and running its scripts. If the notes can't be loaded, the box says so instead of showing "Loading…" forever.

## 3.14.4

- **Common Games no longer breaks war.app's own code on that page.** To set up the sortable table, the script swapped out war.app's jQuery, which stopped its cookie handling (your player data didn't load there) and Bootstrap from working. The table and Head-To-Head box work as before.
- The Head-To-Head win rate shows "–" instead of "NaN%" when none of your 1v1 games with that player has finished.

## 3.14.3

- **Removed** "Show who invited you", the "Highlight Tournament Invites" setting, and the dashboard's tournament table handling. war.app no longer shows tournaments or tournament invitations on the dashboard (they're only on the Tournaments page, without who invited you), so these had nothing left to work with. "Open Tournaments" is gone from the right-column sort menu too.

## 3.14.2

- The tournament player search box and Sort by menu can be clicked again. war.app makes the Players panel ignore the mouse, and the toolbar inherited that, so clicks went through to the list. Search also reacts to pasting now, not just typing.

## 3.14.1

- **Tournament Bookmark link and player search now appear when you open a tournament from the tournaments list.** war.app switches to the tournament without loading a new page, so the script never set them up; it only worked when the tournament's address was opened directly. Opening a second tournament the same way works too.

## 3.14.0

- **Tournament player search and sort work again.** The toolbar was placed below the visible part of the Players tab; it now sits at the top right, above the list. Search results move to the top of the list instead of staying scattered where they were, and sorting uses war.app's row spacing (it used a fixed 34px and stacked rows on top of each other).
- **Removed Find Me** on tournament pages: it highlighted names on tabs you couldn't see. war.app's own **Find...** and **>** buttons on the Bracket tab do this now.
- **Block list search**: a search box on the Manage Block List page filters players by name, ignoring case and accents ("sana" finds "Šaňa"), and shows how many match. The player count above it keeps showing your whole list.

## 3.13.3

- The link to Muli's profile in the settings menu uses the profile ID alone, so it keeps working if the name changes.
- Works if war.app changes its domain again. Page detection no longer checks the domain, links are relative, page titles are trimmed using the site's own name, and bookmarks saved on war.app, warzone.com or warlight.net open on the domain you're using. The script now runs on all subdomains of war.app and warzone.com. Settings and bookmarks stay with each domain; move them with Export / Import.

## 3.13.2

- After the dashboard refreshes (R, the Refresh button, coming back to the tab, or the background turn check), the "+ Show N more open games" link and the "Past games / Create Game" links under My Games are back. Show more and the Multi-Day / Real-Time / Both buttons now also use the refreshed open games instead of the list from when the page first loaded.

## 3.13.1

- Credit the original author, Muli, in the script header, the README and the settings menu, with links to Muli's profile and the original forum thread.
- **Security:** making profile stat sections collapsible re-inserted the profile's text as HTML, so a player could put markup in their bio that ran on your page when you viewed their profile. The text now stays text.
- Saving a new right-column order reloads the dashboard, so the new order (and un-hidden tables) show right away.
- Refreshing the dashboard no longer nests a new table body inside the old one each time, and no longer fetches Past Games until you open that tab.
- Removed leftover code from the original script's old popup system, unused helpers, and selectors that no longer match anything on war.app.

## 3.13.0

Checked every feature against the current war.app and fixed what its redesign broke.

- **Fixed:** Bookmark and Find Me links, player search and sort, and "Invited by" on tournament pages. war.app now draws these pages client-side, so the script waits for them, and the links sit next to "Created by".
- **Fixed:** sorting tournament players by name compared their levels instead of their names, and Find Me missed names containing something like "L2".
- **Fixed:** "Invited by" never appeared, because it read the database before it was open.
- **Fixed:** the block list counter (war.app moved the page to /ManageBlockList).
- **Fixed:** total points earned (the level tooltip it read is now empty; it now uses the numbers on the Points page).
- **Fixed:** pressing R to refresh the dashboard no longer fires while you type in a text box, such as the Open Games filter keywords.
- **Fixed:** "Hide everything coin-related" now also hides the open tournaments table, and "Reset hidden threads" shows the threads again on forum pages.
- **Removed**, because the page or data they used is gone or war.app now does it itself: Rate Map link, Global win rate, Community events list on Ladders (war.app has a Community Events page), fixed-height tournament list, creator highlighting in tournament chat, clan creator banner and Load Creators (clan pages no longer show the creator), profile box styling, and the new-thread cleanup.

## 3.12.1

- Removed **Remember My Games filter**. war.app replaced the dropdown it worked with by its own Filter button, which already remembers your choice.
- Boot-time sorting now also applies after you pick a filter with war.app's Filter button.

## 3.12.0

- **Mail search**: a **Filter by player** box on your mail page shows only threads started or last answered by that player. If your mail spans several pages, the first search loads the rest, so it covers all of it.

## 3.11.0

- Games where it's your turn are sorted by how much time you have left before you're booted, most urgent first. Other games keep war.app's order. It can be turned off under Features → Dashboard.

## 3.10.0

- **Open Games filter** is back: a **Filter** link in the Open Games header hides Auto Games, coin games, games with a short boot time, and games whose name contains words you choose. It shows how many games are hidden and works on the dashboard and the View All page.
- Open Games you've joined (or been invited to) are highlighted with a **Joined** badge, on the dashboard and the View All page.

## 3.9.0

- Tab title on the dashboard shows how many games are waiting for your turn.
- While the dashboard tab is open in the background, My Games is re-checked every 5 minutes.
- New opt-in setting for a desktop notification when a game becomes your turn.

## 3.8.0

- New **Features** section in the settings menu: turn any individual feature off.
- Refreshing games fetches the dashboard once instead of once per table, and keeps the My Games and open-games counts up to date.
- A failed refresh no longer leaves the games table dimmed.
- The open games list scrolls back to the top when switching between Multi-Day, Real-Time and Both, as originally intended.
- Removed the dead open-games counter code; war.app now shows these counts itself.
- Renamed MDL to MTL (Multi-Template Ladder) throughout, following the ladder's rename, and switched its links and API calls to the canonical `www.warlight-mtl.com` address.

## 3.7.0

- Community level previews in forum posts are read from war.app's own level pages instead of maak.ch.
- MDL ladder stats and tables and the community level record count are now opt-in (new setting, off by default), so by default the script never contacts maak.ch.
- Each startup feature runs in isolation, so one broken feature no longer stops the rest of the script.
- Fixed a crash that stopped the script on level play-log pages.
- Fixed the community events count for more than 20 events, and parsing of the events feed's current format.
- Database calls return promises and log their errors; settings are cached after startup.
- An unreadable player data cookie is discarded instead of breaking player features.
- Icons are inlined into the script instead of hot-linked from imgur; the install icon is served from this repo.
- Removed the stale `.backup` copy of the script and the completed `plan.md`.

## 3.6.0

- Escape third-party data (MDL ladder, community levels, CLOT events, tournament inviter names, bookmarks) before rendering it; external URLs are restricted to `http(s)` and same-site paths.
- Bookmarks no longer accept `javascript:` URLs.
- Removed `validateUser()`, which sent the player name and id to maak.ch.
- Dropped moment.js; every `@require` is pinned with a sha256 hash.

## 3.5.0

- Updates now come from this repo instead of the upstream Greasy Fork script.
- Settings import validates the backup before clearing anything, and keeps tournament inviter data.
- Player data loads asynchronously instead of blocking the page.
- Fixed the post-setup reload delay, the IndexedDB support check, and a leaked `db` global.
- Blacklist counter uses a `MutationObserver` instead of polling every 500 ms.
- Added unit tests (`npm test`).

## 3.4.4

- Baseline fork of Muli's "Tidy up your Dashboard".
