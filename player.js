// A player for Chromecast. Google's SDK does the casting (loading, play, pause, seek from the phone); the screens are ours, and the
// app decides how they look (`setLook`; look.js has every setting). It plays what any app casts; the README says what an app can add.
// An app can send, in customData: `look`, `handedOver` (the film starts at the phone, which hands it over to the provider: that
// takes a video element with crossorigin) and `film` (an id, the same one its subtitles come with).
// With a `film`, its languages come as media tracks. They are only a menu on the phone: what is picked there is reported back, and
// the app then sends those subtitles, or loads the film again with the other audio. Nothing about the film is kept or sent anywhere.
(function () {
  const at = id => document.getElementById(id);
  const body = document.body, video = at("video");
  const LOOK_WAIT = 2500; // how long the screen stays black for an app's look
  const usual = window.castPlayerLook || {};
  let look = usual;
  const write = (id, text) => { if (at(id)) at(id).textContent = text; };

  let hideTimer = null;
  function showControls(staysOn) {
    clearTimeout(hideTimer);
    body.classList.add("shows-controls");
    // How high the controls reach (their shade's upper part is empty), for the subtitles above them.
    document.documentElement.style.setProperty("--controls", `calc(${at("controls").offsetHeight}px - 10.5vw)`);
    if (!staysOn) hideTimer = setTimeout(() => body.classList.remove("shows-controls"), look.controlsFor * 1000);
  }

  function setState(state) {
    const before = body.dataset.state;
    if (before === state) return;
    body.dataset.state = state;
    // The film starts without them: its title was on the screen until now.
    if (state === "idle" || state === "opening" || before === "opening") body.classList.remove("shows-controls");
    else showControls(state !== "playing");
  }

  function setTitle(title, poster) {
    for (const heading of document.querySelectorAll(".title")) heading.textContent = title || "";
    const picture = at("poster");
    if (!poster) picture.removeAttribute("src"); else if (picture.getAttribute("src") !== poster) picture.src = poster;
  }
  at("poster").onerror = () => at("poster").removeAttribute("src");

  function clockText(seconds) {
    const whole = Math.max(0, Math.floor(seconds)), two = number => String(number).padStart(2, "0");
    const hours = Math.floor(whole / 3600), minutes = Math.floor(whole / 60) % 60;
    return hours ? `${hours}:${two(minutes)}:${two(whole % 60)}` : `${minutes}:${two(whole % 60)}`;
  }

  function setTime(position, duration, isLive) {
    const isKnown = Number.isFinite(duration) && duration > 0;
    body.classList.toggle("is-live", Boolean(isLive));
    at("position").textContent = clockText(position || 0);
    at("remaining").textContent = isKnown ? "-" + clockText(duration - position) : "";
    const left = isKnown ? 100 - Math.min(100, Math.max(0, position / duration * 100)) : 100;
    at("played").style.clipPath = `inset(0 ${left}% 0 0 round 1vw)`;
  }

  const isText = value => typeof value === "string", isAddress = value => isText(value) && /^https:\/\//i.test(value);
  const isColour = value => isText(value) && /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(value);
  const isFill = value => Array.isArray(value) && value.length > 0 && value.every(isColour);
  const isBetween = (low, high) => value => typeof value === "number" && value >= low && value <= high;

  /** The given values that are what they should be; look.js's for the rest. */
  function checked(given, usual, checks) {
    const result = {};
    for (const key of Object.keys(checks)) result[key] = checks[key](Object(given)[key]) ? given[key] : Object(usual)[key];
    return result;
  }

  /** A whole look: what isn't in it goes back to the usual, so nothing stays behind from the app before. */
  function setLook(given) {
    given = Object(given);
    look = checked(given, usual, { name: isText, accent: isText, welcome: isText, live: isText, logo: isAddress, stylesheet: isAddress,
      clock: value => ["24h", "12h", "off"].includes(value), controlsFor: isBetween(1, 60) });
    const colours = checked(given.colours, usual.colours, { background: isColour, glow: isColour, fill: isFill, text: isColour, badge: isColour, badgeText: isColour });
    const lines = checked(given.subtitles, usual.subtitles, { size: isBetween(0.5, 2), colour: isColour, background: isColour });
    const fill = colours.fill || ["#FFFFFF"];
    const values = { background: colours.background, glow: colours.glow, text: colours.text, badge: colours.badge, "badge-text": colours.badgeText,
      fill: `linear-gradient(90deg, ${(fill.length > 1 ? fill : fill.concat(fill)).join(", ")})`,
      "subtitle-size": lines.size, "subtitle-colour": lines.colour, "subtitle-background": lines.background };
    for (const key of Object.keys(values)) if (values[key] !== undefined) document.documentElement.style.setProperty("--" + key, values[key]);
    setName();
    setLogo();
    setStylesheet();
    tick();
  }

  function setName() {
    const name = look.name || "", accent = look.accent || "", hasAccent = accent && name.endsWith(accent);
    document.title = name || "Cast player";
    write("name", hasAccent ? name.slice(0, -accent.length) : name);
    if (hasAccent && at("name")) at("name").appendChild(document.createElement("b")).textContent = accent;
    write("welcome-text", look.welcome);
    write("live", look.live);
  }

  /** One that doesn't load gives way to the usual one. */
  function setLogo() {
    for (const image of document.querySelectorAll("[data-logo]")) {
      const show = picture => { if (!picture) image.removeAttribute("src"); else if (image.getAttribute("src") !== picture) image.src = picture; };
      image.onerror = () => show(image.getAttribute("src") !== usual.logo && usual.logo);
      show(look.logo);
    }
  }

  function setStylesheet() {
    const old = at("stylesheet");
    if (old && old.getAttribute("href") === look.stylesheet) return;
    if (old) old.remove();
    if (!look.stylesheet) return;
    const link = document.createElement("link");
    link.id = "stylesheet";
    link.rel = "stylesheet";
    link.href = look.stylesheet;
    document.head.appendChild(link);
  }

  /** Until now the screen was black: an app's look takes a moment to arrive. */
  function showLook() { document.documentElement.dataset.look = "ready"; }

  // What can be picked, and what is. Until the viewer picked something, the first subtitles that arrive are on.
  let tracks = [], active = [], isPicked = false;
  const isSubtitle = id => tracks.some(track => track.trackId === id && track.type === "TEXT");
  function setTracks(list, ids, goesOn) { tracks = list || []; active = ids || []; isPicked = Boolean(goesOn) || active.some(isSubtitle); }
  function pick(ids) { active = ids || []; isPicked = true; }

  // Subtitles: the app reads them out of the film and sends them in batches, [start, end, text] in milliseconds, by track
  // (older versions of the app: one track, without a number).
  let subtitles = { film: null, lines: {} };
  function subtitlesFor(film) { if (subtitles.film !== film) subtitles = { film, lines: {} }; }
  /** True when these subtitles are now on. */
  function addSubtitles(message) {
    if (!message || !Array.isArray(message.lines)) return false;
    subtitlesFor(message.film);
    const lines = (subtitles.lines[message.track] || []).concat(message.lines).sort((a, b) => a[0] - b[0] || (a.join() < b.join() ? -1 : 1));
    // Picked again before all of them had come, they come once more from the start.
    subtitles.lines[message.track] = lines.filter((line, i) => !i || line.join() !== lines[i - 1].join());
    if (isPicked || !isSubtitle(message.track)) return false;
    pick(active.concat(message.track));
    return true;
  }
  function showSubtitles(seconds) {
    const now = seconds * 1000, isPlaying = ["playing", "paused", "buffering"].includes(body.dataset.state);
    const lines = subtitles.lines[active.find(isSubtitle)] || [];
    const text = isPlaying ? lines.filter(line => line[0] <= now && now < line[1]).map(line => line[2]).join("\n") : "";
    if (at("lines").textContent !== text) at("lines").textContent = text;
  }

  function tick() {
    const is12 = look.clock === "12h";
    write("clock", look.clock === "off" ? "" : new Date().toLocaleTimeString([], { hour: is12 ? "numeric" : "2-digit", minute: "2-digit", hour12: is12 }));
  }
  setLook(usual);
  setInterval(tick, 5000);

  window.castPlayer = { setState, setTitle, setTime, setLook, showControls, subtitlesFor, addSubtitles, showSubtitles, setTracks, pick };
  // Looked at in a browser, without a Chromecast: index.html?preview, or ?preview=opening, playing, paused, buffering. A look to try
  // goes along as JSON: ?preview&look={"name":"My app"}
  const page = new URLSearchParams(location.search), preview = page.get("preview");
  if (preview !== null) {
    if (page.has("look")) setLook(JSON.parse(page.get("look")));
    showLook();
    setTitle("The title of a film");
    setTime(1325, 5400);
    setState(preview || "idle");
    if (preview === "playing") showControls(true);
    at("lines").textContent = ["playing", "paused"].includes(preview) ? "This is what subtitles look like,\non two lines." : "";
    return;
  }

  const context = cast.framework.CastReceiverContext.getInstance(), manager = context.getPlayerManager();
  const CHANNEL = "urn:x-cast:castplayer";
  const OLD_CHANNEL = "urn:x-cast:pandaplayer.subtitles"; // Panda Player's first versions: only subtitles, and `theme` for a look
  const { PlayerState, MessageType } = cast.framework.messages, { EventType } = cast.framework.events;
  manager.setMediaElement(video);

  // Where in the title its stream begins and how long the title is, in seconds, when the stream itself can't say.
  let timeline = {};
  function setTimeline(given) { timeline = checked(given, {}, { startsAt: isBetween(0, 1e6), duration: isBetween(1, 1e6) }); }

  const CAN_EDIT_TRACKS = 1 << 12;
  let hasStarted = false;
  manager.setMessageInterceptor(MessageType.LOAD, request => {
    const media = request.media, data = media.customData || {}, details = media.metadata || {};
    hasStarted = false;
    if (data.handedOver) video.crossOrigin = "anonymous"; else video.removeAttribute("crossorigin");
    const goesOn = Boolean(data.film) && subtitles.film === data.film; // the same film again, in another language
    subtitlesFor(data.film);
    // Without a film's id they are ordinary tracks, with addresses of their own: those are Google's part's.
    setTracks(data.film ? media.tracks : [], data.film ? request.activeTrackIds : [], goesOn);
    if (data.film) {
      // Google's part would look for them in the film.
      delete media.tracks;
      delete request.activeTrackIds;
    }
    if (data.look) setLook(data.look); else if (data.theme) setLook({ colours: data.theme });
    showLook();
    setTimeline(data.timeline);
    setTitle(details.title, details.images && details.images[0] && details.images[0].url);
    setState("opening");
    return request;
  });

  manager.setMessageInterceptor(MessageType.MEDIA_STATUS, status => {
    if (!tracks.length || !status) return status;
    if (status.media) status.media = Object.assign({}, status.media, { tracks });
    status.activeTrackIds = active;
    status.supportedMediaCommands |= CAN_EDIT_TRACKS;
    return status;
  });
  manager.setMessageInterceptor(MessageType.EDIT_TRACKS_INFO, request => {
    if (!tracks.length) return request;
    pick(request.activeTrackIds);
    manager.broadcastStatus(true, request.requestId);
    return null;
  });

  function update() {
    const state = manager.getPlayerState();
    setTime(manager.getCurrentTimeSec() + (timeline.startsAt || 0), timeline.duration || manager.getDurationSec(), (manager.getMediaInformation() || {}).streamType === "LIVE");
    // Google's part says "playing" seconds before the first picture: the film has started once it has moved.
    if (state === PlayerState.PLAYING && video.played.length) hasStarted = true;
    if (state === PlayerState.PLAYING) setState(hasStarted ? "playing" : "opening");
    else if (state === PlayerState.PAUSED) setState(hasStarted ? "paused" : "opening");
    else if (state === PlayerState.IDLE && hasStarted) setState("idle");
    // The film before says so late, while this one loads already. Only when it stays like that nothing is coming.
    else if (state === PlayerState.IDLE) setTimeout(() => { if (manager.getPlayerState() === PlayerState.IDLE) setState("idle"); }, 3000);
    else setState(hasStarted ? "buffering" : "opening");
    // Google's part turns down a pick that isn't in its own list, which was empty while the film loaded.
    const media = manager.getMediaInformation();
    if (hasStarted && tracks.length && media && media.tracks !== tracks) {
      media.tracks = tracks;
      manager.addSupportedMediaCommands(CAN_EDIT_TRACKS, false);
    }
  }
  manager.addEventListener([EventType.PLAYING, EventType.PAUSE, EventType.BUFFERING, EventType.TIME_UPDATE, EventType.MEDIA_FINISHED], update);
  manager.addEventListener([EventType.SEEKING, EventType.SEEKED], () => { update(); if (hasStarted) showControls(body.dataset.state !== "playing"); });
  function takeSubtitles(message) { if (addSubtitles(message)) manager.broadcastStatus(true); }
  const contents = event => Object(typeof event.data === "string" ? JSON.parse(event.data) : event.data);
  context.addCustomMessageListener(CHANNEL, event => {
    const message = contents(event);
    if (message.look) { setLook(message.look); showLook(); }
    if (message.timeline) { setTimeline(message.timeline); update(); }
    takeSubtitles(message.subtitles);
  });
  context.addCustomMessageListener(OLD_CHANNEL, event => takeSubtitles(contents(event)));
  setInterval(() => showSubtitles(video.currentTime), 100);
  setTimeout(showLook, LOOK_WAIT);
  const { JSON: json } = cast.framework.system.MessageType;
  context.start({ customNamespaces: { [CHANNEL]: json, [OLD_CHANNEL]: json } });
})();
