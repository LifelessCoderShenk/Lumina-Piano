import {
  createCreateNoteColorDefaults,
  createParticleSettingsDefaults,
  createVisualizerSettingsDefaults,
  handVisualizationInitial,
} from './defaults'
import { CREATE_PITCH_CLASS_PALETTES } from './createNoteColorPalettes'
import type { AppState, CreateNoteColors, HandVisualizationSettings, ParticleSettings, VisualizerSettingsSlice } from './types'

export const VISUAL_STYLE_PRESETS_STORAGE_KEY = 'lumina.visual-style-presets.v1'

type AppearanceSettings = Pick<
  VisualizerSettingsSlice,
  | 'backgroundColor' | 'backgroundStyle' | 'colorMode' | 'fallSpeed' | 'gradientBottomColorLeft' | 'gradientBottomColorLeftBlack'
  | 'gradientBottomColorRight' | 'gradientBottomColorRightBlack' | 'gradientTopColor' | 'laneOpacity'
  | 'keyboardSaber' | 'leftHandColor' | 'musicalLighting' | 'lightingIntensity' | 'noteGradientDirection' | 'noteLabelColor' | 'noteLabelFormat'
  | 'noteGlow' | 'noteLabelSize' | 'noteLabelsOnKeys' | 'noteLabelsOnNotes' | 'noteOpacity' | 'noteStyle' | 'noteWidth' | 'pitchClassColors'
  | 'rightHandColor' | 'scoreOverlayOpacity' | 'scoreOverlaySize' | 'splitPitch' | 'velocityHighColor' | 'velocityLowColor'
>

export interface VisualStyle {
  appearance: AppearanceSettings
  createNoteColors: CreateNoteColors
  handVisualization?: HandVisualizationSettings
  particleSettings: ParticleSettings
}

export interface VisualStylePreset {
  id: string
  name: string
  createdAt: number
  style: VisualStyle
}

const APPEARANCE_KEYS: readonly (keyof AppearanceSettings)[] = [
  'backgroundColor', 'backgroundStyle', 'colorMode', 'fallSpeed', 'gradientBottomColorLeft', 'gradientBottomColorLeftBlack',
  'gradientBottomColorRight', 'gradientBottomColorRightBlack', 'gradientTopColor', 'laneOpacity',
  'keyboardSaber', 'leftHandColor', 'musicalLighting', 'lightingIntensity', 'noteGradientDirection', 'noteLabelColor', 'noteLabelFormat', 'noteLabelSize',
  'noteGlow', 'noteLabelsOnKeys', 'noteLabelsOnNotes', 'noteOpacity', 'noteStyle', 'noteWidth', 'pitchClassColors', 'rightHandColor',
  'scoreOverlayOpacity', 'scoreOverlaySize', 'splitPitch', 'velocityHighColor', 'velocityLowColor',
]

const auroraPitchClassColors = CREATE_PITCH_CLASS_PALETTES.find(({ id }) => id === 'aurora')!.colors

