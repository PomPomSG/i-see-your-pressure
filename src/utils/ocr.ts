export interface OcrExtractionResult {
  systolic: number | null;
  diastolic: number | null;
  pulse: number | null;
  confidence: 'high' | 'medium' | 'low';
  rawText: string;
}

/**
 * Resize and compress a captured image so it saves cleanly in IndexedDB.
 */
export async function compressImageToDataUrl(
  source: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement,
  maxWidth = 720,
  quality = 0.78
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
 * Convert an image Data URL into a high-contrast grayscale canvas to improve LCD OCR accuracy.
 */
async function preprocessForLcdOcr(imageDataUrl: string): Promise<HTMLCanvasElement> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = imageDataUrl;
  });

  const maxW = 1000;
  const scale = img.width > maxW ? maxW / img.width : 1;
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // Compute average luminance for adaptive contrast boost
  let sum = 0;
  const pixels = d.length / 4;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    sum += lum;
  }
  const mean = sum / Math.max(1, pixels);

  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    // Increase contrast gently around the mean so dark LCD segments pop
    const boosted = Math.max(0, Math.min(255, (lum - mean) * 1.9 + 140));
    d[i] = boosted;
    d[i + 1] = boosted;
    d[i + 2] = boosted;
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Parse raw OCR text from a digital blood pressure monitor screen.
 * Typical monitors display 3 stacked numbers: Systolic (70–230), Diastolic (40–140), Pulse (40–180).
 */
export function parseBpNumbersFromText(rawText: string): OcrExtractionResult {
  const cleaned = rawText
    .replace(/[Oo]/g, '0')
    .replace(/[Il|]/g, '1')
    .replace(/[Ss]/g, '5')
    .replace(/[Bb]/g, '8');

  const matches = cleaned.match(/\d{2,3}/g) || [];
  const nums = matches.map((n) => parseInt(n, 10)).filter((n) => n >= 35 && n <= 240);

  if (nums.length >= 2) {
    // Look for plausible systolic/diastolic pairs where systolic > diastolic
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
 * Run on-device OCR using Tesseract.js (dynamically imported so initial load stays fast).
 */
export async function extractBpFromMonitorPhoto(
  imageDataUrl: string,
  onProgress?: (pct: number) => void
): Promise<OcrExtractionResult> {
  try {
    const processedCanvas = await preprocessForLcdOcr(imageDataUrl);
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('eng', 1, {
      logger: (m) => {
        if (m.status === 'recognizing text' && onProgress) {
          onProgress(Math.round((m.progress || 0) * 100));
        }
      },
    });
    await worker.setParameters({
      tessedit_char_whitelist: '0123456789/ \n',
    });
    const { data } = await worker.recognize(processedCanvas);
    await worker.terminate();
    return parseBpNumbersFromText(data.text || '');
  } catch {
    return {
      systolic: null,
      diastolic: null,
      pulse: null,
      confidence: 'low',
      rawText: '',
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
