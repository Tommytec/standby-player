# StandBy Player TV — organized structure

Same player, same features: the single file was split into ordered files.
Loading order is identical to the original (classic global scripts, no
modules), the page is still `player_web_tv.html` and the Spotify Redirect URI
is still `http://127.0.0.1:8000/player_web_tv.html`.

## Opening it

Double-click `open-player-tv.bat`. It opens straight away in your saved mode,
no questions, and its window stays open: press 1 TV fullscreen, 2 normal
window or 3 your usual Chrome profile at any time to switch with one key
press (no Enter), Q closes the launcher window and the player keeps running.
The choice is remembered in `player-mode.txt`.

## Structure

- `player_web_tv.html` — page structure, links CSS and JS
- `css/01-base-layout.css` — base, layout, cover, controls, lyrics
- `css/02-design-materials.css` — materials, glass, sliders, transitions
- `css/03-stage.css` — Stage kinetic lyrics and text effects
- `js/01-settings-state.js` — saved settings and app state
- `js/02-spotify.js` — OAuth PKCE login, Spotify API, playback clock
- `js/03-lyrics-cover.js` — LRCLIB lyrics, cover, backdrop, accent
- `js/04-render-devices-lyrics.js` — rendering, devices page, lyrics
- `js/05-stage.js` — Stage effects, emoji, dictionary
- `js/06-phrase-reading-mind.js` — phrase reading (MIND)
- `js/07-stage-backgrounds.js` — animated Stage backgrounds
- `js/08-playback-commands.js` — snapshots, commands, frame loop
- `js/09-chrome-navigation-ui.js` — fullscreen, navigation, interface
- `js/10-polish-ambient-boot.js` — polish, ambient motion, boot
- `open-player-tv.bat` / `open-player-tv.ps1` — launcher

## On the PC

Put the whole folder (HTML, `css/`, `js/`, launcher) in the player folder,
close the open player and run the `.bat`. When a CSS or JS file changes, bump
the `?v=` number in `player_web_tv.html` so Chrome rereads the new files.
