interface CampusSceneBounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  width: number
  depth: number
  centerX: number
  centerZ: number
}

interface CampusSceneCloudConfig {
  key: string
  position: [number, number, number]
  scale: number
  opacity: number
  lobes: Array<{
    offset: [number, number, number]
    radius: number
  }>
}

interface CampusSceneEffectContext {
  bounds: CampusSceneBounds
  backdropRadius: number
  variant: string
  qualityLevel: 'low' | 'medium' | 'high'
  isNight: boolean
  showProceduralSky: boolean
  world?: { kind?: string } | null
}

interface CampusSceneCloudLayerEffect {
  kind: 'clouds'
  clouds: CampusSceneCloudConfig[]
}

type CampusSceneEffect = CampusSceneCloudLayerEffect

interface CampusSceneEffectProvider {
  id: string
  displayName: string
  priority?: number
  replacesKinds?: CampusSceneEffect['kind'][]
  matches(context: CampusSceneEffectContext): boolean
  createEffects(context: CampusSceneEffectContext): CampusSceneEffect[]
}

function createCloudBank(context: CampusSceneEffectContext): CampusSceneCloudLayerEffect | null {
  if (!context.showProceduralSky || context.variant === 'plain') {
    return null
  }

  const baseAltitude = context.variant === 'surreal'
    ? (context.qualityLevel === 'high' ? 12.8 : context.qualityLevel === 'medium' ? 11.9 : 11.2)
    : (context.qualityLevel === 'high' ? 11.6 : context.qualityLevel === 'medium' ? 10.9 : 10.2)
  const radius = context.backdropRadius
  const layerOffsets = context.qualityLevel === 'low'
    ? [-0.12, 0.12]
    : context.qualityLevel === 'medium'
      ? [-0.18, 0.0, 0.2]
      : [-0.24, -0.08, 0.08, 0.24]
  const cloudScale = context.variant === 'surreal' ? 1.34 : 1.18

  const clouds = layerOffsets.map((offset, index) => {
    const spread = radius * (0.13 + index * 0.04)
    const centerX = context.bounds.centerX + radius * (offset * 0.34)
    const centerZ = context.bounds.centerZ - radius * (0.18 + index * 0.06)
    const lobeCount = context.qualityLevel === 'high' ? 9 : context.qualityLevel === 'medium' ? 7 : 6

    const lobes = Array.from({ length: lobeCount }, (_, lobeIndex) => {
      const angle = (lobeIndex / lobeCount) * Math.PI * 2 + index * 0.33
      const localRadius = spread * (0.22 + (lobeIndex % 3) * 0.09)
      const x = Math.cos(angle) * localRadius
      const z = Math.sin(angle) * localRadius * 0.65
      const y = ((lobeIndex % 4) - 1.5) * 0.14

      return {
        offset: [x, y, z] as [number, number, number],
        radius: 0.92 + (lobeIndex % 4) * 0.22
      }
    })

    return {
      key: `community-cloud-bank-${index}`,
      position: [centerX, baseAltitude + index * 0.46, centerZ] as [number, number, number],
      scale: cloudScale * (1 + index * 0.12),
      opacity: context.isNight ? 0.36 : 0.58 - index * 0.06,
      lobes
    }
  })

  return {
    kind: 'clouds',
    clouds
  }
}

export default {
  createSceneEffects(): CampusSceneEffectProvider[] {
    return [
      {
        id: 'community-scene-cloud-bank',
        displayName: 'Community Scene Cloud Bank',
        priority: 140,
        replacesKinds: ['clouds'],
        matches: (context) => context.showProceduralSky && context.variant !== 'plain',
        createEffects: (context) => {
          const clouds = createCloudBank(context)
          return clouds ? [clouds] : []
        }
      }
    ]
  }
}
