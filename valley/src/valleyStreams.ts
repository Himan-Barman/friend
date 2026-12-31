import * as THREE from 'three'
import { CASCADES, HEADWATERS, IMPACTS, SPRING_POOL, type WaterStation } from './valleyAquaticMap'
import { WATER_LEVEL } from './valleyMap'
import { randomSource } from './voxelModels'

function flowTexture() {
  const size = 96
  const values = new Uint8Array(size * size * 4)
  const tau = Math.PI * 2
  const clamp = (value: number) => Math.round(Math.max(0, Math.min(1, value)) * 255)
  for (let i = 0; i < size * size; i += 1) {
    const x = (i % size) / size * tau, y = Math.floor(i / size) / size * tau
    const a = Math.sin(x * 7 + Math.sin(y * 2 + x) * .74) * .23
    const b = Math.sin(x * 3 - y * 2 + Math.cos(x * 5)) * .16
    const c = Math.cos(x * 11 + y * 3 + Math.sin(y + x * 2)) * .11
    const fine = .5 + Math.sin(x * 2 + y * 4) * .22 + Math.cos(y * 7 - x * 5) * .21
    values.set([clamp(.5 + a + b + c), clamp(fine), clamp(.5 - b + c), 255], i * 4)
  }
  const texture = new THREE.DataTexture(values, size, size, THREE.RGBAFormat)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

function makeRibbon(stations: readonly WaterStation[], vertical: boolean, crest: boolean) {
  const points = stations.map(([x, y, z]) => new THREE.Vector3(x, y, z))
  const path = new THREE.CatmullRomCurve3(points, false, 'centripetal')
  const along = (stations.length - 1) * 7, across = vertical ? 9 : 7
  const geometry = new THREE.PlaneGeometry(1, 1, across, along)
  const positions = geometry.getAttribute('position')
  const uv = geometry.getAttribute('uv')
  for (let row = 0; row <= along; row += 1) {
    const t = row / along
    const index = Math.min(stations.length - 2, Math.floor(t * (stations.length - 1)))
    const width = THREE.MathUtils.lerp(stations[index][3], stations[index + 1][3], t * (stations.length - 1) - index)
    const center = path.getPoint(t), direction = path.getTangent(t)
    const lateral = new THREE.Vector3(-direction.z, 0, direction.x).normalize()
    if (vertical) lateral.set(1, 0, 0)
    for (let i = 0; i <= across; i += 1) {
      const u = i / across, side = u - .5, cell = row * (across + 1) + i
      const varied = side * width * (crest ? .70 : 1) * (1 + .08 * Math.sin(t * 32 + u * 9))
      const ridge = Math.sin(u * 22 + t * 12) * (vertical ? .15 : .026)
      positions.setXYZ(cell, center.x + lateral.x * varied + (crest ? .28 : 0), center.y + (vertical ? ridge * .2 : ridge), center.z + lateral.z * varied + ridge + (crest ? .30 : 0))
      uv.setXY(cell, u, t)
    }
  }
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

function streamMaterial(time: { value: number }, daylight: { value: number }, texture: THREE.Texture, phase: number, channel: boolean, crest = false) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), time, daylight, flowMap: { value: texture }, phase: { value: phase }, channel: { value: Number(channel) }, crest: { value: Number(crest) } },
    vertexShader: /* glsl */ `varying vec2 flow; varying vec3 surface; varying vec3 worldNormal;
      #include <fog_pars_vertex>
      void main() {
        flow = uv;
        surface = (modelMatrix * vec4(position, 1.0)).xyz;
        worldNormal = normalize(mat3(modelMatrix) * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `uniform sampler2D flowMap; uniform float time; uniform float daylight; uniform float phase; uniform float channel; uniform float crest;
      varying vec2 flow; varying vec3 surface; varying vec3 worldNormal;
      #include <fog_pars_fragment>
      void main() {
        float v = flow.y;
        float travel = mix(1.25 * v + .57 * sqrt(v + .035), v * 2.7, channel);
        float carrier = texture2D(flowMap, vec2(flow.x * .73 + phase, travel * .62 - time * (.46 + phase * .13))).g;
        float strand = texture2D(flowMap, vec2(flow.x * 1.32 + carrier * .102 + phase, travel * 1.37 - time * (.54 + carrier * .17))).r;
        float turbulent = texture2D(flowMap, vec2(flow.x * 2.5 + v * .25, v * 3.58 - time * 1.17)).b;
        float brokenEdge = mix(.036, .102, turbulent);
        float edge = smoothstep(.0, brokenEdge, min(flow.x, 1.0 - flow.x));
        float breakUp = smoothstep(.31, .77, strand * .63 + carrier * .23 + turbulent * .28);
        float pebbles = turbulent * carrier;
        float whiteWater = breakUp * (.72 + pebbles * .38) + .20 * exp(-pow((v - .56) * 12.4, 2.0)) + .31 * smoothstep(.83, 1.0, v);
        vec3 towardSun = normalize(vec3(-.42, .74, .43));
        float light = .68 + .25 * abs(dot(towardSun, worldNormal));
        vec3 blue = mix(vec3(.039, .19, .241), vec3(.118, .380, .430), strand);
        vec3 color = mix(blue, vec3(.69, .84, .89), clamp(whiteWater, 0.0, .94) * (.92 - channel * .39));
        float foam = mix(.67 + breakUp * .30, .035 + smoothstep(.47, .82, breakUp + pebbles * .16) * .51, crest);
        gl_FragColor = vec4(color * light * mix(vec3(.57, .77, 1.0), vec3(1.0), daylight) * daylight, edge * foam * (1.0 - channel * .095));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
}

