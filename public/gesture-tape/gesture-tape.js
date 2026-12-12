/**
 * Gesture Tape — record and replay MediaPipe hand tracking as JSON.
 *
 * Record a session once at the camera, then prototype against the tape:
 * TapePlayer has the same detectForVideo() / detect() shape as MediaPipe's
 * HandLandmarker, so it drops into existing code with one line changed.
 *
 * No dependencies. Works in the browser and in Node (for tests and tooling).
 * MIT License.
 */

export const FORMAT = 'gesture-tape';
export const VERSION = 1;
export const LANDMARK_COUNT = 21;

/** Names of the 21 MediaPipe hand landmarks, in index order. */
export const LANDMARK_NAMES = [
  'wrist',
  'thumb_cmc', 'thumb_mcp', 'thumb_ip', 'thumb_tip',
  'index_mcp', 'index_pip', 'index_dip', 'index_tip',
  'middle_mcp', 'middle_pip', 'middle_dip', 'middle_tip',
  'ring_mcp', 'ring_pip', 'ring_dip', 'ring_tip',
  'pinky_mcp', 'pinky_pip', 'pinky_dip', 'pinky_tip',
];

/** Bone pairs for drawing a hand skeleton. */
export const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];

const now = () =>
  (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();

const roundTo = (p) => {
  const k = Math.pow(10, p);
  return (v) => Math.round(v * k) / k;
};

// ---------------------------------------------------------------------------
// Conversion between MediaPipe results and tape frames
// ---------------------------------------------------------------------------

/**
 * Convert a MediaPipe HandLandmarkerResult into a list of tape hands.
 * @param {object} result  HandLandmarkerResult ({ landmarks, worldLandmarks, handedness })
 * @param {{precision?: number, includeWorld?: boolean}} [opts]
 */
export function handsFromResult(result, opts = {}) {
  const { precision = 4, includeWorld = false } = opts;
  const r = roundTo(precision);
  const hands = [];
  const lms = (result && result.landmarks) || [];
  const world = (result && result.worldLandmarks) || [];
  const handed = (result && (result.handedness || result.handednesses)) || [];

  for (let h = 0; h < lms.length; h++) {
    const pts = lms[h];
    if (!pts || pts.length !== LANDMARK_COUNT) continue;
    const flat = new Array(LANDMARK_COUNT * 3);
    for (let i = 0; i < LANDMARK_COUNT; i++) {
      flat[i * 3] = r(pts[i].x);
      flat[i * 3 + 1] = r(pts[i].y);
      flat[i * 3 + 2] = r(pts[i].z);
    }
    const cat = handed[h] && handed[h][0];
    const hand = {
      handedness: cat ? (cat.categoryName || cat.displayName || 'Unknown') : 'Unknown',
      score: cat && typeof cat.score === 'number' ? r(cat.score) : 1,
      landmarks: flat,
    };
    if (includeWorld && world[h] && world[h].length === LANDMARK_COUNT) {
      const w = new Array(LANDMARK_COUNT * 3);
      for (let i = 0; i < LANDMARK_COUNT; i++) {
        // world coords are metres; keep more precision
        w[i * 3] = roundTo(precision + 2)(world[h][i].x);
        w[i * 3 + 1] = roundTo(precision + 2)(world[h][i].y);
        w[i * 3 + 2] = roundTo(precision + 2)(world[h][i].z);
      }
      hand.world = w;
    }
    hands.push(hand);
  }
  return hands;
}

const unflatten = (flat) => {
  const out = new Array(LANDMARK_COUNT);
  for (let i = 0; i < LANDMARK_COUNT; i++) {
    out[i] = { x: flat[i * 3], y: flat[i * 3 + 1], z: flat[i * 3 + 2], visibility: 0 };
  }
  return out;
};

/**
 * Convert tape hands back into a MediaPipe-shaped HandLandmarkerResult.
 * @param {Array} hands
 */
export function resultFromHands(hands = []) {
  const handedness = hands.map((h, index) => [{
    score: h.score,
    index: h.handedness === 'Right' ? 1 : 0,
    categoryName: h.handedness,
    displayName: h.handedness,
  }]);
  return {
    landmarks: hands.map((h) => unflatten(h.landmarks)),
    worldLandmarks: hands.map((h) => (h.world ? unflatten(h.world) : [])),
    handedness,
    handednesses: handedness, // older tasks-vision name
  };
}

// ---------------------------------------------------------------------------
// Recorder
// ---------------------------------------------------------------------------

export class TapeRecorder {
  /**
   * @param {{name?: string, precision?: number, includeWorld?: boolean,
   *          mirrored?: boolean, video?: {width:number,height:number},
   *          note?: string}} [opts]
   */
  constructor(opts = {}) {
    this.opts = { precision: 4, includeWorld: false, ...opts };
    this.frames = [];
    this.recording = false;
    this._t0 = null;
    this._startedAt = null;
  }

  start() {
    this.frames = [];
    this.recording = true;
    this._t0 = null;
    this._startedAt = new Date().toISOString();
    return this;
  }

  /**
   * Add one MediaPipe result. Call it every frame you run detection, even
   * when no hands are found, so the tape keeps real timing.
   * @param {object} result  HandLandmarkerResult
   * @param {number} [timestampMs]  defaults to performance.now()
   */
  push(result, timestampMs = now()) {
    if (!this.recording) return this;
    if (this._t0 === null) this._t0 = timestampMs;
    const t = Math.max(0, Math.round((timestampMs - this._t0) * 10) / 10);
    const last = this.frames[this.frames.length - 1];
    if (last && t <= last.t) return this; // ignore duplicate / out-of-order timestamps
    this.frames.push({ t, hands: handsFromResult(result, this.opts) });
    return this;
  }

  /** Stop recording and return the tape. */
  stop() {
    this.recording = false;
    return this.toTape();
  }

  /** Build a tape object from what has been recorded so far. */
  toTape() {
    const frames = this.frames.slice();
    const duration = frames.length ? frames[frames.length - 1].t : 0;
    const fps = frames.length > 1 ? Math.round(((frames.length - 1) / duration) * 1000 * 10) / 10 : 0;
    const meta = {
      name: this.opts.name || 'untitled',
      createdAt: this._startedAt || new Date().toISOString(),
      source: 'mediapipe-hand-landmarker',
      duration,
      frameCount: frames.length,
      fps,
      maxHands: frames.reduce((m, f) => Math.max(m, f.hands.length), 0),
      mirrored: !!this.opts.mirrored,
    };
    if (this.opts.video) meta.video = this.opts.video;
    if (this.opts.note) meta.note = this.opts.note;
    return { format: FORMAT, version: VERSION, meta, frames };
  }

  /**
   * Wrap a HandLandmarker so every detection is recorded automatically.
   * The wrapper returns the detector's results unchanged.
   *   const landmarker = recorder.wrap(handLandmarker);
   */
  wrap(detector) {
    const rec = this;
    return new Proxy(detector, {
      get(target, prop, receiver) {
        if (prop === 'detectForVideo') {
          return (video, ts, ...rest) => {
            const res = target.detectForVideo(video, ts, ...rest);
            rec.push(res, typeof ts === 'number' ? ts : now());
            return res;
          };
        }
        if (prop === 'detect') {
          return (image, ...rest) => {
            const res = target.detect(image, ...rest);
            rec.push(res, now());
            return res;
          };
        }
        const v = Reflect.get(target, prop, receiver);
        return typeof v === 'function' ? v.bind(target) : v;
      },
    });
  }
}

// ---------------------------------------------------------------------------
// Player
// ---------------------------------------------------------------------------

const lerp = (a, b, k) => a + (b - a) * k;

function wristDist(a, b) {
  const dx = a.landmarks[0] - b.landmarks[0];
  const dy = a.landmarks[1] - b.landmarks[1];
  return dx * dx + dy * dy;
}

/** Pair hands between two frames by handedness, then nearest wrist. Returns null if they don't line up. */
function matchHands(A, B) {
  if (A.length !== B.length) return null;
  const used = new Set();
  const pairs = [];
  for (const a of A) {
    let best = -1;
    let bestD = Infinity;
    B.forEach((b, j) => {
      if (used.has(j) || b.handedness !== a.handedness) return;
      const d = wristDist(a, b);
      if (d < bestD) { bestD = d; best = j; }
    });
    if (best < 0) return null;
    used.add(best);
    pairs.push([a, B[best]]);
  }
  return pairs;
}

function lerpHand(a, b, k) {
  const out = {
    handedness: a.handedness,
    score: lerp(a.score, b.score, k),
    landmarks: a.landmarks.map((v, i) => lerp(v, b.landmarks[i], k)),
  };
  if (a.world && b.world) out.world = a.world.map((v, i) => lerp(v, b.world[i], k));
  return out;
}

export class TapePlayer {
  /**
   * @param {object|string} tape  tape object or JSON string
   * @param {{loop?: boolean, speed?: number, interpolate?: boolean,
   *          maxGapMs?: number, autoplay?: boolean}} [opts]
   */
  constructor(tape, opts = {}) {
    this.tape = validateTape(typeof tape === 'string' ? JSON.parse(tape) : tape);
    this.opts = { loop: true, speed: 1, interpolate: true, maxGapMs: 250, autoplay: true, ...opts };
    this.frames = this.tape.frames;
    this.duration = this.frames.length ? this.frames[this.frames.length - 1].t : 0;
    this.playing = false;
    this._pos = 0;          // tape time when last anchored (ms)
    this._anchor = null;    // clock time when last anchored
    this._started = false;
    this.onLoop = null;
    this.onEnd = null;
    this._lastLoop = 0;
  }

  get meta() { return this.tape.meta; }
  get speed() { return this.opts.speed; }
  set speed(s) { this._reanchor(); this.opts.speed = s; }

  /** Current tape time in ms. */
  currentTime(clock = now()) {
    if (!this.playing || this._anchor === null) return this._wrap(this._pos);
    return this._wrap(this._pos + (clock - this._anchor) * this.opts.speed);
  }

  play(clock = now()) {
    if (this.playing) return this;
    if (!this.opts.loop && this._pos >= this.duration) this._pos = 0;
    this.playing = true;
    this._started = true;
    this._anchor = clock;
    return this;
  }

  pause(clock = now()) {
    if (!this.playing) return this;
    this._pos = this._rawTime(clock);
    this.playing = false;
    this._anchor = null;
    return this;
  }

  seek(ms, clock = now()) {
    this._pos = Math.max(0, Math.min(this.duration, ms));
    if (this.playing) this._anchor = clock;
    return this;
  }

  /** Tape hands at a given tape time (interpolated when possible). */
  handsAt(ms) {
    const f = this.frames;
    if (!f.length) return [];
    if (ms <= f[0].t) return f[0].hands;
    if (ms >= f[f.length - 1].t) return f[f.length - 1].hands;
    // binary search: last frame with t <= ms
    let lo = 0, hi = f.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (f[mid].t <= ms) lo = mid; else hi = mid - 1;
    }
    const a = f[lo];
    const b = f[lo + 1];
    if (!this.opts.interpolate || !b || b.t - a.t > this.opts.maxGapMs) return a.hands;
    const pairs = matchHands(a.hands, b.hands);
    if (!pairs) return a.hands;
    const k = (ms - a.t) / (b.t - a.t);
    return pairs.map(([x, y]) => lerpHand(x, y, k));
  }

  /** MediaPipe-shaped result at a given tape time. */
  resultAt(ms) {
    return resultFromHands(this.handsAt(ms));
  }

  // ---- HandLandmarker drop-in API -----------------------------------------

  /** Same signature as HandLandmarker.detectForVideo. The video argument is ignored. */
  detectForVideo(_video, timestampMs) {
    const clock = typeof timestampMs === 'number' ? timestampMs : now();
    if (!this._started && this.opts.autoplay) this.play(clock);
    return this.resultAt(this.currentTime(clock));
  }

  /** Same signature as HandLandmarker.detect (IMAGE mode). */
  detect(_image) {
    return this.detectForVideo(null, now());
  }

  setOptions() { return Promise.resolve(); }
  close() { this.pause(); }

  // ---- internals ------------------------------------------------------------

  _rawTime(clock) {
    return this._pos + (clock - (this._anchor ?? clock)) * this.opts.speed;
  }

  _reanchor(clock = now()) {
    if (this.playing) { this._pos = this._rawTime(clock); this._anchor = clock; }
  }

  _wrap(t) {
    const d = this.duration;
    if (d <= 0) return 0;
    if (this.opts.loop) {
      const loops = Math.floor(t / d);
      if (loops !== this._lastLoop) {
        this._lastLoop = loops;
        if (this.onLoop) this.onLoop(loops);
      }
      return ((t % d) + d) % d;
    }
    if (t >= d) {
      if (this.playing) {
        this.playing = false;
        this._pos = d;
        this._anchor = null;
        if (this.onEnd) this.onEnd();
      }
      return d;
    }
    return Math.max(0, t);
  }
}