export const BUILT_IN_VISUAL_STYLE_PRESETS: readonly VisualStylePreset[] = [
  createBuiltInVisualStylePreset('builtin-clean-studio', 'Clean Studio', {}),
  createBuiltInVisualStylePreset('builtin-concert-gem', 'Concert Gem', {
    appearance: {
      backgroundColor: '#08060d',
      backgroundStyle: 'stage',
      keyboardSaber: true,
      lightingIntensity: 145,
      noteGlow: 125,
      noteLabelsOnNotes: false,
      noteStyle: 'gem',
    },
    createNoteColors: {
      mode: 'gradient',
      singleColor: '#c69cff',
    },
    particleSettings: {
      density: 65,
      glow: 170,
      lifetime: 90,
      size: 125,
      speed: 135,
      spread: 60,
      style: 'ray',
    },
  }),
  createBuiltInVisualStylePreset('builtin-aurora-glass', 'Aurora Glass', {
    appearance: {
      backgroundColor: '#040612',
      backgroundStyle: 'aurora',
      lightingIntensity: 125,
      noteGlow: 135,
      noteLabelsOnNotes: false,
      noteStyle: 'crystal',
    },
    createNoteColors: {
      mode: 'pitchClass',
      pitchClassColors: auroraPitchClassColors,
    },
    particleSettings: {
      density: 40,
      glow: 170,
      lifetime: 200,
      size: 65,
      speed: 190,
      spread: 160,
      style: 'wisp',
    },
  }),
  cinematic('Liquid Glass', 'glass', 'flat', 'wisp', {
    mode: 'pitchClass', pitchClassColors: {
      0: '#347bff', 1: '#3a94ff', 2: '#30bfff', 3: '#1de0ff', 4: '#18efdb', 5: '#2ccdef',
      6: '#309dff', 7: '#525bff', 8: '#4672ff', 9: '#399dff', 10: '#35ccff', 11: '#44f5ec',
    },
  }),
  cinematic('Ember', 'gem', 'flat', 'spark', {
    mode: 'velocity', velocityLowColor: '#ff6426', velocityHighColor: '#ffda80',
  }),
  cinematic('Celestial', 'outline', 'aurora', 'spark', {
    mode: 'velocity', velocityLowColor: '#426aff', velocityHighColor: '#9edaff',
  }),
  cinematic('Pearl', 'pearl', 'flat', 'spark', {
    mode: 'pitchClass', pitchClassColors: {
      0: '#ffb486', 1: '#ffcfa1', 2: '#ffe2b7', 3: '#ffc599', 4: '#ffa5ac', 5: '#ee91d3',
      6: '#d298ff', 7: '#ac93ff', 8: '#bda6ff', 9: '#edabdf', 10: '#ffabb8', 11: '#ffbb99',
    },
  }),
  cinematic('Aurora', 'crystal', 'aurora', 'wisp', {
    mode: 'pitchClass', pitchClassColors: auroraPitchClassColors,
  }),
]

function cinematic(
  name: string, noteStyle: AppearanceSettings['noteStyle'],
  backgroundStyle: AppearanceSettings['backgroundStyle'],
  style: ParticleSettings['style'], createNoteColors: Partial<CreateNoteColors>,
) {
  const glass = noteStyle === 'glass'
  const pearl = noteStyle === 'pearl'
  const aurora = noteStyle === 'crystal'
  return createBuiltInVisualStylePreset('builtin-' + name.toLowerCase().replaceAll(' ', '-'), name, {
    appearance: {
      noteStyle, backgroundStyle, backgroundColor: '#030409', laneOpacity: 0,
      noteGlow: pearl ? 74 : glass ? 78 : 86,
      musicalLighting: true,
      lightingIntensity: aurora ? 40 : pearl || glass ? 68 : 62,
      noteLabelsOnKeys: false, noteLabelsOnNotes: false,
    },
    createNoteColors,
    particleSettings: {
      enabled: true, layered: true, style, density: aurora ? 77 : glass ? 95 : 115, glow: aurora ? 85 : glass ? 99 : 120,
      lifetime: pearl ? 178 : 145, speed: glass ? 160 : 130, spread: pearl ? 98 : 72, size: pearl ? 76 : 88,
    },
  })
}

export function captureVisualStyle(state: AppState): VisualStyle {
  const appearance = {} as AppearanceSettings
  for (const key of APPEARANCE_KEYS) {
    (appearance as Record<string, unknown>)[key] = structuredClone(state[key])
  }
  return {
    appearance,
    createNoteColors: structuredClone(state.createNoteColors),
    handVisualization: structuredClone(state.handVisualization),
    particleSettings: structuredClone(state.particleSettings),
  }
}

