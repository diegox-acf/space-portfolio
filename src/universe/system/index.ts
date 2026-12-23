// The System chunk's entry (research R1, D-080): imported at idle once the hero is ready, so the
// hero's own files never carry it. Nothing here touches WebGL, `window` or `document` at module
// scope. The finalize step finds the System's chunks by the marker below (contracts/commands.md).
export const SYSTEM_MARKER = 'sp:system-entry'

export { SystemScene, type SystemSceneProps } from './scene.tsx'
export { SystemHud, type HudActions } from './hud/hud.tsx'
