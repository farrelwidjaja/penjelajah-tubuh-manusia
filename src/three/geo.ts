// Pembuat bentuk prosedural untuk model tubuh. Semua dibuat dari kode, tanpa aset luar.
import * as THREE from 'three'

export type V3 = [number, number, number]
export const v = (p: V3) => new THREE.Vector3(p[0], p[1], p[2])

/** Tabung mengikuti kurva dengan jari-jari yang berubah di sepanjang kurva. */
export function taperTube(points: V3[] | THREE.Curve<THREE.Vector3>, radius: (t: number) => number, segs = 64, radial = 12, closed = false): THREE.BufferGeometry {
  const curve = Array.isArray(points) ? new THREE.CatmullRomCurve3(points.map(v), closed, 'centripetal') : points
  const frames = curve.computeFrenetFrames(segs, closed)
  const pos: number[] = []
  const nor: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  const p = new THREE.Vector3()
  for (let i = 0; i <= segs; i++) {
    const t = i / segs
    curve.getPointAt(t, p)
    const r = radius(t)
    const N = frames.normals[i]
    const B = frames.binormals[i]
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2
      const s = Math.sin(a)
      const c = -Math.cos(a)
      const nx = c * N.x + s * B.x, ny = c * N.y + s * B.y, nz = c * N.z + s * B.z
      pos.push(p.x + r * nx, p.y + r * ny, p.z + r * nz)
      nor.push(nx, ny, nz)
      uv.push(t, j / radial)
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j
      const b = (i + 1) * (radial + 1) + j
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  // tutup kedua ujung supaya tidak berlubang
  if (!closed) {
    for (const end of [0, 1]) {
      curve.getPointAt(end, p)
      const tan = curve.getTangentAt(end).multiplyScalar(end ? 1 : -1)
      const center = pos.length / 3
      pos.push(p.x, p.y, p.z); nor.push(tan.x, tan.y, tan.z); uv.push(end, 0.5)
      const ring = end ? segs * (radial + 1) : 0
      for (let j = 0; j < radial; j++) {
        if (end) idx.push(center, ring + j, ring + j + 1)
        else idx.push(center, ring + j + 1, ring + j)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}

/** Bola yang permukaannya digeser oleh fungsi (untuk bentuk organ). */
export function blob(radii: V3, fn: (n: THREE.Vector3, p: THREE.Vector3) => number = () => 0, w = 28, h = 20): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, w, h)
  const pos = g.attributes.position
  const n = new THREE.Vector3()
  const p = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    n.set(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize()
    p.set(n.x * radii[0], n.y * radii[1], n.z * radii[2])
    const d = fn(n, p)
    p.addScaledVector(n, d)
    pos.setXYZ(i, p.x, p.y, p.z)
  }
  g.computeVertexNormals()
  return g
}

/** Bentuk anggota tubuh: tabung lurus meruncing dari a ke b. */
export function limb(a: V3, b: V3, r1: number, r2: number, bulge = 0, segs = 18, radial = 16): THREE.BufferGeometry {
  return taperTube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], (t) => {
    const base = r1 + (r2 - r1) * t
    const end = Math.min(1, Math.sin(Math.PI * Math.min(1, t * 1.0)) * 0 + 1)
    return (base + bulge * Math.sin(Math.PI * t)) * end
  }, segs, radial)
}

/** Lathe dengan penampang elips (skala z). */
export function lathe(profile: [number, number][], zScale = 1, seg = 32): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg)
  g.scale(1, 1, zScale)
  g.computeVertexNormals()
  return g
}

/** Gabung beberapa geometri (posisi, normal, uv) menjadi satu supaya jumlah gambar lebih sedikit. */
export function merge(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = []
  const nor: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  let off = 0
  for (const g0 of list) {
    const g = g0.index ? g0 : g0
    const p = g.attributes.position
    const n = g.attributes.normal
    const u = g.attributes.uv
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i))
      if (n) nor.push(n.getX(i), n.getY(i), n.getZ(i)); else nor.push(0, 1, 0)
      if (u) uv.push(u.getX(i), u.getY(i)); else uv.push(0, 0)
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + off)
    else for (let i = 0; i < p.count; i++) idx.push(i + off)
    off += p.count
  }
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  out.setIndex(idx)
  return out
}

export function moved(g: THREE.BufferGeometry, at: V3, rot: V3 = [0, 0, 0], scale: V3 = [1, 1, 1]): THREE.BufferGeometry {
  const m = new THREE.Matrix4().compose(v(at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), v(scale))
  g.applyMatrix4(m)
  return g
}

/** Pembuat angka acak tetap supaya bentuk selalu sama di setiap kunjungan. */
export function rng(seed: number) {
  let s = seed >>> 0
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
}

export const mirrorX = (p: V3): V3 => [-p[0], p[1], p[2]]

