// Independent envelopes keep sharp attacks local while the stage builds slowly.
export class MusicalLighting {
  private time = Number.NaN
  phrase = 0
  accent = 0

  reset() {
    this.time = Number.NaN
    this.phrase = this.accent = 0
  }

  update(time: number, heldPower: number, attackPower: number) {
    const dt = time - this.time
    this.time = time
    const phrase = 1 - Math.exp(-heldPower / 2.6)
    const accent = 1 - Math.exp(-attackPower / 1.7)
    if (!Number.isFinite(dt) || dt < 0 || dt > 0.5) {
      this.phrase = phrase
      this.accent = accent
      return
    }
    const approach = (value: number, target: number, rise: number, fall: number) =>
      target + (value - target) * Math.exp(-dt / (target > value ? rise : fall))
    this.phrase = approach(this.phrase, phrase, 0.32, 0.78)
    this.accent = approach(this.accent, accent, 0.045, 0.18)
  }
}