function impactParticles(scene: THREE.Scene, mist: boolean, daylight: { value: number }) {
  const count = mist ? 66 : 110
  const random = randomSource(mist ? 592 : 913)
  const particles = Array.from({ length: count }, (_, index) => ({
    impact: IMPACTS[index % IMPACTS.length], offset: random(), velocity: .3 + random(), side: random() - .5, distance: random(), size: .48 + random() * .74,
  }))
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage)
  const sizes = new THREE.BufferAttribute(new Float32Array(count * 2), 2).setUsage(THREE.DynamicDrawUsage)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', positions)
  geometry.setAttribute('sizeOpacity', sizes)
  const material = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    uniforms: { softness: { value: mist ? 1 : 0 }, scale: { value: 420 }, daylight },
    vertexShader: /* glsl */ `uniform float scale; attribute vec2 sizeOpacity; varying float opacity;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
      gl_PointSize = clamp(sizeOpacity.x * scale / -mv.z, 1.0, 112.0); opacity = sizeOpacity.y; }`,
    fragmentShader: /* glsl */ `uniform float softness; uniform float daylight; varying float opacity;
      void main() { float d = length(gl_PointCoord - .5) * 2.0;
      float fade = mix(1.0 - smoothstep(.37, .86, d), exp(-d*d*4.8) * (1.0 - smoothstep(.68, 1.0, d)), softness);
      gl_FragColor = vec4(vec3(.72, .87, .90) * daylight, fade * opacity);
      #include <colorspace_fragment>
      }`,
  })
  const mesh = new THREE.Points(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = mist ? 6 : 5
  scene.add(mesh)
  return (time: number, density: number, eye: THREE.Vector3) => {
    let visible = 0
    for (let i = 0; i < Math.floor(count * density); i += 1) {
      const { offset, velocity, side, distance, impact, size } = particles[i]
      if ((eye.x - impact.x) ** 2 + (eye.z - impact.z) ** 2 > (mist ? 126 : 69) ** 2) continue
      const age = (time * (mist ? .25 : .72) * velocity + offset) % 1
      const x = impact.x + side * impact.width * (.75 + age * (mist ? .88 : 1.15)) + Math.sin(age * 4.1 + offset) * age * .65
      const y = WATER_LEVEL + (mist ? .30 + age * 2.87 * velocity : .08 + 4 * age * (1 - age) * velocity * 1.4)
      const z = impact.z + .3 + distance * .88 + age * (mist ? 5.7 : 4.1)
      positions.setXYZ(visible, x, y, z)
      sizes.setXY(visible++, (mist ? 1.15 + 2.05 * age : .068 + (1 - age) * .10) * size, (mist ? .30 : .75) * Math.sin(Math.PI * age) * (1 - age * .56))
    }
    geometry.setDrawRange(0, visible)
    positions.needsUpdate = sizes.needsUpdate = true
  }
}

export function buildStreams(scene: THREE.Scene, time: { value: number }, daylight: { value: number }) {
  const map = flowTexture()
  const overlay = new THREE.Group()
  scene.add(overlay)
  for (const { flow, phase } of CASCADES) {
    const falls = new THREE.Mesh(makeRibbon(flow, true, false), streamMaterial(time, daylight, map, phase, false))
    const foam = new THREE.Mesh(makeRibbon(flow, true, true), streamMaterial(time, daylight, map, phase + .27, false, true))
    falls.renderOrder = 3
    foam.renderOrder = 4
    scene.add(falls)
    overlay.add(foam)
  }
  HEADWATERS.forEach((route, i) => {
    const river = new THREE.Mesh(makeRibbon(route, false, false), streamMaterial(time, daylight, map, .36 + i * .21, true))
    river.renderOrder = 2
    scene.add(river)
    const substrate = new THREE.Mesh(makeRibbon(route, false, false), new THREE.MeshStandardMaterial({ color: '#877f73', roughness: .91, side: THREE.DoubleSide }))
    substrate.position.y = i === 0 ? -SPRING_POOL.depth : -.37
    substrate.receiveShadow = true
    scene.add(substrate)
  })
  const mist = impactParticles(scene, true, daylight)
  const spray = impactParticles(scene, false, daylight)
  return {
    setDetail: (enabled: boolean) => { overlay.visible = enabled },
    update(time: number, density: number, eye: THREE.Vector3) { mist(time, density, eye); spray(time, density, eye) },
    dispose() { map.dispose() },
  }
}
