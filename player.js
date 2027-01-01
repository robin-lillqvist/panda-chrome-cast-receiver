// A player for Chromecast. Google's SDK does the casting (loading, play, pause, seek from the phone); the screens are ours, and
// config.js gives them their name, pictures and colours. It plays what any app casts; the README says what an app can add.
// An app can send, in customData: `theme` (its colours and which logo), `handedOver` (the film starts at the phone, which hands
// it over to the provider: that takes a video element with crossorigin) and `film` (an id, the same one its subtitles come with).
// With a `film`, its languages come as media tracks. They are only a menu on the phone: what is picked there is reported back, and the app then
// sends those subtitles, or loads the film again with the other audio. Nothing about the film is kept or sent anywhere.
(function () {
  const at = id => document.getElementById(id);
  const body = document.body, video = at("video");
  const config = Object.assign({ name: "Cast Player", accent: "", welcome: "Ready to play.", live: "LIVE", logos: {}, colours: {}, clock: "24h", controlsFor: 5,
    subtitlesNamespace: "urn:x-cast:castplayer.subtitles" }, window.castPlayerConfig);
  const write = (id, text) => { if (at(id)) at(id).textContent = text; };

  let hideTimer = null;
  function showControls(staysOn) {
    clearTimeout(hideTimer);
    body.classList.add("shows-controls");
    // How high the controls reach (their shade's upper part is empty), for the subtitles above them.
    document.documentElement.style.setProperty("--controls", `calc(${at("controls").offsetHeight}px - 10.5vw)`);
    if (!staysOn) hideTimer = setTimeout(() => body.classList.remove("shows-controls"), config.controlsFor * 1000);
  }

  function setState(state) {
    if (body.dataset.state === state) return;
    body.dataset.state = state;
    if (state !== "idle" && state !== "opening") showControls(state !== "playing");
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

  /** A picture config.js names, or the https address of any other. One that doesn't load gives way to the usual one. */
  function setLogo(logo) {
    const isNamed = Object.prototype.hasOwnProperty.call(config.logos, logo), usual = config.logos.main;
    const picture = isNamed ? config.logos[logo] : /^https:\/\//i.test(logo) ? logo : usual;
    for (const image of document.querySelectorAll("[data-logo]")) {
      image.onerror = () => { if (usual && image.getAttribute("src") !== usual) image.src = usual; else image.removeAttribute("src"); };
      if (!picture) image.removeAttribute("src"); else if (image.getAttribute("src") !== picture) image.src = picture;
    }
  }

  function setName() {
    const { name, accent } = config, hasAccent = accent && name.endsWith(accent);
    document.title = name;
    write("name", hasAccent ? name.slice(0, -accent.length) : name);
    if (hasAccent && at("name")) at("name").appendChild(document.createElement("b")).textContent = accent;
    write("welcome-text", config.welcome);
    write("live", config.live);
  }

  const colour = /^#[0-9a-f]{6}$/i;
  function setTheme(theme) {
    if (!theme) return;
    const set = (name, value) => document.documentElement.style.setProperty(name, value);
    for (const [name, value] of [["--background", theme.background], ["--glow", theme.glow], ["--badge", theme.badge], ["--badge-text", theme.badgeText]]) {
      if (colour.test(value)) set(name, value);
    }
    if (Array.isArray(theme.fill) && theme.fill.length && theme.fill.every(value => colour.test(value))) {
      set("--fill", `linear-gradient(90deg, ${theme.fill.concat(theme.fill.length === 1 ? theme.fill : []).join(", ")})`);
    }
    setLogo(theme.logo || theme.panda); // `panda`: Panda Player's first versions
  }

  // What can be picked, and what is. Until the viewer picked something, the first subtitles that arrive are on.
  let tracks = [], active = [], isPicked = false;
  const isText = id => tracks.some(track => track.trackId === id && track.type === "TEXT");
  function setTracks(list, ids, goesOn) { tracks = list || []; active = ids || []; isPicked = Boolean(goesOn) || active.some(isText); }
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
    if (isPicked || !isText(message.track)) return false;
    pick(active.concat(message.track));
    return true;
  }
  function showSubtitles(seconds) {
    const now = seconds * 1000, isPlaying = ["playing", "paused", "buffering"].includes(body.dataset.state);
    const lines = subtitles.lines[active.find(isText)] || [];
    const text = isPlaying ? lines.filter(line => line[0] <= now && now < line[1]).map(line => line[2]).join("\n") : "";
    if (at("subtitles").textContent !== text) at("subtitles").textContent = text;
  }

  function tick() {
    const is12 = config.clock === "12h";
    write("clock", config.clock === "off" ? "" : new Date().toLocaleTimeString([], { hour: is12 ? "numeric" : "2-digit", minute: "2-digit", hour12: is12 }));
  }
  setName();
  setTheme(config.colours);
  tick();
  setInterval(tick, 5000);

  window.castPlayer = { setState, setTitle, setTime, setTheme, showControls, subtitlesFor, addSubtitles, showSubtitles, setTracks, pick };
  // Looked at in a browser, without a Chromecast: index.html?preview, or ?preview=opening, playing, paused, buffering.
  const preview = new URLSearchParams(location.search).get("preview");
  if (preview !== null) {
    setTitle("The title of a film");
    setTime(1325, 5400);
    setState(preview || "idle");
    if (preview === "playing") showControls(true);
    return;
  }

  const context = cast.framework.CastReceiverContext.getInstance(), manager = context.getPlayerManager();
  const SUBTITLES = config.subtitlesNamespace;
  const { PlayerState, MessageType } = cast.framework.messages, { EventType } = cast.framework.events;
  manager.setMediaElement(video);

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
    setTheme(data.theme);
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
    setTime(manager.getCurrentTimeSec(), manager.getDurationSec(), (manager.getMediaInformation() || {}).streamType === "LIVE");
    if (state === PlayerState.PLAYING) { hasStarted = true; setState("playing"); }
    else if (state === PlayerState.PAUSED) setState(hasStarted ? "paused" : "opening");
    else if (state === PlayerState.IDLE) setState("idle");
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
  context.addCustomMessageListener(SUBTITLES, event => {
    if (addSubtitles(typeof event.data === "string" ? JSON.parse(event.data) : event.data)) manager.broadcastStatus(true);
  });
  setInterval(() => showSubtitles(video.currentTime), 100);
  context.start({ customNamespaces: { [SUBTITLES]: cast.framework.system.MessageType.JSON } });
})();
