// How the player looks until an app says otherwise, and every setting there is. An app sends its own look with the same names
// (README); what it leaves out, or gets wrong, is taken from here. Hosting your own copy, you can also just change it here.
window.castPlayerLook = {
  // The name on the welcome screen. `accent` is the end of it that is drawn in the fill colours.
  name: "",
  accent: "",
  // The line under the name.
  welcome: "Ready to play",
  // What a live channel's badge says.
  live: "LIVE",
  // The https address of a picture with a see-through background, at least 400 px high (here also a file beside this one).
  logo: "",
  // #RRGGBB, or #RRGGBBAA with how see-through it is. `fill` is the progress bar: a list, several make a gradient.
  colours: { background: "#101014", glow: "#3A3F55", fill: ["#FFFFFF"], text: "#FFFFFF", badge: "#C62828", badgeText: "#FFFFFF" },
  // `size` is 0.5 to 2 times the usual. `background` is a box behind the text.
  subtitles: { size: 1, colour: "#FFFFFF", background: "#00000000" },
  // "24h", "12h" or "off".
  clock: "24h",
  // How long the title and progress bar stay after something happened, in seconds (1 to 60).
  controlsFor: 5,
  // The https address of a stylesheet of your own, loaded after player.css: it can change anything on the screen.
  stylesheet: "",
};
