// Playback controls: play/pause, step one year and speed buttons.
import { DEFAULT_SPEED, SPEEDS } from "./config";

export interface Controls {
  /** True while history is playing. */
  readonly playing: boolean;
  /** Current speed in years per second. */
  readonly speed: number;
  /** Changes the speed, as if its button were pressed. */
  setSpeed(speed: number): void;
  /** Stops playback (e.g. at the final year). `reason`, if given, shows beside the buttons until playback goes on. */
  pause(reason?: string): void;
  /** Starts playback, as the Play button does. */
  play(): void;
}

/** A toolbar button. */
export function makeButton(label: string, title: string, onClick: () => void): HTMLButtonElement {
  const b = document.createElement("button");
  b.textContent = label;
  b.title = title;
  b.addEventListener("click", onClick);
  return b;
}

/** True if the user is typing in a text box (so keyboard shortcuts should stay out of the way). */
function typing(event: KeyboardEvent): boolean {
  const el = event.target as HTMLElement;
  return el.tagName === "INPUT" || el.tagName === "TEXTAREA";
}

/** Builds the controls inside `bar`. `onStep` runs when the user asks for exactly one year. */
export function createControls(bar: HTMLElement, onStep: () => void): Controls {
  let playing = false;
  let speed = DEFAULT_SPEED;

  // Why playback stopped by itself (a big moment of the war you follow, news of your realm), shown until it goes on.
  const reasonNote = document.createElement("span");
  reasonNote.className = "pause-reason";
  const updatePlay = () => {
    playButton.textContent = playing ? "❚❚ Pause" : "▶ Play";
    if (playing) reasonNote.textContent = "";
  };
  const togglePlay = () => {
    playing = !playing;
    updatePlay();
  };
  const playButton = makeButton("Play", "Play / pause (Space)", togglePlay);
  playButton.className = "play";
  const stepButton = makeButton("Step", "Advance one year (→)", () => {
    playing = false;
    reasonNote.textContent = "";
    updatePlay();
    onStep();
  });

  const showSpeed = () => speedButtons.forEach((b, i) => b.classList.toggle("active", SPEEDS[i] === speed));
  const speedButtons = SPEEDS.map((s) => {
    const b = makeButton(`${s}×`, `${s} years per second`, () => {
      speed = s;
      showSpeed();
    });
    b.classList.add("speed");
    b.classList.toggle("active", s === speed);
    return b;
  });

  window.addEventListener("keydown", (event) => {
    if (typing(event)) return;
    if (event.key === " ") {
      event.preventDefault(); // stop the page scrolling
      togglePlay();
    } else if (event.key === "ArrowRight") {
      stepButton.click();
    }
  });

  updatePlay();
  // "pace" labels the speeds, which read as plain figures (styles in ui/style.css).
  const pace = document.createElement("span");
  pace.className = "pace";
  pace.textContent = "pace";
  bar.append(playButton, stepButton, pace, ...speedButtons, reasonNote);

  return {
    get playing() {
      return playing;
    },
    get speed() {
      return speed;
    },
    setSpeed(s) {
      speed = s;
      showSpeed();
    },
    pause(reason) {
      if (reason) reasonNote.textContent = `Paused: ${reason}`;
      playing = false;
      updatePlay();
    },
    play() {
      playing = true;
      updatePlay();
    },
  };
}
