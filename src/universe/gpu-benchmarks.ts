// Where detect-gpu's benchmark data is served from: our own domain, never unpkg.com (D-062).
// The build copies it there (scripts/copy-gpu-benchmarks.ts); a unit test keeps the version in
// step with the installed detect-gpu.
export const DETECT_GPU_VERSION = '5.0.70'

export const BENCHMARKS_URL = `/gpu-benchmarks/${DETECT_GPU_VERSION}`
