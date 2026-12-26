/**
 * Animated wine background for WeinpreisLive (PWA):
 * Deep ruby-burgundy red wine or luminous golden white wine with a gently
 * undulating liquid meniscus at the top, subtle glass reflection streak, and
 * delicate rising perlage. Smoothly transitions between red and white wine.
 */

const BUBBLE_COUNT = 34;

const PALETTES = {
  red: {
    topGlass0: [42, 4, 13],
    topGlass1: [68, 8, 21],
    liquid0: [154, 20, 44],
    liquid1: [102, 10, 26],
    liquid2: [48, 3, 12],
    backWave: [122, 14, 34, 0.72],
    crestStroke: [255, 175, 195, 0.34],
    highlightAlpha: 0.14,
    bubbleAlphaScale: 0.45,
    bubbleTint: [255, 224, 232]
  },
  white: {
    topGlass0: [252, 246, 218],
    topGlass1: [244, 230, 174],
    liquid0: [245, 221, 118],
    liquid1: [218, 178, 54],
    liquid2: [168, 122, 18],
    backWave: [232, 199, 86, 0.72],
    crestStroke: [255, 255, 255, 0.68],
    highlightAlpha: 0.24,
    bubbleAlphaScale: 1.0,
    bubbleTint: [255, 254, 245]
  }
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpRgb(c0, c1, t) {
  const r = Math.round(lerp(c0[0], c1[0], t));
  const g = Math.round(lerp(c0[1], c1[1], t));
  const b = Math.round(lerp(c0[2], c1[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

function lerpRgba(c0, c1, t) {
  const r = Math.round(lerp(c0[0], c1[0], t));
  const g = Math.round(lerp(c0[1], c1[1], t));
  const b = Math.round(lerp(c0[2], c1[2], t));
  const a = lerp(c0[3], c1[3], t).toFixed(3);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function createBubbleSeeds() {
  const seeds = [];
  for (let index = 0; index < BUBBLE_COUNT; index += 1) {
    const s = index + 1;
    const hash = (factor) => {
      const v = Math.sin(s * factor) * 43758.5453;
      return v - Math.floor(v);
    };
    seeds.push({
      xRatio: 0.05 + hash(12.9898) * 0.9,
      radius: 1.4 + hash(78.233) * 3.1,
      speed: 0.035 + hash(39.346) * 0.085,
      offset: hash(93.989),
      opacity: 0.14 + hash(51.123) * 0.34,
      wobbleFreq: 0.8 + hash(21.456) * 1.5,
      wobbleAmp: 1.5 + hash(67.891) * 4.0,
      phase: hash(17.321) * Math.PI * 2
    });
  }
  return seeds;
}

function drawLiquidWave(ctx, width, height, surfaceY, phase, amplitude, waves, fillStyle, strokeStyle = null) {
  const steps = 64;
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, surfaceY);
  for (let step = 0; step <= steps; step += 1) {
    const t = step / steps;
    const x = t * width;
    const primary = Math.sin(t * Math.PI * waves + phase) * amplitude;
    const secondary = Math.cos(t * Math.PI * (waves * 2 + 1) - phase * 0.65) * (amplitude * 0.42);
    ctx.lineTo(x, surfaceY + primary + secondary);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();

  if (strokeStyle) {
    ctx.beginPath();
    for (let step = 0; step <= steps; step += 1) {
      const t = step / steps;
      const x = t * width;
      const primary = Math.sin(t * Math.PI * waves + phase) * amplitude;
      const secondary = Math.cos(t * Math.PI * (waves * 2 + 1) - phase * 0.65) * (amplitude * 0.42);
      if (step === 0) ctx.moveTo(x, surfaceY + primary + secondary);
      else ctx.lineTo(x, surfaceY + primary + secondary);
    }
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/**
 * Starts the animated wine background on the given canvas element and returns
 * a controller to smoothly switch between "red" and "white" wine themes.
 * @param {HTMLCanvasElement} canvas
 * @param {"red"|"white"} [initialColor="red"]
 */
export function initWineBackground(canvas, initialColor = "red") {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { setWineColor() {} };

  const seeds = createBubbleSeeds();
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let width = 0;
  let height = 0;
  let rafId = null;
  let startTime = null;
  let mix = initialColor === "white" ? 1 : 0; // 0 = red, 1 = white
  let targetMix = mix;
  let transitionStart = null;
  let transitionFrom = mix;
  const TRANSITION_MS = 450;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (motionQuery.matches) draw(0);
  }

  function updateMix(nowMs) {
    if (transitionStart == null) return;
    const progress = Math.min(1, (nowMs - transitionStart) / TRANSITION_MS);
    const eased = progress * progress * (3 - 2 * progress);
    mix = lerp(transitionFrom, targetMix, eased);
    if (progress >= 1) {
      mix = targetMix;
      transitionStart = null;
    }
  }

  function draw(elapsed) {
    if (width <= 0 || height <= 0) return;
    const w = width;
    const h = height;
    const t = mix;

    // 1. Upper glass rim region above the wine meniscus
    const surfaceY = Math.min(138, Math.max(82, h * 0.14));
    const topGrad = ctx.createLinearGradient(0, 0, 0, surfaceY + 24);
    topGrad.addColorStop(0, lerpRgb(PALETTES.red.topGlass0, PALETTES.white.topGlass0, t));
    topGrad.addColorStop(1, lerpRgb(PALETTES.red.topGlass1, PALETTES.white.topGlass1, t));
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Back meniscus wave (gives liquid depth)
    const waveCount = Math.max(2, Math.min(5, Math.floor(w / 220)));
    drawLiquidWave(
      ctx,
      w,
      h,
      surfaceY - 4,
      elapsed * 0.55 + 1.4,
      6.5,
      waveCount,
      lerpRgba(PALETTES.red.backWave, PALETTES.white.backWave, t)
    );

    // 3. Main wine body gradient
    const liquidGrad = ctx.createLinearGradient(0, surfaceY, 0, h);
    liquidGrad.addColorStop(0, lerpRgb(PALETTES.red.liquid0, PALETTES.white.liquid0, t));
    liquidGrad.addColorStop(0.48, lerpRgb(PALETTES.red.liquid1, PALETTES.white.liquid1, t));
    liquidGrad.addColorStop(1, lerpRgb(PALETTES.red.liquid2, PALETTES.white.liquid2, t));

    drawLiquidWave(
      ctx,
      w,
      h,
      surfaceY + 2,
      elapsed * 0.72,
      5.5,
      waveCount + 1,
      liquidGrad,
      lerpRgba(PALETTES.red.crestStroke, PALETTES.white.crestStroke, t)
    );

    // 4. Subtle glass highlight streak on the left
    const highlightAlpha = lerp(PALETTES.red.highlightAlpha, PALETTES.white.highlightAlpha, t);
    const highlight = ctx.createLinearGradient(0, 0, w * 0.28, 0);
    highlight.addColorStop(0, `rgba(255, 255, 255, ${highlightAlpha.toFixed(3)})`);
    highlight.addColorStop(0.35, `rgba(255, 255, 255, ${(highlightAlpha * 0.28).toFixed(3)})`);
    highlight.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = highlight;
    ctx.fillRect(0, 0, w, h);

    // 5. Delicate rising perlage (crisp in white wine, subtle glints in red wine)
    const alphaScale = lerp(PALETTES.red.bubbleAlphaScale, PALETTES.white.bubbleAlphaScale, t);
    const br = Math.round(lerp(PALETTES.red.bubbleTint[0], PALETTES.white.bubbleTint[0], t));
    const bg = Math.round(lerp(PALETTES.red.bubbleTint[1], PALETTES.white.bubbleTint[1], t));
    const bb = Math.round(lerp(PALETTES.red.bubbleTint[2], PALETTES.white.bubbleTint[2], t));

    for (const bubble of seeds) {
      const progress = (elapsed * bubble.speed + bubble.offset) % 1;
      const y = h - progress * (h - surfaceY - 12);
      const sway = Math.sin(elapsed * bubble.wobbleFreq + bubble.phase) * bubble.wobbleAmp;
      const x = bubble.xRatio * w + sway;
      const opacity = bubble.opacity * alphaScale;

      ctx.beginPath();
      ctx.arc(x, y, bubble.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${br}, ${bg}, ${bb}, ${opacity.toFixed(3)})`;
      ctx.fill();
    }
  }

  function frame(timestamp) {
    if (startTime == null) startTime = timestamp;
    updateMix(timestamp);
    draw((timestamp - startTime) / 1000);
    rafId = window.requestAnimationFrame(frame);
  }

  function start() {
    resize();
    if (motionQuery.matches) {
      if (rafId != null) window.cancelAnimationFrame(rafId);
      rafId = null;
      mix = targetMix;
      transitionStart = null;
      draw(0);
    } else if (rafId == null) {
      rafId = window.requestAnimationFrame(frame);
    }
  }

  function setWineColor(nextColor) {
    const nextTarget = nextColor === "white" ? 1 : 0;
    if (nextTarget === targetMix) return;
    targetMix = nextTarget;
    if (motionQuery.matches) {
      mix = targetMix;
      transitionStart = null;
      draw(0);
    } else {
      transitionFrom = mix;
      transitionStart = performance.now();
    }
  }

  resize();
  start();
  window.addEventListener("resize", resize);
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(resize).observe(canvas);
  }
  motionQuery.addEventListener?.("change", start);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (rafId != null) window.cancelAnimationFrame(rafId);
      rafId = null;
    } else {
      start();
    }
  });

  return { setWineColor };
}
