// What the warp shares with the scenes and the HUD while it plays (research R3): the Observatory
// camera's tilt up during the launch, and a skip for the Observatory button. Written by the
// stage's warp channel, read in the scenes' frames.
export const warpShared: { tilt: number; skip: () => void } = { tilt: 0, skip: () => {} }
