// Feature 009, SC-001: NASA JPL Horizons, seen from the place, without the air's bending. Degrees from
// north through east, degrees above the horizon, and the lit part in per cent. Asked on 2026-12-28.
export const FROM_JPL = [
  {
    spot: { lat: -33.87, lon: 151.21 }, // Sydney
    time: Date.parse('2027-03-16T10:00:00Z'),
    seen: {
      Sun: [251.31, -22.69, 100],
      Moon: [340.93, 25.58, 58.2],
      Mercury: [222.0, -32.32, 53],
      Venus: [210.46, -34.88, 77.6],
      Mars: [35.05, 30.5, 97.3],
      Jupiter: [30.44, 33.97, 99.7],
      Saturn: [267.35, -10.75, 100],
    },
  },
  {
    spot: { lat: 40.42, lon: -3.7 }, // Madrid
    time: Date.parse('2027-01-20T21:00:00Z'),
    seen: {
      Sun: [279.18, -41.89, 100],
      Moon: [113.1, 63.51, 96],
      Mercury: [271.36, -31.19, 91.2],
      Venus: [354.03, -69.04, 58.5],
      Mars: [80.19, 6.36, 96.3],
      Jupiter: [87.85, 19.74, 99.9],
      Saturn: [251.98, 22.2, 99.8],
    },
  },
] as const
