import * as THREE from 'three'

export function makeDeck(
  material: THREE.MeshStandardMaterial, color: string, stations: number,
  point: (t: number, side: number) => THREE.Vector3Tuple,
) {
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  // Use separate vertices for the wearing surface and the two fascia boards.
  for (const [left, right, bottomLeft, bottomRight] of [[-1, 1, 0, 0], [-1, -1, .14, 0], [1, 1, 0, .14]]) {
    const start = positions.length / 3
    for (let i = 0; i <= stations; i += 1) {
      const t = i / stations
      const a = point(t, left), b = point(t, right)
      positions.push(a[0], a[1] - bottomLeft, a[2], b[0], b[1] - bottomRight, b[2])
      uvs.push(0, t, 1, t)
      if (i === stations) continue
      const offset = start + i * 2
      indices.push(offset, offset + 2, offset + 1, offset + 1, offset + 2, offset + 3)
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const finish = material.clone()
  finish.color.set(color)
  finish.onBeforeCompile = material.onBeforeCompile
  finish.customProgramCacheKey = material.customProgramCacheKey
  const deck = new THREE.Mesh(geometry, finish)
  deck.receiveShadow = true
  return deck
}
