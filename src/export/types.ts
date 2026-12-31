export type ExportQuality = 'standard' | 'high' | 'maximum'

export interface ExportSettings {
  tutorial?: import('./tutorial').Tutorial
  range?: { startSeconds: number; endSeconds: number }
  quality?: ExportQuality
  outputPath: string
  includeAudio: boolean
}

export interface ExportResolution {
  width: number
  height: number
}

export interface ExportProgress {
  progress: number
  framesRendered: number
  totalFrames: number
  estimatedSecondsRemaining: number
  phase: 'frames' | 'audio' | 'combining' | 'done'
}
