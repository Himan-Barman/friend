import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { dressCharacter } from './valleyClothing'
import { VALLEY_TIMES, WEATHER_MODES, type ValleyTime, type ValleyWeather } from './valleyEnvironment'
import { BENGALI_WARDROBE, type Cloth } from './valleyWardrobe'
import { randomSource } from './voxelModels'

type Surface = Cloth | 'skin' | 'hair' | 'stitch' | 'metal' | 'leather'
type CharacterMaterials = Record<Surface, THREE.MeshStandardMaterial>
export type DrawBlock = (surface: Surface, color: string, x: number, y: number, z: number, width: number, height: number, depth: number, roll?: number, pitch?: number) => void
export type AvatarDetail = (mount: THREE.Object3D) => DrawBlock

function textileTexture(surface: Exclude<Surface, 'stitch' | 'metal'>) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(64, 64)
  const random = randomSource(617)
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const noise = random() - .5
    const twill = (x + y * 2) % 8
    const vertical = (x + Math.floor(y / 2)) % 5
    let shade = 0
    switch (surface) {
      case 'skin': shade = 249 + noise * 8; break
      case 'hair': shade = 232 + (vertical < 3 ? 14 : -12) + noise * 14; break
      case 'cotton': shade = 239 + (x % 3 === 0 ? -12 : 5) + (y % 4 === 1 ? -10 : 5) + noise * 13; break
      case 'silk': shade = 240 + (twill < 3 ? 13 : -6) + (y % 3 === 0 ? -9 : 1) + noise * 9; break
      case 'wool': shade = 231 + (twill < 5 ? 12 : -13) + (x % 4 < 2 ? 5 : -7) + noise * 29; break
      case 'raincloth': shade = 242 + noise * 12 + (x % 8 === 3 && y % 7 === 5 ? 13 : 0); break
      case 'leather': shade = 229 + noise * 28 + (twill < 2 ? -9 : 3); break
    }
    image.data.set([shade, shade, shade, 255], (y * 64 + x) * 4)
  }
  ctx.putImageData(image, 0, 0)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.magFilter = THREE.NearestFilter
  texture.minFilter = THREE.NearestMipmapLinearFilter
  texture.anisotropy = 4
  return texture
}

function makeMaterials(): CharacterMaterials {
  const textile = (surface: Exclude<Surface, 'stitch' | 'metal'>, roughness: number, bumpScale: number, sheen = false) => {
    const map = textileTexture(surface)
    if (sheen) return new THREE.MeshPhysicalMaterial({ map, bumpMap: map, bumpScale, roughness, sheen: .38, sheenColor: '#eeccb9', sheenRoughness: .69 })
    return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale, roughness })
  }
  return {
    skin: textile('skin', .82, .011), hair: textile('hair', .68, .024),
    cotton: textile('cotton', .94, .022), silk: textile('silk', .52, .015, true),
    wool: textile('wool', .98, .034, true), raincloth: textile('raincloth', .36, .014),
    leather: textile('leather', .76, .017),
    stitch: new THREE.MeshStandardMaterial({ roughness: .78 }),
    metal: new THREE.MeshPhysicalMaterial({ roughness: .33, metalness: .39, clearcoat: .15, emissive: '#622c13', emissiveIntensity: .08 }),
  }
}

