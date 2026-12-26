# StandBy Player TV

A fullscreen now-playing display for a TV used as an extra monitor, with a
clean professional standby style. Music keeps playing on your Spotify Connect
devices (Sonos and friends): this page shows and controls playback, it does
not stream audio itself.

![StandBy Player TV](docs/screenshot.png)

## Features

- Professional glass-style player with animated cover, backdrop colours from the artwork
  and smooth track transitions
- Synced lyrics with karaoke highlighting, from [LRCLIB](https://lrclib.net)
- **Stage**: fullscreen kinetic lyrics. Every line is staged with its own
  text effect, animated background and emoji chosen by reading the phrase:
  themes, negation, homonyms, chorus mood and the emotional arc of the song
- Ambient motion modes, clock view, devices page, keyboard/TV navigation
- Manual sync calibration for speakers that play with a delay
- Windows launcher with three modes, remembered between runs:
  TV fullscreen, normal window, or your usual Chrome profile

## Requirements

- Windows, Google Chrome and Python 3 (for the tiny local server)
- A Spotify Premium account
- Your own Spotify Developer app (free, Development Mode is enough)

## Setup

1. Create an app in the
   [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
2. In the app settings, add this Redirect URI exactly:

   `http://127.0.0.1:8000/player_web_tv.html`

3. In **Settings -> Users Management**, add the email of your Spotify account.
4. Download this repository and double-click `open-player-tv.bat`.
   It opens straight away in your saved mode; its window stays open so you
   can switch mode with one key press: `1` TV fullscreen, `2` normal window,
   `3` your usual Chrome profile, `Q` close the launcher window.
5. On first run, paste your Spotify **Client ID** in the player and sign in.
   The Client ID and tokens stay in your browser only (OAuth PKCE, no client
   secret anywhere).

## Notes and limits

- Playback commands can be refused by some Spotify Connect devices
  (for example Sonos groups answer `403 restricted device`). Showing what is
  playing always works; control from the Spotify app in that case.
- Lyrics come from LRCLIB: if a song is missing there, the player adapts and
  shows the full player without text.
- Each user needs their own Spotify Developer app: this is a personal player
  to install, not a public hosted service.

## Project structure

- `player_web_tv.html` — page structure, links CSS and JS
- `css/` — base layout, design materials, Stage styles
- `js/` — settings/state, Spotify, lyrics/cover, rendering, Stage effects,
  phrase reading, Stage backgrounds, playback/commands, navigation/UI,
  polish/ambient/boot (classic scripts, loaded in order)
- `open-player-tv.bat` / `open-player-tv.ps1` — Windows launcher

## Credits

- [Spotify Web API](https://developer.spotify.com/documentation/web-api)
- [LRCLIB](https://lrclib.net) for synced lyrics
- [Twemoji](https://github.com/jdecked/twemoji) (CC-BY 4.0) as emoji fallback
- Nunito and Roboto Flex from Google Fonts

This project is not affiliated with Spotify. Spotify is a trademark of
Spotify AB. Lyrics belong to their respective authors.

## License

[MIT](LICENSE)
