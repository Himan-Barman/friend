import * as THREE from 'three'
import { HOME } from './valleyMap'
import { makeGlowTexture } from './voxelMaterials'
import { randomSource } from './voxelModels'

export function makeCelebration(scene: THREE.Scene) {
  const random = randomSource(2027)
  const palette = ['#ff93c1', '#ffcadb', '#ffca70', '#fff4bf', '#dfa9ff'].map((hex) => new THREE.Color(hex))
  const bursts = Array.from({ length: 192 }, (_, i) => {
    const group = Math.floor(i / 48)
    const height = random() * 2 - 1
    const angle = i * 2.39996
    const radius = Math.sqrt(1 - height * height) * (1.9 + random() * 2.8)
    return { x: HOME.x + (group - 1.5) * 6.25, y: 9.5 + group % 2 * 2.6, z: HOME.z - 17 - group % 2 * 4.4,
      delay: .38 + group * .81, dx: Math.cos(angle) * radius, dy: height * 3.15, dz: Math.sin(angle) * radius, color: palette[i % palette.length] }
  })
  const lanterns = Array.from({ length: 22 }, () => ({ x: HOME.x + (random() - .5) * 25, y: 2.2 + random() * 4.0, z: HOME.z - 11 - random() * 18, speed: .72 + random() * 1.25 }))
  const sparkGeometry = new THREE.BufferGeometry()
  const sparkPositions = new THREE.BufferAttribute(new Float32Array(bursts.length * 3), 3).setUsage(THREE.DynamicDrawUsage)
  const sparkColors = new THREE.BufferAttribute(new Float32Array(bursts.length * 3), 3).setUsage(THREE.DynamicDrawUsage)
  sparkGeometry.setAttribute('position', sparkPositions)
  sparkGeometry.setAttribute('color', sparkColors)
  const sparks = new THREE.Points(sparkGeometry, new THREE.PointsMaterial({ size: .27, vertexColors: true, transparent: true, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }))
  const glowGeometry = new THREE.BufferGeometry()
  const glowPositions = new THREE.BufferAttribute(new Float32Array(lanterns.length * 3), 3).setUsage(THREE.DynamicDrawUsage)
  glowGeometry.setAttribute('position', glowPositions)
  const glows = new THREE.Points(glowGeometry, new THREE.PointsMaterial({ map: makeGlowTexture(), size: 1.15, color: '#ffac5b', transparent: true, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }))
  sparks.frustumCulled = glows.frustumCulled = false
  sparks.visible = glows.visible = false
  scene.add(sparks, glows)
  let started = -Infinity

  return {
    start(time: number) { started = time },
    update(time: number) {
      const age = time - started
      sparks.visible = glows.visible = age < 7.4
      if (!sparks.visible) return
      let visible = 0
      for (const spark of bursts) {
        const life = age - spark.delay
        if (life < 0 || life > 2.27) continue
        const spread = Math.log1p(life * 2.2)
        const brightness = Math.min(1, (2.27 - life) * 1.3)
        sparkPositions.setXYZ(visible, spark.x + spark.dx * spread, spark.y + spark.dy * spread - life * life * .65, spark.z + spark.dz * spread)
        sparkColors.setXYZ(visible++, spark.color.r * brightness, spark.color.g * brightness, spark.color.b * brightness)
      }
      sparkGeometry.setDrawRange(0, visible)
      sparkPositions.needsUpdate = sparkColors.needsUpdate = true
      for (let i = 0; i < lanterns.length; i += 1) {
        const { x, y, z, speed } = lanterns[i]
        glowPositions.setXYZ(i, x + Math.sin(age * .65 + i) * .84, y + age * speed, z)
      }
      glowPositions.needsUpdate = true
      glows.material.opacity = Math.min(.90, (7.4 - age) * .48)
    },
  }
}
