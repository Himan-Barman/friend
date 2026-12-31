import * as THREE from 'three'
import { makeGlowTexture } from '../valley/src/voxelMaterials'
import { randomSource } from '../valley/src/voxelModels'
import { launchPoint, SHOW_CUES, type Position } from './newYearScore'

const TAU = Math.PI * 2
const GOLD = new THREE.Color('#ff9a3e')
const WHITE = new THREE.Color('#fff2c6')
type Spark = { origin: Position; velocity: Position; timing: [number, number, number, number]; motion: [number, number, number, number]; color: THREE.Color; rank: number }

function burstSparks(): Spark[] {
  const random = randomSource(3127)
  const sparks: Spark[] = []
  const gold = new THREE.Color('#ffb964')
  for (const cue of SHOW_CUES) {
    const color = new THREE.Color(cue.color), accent = new THREE.Color(cue.accent)
    const willow = cue.shape === 'willow', heart = cue.shape === 'heart'
    const count = willow ? 212 : heart ? 254 : 180
    const makeBurst = (total: number, secondary: boolean) => {
      const emit = cue.at + (secondary ? .37 : 0)
      for (let i = 0; i < total; i++) {
        const theta = heart ? TAU * (i + (random() - .5) * .55) / total : i * 2.399963 + (random() - .5) * .26
        const height = 1 - (i + .5) * 2 / total
        const ring = Math.sqrt(1 - height ** 2)
        const layer = i % 6 === 0 ? .48 + random() * .29 : .84 + random() * (cue.shape === 'rose' ? .38 : .24)
        const spread = cue.size * (willow ? 1.16 : 1.05) * (secondary ? .54 : layer)
        const rose = cue.shape === 'rose' ? .86 + .18 * Math.cos(theta * 5) : 1
        const velocity: Position = heart ? [Math.sin(theta) ** 3 * cue.size * 1.10, (13 * Math.cos(theta) - 5 * Math.cos(theta * 2) - 2 * Math.cos(theta * 3) - Math.cos(theta * 4)) / 16 * cue.size * 1.06, (random() - .5) * 2.2] :
          [Math.cos(theta) * ring * spread * rose, height * spread + (willow ? 1.4 : 0), Math.sin(theta) * ring * spread * rose]
        const lifespan = (willow ? 2.7 : heart ? 2.28 : cue.shape === 'chrysanthemum' ? 2.1 : 1.77) + random() * .66
        const trail = (willow ? .50 : cue.shape === 'chrysanthemum' ? .32 : .20) + random() * .15
        const origin: Position = secondary ? [cue.center[0] + Math.cos(theta * 3) * 1.17, cue.center[1] + height * 1.32, cue.center[2] + Math.sin(theta * 3) * 1.17] : cue.center
        sparks.push({ origin, velocity,
          timing: [emit + random() * .045, lifespan, trail, .068 + random() * .062],
          motion: [willow ? .88 : .69 + random() * .35, heart ? .91 : willow ? 3.38 : 2.25, random() * 9, (cue.shape === 'crackle' || secondary) ? 1 : .14],
          color: (secondary || i % 8 === 0 ? accent : color).clone().lerp(WHITE, random() * .082), rank: random(),
        })
      }
    }
    makeBurst(count, false)
    if (cue.shape === 'staged' || cue.shape === 'crackle') makeBurst(78, true)

    for (let i = 0; i < 56; i++) {
      const fraction = Math.min(.99, (i + random() * .7) / 56)
      sparks.push({ origin: launchPoint(cue, fraction), velocity: [(random() - .5) * 1.8, -2.4 - random() * 1.9, (random() - .5) * 2.1],
        timing: [cue.at - cue.flight + cue.flight * fraction, .47 + random() * .45, .13, .045 + random() * .038],
        motion: [1.25, 1.7, random() * 7, .29], color: gold.clone().lerp(accent, random() * .30), rank: random() * .67,
      })
    }
  }
  return sparks.sort((a, b) => a.rank - b.rank)
}

