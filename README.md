# Cast player

A custom web receiver for Google Cast: the page a Chromecast opens when an app casts to it. It is made for films, series and live
TV. It works with any app as it is, and an app that wants to can decide how everything looks: name, logo, colours, subtitles,
or the whole screen with a stylesheet of its own. It is the player of Panda Player.

No build step and no dependencies but Google's own Cast SDK.

## Start

1. Fork this repository, or copy its files, and put them on any web server with **https**, such as GitHub Pages.
2. Register a *Custom Receiver* with that address in the [Google Cast SDK Developer Console](https://cast.google.com/publish/), and use the
   application ID you get in your app. Until you publish it there, only Chromecasts you have registered can open it.

That is all: an ordinary load request plays, with the title and first picture of its metadata, and live streams (`streamType`
`LIVE`) get a badge instead of a progress bar.

Host your own copy. This one changes whenever Panda Player needs it to.

## Your own look

Your app sends it as JSON on the channel `urn:x-cast:castplayer`, as soon as it has connected:

```json
{ "look": {
  "name": "My Player",
  "accent": "Player",
  "welcome": "Choose something on your phone",
  "logo": "https://example.com/logo.png",
  "colours": { "background": "#050A1A", "glow": "#1B4FD0", "fill": ["#5FE0FF", "#2F8BFF"] }
} }
```

- Send only what you want to change. **Every setting is listed and explained in [`look.js`](look.js)**, with its usual value; what you
  leave out, or what isn't valid, gets that.
- Each look replaces the one before it. Send a new one whenever you like, also during a film.
- The same object can go with a film, as `look` in the media's `customData`.
- The screen stays black for up to 2.5 seconds while the player waits for a look, so nobody sees two.
- For anything else there is `stylesheet`, the https address of a CSS file that is loaded after [`player.css`](player.css). The elements are in
  `index.html`, and `body[data-state]` is `idle`, `opening`, `playing`, `paused` or `buffering`.
- No app to send it from? Change `look.js` in your copy.

Try a look in a browser, without a Chromecast: `index.html?preview`, or `?preview=opening`, `playing`, `paused`, `buffering`, with your look
after it: `?preview=playing&look={"colours":{"fill":["%23FF8800"]}}` (`%23` is `#`).

## More for films

Both of these are optional and go in the media's `customData`:

| Field | What it does |
| --- | --- |
| `handedOver` | `true` loads the video with `crossorigin="anonymous"`, for a server that redirects to another one. Both must send CORS headers |
| `film` | An ID of your choice. It turns on the two features below |

### Subtitles from your app

For subtitles a Chromecast can't read by itself, such as those inside an MKV file. Send them on the same
channel, in as many parts as you like:

```json
{ "subtitles": { "film": "the same ID", "track": 1004, "lines": [[61000, 63500, "Hello."]] } }
```

`lines` are start and end in milliseconds, and the text. `track` is the `trackId` of one of the media tracks you sent.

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
