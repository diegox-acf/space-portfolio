'use client'

// The System scene (US1, research R7): the solar system built from the content, the ship waiting by
// the sun, the camera following it, and the labels layer. It registers its frame with the stage's
// one driver (research R2) and frees every geometry and material on unmount (FR-003).
import { useThree } from '@react-three/fiber'
import { useEffect, useRef, type RefObject } from 'react'
import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import { experiments, extras, projects, roles } from '../../../content/index.ts'
import { motion } from '../../../tokens/generated/tokens.ts'
import { reducedMotion } from '../../plain/motion-preference.ts'
import { journeyStore } from '../../state/journey-store.ts'
import type { RunningTier } from '../../state/universe-types.ts'
import { createCameraRig, snapCamera, stepCamera } from '../logic/cameras.ts'
import { stepFlight } from '../logic/flight.ts'
import { buildWorld, type Destination } from '../logic/world.ts'
import type { Stage } from '../stage-driver.ts'
import { buildSystemWorld } from './assemble.ts'
import { NOZZLE } from './ship.ts'
import { resetRuntime, START } from './runtime.ts'
import { createLabels } from './labels.ts'

export interface SystemSceneProps {
  tier: RunningTier
  stage: Stage
  labels: RefObject<HTMLDivElement | null>
  /** The System has drawn its first frame: the warp may reveal it. */
  onDrawn: () => void
}

/** The camera the Observatory set up, put back when the System unmounts. */
interface CameraBefore {
  fov: number
  near: number
  far: number
}

export function SystemScene({ tier, stage, labels, onDrawn }: SystemSceneProps) {
  const get = useThree((state) => state.get)
  const size = useThree((state) => state.size)
  const dpr = useThree((state) => state.viewport.dpr)
  const drawnRef = useRef(onDrawn)
  useEffect(() => {
    drawnRef.current = onDrawn
  }, [onDrawn])
  const controls = useRef<{ relayout: () => void; setTier: (tier: RunningTier) => void } | null>(
    null,
  )
  const startTier = useRef(tier)

  useEffect(() => {
    const { gl, scene, advance } = get()
    const camera = get().camera as PerspectiveCamera
    const before: CameraBefore = { fov: camera.fov, near: camera.near, far: camera.far }
    camera.near = 0.1
    camera.far = 600
    const destinations: Destination[] = buildWorld({ projects, experiments, extras, roles })
    const world = buildSystemWorld(destinations, startTier.current)
    scene.add(world.root)
    const runtime = resetRuntime()
    runtime.placed = world.placed
    const flight = runtime.flight
    const rig = createCameraRig()
    snapCamera(rig, journeyStore().getState().camera, flight)
    const labelLayer = labels.current
    const tags = labelLayer ? createLabels(labelLayer, destinations) : null
    const tip = new Vector3()
    const point = new Vector3()
    let orbitTime = 0
    let time = 0
    let width = 1
    let height = 1
    let drawn = false
    let snaps = runtime.snaps

    const relayout = () => {
      const { size: area, viewport } = get()
      width = Math.max(1, area.width)
      height = Math.max(1, area.height)
      world.stars.setPixelRatio(viewport.dpr)
      world.exhaust.setScale(
        viewport.dpr,
        height / 2 / Math.tan(MathUtils.degToRad(motion.cameras.fov / 2)),
      )
      stage.invalidate()
    }
    controls.current = {
      relayout,
      setTier: (next) => {
        world.setTier(next)
        stage.invalidate()
      },
    }

    const unregister = stage.register({
      continuous: true,
      frame: (now, delta) => {
        const reduced = reducedMotion()
        const journey = journeyStore().getState()
        const moving = journey.phase !== 'parked'
        const dt = moving ? delta : 0
        orbitTime += dt * (reduced ? motion.orbits.reduced : 1)
        time += dt
        world.place(orbitTime, { dt, time, reduced, camera }, flight)
        if (moving) stepFlight(flight, dt, world.colliders, reduced)

        // The ship on the plane, banked into turns, its flame scaled with thrust.
        const ship = world.ship
        ship.object.position.set(flight.x, 0, flight.z)
        ship.object.rotation.y = flight.heading
        ship.roll.rotation.z = reduced ? 0 : flight.bank
        const thrusting = flight.input.thrust > 0
        const flame = thrusting ? (flight.input.boost ? 1.6 : 1.1) : 0.45
        ship.flame.scale.set(1, 1, reduced ? flame : flame * (1 + Math.sin(time * 22) * 0.12))
        tip.set(0, 0, NOZZLE).applyQuaternion(ship.object.quaternion)
        tip.multiplyScalar(ship.object.scale.x).add(ship.object.position)
        world.exhaust.step(dt, thrusting && !reduced, tip)

        // The camera follows the view the visitor picked (D-073).
        if (runtime.snaps !== snaps) {
          snaps = runtime.snaps
          snapCamera(rig, journey.camera, flight)
        } else stepCamera(rig, journey.camera, flight, dt, reduced)
        camera.position.set(rig.px, rig.py, rig.pz)
        camera.up.set(0, 1, 0)
        camera.lookAt(rig.lx, rig.ly, rig.lz)
        if (Math.abs(camera.fov - rig.fov) > 0.01 || camera.aspect !== width / height) {
          camera.fov = rig.fov
          camera.aspect = width / height
          camera.updateProjectionMatrix()
        }
        advance(now)
        tags?.place(camera, world.placed, flight, width, height, point)
        if (!drawn) {
          drawn = true
          drawnRef.current()
        }
      },
    })

    return () => {
      unregister()
      controls.current = null
      tags?.dispose()
      scene.remove(world.root)
      world.dispose()
      gl.renderLists.dispose()
      camera.fov = before.fov
      camera.near = before.near
      camera.far = before.far
      camera.up.set(0, 1, 0)
      camera.position.set(0, 0, 0)
      camera.rotation.set(0, 0, 0)
      camera.updateProjectionMatrix()
    }
  }, [get, stage, labels])

  useEffect(() => controls.current?.relayout(), [size, dpr])

  useEffect(() => {
    if (tier === startTier.current) return
    startTier.current = tier
    controls.current?.setTier(tier)
  }, [tier])

  return null
}

export { START }
