// What the wall shows, where, and from which side you see it.
// k is the shape number in the height shader. wide/tall are [x, y, width, height, how far it stands out]
// as parts of the visible wall, for landscape and portrait screens.
// near is how close you stand on the project's own page (1 is the distance on the home page).
export const SCENES = [
  { name: 'face', near: 0.9, k: 2, yaw: 0.44, pitch: 0.06, wide: [0.185, -0.045, 1.1, 1.1, 0.215], tall: [0, 0.175, 1.3, 1.3, 0.2] },
  { name: 'glasses', near: 0.88, k: 2, yaw: -0.4, pitch: -0.1, wide: [0.185, -0.045, 1.1, 1.1, 0.215], tall: [0, 0.175, 1.3, 1.3, 0.2] },
  { name: 'voice', near: 0.93, k: 3, yaw: 0.34, pitch: 0.3, wide: [0.215, 0.02, 1.04, 0.56, 0.19], tall: [0, 0.19, 1.16, 0.8, 0.22] },
  { name: 'book', near: 0.92, k: 4, yaw: -0.42, pitch: -0.2, wide: [0.21, 0, 1.0, 0.82, 0.19], tall: [0, 0.19, 1.02, 0.86, 0.2] },
  { name: 'net', near: 0.95, k: 5, yaw: 0.38, pitch: -0.26, wide: [0.225, 0, 0.98, 0.78, 0.17], tall: [0, 0.19, 1.06, 0.92, 0.2] },
  { name: 'word', near: 1, k: 6, yaw: -0.24, pitch: 0.24, wide: [0.215, 0.09, 0.96, 0.48, 0.22], tall: [0, 0.17, 1.0, 0.5, 0.27] },
];

export const ease = (t) => {
  t = Math.max(0, Math.min(1, t));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const mix = (a, b, t) => a + (b - a) * t;

// The wall on its way from scene a to scene b, f from 0 to 1.
export function between(a, b, f, W, H, pin) {
  const tall = W < H * 0.95 || W < 760;
  const vw = W / pin, vh = H / pin;
  const A = SCENES[a], B = SCENES[b];
  const e = ease((f - 0.18) / 0.64);
  const box = (s) => {
    const r = tall ? s.tall : s.wide, u = tall ? vw : vh;
    return { rect: [r[0] * vw, r[1] * vh, r[2] * u, r[3] * u], amp: r[4] * u };
  };
  const p = box(A), q = box(B);
  const bothFaces = A.k === 2 && B.k === 2; // then only the glasses rise or sink
  const worn = (i) => (SCENES[i].name === 'face' ? 0 : 1);
  return {
    kind: [A.k, B.k], rectA: p.rect, rectB: q.rect,
    amp: mix(p.amp, q.amp, e), mixT: bothFaces ? 0 : e,
    fold: bothFaces ? mix(worn(a), worn(b), e) : A.k === 2 ? worn(a) : worn(b),
    yaw: mix(A.yaw, B.yaw, e) * (tall ? 0.9 : 1), pitch: mix(A.pitch, B.pitch, e),
  };
}
