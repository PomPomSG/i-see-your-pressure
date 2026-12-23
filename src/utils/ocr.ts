export interface OcrExtractionResult {
  systolic: number | null;
  diastolic: number | null;
  pulse: number | null;
  confidence: 'high' | 'medium' | 'low';
  rawText: string;
  engine?: 'gemini-vision' | 'tesseract-local';
}

/**
 * Resize and compress a captured image so it saves cleanly in IndexedDB.
 */
export async function compressImageToDataUrl(
  source: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement,
  maxWidth = 960,
  quality = 0.82
): Promise<string> {
  const srcW =
    source instanceof HTMLVideoElement ? source.videoWidth : source.width;
  const srcH =
    source instanceof HTMLVideoElement ? source.videoHeight : source.height;
  const scale = srcW > maxWidth ? maxWidth / srcW : 1;
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.drawImage(source, 0, 0, targetW, targetH);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Crop & preprocess a blood pressure monitor photo for 7-segment LCD OCR:
 * 1) Crop the center LCD region (removing surrounding labels/bezel clutter)
 * 2) Grayscale + local adaptive thresholding (converts dark LCD segments to pure black on pure white)
 * 3) Gentle 3x3 morphological closing/dilation to bridge tiny gaps between 7-segment bars
 */
async function preprocessForLcdOcr(
  imageDataUrl: string,
  cropRatio: { x: number; y: number; w: number; h: number }
): Promise<HTMLCanvasElement> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = imageDataUrl;
  });

  const sx = Math.round(img.width * cropRatio.x);
  const sy = Math.round(img.height * cropRatio.y);
  const sw = Math.max(1, Math.round(img.width * cropRatio.w));
  const sh = Math.max(1, Math.round(img.height * cropRatio.h));

  // Scale up to ~640px wide so 7-segment bars are thick and crisp for Tesseract
  const targetW = 640;
  const targetH = Math.max(1, Math.round((sh / sw) * targetW));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
  const imgData = ctx.getImageData(0, 0, targetW, targetH);
  const d = imgData.data;

  // Compute grayscale array and histogram-based adaptive threshold
  const gray = new Uint8ClampedArray(targetW * targetH);
  let sum = 0;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const lum = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    gray[p] = lum;
    sum += lum;
  }
  const mean = sum / Math.max(1, gray.length);
  // Dark LCD segments sit noticeably below the mean background gray
  const threshold = Math.max(40, Math.min(200, mean * 0.76));

  // Binary mask: 1 = dark segment (ink), 0 = background (paper)
  const bin = new Uint8Array(targetW * targetH);
  for (let p = 0; p < gray.length; p++) {
    bin[p] = gray[p] < threshold ? 1 : 0;
  }

  // Gentle 1-pixel dilation to connect 7-segment LCD gaps (helps Tesseract see solid digits)
  const dilated = new Uint8Array(bin.length);
  for (let y = 1; y < targetH - 1; y++) {
    for (let x = 1; x < targetW - 1; x++) {
      const idx = y * targetW + x;
      if (
        bin[idx] ||
        bin[idx - 1] ||
        bin[idx + 1] ||
        bin[idx - targetW] ||
        bin[idx + targetW]
      ) {
        dilated[idx] = 1;
      }
    }
  }

  for (let p = 0, i = 0; p < dilated.length; p++, i += 4) {
    const v = dilated[p] ? 0 : 255;
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 255;
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Parse raw OCR text from a digital blood pressure monitor screen.
 * Typical monitors display 3 stacked numbers: Systolic (75–220), Diastolic (40–140), Pulse (40–180).
 */
export function parseBpNumbersFromText(rawText: string): OcrExtractionResult {
  const cleaned = rawText
    .replace(/[OoQD]/g, '0')
    .replace(/[Il|!]/g, '1')
    .replace(/[Zz]/g, '2')
    .replace(/[Ss]/g, '5')
    .replace(/[Bb]/g, '8')
    .replace(/[g]/g, '9');

  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.match(/\d{2,3}/g) || [])
    .filter((arr) => arr.length > 0)
    .map((arr) => parseInt(arr[0], 10))
    .filter((n) => n >= 35 && n <= 240);

  const allMatches = (cleaned.match(/\d{2,3}/g) || [])
    .map((n) => parseInt(n, 10))
    .filter((n) => n >= 35 && n <= 240);

  const nums = lines.length >= 2 ? lines : allMatches;

  if (nums.length >= 2) {
    const sysCandidate = nums.find((n) => n >= 75 && n <= 220) ?? null;
    if (sysCandidate !== null) {
      const sysIdx = nums.indexOf(sysCandidate);
      const rest = nums.slice(sysIdx + 1);
      const diaCandidate =
        rest.find((n) => n >= 40 && n <= 140 && n < sysCandidate - 10) ?? null;
      if (diaCandidate !== null) {
        const diaIdx = rest.indexOf(diaCandidate);
        const afterDia = rest.slice(diaIdx + 1);
        const pulseCandidate =
          afterDia.find((n) => n >= 40 && n <= 180) ?? null;

        return {
          systolic: sysCandidate,
          diastolic: diaCandidate,
          pulse: pulseCandidate,
          confidence: pulseCandidate !== null ? 'high' : 'medium',
          rawText,
        };
      }
    }
  }

  return {
    systolic: nums[0] && nums[0] >= 75 && nums[0] <= 220 ? nums[0] : null,
    diastolic: nums[1] && nums[1] >= 40 && nums[1] <= 140 ? nums[1] : null,
    pulse: nums[2] && nums[2] >= 40 && nums[2] <= 180 ? nums[2] : null,
    confidence: 'low',
    rawText,
  };
}