// ---------------------------------------------------------------------------
// Tape utilities
// ---------------------------------------------------------------------------

/** Throws if the object isn't a usable tape; returns it otherwise. */
export function validateTape(tape) {
  if (!tape || tape.format !== FORMAT) throw new Error('Not a gesture-tape file (format field missing).');
  if (tape.version > VERSION) throw new Error(`Tape version ${tape.version} is newer than this library (${VERSION}).`);
  if (!Array.isArray(tape.frames)) throw new Error('Tape has no frames array.');
  let prev = -Infinity;
  for (const f of tape.frames) {
    if (typeof f.t !== 'number' || f.t < prev) throw new Error('Frame timestamps must be numbers in increasing order.');
    prev = f.t;
    for (const h of f.hands || []) {
      if (!Array.isArray(h.landmarks) || h.landmarks.length !== LANDMARK_COUNT * 3) {
        throw new Error(`Each hand needs ${LANDMARK_COUNT * 3} landmark numbers.`);
      }
    }
  }
  return tape;
}

const withFrames = (tape, frames, extra = {}) => ({
  ...tape,
  meta: {
    ...tape.meta,
    ...extra,
    duration: frames.length ? frames[frames.length - 1].t : 0,
    frameCount: frames.length,
  },
  frames,
});

/** Cut a tape to [startMs, endMs] and shift it to start at 0. */
export function trimTape(tape, startMs, endMs = Infinity) {
  const frames = tape.frames
    .filter((f) => f.t >= startMs && f.t <= endMs)
    .map((f) => ({ ...f, t: Math.round((f.t - startMs) * 10) / 10 }));
  return withFrames(tape, frames);
}

