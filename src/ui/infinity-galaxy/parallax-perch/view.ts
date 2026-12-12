/** Horizontal cross-section of a vertical object in the hide's field of view. */
export interface Landmark {
  x: number;
  depth: number;
  width: number;
}
export function project(landmark: Landmark, eye: number) {
  const scale = 60 / landmark.depth;
  const centre = 50 + (landmark.x - eye) * scale;
  const half = (landmark.width * scale) / 2;
  return { left: centre - half, right: centre + half, centre };
}

/** Fraction of the target silhouette visible inside the window, after occlusion. */
export function visibleFraction(
  target: Landmark,
  posts: readonly Landmark[],
  eye: number,
) {
  const targetView = project(target, eye);
  const left = Math.max(0, targetView.left);
  const right = Math.min(100, targetView.right);
  if (right <= left) return 0;
  const covers = posts
    .filter((post) => post.depth < target.depth)
    .map((post) => project(post, eye))
    .filter((post) => post.right > left && post.left < right)
    .sort((a, b) => a.left - b.left);
  let edge = left;
  let visible = 0;
  for (const post of covers) {
    visible += Math.max(0, post.left - edge);
    edge = Math.max(edge, post.right);
    if (edge >= right) break;
  }
  visible += Math.max(0, right - edge);
  return visible / (targetView.right - targetView.left);
}

export const clearings = [
  {
    friend: { x: -0.8, depth: 8, width: 1.6 },
    flag: { x: 1.3, depth: 6, width: 0.8 },
    posts: [
      { x: -0.2, depth: 2, width: 0.65 },
      { x: 1.55, depth: 3, width: 0.7 },
    ],
  },
  {
    friend: { x: 1.2, depth: 9, width: 1.8 },
    flag: { x: -1.5, depth: 6, width: 0.8 },
    posts: [
      { x: 0.3, depth: 2.25, width: 0.72 },
      { x: -1.4, depth: 3, width: 0.8 },
    ],
  },
] as const;
export function canMarkView(clearing: (typeof clearings)[number], eye: number) {
  return [clearing.friend, clearing.flag].every(
    (target) => visibleFraction(target, clearing.posts, eye) >= 0.95,
  );
}