function makeAvatar(name: 'brishti' | 'himan', materials: CharacterMaterials, bevel: THREE.BufferGeometry, box: THREE.BufferGeometry) {
  const brishti = name === 'brishti'
  const group = new THREE.Group()
  group.name = name
  const skin = brishti ? '#dca180' : '#c48b66'
  const warm = brishti ? '#e4a188' : '#d29975'
  const shade = brishti ? '#be8068' : '#a86d55'
  const hair = brishti ? '#30212c' : '#2c222c'
  const hairLight = brishti ? '#4b2d39' : '#443140'
  const gold = '#e4ab58'
  const head = new THREE.Group()
  head.position.y = 1.605
  group.add(head)
  const arms = [-1, 1].map((sign) => {
    const arm = new THREE.Group()
    arm.position.set(sign * .400, 1.363, -.002)
    group.add(arm)
    return arm
  })
  const feet = [-1, 1].map((sign) => {
    const leg = new THREE.Group()
    leg.position.set(sign * .166, .878, .008)
    group.add(leg)
    return leg
  })

  const parts = new Map<THREE.Object3D, Map<Surface, { transform: THREE.Matrix4; color: THREE.Color }[]>>()
  const pose = new THREE.Object3D()
  const detail: AvatarDetail = (mount) => {
    const batches = new Map<Surface, { transform: THREE.Matrix4; color: THREE.Color }[]>()
    parts.set(mount, batches)
    return (surface, color, x, y, z, width, height, depth, roll = 0, pitch = 0) => {
      pose.position.set(x, y, z)
      pose.scale.set(width, height, depth)
      pose.rotation.set(pitch, 0, roll)
      pose.updateMatrix()
      const block = { transform: pose.matrix.clone(), color: new THREE.Color(color) }
      const batch = batches.get(surface)
      if (batch) batch.push(block)
      else batches.set(surface, [block])
    }
  }

  const neck = detail(group)
  neck('skin', shade, 0, 1.541, -.010, .287, .210, .312)
  neck('skin', skin, 0, 1.551, .092, .252, .172, .188)
  const face = detail(head)
  face('skin', skin, 0, .326, -.006, .624, .577, .598)
  face('skin', skin, 0, .218, .132, brishti ? .557 : .585, .331, .393)
  face('skin', shade, 0, .110, .059, brishti ? .445 : .492, .153, .440)
  face('skin', skin, 0, .132, .159, .459, .153, .354)
  face('skin', warm, 0, .259, .355, .089, .147, .116, 0, -.18)
  face('skin', shade, 0, .226, .381, .103, .061, .097)
  face('skin', warm, 0, .243, .402, .078, .041, .062)
  const lips = brishti ? '#9b4c54' : '#905a50'
  face('stitch', lips, 0, .162, .337, .111, .022, .024)
  face('skin', brishti ? '#ce7772' : '#b47864', .002, .148, .341, .098, .018, .019)
  face('skin', warm, 0, .118, .326, .123, .030, .018)
  face('hair', hair, 0, .399, -.234, .654, .605, .213)
  face('hair', hair, 0, .617, -.047, .670, .185, .652, 0, -.068)

  const eyePivot = new THREE.Group()
  eyePivot.name = 'eye-lids'
  eyePivot.position.y = .375
  head.add(eyePivot)
  const eye = detail(eyePivot)
  for (const side of [-1, 1]) {
    face('skin', skin, side * .310, .281, -.005, .113, .171, .158)
    face('skin', shade, side * .357, .275, .012, .026, .119, .090)
    face('skin', warm, side * .206, .257, .318, .113, .066, .028, side * .104)
    face('skin', brishti ? '#d48a79' : warm, side * .232, .253, .330, .060, .037, .012)
    face('stitch', lips, side * .058, .167, .337, .026, .019, .020, side * .35)
    face('hair', hairLight, side * .145, .440, .306, brishti ? .141 : .153, brishti ? .031 : .039, .032, side * -.071)
    face('skin', shade, side * .149, .371, .308, .180, .092, .033)
    face('stitch', hair, side * .151, .388, .326, .167, .038, .022, side * .027)
    eye('stitch', brishti ? '#fff0de' : '#f1e3d5', side * .150, .001, .333, .148, .061, .039, side * .054)
    eye('stitch', brishti ? '#663a41' : '#5a3a34', side * .146 + .010, -.001, .353, .063, .065, .015)
    eye('stitch', '#312531', side * .146 + .012, -.004, .363, .035, .055, .012)
    eye('stitch', '#fff7e3', side * .146 - .000, .017, .373, .021, .019, .010)
    if (brishti) {
      face('metal', gold, side * .345, .192, .089, .055, .048, .044)
      face('metal', '#ca883d', side * .345, .160, .094, .022, .065, .022)
      face('metal', gold, side * .345, .109, .095, .083, .042, .071)
      face('stitch', '#f5d5aa', side * .345, .081, .117, .032, .030, .032)
    } else {
      face('skin', skin, side * .226, .146, .313, .072, .044, .012, side * -.18)
      face('hair', hair, side * .293, .459, .029, .090, .247, .525, side * .070)
    }
  }

  const braid = new THREE.Group()
  braid.position.set(-.103, .336, -.335)
  head.add(braid)
  const braidTip = new THREE.Group()
  braidTip.position.set(-.039, -.305, -.017)
  braid.add(braidTip)
  if (brishti) {
    face('stitch', '#a72849', .001, .480, .313, .053, .059, .022, Math.PI / 4)
    face('hair', hair, -.166, .551, .231, .327, .145, .208, .358)
    face('hair', hairLight, -.191, .577, .258, .233, .064, .162, .418)
    face('hair', hair, .217, .558, .184, .227, .142, .246, -.395)
    face('hair', hairLight, .227, .583, .216, .144, .051, .225, -.46)
    face('hair', hair, -.292, .371, -.116, .154, .517, .341, .107)
    face('hair', hairLight, .297, .378, -.120, .113, .485, .323, -.100)
    face('hair', hair, -.104, .416, -.313, .323, .298, .246)
    for (let i = 0; i < 6; i++) {
      const turn = 1.51 + i * .48
      const x = -.104 + Math.sin(turn) * .158
      const y = .423 + Math.cos(turn) * .132
      face('stitch', i % 2 ? '#ffe1b8' : '#f4e2ca', x, y, -.423, .057, .052, .061, turn)
      face('stitch', '#eab879', x, y, -.454, .019, .021, .023)
    }
    const plait = detail(braid)
    const tip = detail(braidTip)
    for (let i = 0; i < 8; i++) {
      const width = .168 - i * .010
      const draw = i < 4 ? plait : tip
      const y = (i % 4) * -.080
      draw('hair', i % 2 ? hairLight : hair, (i % 2 ? -.019 : .019) - .011 * (i % 4), y, -.047, width, .101, .130 - i * .006, i % 2 ? -.38 : .38)
    }
    tip('metal', gold, -.04, -.268, -.051, .095, .034, .099)
    tip('hair', hair, -.044, -.324, -.062, .086, .101, .084, -.21)
  } else {
    face('hair', hair, .064, .672, -.061, .539, .171, .579, -.070, -.104)
    for (let i = 0; i < 5; i++) {
      face('hair', i % 2 ? hair : hairLight, -.218 + i * .106, .663 + Math.sin(i * .61) * .052, .130 - i * .023, .138, .088, .361, -.235 + i * .046, .15)
    }
    face('hair', hair, -.195, .548, .229, .258, .098, .172, .142)
    face('hair', hairLight, .183, .579, .243, .259, .090, .153, -.145)
  }

  for (const [index, arm] of arms.entries()) {
    const side = index * 2 - 1
    const hand = detail(arm)
    hand('skin', skin, 0, -.339, .021, .174, .210, .238)
    hand('skin', warm, 0, -.466, .040, .186, .156, .246)
    hand('skin', shade, -side * .095, -.452, .103, .069, .102, .091, side * .19)
    for (let i = 0; i < 3; i++) hand('skin', i === 1 ? skin : warm, (i - 1) * .049, -.531, .082, .045, .051 + i % 2 * .012, .126)
  }

  const outfits = new Map<string, { mounts: THREE.Group[]; cloth: ReturnType<typeof dressCharacter>; label: string }>()
  for (const weather of WEATHER_MODES) for (const time of VALLEY_TIMES) {
    const outfit = BENGALI_WARDROBE[weather][time][name]
    const root = new THREE.Group()
    const hood = new THREE.Group()
    const sleeves = arms.map(() => new THREE.Group())
    const skirts = feet.map(() => new THREE.Group())
    root.name = outfit.name
    group.add(root)
    head.add(hood)
    arms.forEach((arm, i) => arm.add(sleeves[i]))
    feet.forEach((foot, i) => foot.add(skirts[i]))
    const mounts = [root, hood, ...sleeves, ...skirts]
    const cloth = dressCharacter(outfit, brishti, weather, { torso: root, head: hood, arms: sleeves, legs: skirts }, detail)
    mounts.forEach((mount) => { mount.visible = false })
    outfits.set(`${weather}:${time}`, { mounts, cloth, label: outfit.name })
  }

  for (const [mount, batches] of parts) for (const [surface, batch] of batches) {
    const geometry = surface === 'stitch' || surface === 'metal' ? box : bevel
    const mesh = new THREE.InstancedMesh(geometry, materials[surface], batch.length)
    for (const [index, part] of batch.entries()) {
      mesh.setMatrixAt(index, part.transform)
      mesh.setColorAt(index, part.color)
    }
    mesh.castShadow = surface !== 'stitch'
    mesh.receiveShadow = true
    mesh.computeBoundingSphere()
    mount.add(mesh)
  }

  let active: ReturnType<typeof outfits.get>
  function setOutfit(weather: ValleyWeather, time: ValleyTime) {
    const chosen = outfits.get(`${weather}:${time}`)
    if (!chosen || chosen === active) return
    active?.mounts.forEach((mount) => { mount.visible = false })
    chosen.mounts.forEach((mount) => { mount.visible = true })
    braid.visible = brishti && weather !== 'rainy'
    group.userData.outfit = chosen.label
    active = chosen
  }
  setOutfit('normal', 'day')

  return {
    group, head, arms, feet, setOutfit,
    animateDetails(time: number, speed: number, reducedMotion: boolean, seated = false) {
      const phase = reducedMotion ? 0 : time + (brishti ? .85 : 2.35)
      const stride = reducedMotion ? 0 : Math.min(1, speed / 8)
      const blink = (phase % 4.86 - 4.36) / .095
      eyePivot.scale.y = reducedMotion ? 1 : 1 - .87 * Math.exp(-blink * blink)
      braid.rotation.x = -stride * .31 + Math.sin(phase * 9.4) * stride * .083
      braid.rotation.z = Math.sin(phase * (2.26 + stride * 5.9)) * (.025 + stride * .22)
      braidTip.rotation.z = Math.sin(phase * (2.26 + stride * 5.9) - .51) * (.030 + stride * .20)
      if (active) {
        const { pallu, sariPleats } = active.cloth
        pallu.rotation.x = stride * .48 + Math.sin(phase * 7.8) * stride * .15
        pallu.rotation.z = Math.sin(phase * (1.95 + stride * 4.7)) * (.019 + stride * .18)
        if (sariPleats) {
          sariPleats.rotation.x = seated ? -.99 : stride * (-.35 + Math.sin(phase * 9.4) * .13)
          sariPleats.rotation.y = Math.sin(phase * 9.4) * stride * .25
        }
      }
    },
  }
}

export type ValleyAvatar = ReturnType<typeof makeAvatar>

export function makeValleyCharacters() {
  const materials = makeMaterials()
  const bevel = new RoundedBoxGeometry(1, 1, 1, 1, .084)
  const box = new THREE.BoxGeometry()
  return () => ({ brishti: makeAvatar('brishti', materials, bevel, box), himan: makeAvatar('himan', materials, bevel, box) })
}
