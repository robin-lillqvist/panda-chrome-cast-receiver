// Copy this file to config.js and change what you like. Everything can be left out: what is missing gets the value below.
window.castPlayerConfig = {
  // The name on the welcome screen. The part of it in `accent` (its end) is drawn in the fill colours.
  name: "Cast Player",
  accent: "",
  // The line under the name.
  welcome: "Ready to play.",
  // What a live channel's badge says.
  live: "LIVE",
  // Your pictures: PNG or SVG with a see-through background, at least 400 px high. A file beside this one or an https address, like
  // { main: "https://example.com/logo.png" }. `main` is the usual one; an app can ask for another by its name, or send an address
  // (customData.theme.logo). Leave the list empty for no picture.
  logos: {},
  // #RRGGBB. `fill` is the progress bar: one colour, or several for a gradient from left to right.
  colours: { background: "#101014", glow: "#3A3F55", fill: ["#FFFFFF"], badge: "#D32F2F", badgeText: "#FFFFFF" },
  // "24h", "12h" or "off".
  clock: "24h",
  // How long the title and the progress bar stay after something happened, in seconds.
  controlsFor: 5,
  // The channel your app sends subtitles through (README, "Subtitles from your app"). Starts with "urn:x-cast:".
  subtitlesNamespace: "urn:x-cast:castplayer.subtitles",
};
