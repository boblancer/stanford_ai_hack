import { Suspense, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { Billboard, OrbitControls, Sphere, Text } from '@react-three/drei'
import * as THREE from 'three'

type Vec3 = [number, number, number]
type Element = 'C' | 'O' | 'N' | 'H'
type Atom = { element: Element; position: Vec3; charge?: 'positive' | 'negative' }
type Bond = { from: number; to: number; order?: 1 | 2 }
type Model = { atoms: Atom[]; bonds: Bond[]; scale?: number }

const colors: Record<Element, string> = { C: '#58616f', O: '#df4354', N: '#2868bd', H: '#f2f4f7' }
const radii: Record<Element, number> = { C: .48, O: .52, N: .51, H: .34 }

function cookingOilModel(): Model {
  const atoms: Atom[] = []
  const bonds: Bond[] = []
  const add = (element: Element, position: Vec3, charge?: Atom['charge']) => (atoms.push({ element, position, charge }), atoms.length - 1)
  const backbone = [1.35, 0, -1.35].map(y => add('C', [-2.7, y, 0]))
  backbone.slice(1).forEach((index, i) => bonds.push({ from: backbone[i], to: index }))

  backbone.forEach((backboneIndex, row) => {
    const y = 1.35 - row * 1.35
    const esterO = add('O', [-1.9, y, 0], 'negative')
    const carbonyl = add('C', [-1.15, y, 0])
    const carbonylO = add('O', [-1.15, y + .52, .25], 'negative')
    bonds.push({ from: backboneIndex, to: esterO }, { from: esterO, to: carbonyl }, { from: carbonyl, to: carbonylO, order: 2 })
    let previous = carbonyl
    for (let i = 0; i < 7; i++) {
      const carbon = add('C', [-.35 + i * .72, y + (i % 2 ? -.22 : .22), (row - 1) * .28])
      bonds.push({ from: previous, to: carbon })
      previous = carbon
    }
  })
  return { atoms, bonds, scale: .7 }
}

const models: Record<string, Model> = {
  water: {
    atoms: [
      { element: 'O', position: [0, .3, 0], charge: 'negative' },
      { element: 'H', position: [-.95, -.43, 0], charge: 'positive' },
      { element: 'H', position: [.95, -.43, 0], charge: 'positive' },
    ], bonds: [{ from: 0, to: 1 }, { from: 0, to: 2 }], scale: 1.15,
  },
  co2: {
    atoms: [
      { element: 'O', position: [-1.5, 0, 0], charge: 'negative' },
      { element: 'C', position: [0, 0, 0], charge: 'positive' },
      { element: 'O', position: [1.5, 0, 0], charge: 'negative' },
    ], bonds: [{ from: 0, to: 1, order: 2 }, { from: 1, to: 2, order: 2 }],
  },
  ammonia: {
    atoms: [
      { element: 'N', position: [0, .55, 0], charge: 'negative' },
      { element: 'H', position: [-1, -.55, .55], charge: 'positive' },
      { element: 'H', position: [1, -.55, .55], charge: 'positive' },
      { element: 'H', position: [0, -.55, -1], charge: 'positive' },
    ], bonds: [{ from: 0, to: 1 }, { from: 0, to: 2 }, { from: 0, to: 3 }],
  },
  methanol: {
    atoms: [
      { element: 'C', position: [-.7, 0, 0] },
      { element: 'O', position: [.75, .1, 0], charge: 'negative' },
      { element: 'H', position: [1.48, -.55, 0], charge: 'positive' },
      { element: 'H', position: [-1.15, .65, .78] },
      { element: 'H', position: [-1.15, .65, -.78] },
      { element: 'H', position: [-1.25, -.9, 0] },
    ], bonds: [{ from: 0, to: 1 }, { from: 1, to: 2 }, { from: 0, to: 3 }, { from: 0, to: 4 }, { from: 0, to: 5 }], scale: .9,
  },
  oil: cookingOilModel(),
}

function BondMesh({ start, end, order = 1 }: { start: Vec3; end: Vec3; order?: 1 | 2 }) {
  const { midpoint, quaternion, length } = useMemo(() => {
    const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end)
    const direction = b.clone().sub(a)
    return {
      midpoint: a.clone().add(b).multiplyScalar(.5),
      quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize()),
      length: direction.length(),
    }
  }, [start, end])
  const offsets = order === 2 ? [-.11, .11] : [0]
  return <group position={midpoint} quaternion={quaternion}>{offsets.map(offset => <mesh key={offset} position={[offset, 0, 0]} castShadow receiveShadow>
    <cylinderGeometry args={[.09, .09, length, 12]}/><meshStandardMaterial color="#aeb6c1" roughness={.35} metalness={.08}/>
  </mesh>)}</group>
}

function MoleculeModel({ id, charge, spin, zoom }: { id: string; charge: boolean; spin: number; zoom: number }) {
  const model = models[id] || models.water
  const scale = (model.scale || 1) * zoom
  return <group scale={scale} rotation={[.12, spin * Math.PI / 180, -.05]}>
    {model.bonds.map((bond, i) => <BondMesh key={i} start={model.atoms[bond.from].position} end={model.atoms[bond.to].position} order={bond.order}/>) }
    {model.atoms.map((atom, i) => <group key={i} position={atom.position}>
      <Sphere args={[radii[atom.element], 28, 28]} castShadow receiveShadow><meshPhysicalMaterial color={colors[atom.element]} roughness={.22} clearcoat={.75} clearcoatRoughness={.15}/></Sphere>
      {atom.element !== 'H' && <Billboard><Text position={[0, 0, radii[atom.element] + .02]} fontSize={.28} color="white" anchorX="center" anchorY="middle">{atom.element}</Text></Billboard>}
      {charge && atom.charge && <Billboard><Text position={[0, radii[atom.element] + .38, 0]} fontSize={.25} color={atom.charge === 'negative' ? '#d83049' : '#2867c7'} outlineWidth={.025} outlineColor="white">{atom.charge === 'negative' ? 'δ−' : 'δ+'}</Text></Billboard>}
    </group>)}
  </group>
}

export default function Molecule3D({ id, charge, spin, zoom }: { id: string; charge: boolean; spin: number; zoom: number }) {
  return <div className={`molecule-3d molecule-3d-${id}`} role="img" aria-label={`Interactive 3D model of ${id === 'oil' ? 'a simplified triglyceride-like cooking oil structure' : id}. Drag to rotate and scroll to zoom.`}>
    <Canvas shadows camera={{ position: [0, 0, id === 'oil' ? 8.2 : 6.2], fov: id === 'oil' ? 46 : 42 }} dpr={[1, 1.6]}>
      <color attach="background" args={['#f8faff']}/><ambientLight intensity={1.25}/><hemisphereLight args={['#ffffff', '#b8c3dc', 1.1]}/>
      <directionalLight castShadow position={[-4, 6, 8]} intensity={3.2}/><pointLight position={[4, -2, 5]} color="#d8d4ff" intensity={4}/>
      <Suspense fallback={null}><MoleculeModel id={id} charge={charge} spin={spin} zoom={zoom}/></Suspense>
      <OrbitControls enablePan={false} enableDamping dampingFactor={.08} minDistance={id === 'oil' ? 5.5 : 3.6} maxDistance={id === 'oil' ? 11 : 8}/>
    </Canvas>
    <span className="model-gesture">Drag to rotate · Scroll to zoom</span>
  </div>
}
