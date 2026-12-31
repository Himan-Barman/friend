import * as THREE from 'three'
import { DEFAULT_PERSONALIZATION } from './data/plans'
import { BUILDINGS } from './valleyMap'
import { createBathymetry } from './valleyAquaticMap'
import { buildCliffs } from './valleyCliffs'
import { buildEstate, type Obstacle } from './valleyEstate'
import type { ValleyTime, ValleyWeather } from './valleyEnvironment'
import { createRoom } from './valleyRooms'
import { buildTerrain } from './valleyTerrain'
import { buildFish } from './valleyFish'
import { buildHabitat } from './valleyHabitat'
import { buildRoad } from './valleyRoad'
import { buildTraffic } from './valleyTraffic'
import { buildLake, WATER_PROFILES, type WaterQuality } from './valleyWater'
import { buildPassWall } from './valleyPassWall'
import { buildStoryWall } from './valleyStoryWalls'
import { createVoxelMaterials } from './voxelMaterials'

export type { Obstacle } from './valleyEstate'

export function buildValley(scene: THREE.Scene, names: { friendName: string; senderName: string } = DEFAULT_PERSONALIZATION) {
  const obstacles: Obstacle[] = []
  const { materials, time: waterTime, weather } = createVoxelMaterials()
  const basin = createBathymetry()
  buildTerrain(scene, materials, basin, waterTime, weather)
  const lake = buildLake(scene, basin)
  const cliffs = buildCliffs(scene, materials, obstacles)
  const habitat = buildHabitat(scene, basin, materials)
  const fish = buildFish(scene, basin, habitat.rocks)
  const estate = buildEstate(scene, materials, obstacles, cliffs.treeLedges, waterTime, weather)
  const rooms = BUILDINGS.map((room) => createRoom(scene, room, materials, obstacles, estate.lantern))
  const passFrames = buildPassWall(scene, materials)
  const storyFrames = { letter: buildStoryWall(scene, materials, 'letter', names), terms: buildStoryWall(scene, materials, 'terms', names) }
  const road = buildRoad(scene, materials, weather, obstacles)
  const traffic = buildTraffic(scene)
  const estateDetails = estate.finish()
  estateDetails.lanterns.push(...road.listenerLights)
  let profile = WATER_PROFILES.low as typeof WATER_PROFILES[WaterQuality]
  const aquatic = {
    setQuality(quality: WaterQuality) {
      profile = WATER_PROFILES[quality]
      lake.setQuality(quality)
      cliffs.setDetail(profile.detail >= 2)
    },
    setEnvironment(weather: ValleyWeather, time: ValleyTime) { lake.setEnvironment(weather, time) },
    update(time: number, eye: THREE.Vector3) {
      waterTime.value = time
      lake.update(time, eye)
      habitat.update(time, profile.detail, eye)
    },
    updateFish(elapsed: number, eye: THREE.Vector3) { return fish.update(elapsed, profile.fish, eye) },
    dispose() { lake.dispose(); fish.dispose() },
  }
  return { obstacles, rooms, passFrames, storyFrames, aquatic, road, traffic, surfaceWeather: weather, ...estateDetails }
}