/** Salinan cermin terhadap bidang tengah tubuh (x menjadi -x), arah muka segitiga ikut dibalik. */
export function mirrorGeo(g0: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = g0.clone()
  g.scale(-1, 1, 1)
  if (g.index) {
    const a = g.index.array as Uint16Array | Uint32Array
    for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t }
    g.index.needsUpdate = true
  }
  g.computeVertexNormals()
  return g
}

/** Lempeng tebal mengikuti permukaan P(u, v): dua muka dan tepi yang tertutup (untuk tulang pipih seperti tulang usus). */
export function slab(P: (u: number, v: number) => THREE.Vector3, thick: (u: number, v: number) => number, nu = 24, nv = 14, flip = false): THREE.BufferGeometry {
  const pos: number[] = []
  const idx: number[] = []
  const e = 1e-3
  const N = new THREE.Vector3(), du = new THREE.Vector3(), dv = new THREE.Vector3()
  const grid = (side: number) => {
    const base = pos.length / 3
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, w = j / nv
      const p = P(u, w)
      du.subVectors(P(Math.min(1, u + e), w), P(Math.max(0, u - e), w))
      dv.subVectors(P(u, Math.min(1, w + e)), P(u, Math.max(0, w - e)))
      N.crossVectors(du, dv).normalize()
      p.addScaledVector(N, side * thick(u, w) / 2)
      pos.push(p.x, p.y, p.z)
    }
    return base
  }
  const A = grid(1), B = grid(-1)
  const at = (b: number, i: number, j: number) => b + j * (nu + 1) + i
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    idx.push(at(A, i, j), at(A, i + 1, j), at(A, i + 1, j + 1), at(A, i, j), at(A, i + 1, j + 1), at(A, i, j + 1))
    idx.push(at(B, i, j), at(B, i + 1, j + 1), at(B, i + 1, j), at(B, i, j), at(B, i, j + 1), at(B, i + 1, j + 1))
  }
  // tepi: empat sisi menyambung kedua muka
  const edge = (pts: [number, number][]) => {
    for (let k = 0; k < pts.length - 1; k++) {
      const [i0, j0] = pts[k], [i1, j1] = pts[k + 1]
      idx.push(at(A, i0, j0), at(B, i0, j0), at(B, i1, j1), at(A, i0, j0), at(B, i1, j1), at(A, i1, j1))
    }
  }
  const ring: [number, number][] = []
  for (let i = 0; i <= nu; i++) ring.push([i, 0])
  for (let j = 1; j <= nv; j++) ring.push([nu, j])
  for (let i = nu - 1; i >= 0; i--) ring.push([i, nv])
  for (let j = nv - 1; j >= 0; j--) ring.push([0, j])
  edge(ring)
  if (flip) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  const uv: number[] = []
  for (let k = 0; k < pos.length / 3; k++) uv.push((k % (nu + 1)) / nu, Math.floor((k % ((nu + 1) * (nv + 1))) / (nu + 1)) / nv)
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Titik di kurva halus melalui beberapa titik, t dari 0 sampai 1. */
export function along(pts: V3[]): (t: number) => THREE.Vector3 {
  const c = new THREE.CatmullRomCurve3(pts.map(v), false, 'centripetal')
  return (t) => c.getPoint(Math.min(1, Math.max(0, t)))
}

/** Pecah geometri menjadi beberapa bagian menurut letak titik tengah tiap segitiga. */
export function splitBy(g0: THREE.BufferGeometry, n: number, classify: (c: THREE.Vector3) => number): THREE.BufferGeometry[] {
  const g = g0.index ? g0.toNonIndexed() : g0
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv
  const out = Array.from({ length: n }, () => ({ p: [] as number[], n: [] as number[], u: [] as number[] }))
  const c = new THREE.Vector3()
  for (let i = 0; i < pos.count; i += 3) {
    c.set((pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3, (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3)
    const k = classify(c)
    for (let j = i; j < i + 3; j++) {
      out[k].p.push(pos.getX(j), pos.getY(j), pos.getZ(j))
      if (nor) out[k].n.push(nor.getX(j), nor.getY(j), nor.getZ(j))
      out[k].u.push(uv ? uv.getX(j) : 0, uv ? uv.getY(j) : 0)
    }
  }
  return out.map((o) => {
    const r = new THREE.BufferGeometry()
    r.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3))
    if (o.n.length) r.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3))
    else r.computeVertexNormals()
    r.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2))
    return r
  })
}

/** Geser setiap titik geometri dengan fungsi, lalu hitung ulang normal. */
export function warp(g: THREE.BufferGeometry, fn: (x: number, y: number, z: number) => V3): THREE.BufferGeometry {
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) { const p = fn(pos.getX(i), pos.getY(i), pos.getZ(i)); pos.setXYZ(i, p[0], p[1], p[2]) }
  g.computeVertexNormals()
  return g
}
