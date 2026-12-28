import { orientationTransform, swapsSides } from '@/utils/exifOrientation'
import { decodeUpright } from '@/utils/image'

export const SKETCH_SIZE = 512

export type SketchDetail = 'simple' | 'balanced' | 'detailed'
export type SketchFraming = 'portrait' | 'center'

export interface SketchOptions {
  detail?: SketchDetail
  framing?: SketchFraming
}

interface SketchPreset {
  sigma: number
  tau: number
  phi: number
  edgeLow: number
  edgeHigh: number
}

// XDoG (extended difference of Gaussians) gives clean ink-like outlines with
// soft anti-aliased strokes. Larger sigma drops small skin texture; larger
// phi sharpens the contrast between strokes and paper.
const PRESETS: Record<SketchDetail, SketchPreset> = {
  simple: { sigma: 2.2, tau: 0.98, phi: 28, edgeLow: 0.05, edgeHigh: 0.18 },
  balanced: { sigma: 1.55, tau: 0.98, phi: 34, edgeLow: 0.04, edgeHigh: 0.15 },
  detailed: { sigma: 1.05, tau: 0.98, phi: 42, edgeLow: 0.03, edgeHigh: 0.12 }
}

const INK: [number, number, number] = [38, 52, 46]
const MAX_SOURCE_DIMENSION = 1024

function clamp01(value: number) {
  return value < 0 ? 0 : value > 1 ? 1 : value
}

// Smooths skin texture and grain while keeping strong facial edges, so the
// final drawing has clean strokes instead of stubble speckles.
function bilateralSmooth(
  source: Float32Array,
  width: number,
  height: number,
  radius = 2,
  spatialSigma = 1.8,
  rangeSigma = 0.08
): Float32Array {
  const spatial = new Float32Array((radius * 2 + 1) ** 2)
  let index = 0
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      spatial[index++] = Math.exp(
        -(dx * dx + dy * dy) / (2 * spatialSigma * spatialSigma)
      )
    }
  }
  const rangeFactor = 1 / (2 * rangeSigma * rangeSigma)
  const output = new Float32Array(source.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const center = source[y * width + x]
      let sum = 0
      let weightSum = 0
      index = 0
      for (let dy = -radius; dy <= radius; dy++) {
        const sy = y + dy < 0 ? 0 : y + dy >= height ? height - 1 : y + dy
        for (let dx = -radius; dx <= radius; dx++) {
          const sx = x + dx < 0 ? 0 : x + dx >= width ? width - 1 : x + dx
          const value = source[sy * width + sx]
          const diff = value - center
          const weight =
            spatial[index++] * Math.exp(-(diff * diff) * rangeFactor)
          sum += value * weight
          weightSum += weight
        }
      }
      output[y * width + x] = sum / weightSum
    }
  }
  return output
}

function gaussianBlur(
  source: Float32Array,
  width: number,
  height: number,
  sigma: number
): Float32Array {
  const radius = Math.max(1, Math.ceil(sigma * 3))
  const kernel = new Float32Array(radius * 2 + 1)
  let sum = 0
  for (let i = -radius; i <= radius; i++) {
    const weight = Math.exp(-(i * i) / (2 * sigma * sigma))
    kernel[i + radius] = weight
    sum += weight
  }
  for (let i = 0; i < kernel.length; i++) kernel[i] /= sum

  const horizontal = new Float32Array(source.length)
  for (let y = 0; y < height; y++) {
    const row = y * width
    for (let x = 0; x < width; x++) {
      let value = 0
      for (let k = -radius; k <= radius; k++) {
        const sx = x + k < 0 ? 0 : x + k >= width ? width - 1 : x + k
        value += source[row + sx] * kernel[k + radius]
      }
      horizontal[row + x] = value
    }
  }

  const output = new Float32Array(source.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let value = 0
      for (let k = -radius; k <= radius; k++) {
        const sy = y + k < 0 ? 0 : y + k >= height ? height - 1 : y + k
        value += horizontal[sy * width + x] * kernel[k + radius]
      }
      output[y * width + x] = value
    }
  }
  return output
}

// Stretches the tonal range between the 2nd and 98th percentile so faded
// scans and high-key phone photos still produce clear strokes.
function normalizeContrast(values: Float32Array) {
  const histogram = new Uint32Array(256)
  for (let i = 0; i < values.length; i++) {
    histogram[Math.round(clamp01(values[i]) * 255)]++
  }
  const lowTarget = values.length * 0.02
  const highTarget = values.length * 0.98
  let low = 0
  let high = 255
  let count = 0
  for (let i = 0; i < 256; i++) {
    count += histogram[i]
    if (count >= lowTarget) {
      low = i
      break
    }
  }
  count = 0
  for (let i = 0; i < 256; i++) {
    count += histogram[i]
    if (count >= highTarget) {
      high = i
      break
    }
  }
  const range = (high - low) / 255
  if (range < 0.08) return
  const lowValue = low / 255
  for (let i = 0; i < values.length; i++) {
    values[i] = clamp01((values[i] - lowValue) / range)
  }
}

