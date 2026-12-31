import * as THREE from 'three'
import type { AvatarDetail, DrawBlock } from './valleyCharacters'
import type { ValleyWeather } from './valleyEnvironment'
import type { BengaliOutfit } from './valleyWardrobe'

interface ClothingMounts {
  torso: THREE.Group
  head: THREE.Group
  arms: THREE.Group[]
  legs: THREE.Group[]
}

function embroidery(draw: DrawBlock, x: number, y: number, z: number, size: number, thread: string, center: string) {
  draw('stitch', thread, x, y, z, size, size, .017, Math.PI / 4)
  draw('stitch', center, x, y, z + Math.sign(z) * .012, size * .44, size * .44, .013, Math.PI / 4)
}

export function dressCharacter(
  outfit: BengaliOutfit, brishti: boolean, weather: ValleyWeather, mounts: ClothingMounts,
  detail: AvatarDetail,
) {
  const { cloth, main, pleat, blouse, border, thread, lower, shoe, wrap } = outfit
  const { torso, head, arms, legs } = mounts
  const draw = detail(torso)
  const rain = weather === 'rainy'
  const winter = weather === 'winter'
  const pallu = new THREE.Group()
  pallu.position.set(brishti ? .211 : -.199, 1.423, -.242)
  torso.add(pallu)
  const sariPleats = brishti ? new THREE.Group() : null

  draw(cloth, brishti ? blouse : main, 0, 1.174, 0, .620, .469, .454)
  draw(cloth, brishti ? blouse : main, 0, 1.344, -.033, .679, .193, .441)
  draw(cloth, brishti ? main : pleat, 0, .965, -.009, .588, .224, .430)
  draw(cloth, brishti ? main : blouse, 0, .884, -.002, .677, .138, .483)
  if (brishti) {
    draw(cloth, border, .041, 1.186, .255, .337, .584, .092, -.505)
    draw(cloth, main, .036, 1.184, .307, .256, .562, .035, -.505)
    draw('stitch', thread, .163, 1.109, .323, .021, .562, .021, -.505)
    draw(cloth, pleat, -.015, 1.213, .322, .047, .534, .022, -.505)
    for (let i = 0; i < 4; i++) embroidery(draw, -.059 + i * .061, .978 + i * .101, .338, .035, thread, border)
    draw(cloth, border, 0, .979, -.015, .614, .074, .491)
    draw('stitch', thread, 0, .968, .241, .589, .016, .023)
    draw(cloth, border, .211, 1.423, -.022, .321, .121, .560, -.075)
    draw(cloth, main, .211, 1.480, -.021, .245, .054, .528, -.075)
    draw('metal', thread, -.080, 1.377, .249, .123, .024, .031, .045)
    draw('metal', '#d99751', -.081, 1.346, .268, .042, .062, .037, Math.PI / 4)
    if (sariPleats) {
      torso.add(sariPleats)
      sariPleats.position.set(0, .902, .249)
      const pleats = detail(sariPleats)
      const length = rain ? .552 : .625
      pleats(cloth, main, -.012, -length * .48, .019, .206, length, .078, .016)
      pleats(cloth, pleat, -.062, -length * .47, .057, .038, length * .94, .022, .036)
      pleats(cloth, main, .031, -length * .48, .067, .086, length * .97, .048, -.016)
      pleats(cloth, border, -.012, -length + .023, .045, .210, .061, .083)
      pleats('stitch', thread, -.012, -length + .044, .091, .191, .017, .016)
      embroidery(pleats, .032, -length + .102, .087, .055, thread, border)
    }
  } else {
    draw(cloth, blouse, 0, 1.448, 0, .401, .119, .371)
    draw(cloth, border, 0, 1.47, .178, .356, .061, .045)
    draw(cloth, pleat, 0, 1.244, .243, .128, .427, .048)
    draw('stitch', border, -.049, 1.249, .268, .022, .410, .023)
    draw('stitch', thread, .051, 1.249, .265, .018, .408, .020)
    for (let i = 0; i < 4; i++) draw('metal', thread, .005, 1.111 + i * .081, .275, .032, .030, .020)
    draw(cloth, pleat, -.183, 1.235, .234, .154, .058, .034)
    draw('stitch', border, -.182, 1.259, .254, .143, .018, .018)
    for (const side of [-1, 1]) draw(cloth, pleat, side * .281, 1.005, -.004, .051, .317, .437)
    draw('stitch', border, 0, .904, .248, .592, .026, .019)
  }

  for (const [i, arm] of arms.entries()) {
    const side = i * 2 - 1
    const sleeve = detail(arm)
    const short = brishti && !rain && !winter
    sleeve(cloth, brishti ? blouse : main, 0, short ? -.123 : -.184, -.005, .255, short ? .249 : .381, .353)
    sleeve(cloth, pleat, side * .101, short ? -.119 : -.176, .021, .054, short ? .199 : .320, .252)
    sleeve(cloth, border, 0, short ? -.228 : -.357, -.002, .255, .049, .355)
    sleeve('stitch', thread, 0, short ? -.244 : -.37, .173, .219, .018, .020)
    if (brishti) {
      sleeve('metal', thread, 0, -.365, .015, .219, .033, .269)
      sleeve('stitch', border, 0, -.391, .016, .208, .019, .260)
    }
  }

  for (const [i, leg] of legs.entries()) {
    const side = i * 2 - 1
    const ankle = detail(leg)
    ankle(cloth, lower, 0, -.384, .004, .282, .698, .384)
    ankle(cloth, brishti ? main : blouse, 0, brishti ? -.275 : -.171, .012, .322, brishti ? (rain ? .547 : .701) : .390, .464)
    const hem = brishti ? (rain ? -.548 : -.617) : -.345
    ankle(cloth, border, 0, hem, .015, .330, .072, .481)
    ankle('stitch', thread, 0, hem + .028, .258, .324, .018, .016)
    ankle('stitch', thread, 0, hem + .028, -.228, .326, .017, .018)
    for (const face of [-1, 1]) {
      for (let fold = -1; fold <= 1; fold++) {
        ankle(cloth, pleat, fold * .103, hem * .46, face * .242 + .013, .039, Math.abs(hem) * .81, .042, side * fold * .047)
      }
      if (brishti) {
        embroidery(ankle, -.080, hem + .119, face * .264, .044, thread, border)
        embroidery(ankle, .079, hem + .119, face * .264, .044, thread, border)
      }
    }
    if (!brishti) {
      ankle(cloth, pleat, -side * .053, -.493, .187, .080, .275, .065, side * .12)
      ankle(cloth, lower, side * .068, -.521, .212, .121, .226, .057, -side * .13)
    }
    ankle('leather', shoe, 0, -.790, .082, .316, .146, .487)
    ankle('stitch', '#3e2e36', 0, -.850, .078, .322, .053, .493)
    if (rain || winter) {
      ankle('leather', shoe, 0, -.700, -.037, .289, .259, .351)
      ankle('leather', pleat, 0, -.604, -.035, .294, .061, .358)
      ankle('stitch', border, side * .12, -.705, .159, .040, .084, .051)
    } else {
      ankle('stitch', thread, 0, -.738, .18, .242, .037, .084, side * .105)
      ankle('leather', shoe, side * .029, -.776, .310, .163, .079, .067)
    }
  }

  if (brishti || wrap) {
    const drape = detail(pallu)
    const exposedWrap = !rain && wrap
    const drapeCloth = exposedWrap ? exposedWrap.cloth : cloth
    const outer = exposedWrap ? exposedWrap.main : main
    const fold = exposedWrap ? exposedWrap.fold : pleat
    const edge = exposedWrap ? exposedWrap.edge : border
    const metalThread = winter ? wrap?.edge ?? thread : thread
    const width = winter ? .481 : brishti ? .379 : .280
    const length = rain ? .479 : winter ? .603 : .653
    drape(drapeCloth, edge, -.021, -length * .45, -.058, width + .060, length, .088, -.086, .05)
    drape(drapeCloth, outer, -.021, -length * .45, -.107, width - .044, length * .91, .051, -.086, .05)
    for (const side of [-1, 1]) {
      const x = width * .49 * side - .021
      drape('stitch', metalThread, x, -length * .44, -.115, .017, length * .96, .024, -.086, .05)
      drape(drapeCloth, fold, x * .59, -length * .46, -.137, .043, length * .86, .032, -.086, .05)
    }
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * width * .159 - .008
      drape('stitch', metalThread, x, -length * .95, -.108 - i * .004, .022, .048 + (i % 2) * .020, .023, -.085)
      if (i % 2 === 0) embroidery(drape, x, -length * .66, -.160, .048, metalThread, edge)
    }
    drape('stitch', metalThread, -.01, -length * .793, -.159, width, .025, .024, -.086)
  }

  if (rain && wrap) {
    draw(wrap.cloth, wrap.main, 0, 1.317, -.125, .753, .286, .394)
    draw(wrap.cloth, wrap.fold, 0, 1.169, -.279, .622, .251, .122)
    draw(wrap.cloth, wrap.main, 0, 1.176, -.333, .554, .208, .038)
    draw('stitch', wrap.edge, 0, 1.075, -.355, .510, .020, .019)
    for (const side of [-1, 1]) {
      draw(wrap.cloth, wrap.main, side * .308, 1.300, .095, .152, .288, .439, side * .22)
      draw('stitch', wrap.edge, side * .251, 1.269, .325, .023, .244, .026, side * .16)
    }
    draw('metal', wrap.edge, 0, 1.405, .279, .073, .054, .037)
    const hood = detail(head)
    hood(wrap.cloth, wrap.fold, 0, .389, -.213, .726, .716, .378)
    hood(wrap.cloth, wrap.main, 0, .739, -.063, .763, .144, .690, 0, -.09)
    hood(wrap.cloth, wrap.edge, 0, .724, .285, .678, .056, .113)
    for (const side of [-1, 1]) {
      hood(wrap.cloth, wrap.main, side * .348, .414, -.020, .151, .582, .541, side * .03)
      hood(wrap.cloth, wrap.fold, side * .368, .168, .184, .107, .169, .232, side * .22)
      hood('stitch', wrap.edge, side * .316, .42, .282, .048, .486, .077, side * .06, .04)
    }
  } else if (winter && wrap) {
    draw(wrap.cloth, wrap.main, 0, 1.405, -.105, .744, .219, .401)
    draw(wrap.cloth, wrap.fold, 0, 1.332, -.241, .730, .145, .223)
    draw(wrap.cloth, wrap.main, 0, 1.347, .205, .658, .175, .199, brishti ? -.104 : .130)
    draw('stitch', wrap.edge, 0, 1.307, .312, .626, .027, .034, brishti ? -.104 : .130)
    draw(wrap.cloth, wrap.fold, brishti ? -.231 : .228, 1.152, .254, .160, .350, .099, brishti ? -.170 : .134)
    draw(wrap.cloth, wrap.main, brishti ? -.215 : .212, 1.135, .307, .138, .360, .043, brishti ? -.170 : .134)
    for (let i = 0; i < 5; i++) {
      const x = (brishti ? -.245 : .238) + (i - 2) * .028
      draw('stitch', wrap.edge, x, .948, .316, .015, .054 + i % 2 * .017, .019)
    }
  } else if (wrap) {
    draw(wrap.cloth, wrap.main, -.235, 1.421, .028, .233, .101, .552)
    draw(wrap.cloth, wrap.fold, -.217, 1.232, .254, .209, .463, .079, -.13)
    draw(wrap.cloth, wrap.main, -.215, 1.228, .302, .156, .462, .041, -.13)
    draw('stitch', wrap.edge, -.207, 1.015, .328, .180, .025, .022, -.13)
  }
  return { pallu, sariPleats }
}
