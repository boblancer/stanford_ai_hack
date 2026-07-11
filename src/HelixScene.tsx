import { Suspense, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Billboard, Sphere, Text } from '@react-three/drei'
import { useReducedMotion } from 'framer-motion'
import * as THREE from 'three'
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js'

type Vec3 = [number, number, number]

const CANDY = ['#ff7c98', '#5ecfb4', '#f5c04a', '#8a7bf0']
const BASES = ['A', 'T', 'C', 'G']
const STRANDS = [
  { sign: 1, color: '#ff91a6' },
  { sign: -1, color: '#91a9ff' },
] as const
const glossy = { roughness: .2, metalness: 0, clearcoat: 1, clearcoatRoughness: .1 }

const TURNS = 23, HELIX_R = 1.62, STRAND_R = .34, RUNG_R = .14

// Keeps the organic deformation identical between renders and devices.
function seededRandom(seed: number) {
  return {
    random() {
      seed |= 0
      seed = seed + 0x6D2B79F5 | 0
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
      return ((t ^ t >>> 14) >>> 0) / 4294967296
    },
  }
}

function Helix() {
  const group = useRef<THREE.Group>(null)
  const reduced = useReducedMotion()
  const { pointer } = useThree()

  const { curves, strandGeometries, rungs } = useMemo(() => {
    const noise = new SimplexNoise(seededRandom(8371))
    const at = (s: number, sign: number) => {
      const u = s / TURNS
      // Low-frequency shared offsets create the broad, intentional bends seen
      // in sculpted 3D artwork while keeping both strands structurally paired.
      const macroS = Math.sin((u - .5) * Math.PI * 2.15) * .46
      const bendX = macroS + noise.noise3d(s * .07, 1.7, .3) * .3
      const bendZ = Math.sin((u - .5) * Math.PI * 1.35) * .2 + noise.noise3d(s * .055, 4.2, .8) * .23
      const bendY = noise.noise3d(s * .045, 8.1, .1) * .11

      // Each rail gets correlated but non-mirrored variation. This preserves the
      // DNA relationship while avoiding two mechanically identical spirals.
      const railKey = sign > 0 ? 12.7 : 29.3
      const sharedRadius = noise.noise3d(s * .13, 7.1, .5) * .045
      const railRadius = noise.noise3d(s * .105, railKey, 1.4) * .055
      const radius = HELIX_R * (1 + sharedRadius + railRadius)
      const sharedPhase = noise.noise3d(s * .09, 2.4, .7) * .11
      const railPhase = noise.noise3d(s * .075, railKey, 3.1) * .075
      const phase = s * .55 + sharedPhase + railPhase + (sign < 0 ? Math.PI : 0)
      const squash = 1 + noise.noise3d(s * .08, railKey, 5.2) * .055
      const railDriftX = noise.noise3d(s * .06, railKey, 7.4) * .07
      const railDriftY = noise.noise3d(s * .055, railKey, 9.8) * .065

      return new THREE.Vector3(
        bendX + Math.cos(phase) * radius + railDriftX,
        (s - TURNS / 2) * .45 + bendY + railDriftY,
        bendZ + Math.sin(phase) * radius * squash,
      )
    }
    const curves = STRANDS.map(({ sign }) =>
      new THREE.CatmullRomCurve3(Array.from({ length: 110 }, (_, i) => at(i / 109 * TURNS, sign)), false, 'centripetal'))

    // TubeGeometry has a fixed radius. Scaling every sampled ring around its
    // curve center gives each rail a slow, sculpted thickness variation.
    const strandGeometries = curves.map((curve, railIndex) => {
      const tubularSegments = 220
      const radialSegments = 16
      const geometry = new THREE.TubeGeometry(curve, tubularSegments, STRAND_R, radialSegments, false)
      const positions = geometry.attributes.position as THREE.BufferAttribute
      const center = new THREE.Vector3()
      const vertex = new THREE.Vector3()
      for (let ring = 0; ring <= tubularSegments; ring++) {
        curve.getPointAt(ring / tubularSegments, center)
        const scale = 1 + noise.noise3d(ring * .025, 41 + railIndex * 17, 2.7) * .055
        for (let side = 0; side <= radialSegments; side++) {
          const index = ring * (radialSegments + 1) + side
          vertex.fromBufferAttribute(positions, index)
          vertex.sub(center).multiplyScalar(scale).add(center)
          positions.setXYZ(index, vertex.x, vertex.y, vertex.z)
        }
      }
      positions.needsUpdate = true
      geometry.computeVertexNormals()
      return geometry
    })
    const up = new THREE.Vector3(0, 1, 0)
    const rungs = Array.from({ length: TURNS + 1 }, (_, i) => {
      const p1 = at(i, 1), p2 = at(i, -1)
      const dir = p2.clone().sub(p1).normalize()
      const len = p1.distanceTo(p2)
      return {
        quat: new THREE.Quaternion().setFromUnitVectors(up, dir),
        // two candy-colored halves meeting at the midpoint, like base pairs
        halves: [0, 1].map(h => ({
          center: p1.clone().addScaledVector(dir, len * (.25 + h * .5)),
          color: CANDY[(i + h * 2) % 4],
        })),
        cylLen: len / 2 - RUNG_R * 2,
        thickness: 1 + noise.noise3d(i * .37, 5.3, 1.1) * .055,
        letter: i % 3 === 1 ? { char: BASES[Math.floor(i / 3) % 4], pos: p1.clone().addScaledVector(dir, len * .3) } : null,
      }
    })
    return { curves, strandGeometries, rungs }
  }, [])

  useFrame((state, delta) => {
    if (!group.current || reduced) return
    group.current.rotation.y += delta * .105
    group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, pointer.y * .035 - .08, .03)
    group.current.rotation.z = THREE.MathUtils.lerp(group.current.rotation.z, -.24 - pointer.x * .025, .03)
    group.current.position.y = Math.sin(state.clock.elapsedTime * .5) * .1
  })

  return <group ref={group} rotation={[-.08, .12, -.24]} scale={1.02}>
    {STRANDS.map(({ color }, i) => <group key={color}>
      <mesh geometry={strandGeometries[i]} castShadow receiveShadow><meshPhysicalMaterial color={color} {...glossy}/></mesh>
      {[0, 1].map(t => <Sphere key={t} args={[STRAND_R, 20, 20]} position={curves[i].getPoint(t)}>
        <meshPhysicalMaterial color={color} {...glossy}/>
      </Sphere>)}
    </group>)}
    {rungs.map(({ quat, halves, cylLen, thickness, letter }, i) => <group key={i}>
      {halves.map(({ center, color }, j) => <mesh key={j} position={center} quaternion={quat} scale={[thickness, 1, thickness]} castShadow receiveShadow>
        <capsuleGeometry args={[RUNG_R, cylLen, 6, 14]}/><meshPhysicalMaterial color={color} {...glossy}/>
      </mesh>)}
      {letter && <Billboard position={letter.pos}>
        <Text position={[0, 0, .16]} fontSize={.32} color="white" characters="ATCG" anchorX="center" anchorY="middle">{letter.char}</Text>
      </Billboard>}
    </group>)}
  </group>
}

export default function HelixScene() {
  return <div className="scene" aria-hidden="true"><Canvas shadows={{type: THREE.PCFSoftShadowMap}} camera={{position: [0, 0, 14.8], fov: 41}} dpr={[1, 1.5]} gl={{alpha: true, antialias: true, powerPreference: 'high-performance'}}>
    <ambientLight intensity={.78}/>
    <hemisphereLight args={['#ffffff', '#b7b2e8', .62]}/>
    <directionalLight
      castShadow
      position={[-5.5, 7.5, 9]}
      intensity={5.4}
      shadow-mapSize-width={1024}
      shadow-mapSize-height={1024}
      shadow-camera-left={-5}
      shadow-camera-right={5}
      shadow-camera-top={7}
      shadow-camera-bottom={-7}
      shadow-camera-near={1}
      shadow-camera-far={24}
      shadow-bias={-.00025}
      shadow-normalBias={.025}
    />
    <pointLight position={[-4, -2, 5]} color="#ffb3c6" intensity={13}/>
    <pointLight position={[4, 1, -4]} color="#b8c7ff" intensity={8}/>
    <Suspense fallback={null}><Helix/></Suspense>
  </Canvas></div>
}
