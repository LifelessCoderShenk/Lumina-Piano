import { renderScore } from '../components/TranscriptorMode/ScoreSheet'
import { scoreFontData } from './scoreFontData'
import type { ScoreDocument } from './types'

export async function renderScorePage(score: ScoreDocument, page: number, width: number, chords: boolean) {
  const host = document.createElement('div')
  renderScore(host, { ...score, measures: score.measures.slice(page * 2, page * 2 + 2) }, width, chords, { measuresPerSystem: 2 })
  const svg = host.querySelector('svg')!
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style')
  style.textContent = `@font-face{font-family:Bravura;src:url(${scoreFontData})}`
  svg.prepend(style)
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }))
  const image = new Image()
  try { image.src = url; await image.decode(); return image }
  finally { URL.revokeObjectURL(url) }
}
