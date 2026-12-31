import * as THREE from 'three'
import { MEMORY_PHOTOS, type MemoryPhoto } from './data/memoryPhotos'
import type { Obstacle } from './valleyEstate'
import type { RoomSite } from './valleyMap'
import type { VoxelMaterials } from './voxelMaterials'
import { Blocks, randomSource } from './voxelModels'

const WALNUT = '#684537'
const DARK_WOOD = '#4a3432'
const BRASS = '#cda57b'
const IVORY = '#e9cfb5'
const BLUSH = '#b88c89'
const ROSE = '#92596c'

function rectangle(path: THREE.Path, width: number, height: number) {
  path.moveTo(-width / 2, -height / 2)
  path.lineTo(width / 2, -height / 2)
  path.lineTo(width / 2, height / 2)
  path.lineTo(-width / 2, height / 2)
  path.closePath()
}

function molding(width: number, height: number, openingWidth: number, openingHeight: number, depth: number) {
  const shape = new THREE.Shape(), opening = new THREE.Path()
  rectangle(shape, width, height)
  rectangle(opening, openingWidth, openingHeight)
  shape.holes.push(opening)
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelThickness: .024, bevelSize: .025 })
}

function plaqueTexture(title: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 76
  const painter = canvas.getContext('2d')!
  const metal = painter.createLinearGradient(0, 0, 0, canvas.height)
  metal.addColorStop(0, '#b28860')
  metal.addColorStop(.54, '#e8c49a')
  metal.addColorStop(1, '#ac7958')
  painter.fillStyle = metal
  painter.fillRect(0, 0, 512, 76)
  painter.strokeStyle = '#76503d'
  painter.lineWidth = 2
  painter.strokeRect(4, 4, 504, 68)
  for (const x of [17, 495]) painter.fillRect(x - 3, 35, 6, 6)
  painter.fillStyle = '#4b2f31'
  painter.font = 'bold 28px Georgia'
  painter.textAlign = 'center'
  painter.textBaseline = 'middle'
  painter.fillText(title, 256, 39, 453)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function buildMemoryInterior(scene: THREE.Scene, room: RoomSite, base: number, materials: VoxelMaterials, obstacles: Obstacle[], covering: Blocks) {
  const { x, z, width, depth } = room
  const gallery = new THREE.Group()
  gallery.name = 'Memory House interior'
  gallery.position.set(x, base, z)
  scene.add(gallery)
  const oak = new Blocks('wood'), plaster = new Blocks('plaster'), upholstery = new Blocks()
  const greenery = new Blocks('leaves'), glow = new Blocks()
  const light = new THREE.MeshBasicMaterial({ toneMapped: false })
  const random = randomSource(64)
  const timber = ['#8c6251', '#9f705b', '#986c56', '#a57b61', '#80594d']
  const tx = width / 2 - .255, tz = depth / 2 - .277

  // Alternating short oak boards and an inset runner leave a broad aisle from the doors.
  oak.add(0, .053, 0, width + .54, .11, depth + .40, DARK_WOOD)
  for (let row = 0; row < 19; row += 1) {
    const pz = -tz + (row + .5) * 2 * tz / 19
    for (let column = 0; column < 7; column += 1) {
      const begin = -tx + 2 * tx * (column + (row % 2 ? -.43 : 0)) / 7
      const left = Math.max(begin, -tx), right = Math.min(tx, begin + 2 * tx / 7)
      oak.add((left + right) / 2, .128, pz, right - left - .019, .064, 2 * tz / 19 - .016, timber[(row * 5 + column * 2 + Math.floor(random() * 4)) % timber.length])
    }
    if (row % 2) oak.add(tx - .375, .128, pz, .72, .064, 2 * tz / 19 - .016, timber[row % timber.length])
  }
  upholstery.add(0, .172, .92, 3.19, .027, 6.76, '#714959')
  upholstery.add(0, .189, .92, 2.86, .014, 6.41, ROSE)
  for (const side of [-1, 1]) {
    upholstery.add(side * 1.46, .194, .92, .045, .018, 6.53, '#d4aa86')
    upholstery.add(0, .194, .92 + side * 3.26, 2.92, .018, .045, '#d4aa86')
    for (let i = 0; i < 12; i += 1) upholstery.add(side * 1.19, .199, -1.83 + i * .50, .095, .016, .095, '#d6ac97', Math.PI / 4)
  }

  // The walls use actual raised panels, inset surfaces and cornices on each side.
  type Wall = 'left' | 'front' | 'right'
  const walls = {
    left: { span: tz * 2, position: [-tx, 0, 0], yaw: Math.PI / 2 },
    front: { span: tx * 2, position: [0, 0, -tz], yaw: 0 },
    right: { span: tz * 2, position: [tx, 0, 0], yaw: -Math.PI / 2 },
  } as const
  const photoLoader = new THREE.TextureLoader()
  const polishedWood = new THREE.MeshStandardMaterial({ color: '#573926', roughness: .45 })
  const gold = new THREE.MeshStandardMaterial({ color: '#cdaa77', roughness: .36, metalness: .30 })
  const mat = new THREE.MeshLambertMaterial({ color: IVORY })

  function makeFrame(wall: Wall, panel: THREE.Group, photo: MemoryPhoto, offset: number) {
    const hero = photo.id === 'baddie'
    const photoWidth = hero ? 1.57 : 2.23, photoHeight = hero ? photoWidth * 1600 / 803 : 2.23
    const width = hero ? 2.50 : 2.90, height = hero ? 3.62 : 2.90
    const frame = new THREE.Group()
    frame.name = `memory-photo:${photo.id}`
    frame.userData.wall = wall
    frame.position.set(offset, hero ? 2.43 : 2.47, .114)
    panel.add(frame)

    const outer = new THREE.Mesh(molding(width, height, width - .30, height - .30, .131), polishedWood)
    const bevel = new THREE.Mesh(molding(width - .31, height - .31, width - .43, height - .43, .043), gold)
    bevel.position.z = .071
    const backing = new THREE.Mesh(new THREE.PlaneGeometry(width - .37, height - .37), mat)
    backing.position.z = .052
    const texture = photoLoader.load(photo.src)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    texture.magFilter = THREE.LinearFilter
    const print = new THREE.Mesh(new THREE.PlaneGeometry(photoWidth, photoHeight), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }))
    print.name = photo.title
    print.position.z = .057
    frame.add(outer, bevel, backing, print)

    const plate = new THREE.Mesh(new THREE.PlaneGeometry(hero ? 1.28 : 1.74, hero ? .182 : .236), new THREE.MeshBasicMaterial({ map: plaqueTexture(photo.title), toneMapped: false }))
    plate.position.set(0, -height / 2 - .141, hero ? .95 : .163)
    frame.add(plate)
  }

  const selections = {
    left: ['kitchen', 'fuchka'],
    front: ['kailash', 'baddie', 'drama'],
    right: ['books', 'hair'],
  } as const
  for (const wall of ['left', 'front', 'right'] as const) {
    const { span, position, yaw } = walls[wall]
    const lining = new THREE.Group()
    lining.position.fromArray(position)
    lining.rotation.y = yaw
    gallery.add(lining)
    const wallWood = new Blocks('wood'), wallPlaster = new Blocks('plaster')
    wallPlaster.add(0, 2.73, .028, span - .04, 2.95, .054, wall === 'front' ? '#d2a19b' : BLUSH)
    wallWood.add(0, .59, .072, span, .98, .12, WALNUT)
    wallWood.add(0, .245, .148, span, .18, .16, DARK_WOOD)
    wallWood.add(0, 1.065, .165, span, .165, .18, '#9c6c52')
    wallWood.add(0, 4.21, .143, span, .165, .19, WALNUT)
    wallWood.add(0, 4.33, .191, span, .091, .24, '#957057')
    const panels = wall === 'front' ? 9 : 8
    for (let i = 0; i < panels; i += 1) {
      const unit = span / panels, center = (i + .5) * unit - span / 2
      wallWood.add(center, .623, .152, unit - .18, .59, .09, i % 2 ? '#8a604c' : '#9a6a54')
      wallWood.add(center, .623, .21, unit - .31, .445, .045, '#795340')
    }
    for (const edge of [-1, 1]) {
      const at = edge * (span / 2 - .28)
      wallWood.add(at, 2.70, .139, .29, 3.23, .18, WALNUT)
      wallWood.add(at, 4.12, .201, .45, .24, .29, '#a87859')
    }
    if (wall === 'front') {
      const accent = new Blocks('plain')
      accent.add(0, 2.48, .066, 2.95, 3.82, .028, '#926471')
      accent.add(0, 2.48, .075, 2.84, 3.72, .017, '#bd898d')
      accent.build(lining, materials, false)
    }
    wallPlaster.build(lining, materials, false)
    wallWood.build(lining, materials, false)
    selections[wall].forEach((id, index, list) => {
      const photo = MEMORY_PHOTOS.find((entry) => entry.id === id)!
      const offset = (index - (list.length - 1) / 2) * (wall === 'front' ? 3.75 : 4.06)
      makeFrame(wall, lining, photo, offset)
      const lampY = wall === 'front' && id === 'baddie' ? 4.30 : 4.065
      const bracket = new Blocks('plain')
      const filament = new Blocks()
      bracket.add(offset, lampY, .114, .24, .075, .18, '#9b6c4a')
      bracket.add(offset, lampY, .225, .86, .067, .15, BRASS)
      filament.add(offset, lampY - .037, .244, .70, .026, .071, '#ffd4a3')
      bracket.build(lining, materials, false)
      filament.build(lining, light, false)
    })
  }

  // A low console and two upholstered benches keep the photos and walkway clear.
  oak.add(0, .43, -4.51, 2.12, .58, .60, WALNUT)
  oak.add(0, .753, -4.51, 2.31, .128, .72, '#a17358')
  oak.add(0, .45, -4.192, 1.86, .31, .04, '#875a49')
  obstacles.push({ x, z: z - 4.51, width: 2.32, depth: .77 })
  for (const side of [-1, 1]) {
    const bx = side * 4.18, bz = -4.02
    oak.add(bx, .42, bz, 2.20, .22, .72, WALNUT)
    upholstery.add(bx, .59, bz, 2.12, .16, .69, '#b78283')
    for (const leg of [-.80, .80]) oak.add(bx + leg, .23, bz, .16, .33, .54, DARK_WOOD)
    obstacles.push({ x: x + bx, z: z + bz, width: 2.2, depth: .73 })

    const px = side * 5.55, pz = 3.86
    plaster.add(px, .34, pz, .61, .45, .58, '#a67a75')
    plaster.add(px, .562, pz, .70, .15, .67, '#c4978a')
    for (let j = 0; j < 6; j += 1) {
      const a = j * 2.4, reach = .43 + random() * .29, h = 1.0 + random() * .49
      const tip: THREE.Vector3Tuple = [px + Math.sin(a) * reach, h, pz + Math.cos(a) * reach]
      oak.beam([px, .59, pz], tip, .054, .052, '#7e584b')
      greenery.add(...tip, .29, .242, .255, j % 2 ? '#e2a5b5' : '#cc8298', a)
      greenery.add(tip[0], tip[1] + .119, tip[2], .20, .123, .20, '#f2c1c6', a)
    }
    obstacles.push({ x: x + px, z: z + pz, width: .65, depth: .62 })
  }
  for (const beam of [-3.5, 0, 3.5]) covering.add(x + beam, 4.14, z, .245, .26, depth, DARK_WOOD, 0, 'wood')
  for (const beam of [-3.42, 0, 3.42]) covering.add(x, 4.18, z + beam, width, .19, .215, WALNUT, 0, 'wood')
  covering.add(x, 4.02, z + .47, .080, .32, .080, WALNUT, 0, 'wood')
  for (const [dx, dz] of [[-.38, -.26], [.38, -.26], [-.38, .26], [.38, .26]]) {
    covering.beam([x, 3.95, z + .47], [x + dx, 3.85, z + .47 + dz], .05, .07, BRASS, 'plain')
    covering.add(x + dx, 3.86, z + .47 + dz, .249, .052, .238, DARK_WOOD, 0, 'wood')
    covering.add(x + dx, 3.59, z + .47 + dz, .258, .055, .247, DARK_WOOD, 0, 'wood')
    for (const cornerX of [-.102, .102]) for (const cornerZ of [-.10, .10]) {
      covering.add(x + dx + cornerX, 3.73, z + .47 + dz + cornerZ, .026, .25, .026, BRASS, 0, 'plain')
    }
    glow.add(dx, 3.73, .47 + dz, .179, .216, .179, '#ffd6a7')
  }
  oak.build(gallery, materials)
  plaster.build(gallery, materials)
  greenery.build(gallery, materials, false)
  upholstery.build(gallery, materials, false)
  const chandelier = glow.build(gallery, light, false)
  const lighting = new THREE.PointLight('#ffd5ae', 10.0, 11, 2)
  lighting.position.set(x, base + 3.51, z + .47)
  lighting.visible = false
  scene.add(lighting)
  return { lighting, chandelier }
}
