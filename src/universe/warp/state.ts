// What the warp shares with the scenes and the HUD while it plays (research R3): the Observatory
// camera's tilt up during the launch, and a skip for the Observatory button. Written by the
// stage's warp channel, read in the scenes' frames. The other way round, the System says where the
// waiting ship points, for the rocket that flies ahead to it (feature 008).
export const warpShared: { tilt: number; skip: () => void; heading: number | null } = {
  tilt: 0,
  skip: () => {},
  heading: null,
}
