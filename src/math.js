(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.BonsaiApp = root.BonsaiApp || {};
  root.BonsaiApp.Math2D = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";

  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function invLerp(a, b, value) {
    if (Math.abs(b - a) < 1e-9) return 0;
    return clamp((value - a) / (b - a), 0, 1);
  }

  function approxEqual(a, b, eps = 1e-4) {
    return Math.abs(a - b) <= eps;
  }

  function vec(x = 0, y = 0) {
    return { x, y };
  }

  function add(a, b) {
    return { x: a.x + b.x, y: a.y + b.y };
  }

  function sub(a, b) {
    return { x: a.x - b.x, y: a.y - b.y };
  }

  function scale(v, s) {
    return { x: v.x * s, y: v.y * s };
  }

  function dot(a, b) {
    return a.x * b.x + a.y * b.y;
  }

  function lenSq(v) {
    return v.x * v.x + v.y * v.y;
  }

  function len(v) {
    return Math.hypot(v.x, v.y);
  }

  function normalize(v) {
    const length = Math.hypot(v.x, v.y);
    if (length < 1e-9) return { x: 0, y: 0 };
    return { x: v.x / length, y: v.y / length };
  }

  function distSq(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return dx * dx + dy * dy;
  }

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  /**
   * Returns closest point on segment AB to point P along with unit outward normal.
   */
  function closestPointOnSegment(p, a, b) {
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const abLenSq = abx * abx + aby * aby;
    let t = 0;
    if (abLenSq > 1e-9) {
      t = clamp(((p.x - a.x) * abx + (p.y - a.y) * aby) / abLenSq, 0, 1);
    }
    const cx = a.x + abx * t;
    const cy = a.y + aby * t;
    const dx = p.x - cx;
    const dy = p.y - cy;
    const dSq = dx * dx + dy * dy;
    const d = Math.sqrt(dSq);
    let nx = 0;
    let ny = -1;
    if (d > 1e-9) {
      nx = dx / d;
      ny = dy / d;
    } else if (abLenSq > 1e-9) {
      const segLen = Math.sqrt(abLenSq);
      nx = -aby / segLen;
      ny = abx / segLen;
    }
    return { x: cx, y: cy, t, distSq: dSq, dist: d, nx, ny };
  }

  function circleIntersectsSegment(center, radius, a, b) {
    const closest = closestPointOnSegment(center, a, b);
    if (closest.dist > radius) {
      return { hit: false, point: closest, normal: { x: closest.nx, y: closest.ny }, penetration: 0, t: closest.t };
    }
    return {
      hit: true,
      point: { x: closest.x, y: closest.y },
      normal: { x: closest.nx, y: closest.ny },
      penetration: radius - closest.dist,
      t: closest.t
    };
  }

  /**
   * Reflects velocity vector v across unit normal n: v' = v - 2(v·n)n.
   */
  function reflectVelocity(velocity, normal) {
    const n = normalize(normal);
    const vn = dot(velocity, n);
    return {
      x: velocity.x - 2 * vn * n.x,
      y: velocity.y - 2 * vn * n.y
    };
  }

  /**
   * Intersects ray (origin + t * dir, t >= 0) with segment AB (u in [0, 1]).
   */
  function raySegmentIntersect(origin, dir, a, b) {
    const sx = b.x - a.x;
    const sy = b.y - a.y;
    const denom = dir.x * sy - dir.y * sx;
    if (Math.abs(denom) < 1e-9) {
      return { hit: false };
    }
    const qpx = a.x - origin.x;
    const qpy = a.y - origin.y;
    const t = (qpx * sy - qpy * sx) / denom;
    const u = (qpx * dir.y - qpy * dir.x) / denom;
    if (t < 1e-4 || u < 0 || u > 1) {
      return { hit: false };
    }
    const segLen = Math.hypot(sx, sy);
    let nx = -sy / (segLen || 1);
    let ny = sx / (segLen || 1);
    if (nx * dir.x + ny * dir.y > 0) {
      nx = -nx;
      ny = -ny;
    }
    return {
      hit: true,
      t,
      u,
      point: { x: origin.x + dir.x * t, y: origin.y + dir.y * t },
      normal: { x: nx, y: ny }
    };
  }

  function circleIntersectsCircle(a, ra, b, rb) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy);
    const sum = ra + rb;
    if (d > sum) {
      return { hit: false, dist: d, nx: 0, ny: 0, overlap: 0 };
    }
    const nx = d > 1e-9 ? dx / d : 1;
    const ny = d > 1e-9 ? dy / d : 0;
    return { hit: true, dist: d, nx, ny, overlap: sum - d };
  }

  return {
    clamp,
    lerp,
    invLerp,
    approxEqual,
    vec,
    add,
    sub,
    scale,
    dot,
    lenSq,
    len,
    normalize,
    distSq,
    dist,
    closestPointOnSegment,
    circleIntersectsSegment,
    reflectVelocity,
    raySegmentIntersect,
    circleIntersectsCircle
  };
});