export function applyVisualStyle(state: AppState, style: VisualStyle): void {
  Object.assign(state, structuredClone(style.appearance))
  state.backgroundImage = null
  state.backgroundStyle = style.appearance.backgroundStyle ?? 'flat'
  state.fallSpeed = style.appearance.fallSpeed ?? 100
  state.keyboardSaber = style.appearance.keyboardSaber ?? false
  state.musicalLighting = style.appearance.musicalLighting ?? false
  state.lightingIntensity = style.appearance.lightingIntensity ?? 100
  state.noteGlow = style.appearance.noteGlow ?? 100
  state.noteOpacity = style.appearance.noteOpacity ?? 100
  state.noteWidth = style.appearance.noteWidth ?? 100
  state.scoreOverlayOpacity = style.appearance.scoreOverlayOpacity ?? 100
  state.scoreOverlaySize = style.appearance.scoreOverlaySize ?? 'standard'
  state.createNoteColors = structuredClone(style.createNoteColors)
  state.handVisualization = structuredClone(style.handVisualization ?? handVisualizationInitial)
  state.particleSettings = {
    ...structuredClone(style.particleSettings),
    colorMode: style.particleSettings.colorMode ?? 'note',
    customColor: style.particleSettings.customColor ?? '#7ec8ff',
    style: style.particleSettings.style ?? 'spark',
  }
}

export function loadVisualStylePresets(storage: Pick<Storage, 'getItem'> = window.localStorage): VisualStylePreset[] {
  try {
    const text = storage.getItem(VISUAL_STYLE_PRESETS_STORAGE_KEY)
    if (text == null) return []
    const value: unknown = JSON.parse(text)
    return Array.isArray(value) ? value.filter(isVisualStylePreset) : []
  } catch {
    return []
  }
}

export function storeVisualStylePresets(
  presets: readonly VisualStylePreset[],
  storage: Pick<Storage, 'setItem'> = window.localStorage,
): void {
  storage.setItem(VISUAL_STYLE_PRESETS_STORAGE_KEY, JSON.stringify(presets))
}

export function createVisualStylePreset(name: string, state: AppState): VisualStylePreset {
  const cleanName = name.trim().replace(/\s+/g, ' ').slice(0, 40)
  if (cleanName.length === 0) throw new Error('Enter a style name.')
  return {
    id: globalThis.crypto?.randomUUID?.() ?? `style-${Date.now()}`,
    name: cleanName,
    createdAt: Date.now(),
    style: captureVisualStyle(state),
  }
}

export function visualStyleMatches(left: VisualStyle, right: VisualStyle): boolean {
  return JSON.stringify(left) === JSON.stringify(right)
}

function createBuiltInVisualStylePreset(
  id: string,
  name: string,
  patch: {
    appearance?: Partial<AppearanceSettings>
    createNoteColors?: Partial<CreateNoteColors>
    particleSettings?: Partial<ParticleSettings>
  },
): VisualStylePreset {
  const completeAppearance = { ...createVisualizerSettingsDefaults(), ...patch.appearance }
  const appearance = {} as AppearanceSettings
  for (const key of APPEARANCE_KEYS) {
    (appearance as Record<string, unknown>)[key] = structuredClone(completeAppearance[key])
  }

  return {
    createdAt: 0,
    id,
    name,
    style: {
      appearance,
      createNoteColors: {
        ...createCreateNoteColorDefaults(),
        ...structuredClone(patch.createNoteColors ?? {}),
      },
      handVisualization: structuredClone(handVisualizationInitial),
      particleSettings: {
        ...createParticleSettingsDefaults(),
        ...patch.particleSettings,
      },
    },
  }
}

function isVisualStylePreset(value: unknown): value is VisualStylePreset {
  if (value == null || typeof value !== 'object') return false
  const preset = value as Partial<VisualStylePreset>
  return typeof preset.id === 'string' && typeof preset.name === 'string'
    && Number.isFinite(preset.createdAt) && preset.style != null
    && typeof preset.style === 'object' && preset.style.appearance != null
    && preset.style.createNoteColors != null && preset.style.particleSettings != null
}