/**
 * Try server-side Gemini 2.5 Flash Vision via Netlify Function first (when online).
 * Returns null if unavailable/unconfigured so the app falls back to local OCR.
 */
async function tryGeminiVision(imageDataUrl: string): Promise<OcrExtractionResult | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14000);

  try {
    const res = await fetch('/.netlify/functions/read-bp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageDataUrl }),
      signal: controller.signal,
    });

    if (!res.ok) return null;

    const data = (await res.json()) as {
      systolic?: number | null;
      diastolic?: number | null;
      pulse?: number | null;
      engine?: string;
    };

    const systolic = typeof data.systolic === 'number' ? data.systolic : null;
    const diastolic = typeof data.diastolic === 'number' ? data.diastolic : null;
    const pulse = typeof data.pulse === 'number' ? data.pulse : null;

    if (systolic === null && diastolic === null && pulse === null) {
      return null;
    }

    const confidence: 'high' | 'medium' | 'low' =
      systolic !== null && diastolic !== null && pulse !== null
        ? 'high'
        : systolic !== null && diastolic !== null
          ? 'medium'
          : 'low';

    return {
      systolic,
      diastolic,
      pulse,
      confidence,
      rawText: '',
      engine: 'gemini-vision',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Extract BP numbers from a monitor photo:
 * 1) Uses Gemini 2.5 Flash Vision via /.netlify/functions/read-bp when configured & online
 * 2) Falls back to multi-pass on-device Tesseract.js LCD OCR when offline or unconfigured
 */
export async function extractBpFromMonitorPhoto(
  imageDataUrl: string,
  onProgress?: (pct: number) => void
): Promise<OcrExtractionResult> {
  const visionResult = await tryGeminiVision(imageDataUrl);
  if (visionResult) {
    if (onProgress) onProgress(100);
    return visionResult;
  }

  try {
    const { createWorker, PSM } = await import('tesseract.js');
    const worker = await createWorker('eng', 1, {
      logger: (m) => {
        if (m.status === 'recognizing text' && onProgress) {
          onProgress(Math.round((m.progress || 0) * 100));
        }
      },
    });
    await worker.setParameters({
      tessedit_char_whitelist: '0123456789\n ',
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
    });

    // Pass 1: tight center LCD crop
    const tightCanvas = await preprocessForLcdOcr(imageDataUrl, {
      x: 0.28,
      y: 0.14,
      w: 0.44,
      h: 0.56,
    });
    const pass1 = await worker.recognize(tightCanvas);
    let best = parseBpNumbersFromText(pass1.data.text || '');

    // Pass 2: broader crop with sparse text mode if Pass 1 missed pulse or numbers
    if (best.confidence !== 'high') {
      await worker.setParameters({
        tessedit_char_whitelist: '0123456789\n ',
        tessedit_pageseg_mode: PSM.SPARSE_TEXT,
      });
      const wideCanvas = await preprocessForLcdOcr(imageDataUrl, {
        x: 0.15,
        y: 0.08,
        w: 0.7,
        h: 0.72,
      });
      const pass2 = await worker.recognize(wideCanvas);
      const result2 = parseBpNumbersFromText(pass2.data.text || '');

      const score = (r: OcrExtractionResult) =>
        (r.systolic !== null ? 1 : 0) +
        (r.diastolic !== null ? 1 : 0) +
        (r.pulse !== null ? 1 : 0);

      if (score(result2) > score(best)) {
        best = result2;
      }
    }

    await worker.terminate();
    return { ...best, engine: 'tesseract-local' };
  } catch {
    return {
      systolic: null,
      diastolic: null,
      pulse: null,
      confidence: 'low',
      rawText: '',
      engine: 'tesseract-local',
    };
  }
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
