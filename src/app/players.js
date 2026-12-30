import { $, element, note } from "./dom.js";

/**
 * Both players have the same functions, so that the rest of the app need not know which one it has:
 * isVideo, time(), duration() (0 while unknown), seek(seconds), isPlaying(), play(), pause(), setRate(rate).
 */

export function audioPlayer(url, start) {
  const audio = element("audio", null, { preload: "metadata", src: url });
  audio.onerror = () => note("This audio could not be loaded. Try another lesson.");
  audio.onloadedmetadata = () => (audio.currentTime = start);
  $("#media").replaceChildren(audio);
  return {
    isVideo: false,
    time: () => audio.currentTime,
    duration: () => audio.duration || 0,
    seek: (seconds) => (audio.currentTime = seconds),
    isPlaying: () => !audio.paused,
    play: () => audio.play().catch(() => {}), // The lesson says so if nothing plays.
    pause: () => audio.pause(),
    setRate: (rate) => (audio.playbackRate = rate),
  };
}

let clipAudio;
let clipTimer;

/** Plays a piece of a recording, and calls `onEnd` after it. Fails if it cannot be played. */
export function playClip({ url, from, to, rate = 1 }, onEnd) {
  stopClip();
  // The browser starts at the time after #t by itself. Phones want play() at once, before anything is loaded.
  clipAudio = element("audio", null, { src: `${url}#t=${from},${to}` });
  const audio = clipAudio;
  audio.defaultPlaybackRate = rate;
  audio.playbackRate = rate;
  clipTimer = setInterval(() => {
    if (audio.currentTime < to) return;
    stopClip();
    onEnd?.();
  }, 50);
  return audio.play();
}

export function stopClip() {
  clearInterval(clipTimer);
  clipAudio?.pause();
}

let youTubeAPI;

export function loadYouTube() {
  youTubeAPI ??= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = resolve;
    const onerror = () => {
      youTubeAPI = undefined;
      reject(new Error("YouTube is unreachable"));
    };
    document.head.append(element("script", null, { src: "https://www.youtube.com/iframe_api", onerror }));
  });
  return youTubeAPI;
}

/** Call it after loadYouTube(). YouTube does not allow anything to cover its player. */
export function youTubePlayer(videoId, start) {
  const place = element("div");
  $("#media").replaceChildren(place);
  return new Promise((resolve) => {
    const player = new window.YT.Player(place, {
      videoId,
      // Shows the maker's own Chinese subtitles, if the video has them.
      playerVars: {
        start: Math.floor(start),
        playsinline: 1,
        rel: 0,
        origin: location.origin,
        cc_load_policy: 1,
        cc_lang_pref: "zh",
      },
      events: {
        onReady: () =>
          resolve({
            isVideo: true,
            time: () => player.getCurrentTime() || 0,
            duration: () => player.getDuration() || 0,
            seek: (seconds) => player.seekTo(seconds, true),
            isPlaying: () => player.getPlayerState() === window.YT.PlayerState.PLAYING,
            play: () => player.playVideo(),
            pause: () => player.pauseVideo(),
            setRate: (rate) => player.setPlaybackRate(rate),
          }),
        onError: () => note("This video can't be played here. Try another lesson."),
      },
    });
  });
}
