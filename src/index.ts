const protocolVersion = 1
const pluginId = 'artworks-studio-plugin-effect-clouds'
const providerId = 'community-scene-cloud-bank'
const providers = [{
  id: providerId,
  displayName: 'Community Scene Cloud Bank',
  pluginId,
  author: 'Art.Works! Studio Community',
  repositoryUrl: 'https://github.com/cnichte/artworks-studio-plugin-effect-clouds',
  priority: 140,
  replacesKinds: ['clouds'],
  defaults: { cloudDensity: 1, opacityScale: 1 },
  schema: [
    { key: 'cloudDensity', label: 'Dichte', type: 'number', min: 0.4, max: 1.8, step: 0.05 },
    { key: 'opacityScale', label: 'Deckkraft', type: 'number', min: 0.2, max: 1.8, step: 0.05 }
  ]
}]

interface Bounds {
  centerX: number
  centerZ: number
}

interface Context {
  bounds: Bounds
  backdropRadius: number
  variant: string
  qualityLevel: 'low' | 'medium' | 'high'
  isNight: boolean
  showProceduralSky: boolean
}

interface SandboxInput {
  protocolVersion: number
  operation: string
  pluginId: string
  providerId?: string
  context?: Context
  config?: Record<string, string | number | boolean>
}

function createClouds(context: Context, config: Record<string, string | number | boolean>) {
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
  const cloudDensity = typeof config.cloudDensity === 'number' ? config.cloudDensity : 1
  const opacityScale = typeof config.opacityScale === 'number' ? config.opacityScale : 1
  const clouds = layerOffsets.map((offset, index) => {
    const spread = radius * (0.13 + index * 0.04)
    const centerX = context.bounds.centerX + radius * (offset * 0.34)
    const centerZ = context.bounds.centerZ - radius * (0.18 + index * 0.06)
    const lobeCount = context.qualityLevel === 'high' ? 9 : context.qualityLevel === 'medium' ? 7 : 6
    const lobes = Array.from({ length: lobeCount }, (_, lobeIndex) => {
      const angle = (lobeIndex / lobeCount) * Math.PI * 2 + index * 0.33
      const localRadius = spread * (0.22 + (lobeIndex % 3) * 0.09)
      return {
        offset: [
          Math.cos(angle) * localRadius,
          ((lobeIndex % 4) - 1.5) * 0.14,
          Math.sin(angle) * localRadius * 0.65
        ],
        radius: 0.92 + (lobeIndex % 4) * 0.22
      }
    })
    return {
      key: `community-cloud-bank-${index}`,
      position: [centerX, baseAltitude + index * 0.46, centerZ],
      scale: cloudScale * (1 + index * 0.12) * cloudDensity,
      opacity: Math.max(0.08, Math.min(1, (context.isNight ? 0.36 : 0.58 - index * 0.06) * opacityScale)),
      lobes
    }
  })
  return { kind: 'clouds', clouds }
}

export default {
  evaluate(input: SandboxInput) {
    if (input.protocolVersion !== protocolVersion) {
      throw new TypeError('Invalid clouds sandbox request')
    }
    if (input.operation === 'describe-scene-effects') {
      if (input.pluginId !== pluginId) throw new TypeError('Invalid clouds sandbox plugin id')
      return { protocolVersion, providers }
    }
    if (input.operation !== 'scene-effects' || input.providerId !== providerId || !input.context || !input.config) {
      throw new TypeError('Unsupported clouds sandbox operation')
    }
    const effects = input.context.showProceduralSky && input.context.variant !== 'plain'
      ? [createClouds(input.context, input.config)]
      : []
    return { protocolVersion, effects }
  }
}