function sparkMesh() {
  const particles = burstSparks()
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3))
  geometry.setIndex([0, 1, 2, 2, 1, 3])
  const origins = [], velocities = [], timings = [], motion = [], colors = []
  for (const spark of particles) {
    origins.push(...spark.origin)
    velocities.push(...spark.velocity)
    timings.push(...spark.timing)
    motion.push(...spark.motion)
    colors.push(spark.color.r, spark.color.g, spark.color.b)
  }
  geometry.setAttribute('sparkOrigin', new THREE.InstancedBufferAttribute(new Float32Array(origins), 3))
  geometry.setAttribute('sparkVelocity', new THREE.InstancedBufferAttribute(new Float32Array(velocities), 3))
  geometry.setAttribute('sparkTiming', new THREE.InstancedBufferAttribute(new Float32Array(timings), 4))
  geometry.setAttribute('sparkMotion', new THREE.InstancedBufferAttribute(new Float32Array(motion), 4))
  geometry.setAttribute('sparkColor', new THREE.InstancedBufferAttribute(new Float32Array(colors), 3))
  const uniforms = { clock: { value: 0 }, spread: { value: 1 } }
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: `
      uniform float clock, spread;
      attribute vec3 sparkOrigin, sparkVelocity, sparkColor;
      attribute vec4 sparkTiming, sparkMotion;
      varying vec2 trailPoint; varying float brightness, heat; varying vec3 tint;
      vec3 atAge(float age) {
        float damp = (1.0 - exp(-sparkMotion.x * age)) / sparkMotion.x;
        float drift = age * age;
        vec3 wind = vec3(drift*.13 + sin(age*4.2+sparkMotion.z)*age*.24, -sparkMotion.y*drift*.5, age*.31*sin(sparkMotion.z+age*3.1));
        return sparkOrigin*vec3(spread,1.,1.) + sparkVelocity*damp + wind;
      }
      void main() {
        float age = clock - sparkTiming.x;
        trailPoint = position.xy;
        brightness = 0.; heat = 0.; tint = sparkColor;
        if (age < 0. || age > sparkTiming.y) { gl_Position = vec4(4.,4.,4.,1.); return; }
        vec3 current = atAge(age);
        vec3 previous = atAge(max(0., age - sparkTiming.z));
        vec4 first = modelViewMatrix * vec4(previous, 1.0);
        vec4 last = modelViewMatrix * vec4(current, 1.0);
        vec2 delta = last.xy - first.xy;
        vec2 axis = delta / max(.001,length(delta));
        if (length(delta) < .001) axis = vec2(0.,1.);
        vec4 p = mix(first, last, position.y);
        float width = sparkTiming.w * 2.65;
        p.xy += vec2(axis.y,-axis.x)*position.x*width*mix(.53,1.0,position.y);
        p.xy += axis*width*(position.y-.50);
        heat = clamp(1.0-age/sparkTiming.y,0.,1.);
        float twinkle = mix(.82, .58 + .42*sin(age*38.+sparkMotion.z)*sin(age*38.+sparkMotion.z), sparkMotion.w);
        brightness = smoothstep(0.,.036,age)*pow(heat,.87)*twinkle*exp(min(0.,p.z)*.005)*smoothstep(-.3,.5,current.y);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec2 trailPoint; varying float brightness, heat; varying vec3 tint;
      void main() {
        float edge = trailPoint.x;
        float head = smoothstep(.62,1.,trailPoint.y);
        float along = smoothstep(0.,.89,trailPoint.y);
        float plasma = exp(-13.5*edge*edge)*along;
        float aura = exp(-4.8*edge*edge)*(.33+.48*head)*along;
        vec3 ember = mix(vec3(1.0,.175,.028),tint,smoothstep(.06,.51,heat));
        vec3 radiance = mix(ember,vec3(1.0,.92,.74),head*heat*.062);
        gl_FragColor = vec4(radiance*(.97+head*.38),brightness*(plasma+aura));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  return { mesh, uniforms, count: particles.length }
}

function smokeMap() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const random = randomSource(44091)
  for (let i = 0; i < 27; i++) {
    const angle = random() * TAU, radius = random() * 38, extent = 10 + random() * 27
    const x = 64 + Math.cos(angle) * radius, y = 64 + Math.sin(angle) * radius * .80
    const shade = ctx.createRadialGradient(x, y, 0, x, y, extent)
    shade.addColorStop(0, 'rgba(255,255,255,.38)')
    shade.addColorStop(.50, 'rgba(255,255,255,.15)')
    shade.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = shade
    ctx.fillRect(x - extent, y - extent, extent * 2, extent * 2)
  }
  return new THREE.CanvasTexture(canvas)
}

export function createSkyFireworks(scene: THREE.Scene) {
  const { mesh, uniforms, count } = sparkMesh()
  scene.add(mesh)
  const glow = makeGlowTexture(), smoke = smokeMap()
  function sprite(map: THREE.Texture, additive: boolean) {
    const material = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: 0 })
    const item = new THREE.Sprite(material)
    item.visible = false
    scene.add(item)
    return item
  }
  const shots = SHOW_CUES.map((cue, index) => ({ cue, flash: sprite(glow, true), plume: sprite(smoke, false), color: new THREE.Color(cue.color), phase: index * 1.877 }))

  function update(time: number, spread: number, fraction: number) {
    uniforms.clock.value = time
    uniforms.spread.value = spread
    mesh.geometry.instanceCount = Math.floor(count * fraction)
    for (const { cue, flash, plume, color, phase } of shots) {
      const age = time - cue.at
      flash.visible = age > -cue.flight && age < .54
      if (flash.visible && age < 0) {
        const point = launchPoint(cue, 1 + age / cue.flight)
        flash.position.set(point[0] * spread, point[1], point[2])
        flash.scale.setScalar(.65 + Math.sin(Math.PI * (1 + age / cue.flight)) * .32)
        flash.material.color.copy(GOLD).lerp(color, .35)
        flash.material.opacity = .78
      } else if (flash.visible) {
        flash.position.set(cue.center[0] * spread, cue.center[1], cue.center[2])
        flash.scale.setScalar((.22 + age * .58) * cue.size)
        flash.material.color.copy(WHITE).lerp(color, .44 + age * .60)
        flash.material.opacity = Math.exp(-age * 10.4) * .94
      }
      plume.visible = age > .085 && age < 4.3
      if (plume.visible) {
        const life = age / 4.3
        const light = Math.exp(-age * 2.7)
        plume.position.set(cue.center[0] * spread + age * 1.06, cue.center[1] - age * .46, cue.center[2] + Math.sin(phase) * age)
        plume.scale.set(cue.size * (.52 + life * 1.75), cue.size * (.40 + life * 1.12), 1)
        plume.material.rotation = phase + age * .08
        plume.material.color.set('#4b4f6c').lerp(color, light * .68)
        plume.material.opacity = Math.min(.33, age * 1.1) * (1 - life) ** 1.55
      }
    }
  }
  return { update }
}