async function buildSourceCanvas(file: File): Promise<HTMLCanvasElement> {
  const { bitmap, orientation } = await decodeUpright(file)
  const ratio = Math.min(
    1,
    MAX_SOURCE_DIMENSION / Math.max(bitmap.width, bitmap.height)
  )
  const width = Math.max(1, Math.round(bitmap.width * ratio))
  const height = Math.max(1, Math.round(bitmap.height * ratio))
  const swap = swapsSides(orientation)
  const canvas = document.createElement('canvas')
  canvas.width = swap ? height : width
  canvas.height = swap ? width : height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    throw new Error('Canvas is not available')
  }
  if (orientation !== 1) {
    ctx.setTransform(...orientationTransform(orientation, width, height))
  }
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  return canvas
}

function drawSquareCrop(
  source: HTMLCanvasElement,
  framing: SketchFraming
): HTMLCanvasElement {
  const side = Math.min(source.width, source.height)
  const sx = (source.width - side) / 2
  let sy = (source.height - side) / 2
  if (framing === 'portrait' && source.height > source.width * 1.1) {
    sy = (source.height - side) * 0.2
  }
  const canvas = document.createElement('canvas')
  canvas.width = SKETCH_SIZE
  canvas.height = SKETCH_SIZE
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, sx, sy, side, side, 0, 0, SKETCH_SIZE, SKETCH_SIZE)
  return canvas
}

/**
 * Converts a photo into a simple ink line drawing in the browser. The result
 * is a square 512 px PNG on a white background, ready to use as an avatar.
 */
export async function createSketchBlob(
  file: File,
  { detail = 'balanced', framing = 'portrait' }: SketchOptions = {}
): Promise<Blob> {
  const source = await buildSourceCanvas(file)
  const square = drawSquareCrop(source, framing)
  const ctx = square.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')

  const image = ctx.getImageData(0, 0, SKETCH_SIZE, SKETCH_SIZE)
  const pixels = image.data
  const total = SKETCH_SIZE * SKETCH_SIZE
  const gray = new Float32Array(total)
  for (let i = 0, p = 0; i < total; i++, p += 4) {
    gray[i] =
      (0.299 * pixels[p] + 0.587 * pixels[p + 1] + 0.114 * pixels[p + 2]) / 255
  }
  const smoothed = bilateralSmooth(gray, SKETCH_SIZE, SKETCH_SIZE)
  normalizeContrast(smoothed)

  const preset = PRESETS[detail]
  const narrow = gaussianBlur(smoothed, SKETCH_SIZE, SKETCH_SIZE, preset.sigma)
  const wide = gaussianBlur(
    smoothed,
    SKETCH_SIZE,
    SKETCH_SIZE,
    preset.sigma * 1.6
  )

  const raw = new Float32Array(total)
  for (let y = 0, i = 0; y < SKETCH_SIZE; y++) {
    for (let x = 0; x < SKETCH_SIZE; x++, i++) {
      const difference = narrow[i] - preset.tau * wide[i]
      const inkStroke =
        difference >= 0 ? 1 : clamp01(1 + Math.tanh(preset.phi * difference))

      const left = x > 0 ? wide[i - 1] : wide[i]
      const right = x < SKETCH_SIZE - 1 ? wide[i + 1] : wide[i]
      const top = y > 0 ? wide[i - SKETCH_SIZE] : wide[i]
      const bottom = y < SKETCH_SIZE - 1 ? wide[i + SKETCH_SIZE] : wide[i]
      const gradientX = (right - left) * 0.5
      const gradientY = (bottom - top) * 0.5
      const magnitude = Math.sqrt(gradientX * gradientX + gradientY * gradientY)
      const edge = clamp01(
        (magnitude - preset.edgeLow) / (preset.edgeHigh - preset.edgeLow)
      )
      raw[i] = Math.min(inkStroke, 1 - edge * 0.92)
    }
  }

  // Min-filter over the 3x3 neighbourhood thickens hairlines by a pixel and a
  // gentle gamma darkens them, so strokes survive shrinking to avatar size.
  for (let y = 0, i = 0, p = 0; y < SKETCH_SIZE; y++) {
    for (let x = 0; x < SKETCH_SIZE; x++, i++, p += 4) {
      let stroke = raw[i]
      for (let dy = -1; dy <= 1; dy++) {
        const sy =
          y + dy < 0 ? 0 : y + dy >= SKETCH_SIZE ? SKETCH_SIZE - 1 : y + dy
        for (let dx = -1; dx <= 1; dx++) {
          const sx =
            x + dx < 0 ? 0 : x + dx >= SKETCH_SIZE ? SKETCH_SIZE - 1 : x + dx
          const neighbor = raw[sy * SKETCH_SIZE + sx]
          if (neighbor < stroke) stroke = neighbor
        }
      }
      stroke = Math.pow(stroke, 1.55)

      pixels[p] = Math.round(INK[0] + (255 - INK[0]) * stroke)
      pixels[p + 1] = Math.round(INK[1] + (255 - INK[1]) * stroke)
      pixels[p + 2] = Math.round(INK[2] + (255 - INK[2]) * stroke)
      pixels[p + 3] = 255
    }
  }

  ctx.putImageData(image, 0, 0)
  const blob = await new Promise<Blob | null>((resolve) =>
    square.toBlob(resolve, 'image/png')
  )
  if (!blob) throw new Error('Could not encode the sketch')
  return blob
}
