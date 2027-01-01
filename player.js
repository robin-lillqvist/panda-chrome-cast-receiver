// Panda Player on the Chromecast. Google's SDK does the casting (loading, play, pause, seek from the phone); the screens are ours.
// The app sends, in customData: `theme` (its colours and which panda) and `handedOver` (the film starts at the phone, which hands
// it over to the provider: that takes a video element with crossorigin) and `film` (an id, the same one its subtitles come with). Nothing about the film is kept or sent anywhere.
(function () {
  const at = id => document.getElementById(id);
  const body = document.body, video = at("video");
  const SHOWN_FOR = 5000; // how long the controls stay after something happened

  let hideTimer = null;
  function showControls(staysOn) {
    clearTimeout(hideTimer);
    body.classList.add("shows-controls");
    // How high the controls reach (their shade's upper part is empty), for the subtitles above them.
    document.documentElement.style.setProperty("--controls", `calc(${at("controls").offsetHeight}px - 10.5vw)`);
    if (!staysOn) hideTimer = setTimeout(() => body.classList.remove("shows-controls"), SHOWN_FOR);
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
    for (const id of ["panda", "welcome-panda"]) at(id).src = theme.panda === "visor" ? "panda-visor.png" : "panda.png";
  }

  // Subtitles: the app reads them out of the film and sends them in batches, [start, end, text] in milliseconds.
  let subtitles = { film: null, lines: [] };
  function subtitlesFor(film) { if (subtitles.film !== film) subtitles = { film, lines: [] }; }
  function addSubtitles(message) {
    if (!message || !Array.isArray(message.lines)) return;
    subtitlesFor(message.film);
    subtitles.lines = subtitles.lines.concat(message.lines).sort((a, b) => a[0] - b[0]);
  }
  function showSubtitles(seconds) {
    const now = seconds * 1000, isPlaying = ["playing", "paused", "buffering"].includes(body.dataset.state);
    const text = isPlaying ? subtitles.lines.filter(line => line[0] <= now && now < line[1]).map(line => line[2]).join("\n") : "";
    if (at("subtitles").textContent !== text) at("subtitles").textContent = text;
  }

  function tick() { at("clock").textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }); }
  tick();
  setInterval(tick, 5000);

  window.pandaPlayer = { setState, setTitle, setTime, setTheme, showControls, subtitlesFor, addSubtitles, showSubtitles };
  if (new URLSearchParams(location.search).has("preview")) return; // looked at in a browser, without a Chromecast

  const context = cast.framework.CastReceiverContext.getInstance(), manager = context.getPlayerManager();
  const SUBTITLES = "urn:x-cast:pandaplayer.subtitles";
  const { PlayerState, MessageType } = cast.framework.messages, { EventType } = cast.framework.events;
  manager.setMediaElement(video);

  let hasStarted = false;
  manager.setMessageInterceptor(MessageType.LOAD, request => {
    const media = request.media, data = media.customData || {}, details = media.metadata || {};
    hasStarted = false;
    if (data.handedOver) video.crossOrigin = "anonymous"; else video.removeAttribute("crossorigin");
    subtitlesFor(data.film);
    setTheme(data.theme);
    setTitle(details.title, details.images && details.images[0] && details.images[0].url);
    setState("opening");
    return request;
  });

  function update() {
    const state = manager.getPlayerState();
    setTime(manager.getCurrentTimeSec(), manager.getDurationSec(), (manager.getMediaInformation() || {}).streamType === "LIVE");
    if (state === PlayerState.PLAYING) { hasStarted = true; setState("playing"); }
    else if (state === PlayerState.PAUSED) setState(hasStarted ? "paused" : "opening");
    else if (state === PlayerState.IDLE) setState("idle");
    else setState(hasStarted ? "buffering" : "opening");
  }
  manager.addEventListener([EventType.PLAYING, EventType.PAUSE, EventType.BUFFERING, EventType.TIME_UPDATE, EventType.MEDIA_FINISHED], update);
  manager.addEventListener([EventType.SEEKING, EventType.SEEKED], () => { update(); if (hasStarted) showControls(body.dataset.state !== "playing"); });
  context.addCustomMessageListener(SUBTITLES, event => addSubtitles(typeof event.data === "string" ? JSON.parse(event.data) : event.data));
  setInterval(() => showSubtitles(video.currentTime), 100);
  context.start({ customNamespaces: { [SUBTITLES]: cast.framework.system.MessageType.JSON } });
})();
