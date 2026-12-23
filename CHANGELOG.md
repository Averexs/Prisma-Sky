# Changelog

All notable changes to Prisma Sky. Versions follow [semantic versioning](https://semver.org/): new features bump the middle number, fixes bump the last one.

Docker images are published for every version, e.g. `ghcr.io/averexs/prisma-sky:1.3.0`. `:latest` always points to the newest one.

## 2.0.0-beta.14 — 2026-12-23 (test version, `redesign` branch)

### Fixed
- **A light that's on showed a plain circle** instead of a bulb on Smart Home and its widget. It now shows the same bulb icon as when it's off; the yellow tile still shows it's on.

## 2.0.0-beta.13 — 2026-12-23 (test version, `redesign` branch)

### Changed
- **The Meals week is laid out like the calendar's week:** seven day panels with the day and date at the top and a box for each meal, plus a panel on the left naming the meals. Nothing sits straight on the background any more, so every label is readable whatever background you pick.
- **Today stands out on the Meals page** the same way as on the calendar: its panel is tinted with your accent, it says "Today", and its date is in a filled circle.
- **Page titles** (and the calendar's date range) pick dark or white text, whichever reads better against your background.

### Fixed
- Today's column on the calendar's week view lost its panel (you could see the background through it). The tint now sits on top of the panel.

## 2.0.0-beta.12 — 2026-12-23 (test version, `redesign` branch)

### Fixed
- **The More sheet on phones showed the old emoji.** It now shows the same icons as the menu bar.
- **The list pickers** (sending a recipe's or the meal plan's ingredients to a list) showed the old emoji, or the icon's name for icons picked in the new picker. They now show the list's icon.
- The last few "‹" and "›" arrows (photo viewer, recipe back button, linked recipe) are now icons.
- Icons followed the custom text color even with "Your own colors" turned off.

## 2.0.0-beta.11 — 2026-12-23 (test version, `redesign` branch)

### Fixed
- **The menu bar on phones (and tall screens) hid every tab but the selected one** when "Own color for the menu text" was set to a light color. The bar along the bottom sits on a panel, so it now uses the normal text colors. Your menu text color still applies to the side menu.
- **Widgets on phones were cut off** (for example the bottom of the weather forecast). Widgets with a set amount of content (clock, weather, countdowns, stars, family, text, today's meals) are now as tall as their content. Lists and calendars keep their height and scroll.

## 2.0.0-beta.10 — 2026-12-23 (test version, `redesign` branch)

### Fixed
- **Admin → Recipes froze the browser** when a recipe had ® or © in it (for example "Jimmy Dean®"). The admin's emoji-to-icon swap kept rewriting that text without end. Text with nothing to swap is now left alone. The same fix covers every other admin page.

## 2.0.0-beta.9 — 2026-12-23 (test version, `redesign` branch)

### Fixed
- **Admin → Appearance showed fields twice** after changing a drop-down or checkbox (such as Font): the other cards' fields appeared again inside the Look card until you saved. Each card now keeps only its own fields. The same fix covers Settings and Sleep & screensaver.

### Changed
- "Colour" is now spelled "color" everywhere in the app and in this changelog.

## 2.0.0-beta.8 — 2026-12-23 (test version, `redesign` branch)

### Changed
- **Links in widgets are now buttons**, such as "Calendar", "Week", "19 Open", "All", and "Draw" and "Add" on the message board. Each is a soft rounded button in the panel's tint, with text in the normal text color.
- **"+ N more" in a list widget is a button that opens the whole list.** It always stays visible: if the list doesn't fit, the widget shows as many items as fit at a readable size, hides the rest and counts them in "+ N more".
- **Today's Meals** shows a "Plan meals" button when nothing is planned.

## 2.0.0-beta.7 — 2026-12-22 (test version, `redesign` branch)

### Fixed
- **A wide weather widget kept switching between its two layouts** with auto-size on, and was cut off half the time. It now settles on the side-by-side layout and stays there.

## 2.0.0-beta.6 — 2026-12-22 (test version, `redesign` branch)

### Fixed
- **Auto-size never lets a widget spill out of its box.** A widget's own text size (Home layout → Text size) now sets how big it would like to be, and auto-size shrinks it if that wouldn't fit. Before, the text size was applied after fitting, so anything over 100% cut content off.
- **Widgets are measured again once the font has loaded**, so a slow start (such as on a Raspberry Pi) no longer leaves a widget sized for the wrong font.
- **The weather widget matches the other panels.** The colored glow behind it is gone; the panel follows your panel color and glass settings like every other widget.

### Changed
- **A wide weather widget puts the forecast beside today's weather** instead of under it, so the text can be much bigger. The widget tries both layouts and keeps whichever fits bigger.
- Slightly tighter spacing in the weather widget, so it can use bigger text in short boxes.

## 2.0.0-beta.5 — 2026-12-22 (test version, `redesign` branch)

### Changed
- **The weather widget has colorful weather pictures**, drawn for the new design: a golden sun, soft clouds, blue rain, snow, a yellow lightning bolt, fog and a crescent moon at night. Each condition (clear, mostly clear, partly cloudy, cloudy, fog, drizzle, showers, rain, snow, thunderstorm) has its own picture. The rest of the dashboard's icons stay one color.
- **The widget's background glows to match the weather:** warm for sun, blue for rain, violet for storms, cool for snow, deep blue at night.
- **Forecast days show the chance of rain** when it's 20% or more.
- The clock's weather line on the screensaver uses the same pictures.

### Fixed
- Some icon boxes (weather, countdowns, rewards, lists) were squeezed to text size, which could make their pictures overlap the text next to them.

## 2.0.0-beta.4 — 2026-12-22 (test version, `redesign` branch)

### Changed
- **The accent color no longer colors text** on the dashboard. Links in widget headers (such as "Week" and "3 Open"), the "Today" headings, today's date on the meal plan, recipe section names and amounts, and other links now use the normal text color, so they stay readable with any accent. The accent still colors buttons, ticks, rings and the highlight on today's date.

## 2.0.0-beta.3 — 2026-12-22 (test version, `redesign` branch)

### Fixed
- **Auto-size now fits widgets to their box.** Before, a widget would shrink only to 85% and then scroll, so content like two countdowns in a 4×2 widget got cut off. Now each widget finds the biggest text that fits:
  - Widgets with a set amount of content (countdowns, weather, stars, family, meals) can shrink to 60% or grow up to 220%.
  - Lists that can hold any number of rows (agenda, chores, lists, message board, smart home) keep their text readable (at least 75%) and scroll once that's full, and don't grow much bigger when there are only a few rows.
- **Countdowns** take less room: "3 days" sits on one line, and each name is bigger than its date, so the text can stay larger.

## 2.0.0-beta.2 — 2026-12-22 (test version, `redesign` branch)

### Fixed
- **Recipe cards** showed code under the title instead of the recipe's details. They now show the time and servings, or the website the recipe came from (for example cookingclassy.com).

### Changed
- **The Prisma Sky logo is back** at the top of the dashboard's menu and the admin sidebar, in place of the plain ring.

## 2.0.0-beta.1 — 2026-12-22 (test version, `redesign` branch)

A new look for the dashboard and the admin pages. Published only as `ghcr.io/averexs/prisma-sky:redesign`; `:latest` stays on 1.29. You can switch back to `:latest` at any time. Your data stays as it is, with one exception: an icon you pick in the new icon picker is saved as an icon name (such as `ph:bed`), which the older version shows as text until you pick an emoji there again.

### Changed
- **New design** for every dashboard page and every admin page: soft glass panels over a gentle glow, the Geist font, thin numbers on the clock, and more room between things.
- **Icons instead of emoji.** Every icon is now a Phosphor icon (phosphoricons.com), all in one color that follows the theme. Emoji you picked before (chores, lists, rewards, countdowns, tabs) show as the closest icon. They are not changed in your data, so the older version still shows them as emoji.
- **Icon picker** (dashboard and admin) replaces the emoji picker. It has groups such as Home & chores and Food, and a search box with all 1,500 Phosphor icons.
- **Family members show their initials** in their color when they have no photo, everywhere. The member emoji field is gone.
- **Chores** have progress rings for each person, on the Chores page and the Today's Chores widget.
- **Coming Up** shows the start time, a color bar, then the title with who it's for and where.
- **Calendar** events are tinted with their color.
- **Admin** follows the dashboard's light or dark mode. Auto follows the device you're using.

### Added
- **Appearance → Look:** Light, Dark or Auto (dark at night); six color presets (Sky, Mint, Amber, Violet, Rose, Graphite); how see-through the panels are; the font.
- **Appearance → Your own colors:** pick the exact accent, background, panel and text colors. Turn it off to go back to the preset.
- **Background photo** is now shown softly blurred behind the panels.
- **Old iPads (iOS 10 and earlier)** get a simpler version of the look, with solid panels and no blur or glow, so scrolling stays smooth.

### Fixed
- The update check now treats a test version (2.0.0-beta.1) as older than its release (2.0.0), so you're told when the final version is out.

## 1.29.0 — 2026-12-21

### Added
- **Menu side.** Appearance → **Menu side** puts the dashboard's menu on the left or the right. To change one screen only, add `?menu=left` or `?menu=right` to its address. On a tall (portrait) screen or a phone, the menu stays along the bottom.

## 1.28.0 — 2026-12-20

### Changed
- **Settings and Sleep & screensaver are easier to find your way around.** Options are grouped into cards by topic, each with a short description, instead of one long grid.
  - **Settings:** Date & time, Calendar, Weather location, Meals, On-screen keyboard, Privacy & security, and links to the other settings pages.
  - **Sleep & screensaver:** Photo screensaver, Evening dimming and Nightly sleep, each with its own on/off switch. A card's options dim while it's off.
  - **Find a setting** box on both pages.
  - One **Save changes** bar that stays at the bottom of the screen and says when you have unsaved changes. Leaving with unsaved changes asks first.
  - The weather location now saves with everything else.

### Added
- **How photos fit the screen** for the screensaver (and the Photo frame widget):
  - **Automatic** fills the screen but shows tall photos whole on a wide screen.
  - **Fill the screen** always crops.
  - **Whole photo** never crops, with a soft blurred copy of the photo around it.
- **Heads stay in view when photos are cropped.** Prisma Sky works out where the interesting part of each photo is (usually faces) and crops around it, with extra room above. Photos you already have are done in the background after the update.
- **🎯 Crop** on each photo in Admin → Photos: tap the part that should stay in view, with previews for a wide screen, an iPad and a tall frame.
- **Menu text color** (Appearance → Own color for the menu text). It changes only the menu's labels and its clock.

## 1.27.0 — 2026-12-20

### Changed
- **Times follow Settings → Clock everywhere.** A browser's own time box shows 12- or 24-hour time the way the device's language says, so New event could show 24-hour time even with the 12-hour clock chosen. Prisma Sky now uses its own time picker: tap a time, pick the hour (with AM/PM on the 12-hour clock) and the minutes, then tap **Done**.
  - Dashboard: the start and end times in New event and Edit event. Changing the start keeps the event's length, and moves the end to the next day when it passes midnight.
  - Admin: event start and end times, Sleep, and Evening dimming. Times in admin lists follow the setting too.

## 1.26.0 — 2026-12-20

### Changed
- **Dates always show as mm/dd/yyyy.** A browser's own date box shows dates the way the device's language says (a Raspberry Pi set to English (UK) shows 20/12/2026). Prisma Sky now uses its own date picker everywhere instead: tap a date to pick from a calendar, tap the month to jump to another year, or tap **Today**.
  - Dashboard: the start and end dates in New event and Edit event. Moving the start past the end moves the end along with it.
  - Admin: every date field (events, repeat until, chores, meals, countdowns), and the date part of event start and end times.
  - Admin lists show dates as mm/dd/yyyy too.

## 1.25.0 — 2026-12-20

### Added
- **Admin sign-out after 1 hour without use.** The admin pages sign out by themselves after an hour with no tap or keypress, so guests can't wander into them. Your sign-in stays alive while you're using the page. You can change the time under **Settings → Admin sign-out**, from 15 minutes up to 30 days.
  - It also ends on the server: an old sign-in stops working even if the page isn't open.
  - Sign-ins from earlier versions (which lasted 30 days) end with this update, so you'll be asked to sign in once.
  - An open Pi terminal closes when the admin page signs out.

## 1.24.1 — 2026-12-18

### Fixed
- **Pi terminal didn't show up in the menu.** Chromium on a Raspberry Pi reports itself as an ordinary x86_64 PC, so the admin page never looked for the terminal. It now looks on any Linux browser (the entry still appears only where the Pi's terminal helper answers). It also tries again if the helper is still starting.
- The kiosk installer now allows your Prisma Sky address, and only that address, to reach the Pi's own terminal helper in Chromium's settings. Newer Chromium versions otherwise ask first, and a kiosk screen may never show the question. Restart the Pi after running the installer.

## 1.24.0 — 2026-12-18

### Added
- **Pi terminal.** On the Raspberry Pi's own screen, **Admin → 🖥️ Pi terminal** opens a shell on the Pi, for when SSH over Wi-Fi drops. The menu entry appears only on the Pi.
  - Works with the on-screen keyboard. A key bar adds Esc, Tab, Ctrl, the arrows and Ctrl-C. A plugged-in keyboard works too.
  - Text size buttons, and **New session** to start over.
  - Set up by the kiosk installer: run it again on the Pi to get the terminal. It listens only on the Pi itself, answers only the Prisma Sky admin page, and needs no extra packages. `--no-terminal` leaves it out.
  - Uses xterm.js (MIT), bundled with Prisma Sky.

## 1.23.1 — 2026-12-18

### Fixed
- **RecipeSage sync now works with recipesage.com.** 1.23.0 asked for an access token from **Settings → Connected Apps**, a page that is in RecipeSage's code but not released on recipesage.com yet. You now sign in with your RecipeSage **email and password** instead.
  - Prisma Sky keeps only the sign-in RecipeSage gives back, never the password, and the sign-in never goes to the tablets.
  - If RecipeSage ends the sign-in, the panel says so and asks you to sign in again.
  - **Disconnect** also signs Prisma Sky out on RecipeSage's side.
  - Access tokens still work, under **Use an access token instead**, for RecipeSage servers that have them.
- Email boxes in the admin page now look like the other boxes.

## 1.23.0 — 2026-12-18

### Added
- **Sync with RecipeSage.** Admin → Recipes → **Sync with RecipeSage** copies your RecipeSage recipes into Prisma Sky and keeps them up to date. No export files needed.
  - Photos, sections, notes, times, servings and labels (as tags) come across.
  - Syncs every 6 hours (can be turned off), or right away with **🔄 Sync now**. Only new or changed recipes are downloaded.
  - Changes go one way, RecipeSage → Prisma Sky. Recipes you already imported from a RecipeSage export are linked by name instead of being added twice.
  - Recipes you delete in Prisma Sky stay deleted. Recipes deleted in RecipeSage are kept unless you choose to remove them too.
  - Works with self-hosted RecipeSage servers.
  - The token stays on the server and is never sent to the tablets.

## 1.22.3 — 2026-12-18

### Fixed
- **Admin → Recipes on iPhone and iPad** no longer shows the "drag to your bookmarks bar" button. It's meant for computers, and tapping it in Safari gave "Cannot Run Script".
- The iPhone/iPad bookmark steps now say to run it from the Bookmarks list while the recipe page is open.
- The Share-menu shortcut steps now start with the setting it needs: **Settings → Apps → Shortcuts → Advanced → Allow Running Scripts**.

## 1.22.2 — 2026-12-18

### Fixed
- **Recipe import from blocked sites gives up less easily.** The Internet Archive sometimes answers "too many requests" (HTTP 429) and expects you to wait and ask again. Prisma Sky used to give up straight away. It now waits as long as the Archive asks, up to 3 tries, for both the page and its photo. If the Archive is still busy, the message says so and suggests trying again in a minute.
- The dashboard waits up to 2 minutes for a recipe import, instead of 25 seconds, so a slow import through the Archive isn't cut off.

## 1.22.1 — 2026-12-17

### Changed
- **Smoother scrolling on the Recipes page,** especially on a Raspberry Pi.
  - The recipe grid now uses small copies of the recipe photos (560 px), made once by the server, instead of the full-size photos (up to 1400 px).
  - Photos load as their cards come near the screen rather than all at once.
  - Cards far off screen aren't drawn until you scroll toward them.
  - In a test with 120 recipes on a slowed-down screen, stutters while scrolling went from 27 to none, and opening the page loaded 12 small photos instead of 120 full-size ones.
  - Opening a recipe still shows its full-size photo.

## 1.22.0 — 2026-12-17

### Added
- **Evening dimming.** Under **Admin → Sleep & screensaver**, turn on **Dim the screen in the evening**.
  - Choose the hours (8 pm to 7 am by default) and how bright the screen stays, from 10% to 90%.
  - The dashboard fades gently darker for those hours and back up afterwards. Taps work as normal.
  - **Brighten while someone is using it** brings full brightness back after a tap, then dims again once the screen has been left alone for the "stay awake" time.
  - It follows the household clock, like sleep, and works on the iPad and the Raspberry Pi. Web pages can't change the real backlight, so the dashboard darkens what it shows.

## 1.21.2 — 2026-12-16

### Changed
- In **Admin → Home layout**, a widget's **Text size** is now the first setting, so you can change it without scrolling. The Text / note widget's **Font size** comes right after it. The column, row, width, height and the widget's own settings follow.

## 1.21.1 — 2026-12-16

### Fixed
- **Number settings in the admin console are easy to change by touch.** Every number setting has large **−** and **+** buttons on either side of the box, in place of the browser's tiny arrows. That covers widget text size, size and position, the Home layout's columns, rows and gap, and the Windows port. The buttons stop at each setting's limits.
- **Typing a decimal on the on-screen keypad works.** Typing something like `0.8` used to come out as `8`, because a number box reads as empty while it holds `0.`. Those settings are now plain boxes that only take numbers. The keypad also remembers what was typed in any remaining built-in number box, so decimals survive there too.
- The Text / note widget's own size setting is now called **Font size**, so it isn't confused with **Text size (%)**.

## 1.21.0 — 2026-12-15

### Added
- **Recipes from sites that turn Prisma Sky away.** When a recipe site blocks Prisma Sky, the import now tries the page's saved copy in the Internet Archive (web.archive.org). Many big recipe sites block apps with Cloudflare's bot check, and most popular recipe pages have a saved copy.
  - If that copy has the recipe, you get it, photo included, with a note saying when the copy was saved, so you can check it still matches before saving.
  - If there's no copy, you see the same message as before, and pasting the recipe's text still works.
  - Prisma Sky doesn't try to get past the sites' bot checks themselves.

## 1.20.1 — 2026-12-14

### Fixed
- **Live view showed nothing on old iPads and the Raspberry Pi 3 after 1.20.0.**
  - go2rtc only sends a picture stream (MJPEG) for streams that are MJPEG, and most cameras send H.264, so go2rtc sent nothing and Prisma Sky kept waiting.
  - Now Prisma Sky only uses go2rtc's picture stream for a camera that has one: a go2rtc stream named `<camera>_mjpeg`, found by itself, or one you pick.
  - If no picture arrives within 8 seconds, it switches to Home Assistant's stream.

### Added
- **Admin → Smart Home → Smooth live video** has a **Picture stream** choice for each camera, next to the video stream. It shows which cameras play smoothly on every screen.
- For cameras without a picture stream, the panel shows the lines to add to Frigate's config, with a Copy button. They make go2rtc convert the video to MJPEG, using the camera's sub-stream when there is one and the computer's graphics chip.

## 1.20.0 — 2026-12-14

### Changed
- **Smooth camera live view on old iPads and the Raspberry Pi 3.**
  - With go2rtc set up (**Admin → Smart Home → Smooth live video**), these screens now get go2rtc's full-speed picture stream: up to 15 frames a second, shrunk by the server to the size of the screen.
  - Before, old iPads fell back to Home Assistant, which only sends about 2 pictures a second for Frigate cameras. The Pi 3 had to decode full video in software.
  - Screens that play video well still get go2rtc's video player.
- Prisma Sky picks the method for each screen automatically. Add `?live=video` or `?live=pictures` to a screen's dashboard address to choose, or `?live=auto` to go back to automatic.
- If go2rtc doesn't have a camera's stream, the picture stream falls back to Home Assistant as before.

## 1.19.1 — 2026-12-14

### Fixed
- The server log could show `MaxListenersExceededWarning: Possible EventEmitter memory leak detected. 11 close listeners added to [ServerResponse]`. It came from the camera live view. When a screen fell behind the stream (an old iPad on Wi-Fi, say), each pause for it to catch up left a small listener behind until the live view closed. They're now removed each time.

## 1.19.0 — 2026-12-13

### Added
- **Text size for each widget.** Every widget with text has a **Text size (%)** setting. Find it in **Admin → Home layout**: select the widget and look under Widget settings. 100 is normal. Raise it to make that widget's text bigger, or lower it to make it smaller, without changing any other widget.
  - It works with auto-size on: the widget still fits itself to its box, then your text size applies on top.
  - With auto-size off, it sets the size directly.
- The clock uses the same Text size setting in place of its old "Size multiplier". Sizes you set before carry over.

## 1.18.1 — 2026-12-13

### Fixed
- **The screensaver starts on any page,** not only Home.
  - It now has its own check every 15 seconds, separate from the once-a-minute page refresh.
  - The page refresh's steps are also kept apart, so a problem refreshing one page can't stop the screensaver, the night-time sleep, the clocks or dark mode.
  - The Photos page no longer skips the screensaver.

## 1.18.0 — 2026-12-13

### Added
- The clock widget has an **Alignment** setting: Left (as before), Center or Right. Find it in **Admin → Home layout**: select the clock and change it under Widget settings. The time, date and greeting line up together.

## 1.17.0 — 2026-12-12

### Added
- **Windows installer.** Download `PrismaSkySetup.msi` from the release to run the Prisma Sky server on a Windows 10 or 11 PC, without Docker.
  - It comes with everything it needs and runs Prisma Sky as a Windows service that starts with the PC.
  - It adds Start menu shortcuts.
  - Data lives in `C:\ProgramData\Prisma Sky` and is never removed by updates or uninstalls.
- **🪟 Windows settings in the admin console** (Windows installs only). Change these straight away, with no reinstall or restart:
  - the admin password;
  - keeping the PC awake while plugged in;
  - the port.
- The firewall rule (home network only) and the Start menu links follow the port. If port 8080 is taken, Prisma Sky uses the next free one.
- On a Windows install, the admin console also shows the address to open on tablets, and an **Update** button when a newer version is out.
- Windows installs use the PC's own time zone, and Microsoft Edge for recipe sites that need a browser.
- The Docker image is unchanged.

## 1.16.4 — 2026-12-11

### Changed
- A family member's **Birthday** box in the admin console takes the date as mm/dd/yyyy, whatever your browser's language. Before, it used the browser's built-in date picker, which formats dates its own way. The slashes are added as you type, so 07041985 becomes 07/04/1985. A date that doesn't exist, like 02/30/1990, is flagged and not saved.

## 1.16.3 — 2026-12-11

### Changed
- The family members list in the admin console shows birthdays as mm/dd/yyyy (for example 03/12/1988) instead of 1988-03-12.

## 1.16.2 — 2026-12-11

### Fixed
- **Sleep now follows the server's time zone.** Each screen used to decide when to sleep by its own clock. A screen set to a different time zone, such as a Raspberry Pi left on UTC, missed its sleep time. Screens now follow the server's clock (the `TZ` in docker-compose). The same goes for the automatic dark mode. If the server has no `TZ`, screens keep using their own clock as before.
- **Admin → Sleep & screensaver shows the clock that decides sleep.** It shows the server's time and time zone, and whether the dashboard is asleep or when it will sleep. It warns if the server has no time zone, or if the server's time doesn't match your computer's.
- The Raspberry Pi kiosk installer sets the Pi's time zone to match the server's.
- The dashboard started a new camera-refresh timer every 8 seconds without stopping the old ones. After a day it was running thousands of them, which slowed down weaker screens like a Raspberry Pi 3. It now runs one timer.

## 1.16.1 — 2026-12-11

### Fixed
- The edges of the drawing pad were hard to see, because its white canvas blended into the white panel and the tools above it. The tools now sit in their own gray strip, and the canvas has a clear border and a soft shadow.

## 1.16.0 — 2026-12-11

### Added
- **Drawn notes.** Tap **✏️ Draw** on the Message board widget to doodle a note with your finger.
  - The drawing pad has nine colors, three pen sizes, an eraser, Undo and Clear.
  - Pick who it's from and tap **Post**, and the drawing appears on the board. Tap it to see it full size.
  - It works with touch on iPads and Raspberry Pi touchscreens, and with a mouse.
  - Drawings are saved as small images with your photos. They're removed when the note is deleted.
  - The admin console's message list shows a preview of each drawing.

## 1.15.4 — 2026-12-11

### Fixed
- The on-screen keyboard's **Hide** tab stayed visible at the bottom of the screen after the keyboard closed, until the page was reloaded. The keyboard now slides fully off screen, tab included.

## 1.15.3 — 2026-12-11

### Fixed
- The on-screen keyboard typed every letter twice on some Raspberry Pi touch monitors. These monitors also act as a mouse, so each tap arrived as a touch and as a mouse click. The keyboard now ignores the mouse click that comes right after a touch. A real mouse still works.

## 1.15.2 — 2026-12-11

### Fixed
- The dimmer panel (and other pop-up panels) briefly faded when you touched something in them that isn't a button. For example, starting to drag a light's dimmer made the whole panel see-through for a moment. Touching the dark backdrop or anything on top of it no longer fades the panel, and buttons still dim while pressed.

## 1.15.1 — 2026-12-11

### Fixed
- The mouse pointer could stay visible on Raspberry Pi touch monitors, because those often report themselves as a mouse too. The dashboard now hides the pointer on any screen with touch, and it comes back if a real mouse is moved. Add `?cursor=hide` or `?cursor=show` to the dashboard address to force either one on a screen, or `?cursor=auto` to go back to automatic.
- The Raspberry Pi kiosk installer (`extras/raspberry-pi-kiosk/install.sh`) now also hides the pointer for the whole screen, including while the page loads. It does this with `unclutter`, which it installs if needed. Use `--show-cursor` to keep the pointer.

## 1.15.0 — 2026-12-11

### Added
- **Smooth live video for Frigate cameras.** Through Home Assistant, Frigate cameras only send a couple of snapshots a second, so live view was choppy. A new optional setting under **Admin → Smart Home → Smooth live video** takes the address of go2rtc, which is built into Frigate (for example `http://192.168.1.4:1984`).
  - With it set, screens that can play video get full, smooth video straight from Frigate. That covers desktop browsers, the Raspberry Pi and newer iPads.
  - **Check** lists the streams go2rtc offers. You can pick a stream for each camera, such as a smaller sub-stream for a Raspberry Pi 3.
  - Old iPads keep using Home Assistant's stream.

### Fixed
- Live view no longer falls behind on slow screens. Some screens can't keep up with the stream, such as a Raspberry Pi 3, where the picture could end up 10 seconds behind. The server now skips frames for them, so they always show the newest picture. Frames are also shrunk to the size of the screen before they're sent.

## 1.14.0 — 2026-12-11

### Added
- **Smart Home follows your Home Assistant layout.** For dashboards that use Home Assistant's sections view (the default), the Smart Home tab now copies the layout:
  - Sections sit side by side, as many as fit the screen, up to the view's maximum number of columns. Sections set to span several columns keep that width.
  - Each card keeps the width and height set on its **Layout** tab in Home Assistant. For example, a camera set to half width and 2 rows tall is the same size and shape in Prisma Sky.
  - Stacks and grid cards share their space the way they do in Home Assistant, and narrow cards show their icon above the name.
  - On a phone, sections stack in one column.
- Camera cards from the Advanced Camera Card (formerly the Frigate card) now appear as cameras.

### Changed
- Dashboards that don't use sections keep the previous layout.

## 1.13.1 — 2026-12-11

### Changed
- The menu on the left side of the dashboard is about 20% narrower, with slightly smaller icons and labels, which gives the pages more room. The bottom menu in portrait and on phones is unchanged.

## 1.13.0 — 2026-12-11

### Added
- **Live camera view.** Tapping a Home Assistant camera on the Smart Home tab or widget now opens live video (marked ● LIVE) instead of a snapshot. It works with any camera in Home Assistant, including Frigate cameras, and plays on old iPads and Raspberry Pi screens. The stream stops when the view is closed or the screensaver starts. If a camera can't stream, the view falls back to a snapshot every 2 seconds. Camera tiles still show snapshots that refresh every few seconds, to keep the load light.

## 1.12.0 — 2026-12-10

### Added
- **Raspberry Pi touchscreens.** Prisma Sky now works as well on a touch monitor with a Raspberry Pi (FullPageOS) as on an iPad.
  - **On-screen keyboard:** tapping a text box on a touchscreen without a keyboard brings up a built-in keyboard with letters, numbers and symbols. It works on the dashboard and in the admin console, including the password box. Return adds the item, saves or signs in, and the page moves up so the text box stays visible. It turns on automatically for touchscreens that aren't iPads or phones and steps aside when a real keyboard is used. Set it to Automatic, Always or Never under Admin → Settings, or per screen with `?keyboard=on` / `?keyboard=off` in the address.
  - **Turn the screen off at night:** a new sleep option, **Turn the screen off**, works with a small display helper for the Pi. At bedtime it powers the monitor off; a touch wakes it for a few minutes (adjustable); in the morning it turns back on; and during the day the screen never blanks on its own.
  - **One-command kiosk setup:** `extras/raspberry-pi-kiosk/install.sh` points FullPageOS at your dashboard and installs the display helper.
- New guide: [Raspberry Pi touchscreen](https://prisma-sky.com/guides/raspberry-pi/).

### Changed
- Large screens scale properly: 1440p and 4K monitors now grow the layout like a 1080p one (previously the scaling stopped at 1.8×).
- On touch-only screens, long presses no longer open the browser's menu, pictures can't be dragged around, and the mouse pointer is hidden.

## 1.11.1 — 2026-12-10

### Fixed
- The dimmer's percentage was hard to read or invisible when the light was near 100%, especially with the dark theme (light text on a yellow fill). The label now switches to dark or white text, based on how bright the light's color is, whenever the fill reaches it. The bar also has a clearer outline on dark backgrounds.

## 1.11.0 — 2026-12-10

### Added
- **Light dimmer, Home Assistant style.** On Smart Home tiles, in the tab and the Home screen widget, tapping the **icon** of a light opens a tall dimmer you drag up and down. You can also tap anywhere on it to jump to that brightness, and dragging to the bottom turns the light off. Color bulbs also get color swatches. Fans get the same control for speed. Tapping the rest of the tile still turns the device on or off.

### Changed
- The ⋯ button on light and fan tiles was replaced by tapping the icon.

## 1.10.0 — 2026-12-09

### Added
- **Widgets auto-size to their grid box.** Make a widget bigger in the Home layout editor and its text, icons and spacing grow with it; make it smaller and they shrink. Compact widgets such as Weather, Month calendar, Text and Family grow to fill their box. List widgets (Agenda, Chores, Lists, Meals, Countdowns, Smart Home) grow in proportion to their size, shrink a little before they start scrolling, and never cut off their title. The clock already sized itself and is unchanged.
- Each widget has an **Auto-size to fit the widget** option (on by default) and a **Size** setting for a fixed size when auto-size is off.

## 1.9.0 — 2026-12-09

### Added
- **Photos for family members.** In Admin → Family, edit a person and choose **Choose photo**. The photo replaces their emoji everywhere on the dashboard: chore chart, calendar, rewards, stars and pickers. It's cropped to a circle around the face automatically and resized small so old iPads stay fast. **Remove photo** goes back to the emoji.

## 1.8.0 — 2026-12-09

### Added
- **Smart Home (Home Assistant).** A new 💡 Smart Home tab and Home screen widget for your Home Assistant devices: lights (brightness and color), switches, fans, thermostats, locks, garage doors, blinds, scenes, scripts, media players, vacuums, sensors, door and motion sensors, people, and camera snapshots.
  - Set it up in **Admin → Smart Home** with your Home Assistant address and a long-lived access token. The Smart Home tab turns on automatically once connected.
  - **Use a Lovelace dashboard as the layout:** make a dashboard for Prisma Sky in Home Assistant and pick it. Views become tabs, headings become groups, cards become tiles, and edits in Home Assistant appear on the tablet within seconds. Or pick devices and groups in the admin console instead.
  - Live updates: changes made anywhere show on the tablet within a second or two. When Home Assistant restarts, the layout stays up with a notice and reconnects by itself.
  - The token stays on the server; the tablet can only control the devices on its layout.
  - Optional parent PIN for unlocking doors, opening garage doors and gates, and disarming the alarm.
  - Tiles are drawn by Prisma Sky, so they're fast on old iPads and adapt to the iPhone layout.

## 1.7.1 — 2026-12-09

### Fixed
- **Sharper photos for imported recipes.** RecipeSage free accounts only keep a small 200×200 copy of each photo, so imported photos looked blurry. When a photo in the file is small (or missing) and the recipe links to its original website, Prisma Sky now downloads the full-size photo from that page instead. This happens automatically in the background during an import.
- New **✨ Get sharper photos** button under Admin → Recipes → Import from another app fixes recipes you've already imported. Recipes without a website link keep their original photo.

## 1.7.0 — 2026-12-09

### Added
- **Import recipes from other apps.** Bring in a JSON-LD export file from RecipeSage (Settings → Export Recipe Data → JSON-LD), Tandoor, or any app that writes schema.org recipes. A file can hold one recipe or thousands.
  - On the iPad or iPhone: **＋ Add → 📁 Import recipes from another app**. In the admin console: **Recipes → Import from another app** (choose a file or drag it in).
  - A preview shows how many recipes were found and which ones you already have (those are skipped unless you choose otherwise) before anything is saved.
  - Ingredients, steps, section headings, servings, times, tags/labels, notes, source and link all come across. Photos download in the background; any that can't be downloaded are skipped.
- **Export recipes as JSON-LD.** Admin → Recipes downloads every recipe in the same format, and each recipe has an ⬇️ Export button. RecipeSage, Tandoor and Prisma Sky can all import the file.

## 1.6.0 — 2026-12-09

### Changed
- **Photos tab is now a grid** of all your photos. Tap one to open it full screen.
- **Full view:** ‹ and › buttons for the previous and next photo (it wraps around at the ends), "3 of 24" counter, captions, and an ✕ button that returns to the grid where you left off. Swipe left/right on iPad and iPhone, or use the arrow keys and Esc on a computer. Tap the photo to hide or show the buttons. The ▶ Slideshow button is still at the top of the grid.

### Added
- Small thumbnails are made for the grid (when photos are uploaded, and automatically for photos you already have), and they load as you scroll, so large collections stay smooth on old iPads.

## 1.5.1 — 2026-12-09

### Added
- Admin login screen: a **"← Back to dashboard"** button.
- When the admin console was opened from the dashboard (⚙️ Settings) or as a home-screen app, the login screen returns to the dashboard after **30 seconds** without typing, with a visible countdown. Typing or tapping restarts it; signing in stops it. Opening the admin directly in a computer's browser is unaffected.

## 1.5.0 — 2026-12-09

### Added
- **⚙️ Settings button** in the dashboard's menu that opens the admin console: at the bottom of the iPad side menu, and in the iPhone's bottom bar (or under "More" when the bar is full).
- When the admin console is opened from the dashboard, or from a home-screen app, its dashboard links read "← Back to dashboard" and return in the same window.
- Admin → Navigation tabs → "Show ⚙️ Settings button" to hide the button (the admin console stays password-protected either way).

## 1.4.3 — 2026-12-09

### Fixed
- iPhone home-screen app: the tab bar icons were cut off at the bottom (caused by the 1.4.2 change, now removed).
- iPhone home-screen app: the empty band at the bottom of the screen. After the on-screen keyboard has been used, iOS can leave a home-screen web app's screen area shorter than the real screen until the app is force-quit. Prisma Sky now notices this when the keyboard closes or when you return to the app, and makes iOS measure the screen again.
- Text typed into a list's "Add" box is no longer erased if the screen refreshes before you tap Add.

## 1.4.2 — 2026-12-09

### Fixed
- iPhone: when opened from the home screen, the dashboard left an empty band at the bottom of the screen. iOS sometimes reports a home-screen app's screen as shorter than it is (by about the status bar's height). The app, its tab bar and pop-up sheets now fill the real screen.

## 1.4.1 — 2026-12-09

### Changed
- Recipe import now identifies itself honestly as Prisma Sky instead of claiming to be Safari. Some sites' protection blocks requests whose browser claim doesn't add up.

### Added
- When a recipe link can't be imported, the app and admin console show **why**: what each step got back (for example "HTTP 403 from Cloudflare") and which protection service turned the request away, if it can tell. The server log records it too.

## 1.4.0 — 2026-12-09

### Added
- **Easier recipe import, modeled on RecipeSage.** If a quick download doesn't work, Prisma Sky now opens the recipe page in a real browser (Chromium, built into the Docker image) and reads it there. This handles recipes that only appear after the page's scripts run, and sites that refuse plain downloads.
- **Reads recipes without a recipe card.** For pages with no structured recipe data, Prisma Sky finds the "Ingredients" and "Instructions/Directions/Method" sections on the page itself.
- **Paste recipe text.** Copy a recipe's text from anywhere (a website, an email, a message) and paste it. Prisma Sky picks out the title, ingredients, steps, servings, times and notes, including "For the sauce:"-style sub-sections.
- **One simple Add box** on the iPad, iPhone and admin console: paste a link, a shared message containing a link, or the recipe text. Prisma Sky works out which it is.

### Changed
- Sites that refuse apps now get a plain explanation and a suggestion to paste the text. The "Save to Prisma Sky" bookmark moved to an Advanced option.
- The Docker image is larger (it now includes Chromium). Set `BROWSER_IMPORT=0` to turn browser import off.

## 1.3.0 — 2026-12-09

### Added
- **Save recipes from your browser.** A "Save to Prisma Sky" bookmark sends the recipe page you're looking at in Safari or Chrome to Prisma Sky for review. This works with sites that refuse direct imports, because the page is read by your own browser. Set it up under Admin → Recipes → Save from your browser (draggable button for computers, copy-and-paste code for iPhone/iPad, optional iPhone Share-menu Shortcut).
- When a site refuses a direct import, the app explains why and shows how to save it from the browser instead.
- Version number shown in the admin console menu and on the setup page, and returned by `/api/health`.
- Every update now gets a version number on GitHub automatically: a `vX.Y.Z` tag, a GitHub Release with these notes, and a matching Docker image tag (e.g. `:1.3.0`).
- README screenshots and this changelog.

## 1.2.0 — 2026-12-09

### Added
- iPhone layout for the dashboard: bottom tab bar with a More menu, stacked home screen, phone views for calendar, chores, meals, lists and recipes.
- iPhone-friendly admin console: slide-out menu, card-style tables, full-screen dialogs.
- Recipes: import from recipe websites, type in recipes, photos, tags, favorites, servings scaling.
- Meal planning with recipes, "add ingredients to list", and a weekly "Shop" button.

## 1.1.1 — 2026-12-09

### Changed
- New "Sunrise Stripes" logo and home-screen icon.

## 1.1.0 — 2026-12-09

### Added
- Emoji picker with all 1,914 emoji for every icon field; hides emoji your iPad can't display.

## 1.0.2 — 2026-12-09

### Fixed
- The Add button on lists didn't work on iPad.

## 1.0.1 — 2026-12-09

### Fixed
- Taps on the iPad often needed several presses to register.

## 1.0.0 — 2026-12-09

- First release: calendar (ICS subscriptions + local events), chores and rewards, meal plan, lists, photo frame and screensaver, weather, countdowns, message board, customizable home layout, admin console, Docker image.
