export interface StemPlacement {
  index: number;
  headPosition: [number, number, number];
  tiltX: number;
  tiltZ: number;
  yaw: number;
  height: number;
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5)); // ~2.39996 rad

/**
 * Arranges N flower stems in a lush natural bouquet dome using golden-angle phyllotaxis.
 * Guarantees distinct, non-overlapping head centers for 1..15 stems.
 */
export function computeBouquetStemLayout(count: number): StemPlacement[] {
  if (count <= 0) return [];
  const placements: StemPlacement[] = [];
  const maxSpread = 0.28;

  for (let i = 0; i < count; i++) {
    if (i === 0) {
      placements.push({
        index: 0,
        headPosition: [0, 0.56, 0],
        tiltX: 0,
        tiltZ: 0,
        yaw: 0,
        height: 0.56,
      });
      continue;
    }

    const ratio = Math.sqrt(i / Math.max(count, 4));
    const radius = 0.085 + ratio * (maxSpread - 0.085);
    const angle = i * GOLDEN_ANGLE;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    // Slight dome curvature: center stems stand slightly taller than outer stems
    const height = 0.55 - ratio * 0.11;
    // Tilt outward proportionally to radial offset
    const tiltZ = -x * 1.15;
    const tiltX = z * 1.15;

    placements.push({
      index: i,
      headPosition: [Number(x.toFixed(4)), Number(height.toFixed(4)), Number(z.toFixed(4))],
      tiltX: Number(tiltX.toFixed(4)),
      tiltZ: Number(tiltZ.toFixed(4)),
      yaw: Number((angle % (Math.PI * 2)).toFixed(4)),
      height: Number(height.toFixed(4)),
    });
  }

  return placements;
}
