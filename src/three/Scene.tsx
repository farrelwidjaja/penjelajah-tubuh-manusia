import { Canvas, type GLProps } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { useStore } from '../state/store.ts'
import { Body } from './Body.tsx'
import { Animator, BloodFlow, NerveImpulse, DigestBolus, LymphFlow, SenseSignal } from './Animator.tsx'
import { CameraRig } from './CameraRig.tsx'
import { LabelTracker } from './Labels.tsx'
import { SoftRenderer, setOwnerResolver } from './softRenderer.ts'

setOwnerResolver((o) => ((o as THREE.Mesh).material as THREE.Material | undefined)?.userData?.organ ?? null)

export function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

const softGl = (d: { canvas?: unknown }) => {
  const r = new SoftRenderer(d.canvas as HTMLCanvasElement)
  ;(window as unknown as { __soft: SoftRenderer }).__soft = r
  return r as unknown as THREE.WebGLRenderer
}

export function Scene({ soft }: { soft: boolean }) {
  const quality = useStore((s) => s.quality)
  const autoLevel = useStore((s) => s.autoLevel)
  const level = quality === 'otomatis' ? autoLevel : quality
  const dpr: [number, number] = level === 'rendah' ? [0.7, 1] : level === 'sedang' ? [1, 1.5] : [1, 2]
  const glProps: GLProps = soft ? (softGl as unknown as GLProps) : { antialias: level !== 'rendah', powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }
  return (
    <Canvas
      key={soft ? 'soft' : 'gl'}
      className="scene-canvas"
      dpr={dpr}
      gl={glProps}
      camera={{ fov: 34, near: 0.02, far: 40, position: [1, 1.2, 3.2] }}
      onCreated={() => useStore.setState({ ready: true })}
      onPointerMissed={(e) => {
        if (e.type !== 'click') return
        const s = useStore.getState()
        if (s.tour.active) return
        if (s.sheet === 'organ') s.select(null)
      }}
      aria-label="Model tubuh manusia 3D. Seret untuk memutar, cubit atau gulir untuk memperbesar."
    >
      <color attach="background" args={['#0d0b0a']} />
      {quality === 'otomatis' && !soft && (
        <PerformanceMonitor
          onDecline={() => useStore.setState({ autoLevel: 'rendah' })}
          onIncline={() => useStore.setState({ autoLevel: 'tinggi' })}
          flipflops={3}
          onFallback={() => useStore.setState({ autoLevel: 'rendah' })}
        />
      )}
      <hemisphereLight args={['#fff1e6', '#2a1a14', 0.9]} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[1.5, 2.5, 2.2]} intensity={1.9} color="#fff4ea" />
      <directionalLight position={[-2, 1.2, -1.5]} intensity={0.75} color="#ffc9a3" />
      <directionalLight position={[0, -1, 1.5]} intensity={0.25} color="#ffffff" />
      <Floor />
      <Body />
      <BloodFlow />
      <LymphFlow />
      <SenseSignal />
      <NerveImpulse />
      <DigestBolus />
      <Animator />
      <CameraRig />
      <LabelTracker />
    </Canvas>
  )
}

function Floor() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.002, 0]}>
        <circleGeometry args={[0.55, 48]} />
        <meshBasicMaterial color="#1c1614" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.001, 0]}>
        <ringGeometry args={[0.53, 0.55, 64]} />
        <meshBasicMaterial color="#ff9f43" transparent opacity={0.55} />
      </mesh>
    </group>
  )
}
