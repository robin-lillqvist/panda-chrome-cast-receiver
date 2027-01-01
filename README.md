# Cast player

A player for Google Cast: the page a Chromecast opens when an app casts to it. Made for films, series and live TV.

- **Works as it is.** Any app that casts a video gets a clean, plain player. Nothing to set up.
- **Yours if you want.** Your app can send a name, logo, colours, texts and subtitle style, or a whole stylesheet.
- **Made for the TV.** Readable from the sofa, and light enough for the oldest Chromecasts.
- **Small.** Plain HTML, CSS and JavaScript: no build step, and nothing but Google's own Cast SDK.

| Plain | With a look of your own |
| --- | --- |
| ![The plain welcome screen](docs/plain-welcome.png) | ![A welcome screen with a logo, name and colours](docs/own-welcome.png) |
| ![A film in the plain player](docs/plain-playing.png) | ![A film with a logo, coloured progress bar and boxed subtitles](docs/own-playing.png) |

## Contents

[Get started](#get-started) · [Your own look](#your-own-look) · [Every setting](#every-setting) · [Your own stylesheet](#your-own-stylesheet) ·
[Try it in a browser](#try-it-in-a-browser) · [More for films](#more-for-films) · [Licence](#licence)

## Get started

1. Fork this repository, or copy its files, and put them on any web server with **https**, such as GitHub Pages.
2. Register a *Custom Receiver* with that address in the [Google Cast SDK Developer Console](https://cast.google.com/publish/). You get an
   application ID.
3. Use that ID in your app instead of Google's default one.

Until you publish it in the console, only Chromecasts you have registered there can open it.

That is all. An ordinary load request plays, and you get:

- a welcome screen, and a loading screen with the film's title and poster (from the request's metadata)
- title, progress bar, times and a clock, which fade away while the film plays
- pause, jump and buffering signs
- a LIVE badge instead of the progress bar for live streams (`streamType` `LIVE`)

Please host your own copy: this one changes whenever Panda Player needs it to.

## Your own look

Send it from your app as JSON, on the channel `urn:x-cast:castplayer`, as soon as it has connected:

```json
{
  "look": {
    "name": "My Player",
    "accent": "Player",
    "welcome": "Choose something on your device",
    "logo": "https://example.com/logo.png",
    "colours": { "background": "#140A10", "glow": "#8A2B3F", "fill": ["#FFC247", "#FF5A4F"] },
    "subtitles": { "size": 1.1, "colour": "#FFE9A8", "background": "#000000AA" }
  }
}
```

On the web:

```js
const session = cast.framework.CastContext.getInstance().getCurrentSession();
session.sendMessage("urn:x-cast:castplayer", { look: { name: "My Player" } });
```

On iPhone and iPad (Swift), once the channel has connected (`castChannelDidConnect`):

```swift
let channel = GCKGenericChannel(namespace: "urn:x-cast:castplayer")
channel.delegate = self
session.add(channel)
// in castChannelDidConnect:
channel.sendTextMessage(#"{"look":{"name":"My Player"}}"#, error: nil)
```

On Android (Kotlin):

```kotlin
session.sendMessage("urn:x-cast:castplayer", """{"look":{"name":"My Player"}}""")
```

Good to know:

- **Send only what you want to change.** What you leave out, or what isn't valid, gets the plain player's value.
- **A new look replaces the whole one before it.** Send one whenever you like, also during a film.
- **It can go with a film too**, as `look` in the media's `customData`.
- **Nobody sees two looks.** The screen stays black until yours arrives, for 2.5 seconds at most.
- **No app to send it from?** Change [`look.js`](look.js) in your copy. It holds the plain player's values.

## Every setting

| Setting | What it is | Plain |
| --- | --- | --- |
| `name` | The name on the welcome screen | none |
| `accent` | The end of the name, drawn in the fill colours | none |
| `welcome` | The line under the name | `Ready to play` |
| `live` | The text on a live channel's badge | `LIVE` |
| `logo` | The https address of a picture: see-through background, at least 400 px high | none |
| `colours.background` | Behind the welcome and loading screens | `#101014` |
| `colours.glow` | The light at the top of them | `#3A3F55` |
| `colours.fill` | The progress bar and the accent: a list, several colours make a gradient | `["#FFFFFF"]` |
| `colours.text` | Titles, times and texts | `#FFFFFF` |
| `colours.badge`, `colours.badgeText` | The live badge | `#C62828`, `#FFFFFF` |
| `subtitles.size` | 0.5 to 2 times the usual size | `1` |
| `subtitles.colour` | The text | `#FFFFFF` |
| `subtitles.background` | A box behind the text | none |
| `clock` | `24h`, `12h` or `off` | `24h` |
| `controlsFor` | How many seconds the title and progress bar stay, 1 to 60 | `5` |
| `stylesheet` | The https address of a stylesheet of your own | none |

Colours are `#RRGGBB`, or `#RRGGBBAA` with how see-through they are. The subtitle settings are for
[subtitles your app sends](#subtitles-from-your-app).

## Your own stylesheet

For everything the settings don't cover, such as fonts, sizes, and where things are. It is loaded after [`player.css`](player.css), so your
rules win when they are as specific. The elements are in [`index.html`](index.html), and `body[data-state]` says what is going on: `idle`,
`opening`, `playing`, `paused` or `buffering`.

```css
body { font-family: Georgia, serif; }
#timeline { height: 1vw; }
[data-state=idle] .glow { background: url("https://example.com/wallpaper.jpg") center / cover; opacity: 1; }
```

Sizes are best in `vw`, so they follow the TV. Old Chromecasts are slow: animate only `opacity` and `transform`.

## Try it in a browser

No Chromecast needed. Open `index.html` with:

- `?preview` for the welcome screen
- `?preview=opening`, `playing`, `paused` or `buffering` for the others
- your look after it, as JSON: `?preview=playing&look={"colours":{"fill":["%23FF8800"]}}` (`%23` is `#`)

## More for films

Both of these are optional, and go in the media's `customData`:

| Field | What it does |
| --- | --- |
| `handedOver` | `true` loads the video with `crossorigin="anonymous"`, for a server that redirects to another one. Both must send CORS headers |
| `timeline` | Where the stream begins in the title, and how long the title is: [see below](#a-stream-without-a-timeline) |
| `film` | An ID of your choice. It turns on the two features below |

### Subtitles from your app

For subtitles a Chromecast can't read by itself, such as those inside an MKV file. Send them on the same
channel, in as many parts as you like:

```json
{ "subtitles": { "film": "the same ID", "track": 1004, "lines": [[61000, 63500, "Hello."]] } }
```

`lines` are start and end in milliseconds, and the text. `track` is the `trackId` of one of the media tracks you sent.

### A stream without a timeline

A film your app converts on the way has no length, and after a jump it begins in the middle. Say where, in seconds, as `timeline`
in `customData`, or later on the same channel when you know more:

```json
{ "timeline": { "startsAt": 1325, "duration": 5400 } }
```

### Languages

With a `film`, the media tracks in the load request are only a menu for your app: the player lists them in its status, and what the
viewer picks is reported back as `activeTrackIds`. Your app does the rest: it sends the picked subtitles, or loads the film
again with the other audio and the same `film`. The first subtitles that arrive are shown until the viewer picks something.

Without a `film`, tracks are left to Google's SDK.

## What a Chromecast can play

That depends on the Chromecast, not on this player. See Google's
[list of supported media](https://developers.google.com/cast/docs/media).

## Checks

`tests/run.sh` runs the player in Chrome with a stand-in for Google's SDK.

## Licence

The code is under the [MIT licence](LICENSE). The panda pictures (`panda.png`, `panda-visor.png`) and the name Panda Player are not:
please use your own.