/** Flip a tape horizontally (x → 1 − x) and swap Left/Right. */
export function mirrorTape(tape) {
  const swap = { Left: 'Right', Right: 'Left' };
  const frames = tape.frames.map((f) => ({
    t: f.t,
    hands: f.hands.map((h) => ({
      ...h,
      handedness: swap[h.handedness] || h.handedness,
      landmarks: h.landmarks.map((v, i) => (i % 3 === 0 ? Math.round((1 - v) * 1e4) / 1e4 : v)),
      ...(h.world ? { world: h.world.map((v, i) => (i % 3 === 0 ? -v : v)) } : {}),
    })),
  }));
  return withFrames(tape, frames, { mirrored: !tape.meta.mirrored });
}

/** Join tapes end to end, with an optional gap of empty time between them. */
export function concatTapes(tapes, gapMs = 0) {
  if (!tapes.length) throw new Error('Nothing to join.');
  let offset = 0;
  const frames = [];
  tapes.forEach((tape, i) => {
    for (const f of tape.frames) {
      const t = Math.round((f.t + offset) * 10) / 10;
      if (frames.length && t <= frames[frames.length - 1].t) continue;
      frames.push({ ...f, t });
    }
    const d = tape.frames.length ? tape.frames[tape.frames.length - 1].t : 0;
    offset += d + (i < tapes.length - 1 ? gapMs : 0);
  });
  return withFrames(tapes[0], frames, { name: tapes.map((t) => t.meta.name).join(' + ') });
}

/** Serialize a tape. Compact by default (one frame per line is still readable). */
export function stringifyTape(tape) {
  const { frames, ...head } = tape;
  const lines = frames.map((f) => '    ' + JSON.stringify(f));
  const headJson = JSON.stringify(head, null, 2).replace(/\n}$/, '');
  return `${headJson},\n  "frames": [\n${lines.join(',\n')}\n  ]\n}\n`;
}

/**
 * Load a tape from a URL, a File/Blob, a JSON string, or an object.
 * @returns {Promise<object>}
 */
export async function loadTape(source) {
  if (typeof source === 'string') {
    const s = source.trim();
    if (s.startsWith('{')) return validateTape(JSON.parse(s));
    const res = await fetch(source);
    if (!res.ok) throw new Error(`Could not load tape: ${res.status}`);
    return validateTape(await res.json());
  }
  if (source && typeof source.text === 'function') return validateTape(JSON.parse(await source.text()));
  return validateTape(source);
}

/** Browser only: save a tape as a .json download. */
export function downloadTape(tape, filename) {
  const name = filename || `${(tape.meta.name || 'gesture').replace(/[^\w-]+/g, '-')}.tape.json`;
  const blob = new Blob([stringifyTape(tape)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
