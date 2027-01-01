# Cast player

A custom web receiver for Google Cast: the page a Chromecast opens when an app casts to it. It is made for films, series and live
TV, and it is the player of Panda Player. Use it for your own app: the name, pictures and colours are in one file.

No build step and no dependencies but Google's own Cast SDK.

## Make it yours

1. Fork this repository, or copy its files.
2. Copy `config.example.js` over `config.js` and fill it in. Every setting is explained there.
3. Delete `panda.png` and `panda-visor.png`, and add your own pictures (see [Licence](#licence)).
4. Open `index.html?preview` in a browser to see the welcome screen. `?preview=opening`, `playing`, `paused` and `buffering` show
   the others.
5. Put the files on any web server with **https**, such as GitHub Pages.
6. Register a *Custom Receiver* with that address in the [Google Cast SDK Developer Console](https://cast.google.com/publish/), and use the
   application ID you get in your app. Until you publish it there, only Chromecasts you have registered can open it.

Host your own copy. This one changes whenever Panda Player needs it to.

## What your app sends

Nothing special: an ordinary load request plays, with the title and first picture of its metadata, and live streams
(`streamType` `LIVE`) get a badge instead of a progress bar. All of this, in the media's `customData`, is optional:

| Field | What it does |
| --- | --- |
| `theme` | Colours for this film: `background`, `glow`, `fill` (a list), `badge`, `badgeText`, all `#RRGGBB`, and `logo`: the name of a picture in `config.js`, or the `https` address of any other |
| `handedOver` | `true` loads the video with `crossorigin="anonymous"`, for a server that redirects to another one. Both must send CORS headers |
| `film` | An ID of your choice. It turns on the two features below |

### Subtitles from your app

For subtitles a Chromecast can't read by itself, such as those inside an MKV file. Send JSON messages on the
`subtitlesNamespace` of your `config.js`, in as many parts as you like:

```json
{ "film": "the same ID", "track": 1004, "lines": [[61000, 63500, "Hello."]] }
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
