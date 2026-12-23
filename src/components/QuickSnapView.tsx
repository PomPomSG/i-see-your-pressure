import React, { useCallback, useEffect, useRef, useState } from 'react';
import { resolveAvatarSrc, type BloodPressureReading, type Profile } from '../types';
import {
  classifyBP,
  classifyDiastolic,
  classifyPulse,
  classifySystolic,
  formatFullTimestamp,
  getStatusMeta,
} from '../utils/bp';
import {
  compressImageToDataUrl,
  extractBpFromMonitorPhoto,
  readFileAsDataUrl,
} from '../utils/ocr';

interface QuickSnapViewProps {
  activeProfile: Profile;
  onBack: () => void;
  onSaveReading: (reading: BloodPressureReading) => void;
}

type CaptureStage = 'camera' | 'scanning' | 'confirm';

export const QuickSnapView: React.FC<QuickSnapViewProps> = ({
  activeProfile,
  onBack,
  onSaveReading,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [stage, setStage] = useState<CaptureStage>('camera');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);

  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [capturedAtIso, setCapturedAtIso] = useState<string>(() => new Date().toISOString());
  const [ocrProgress, setOcrProgress] = useState<number>(0);
  const [ocrConfidence, setOcrConfidence] = useState<'high' | 'medium' | 'low'>('high');
  const [ocrEngine, setOcrEngine] = useState<'gemini-vision' | 'tesseract-local' | null>(null);

  // Editable numbers for instant confirmation
  const [systolic, setSystolic] = useState<string>('118');
  const [diastolic, setDiastolic] = useState<string>('76');
  const [pulse, setPulse] = useState<string>('72');
  const [formError, setFormError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setTorchOn(false);
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraError(null);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera preview is unavailable here. Upload a monitor photo or try the sample photo below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }

      const track = stream.getVideoTracks()[0];
      const caps = track.getCapabilities?.() as { torch?: boolean } | undefined;
      setTorchSupported(Boolean(caps?.torch));
    } catch {
      setCameraError('Could not open the camera. You can upload a photo of your monitor or use the sample photo.');
    }
  }, [stopCamera]);

  useEffect(() => {
    if (stage === 'camera') {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [stage, startCamera, stopCamera]);

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !torchSupported) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  const processCapturedImage = async (dataUrl: string, isSample = false) => {
    const nowIso = new Date().toISOString();
    setCapturedAtIso(nowIso);
    setPhotoDataUrl(dataUrl);
    setFormError(null);
    setOcrProgress(0);
    setStage('scanning');

    if (isSample) {
      // Quick warm demo reading matching the Stitch sample monitor photo (118 / 76 / 72)
      await new Promise((r) => setTimeout(r, 650));
      setSystolic('118');
      setDiastolic('76');
      setPulse('72');
      setOcrConfidence('high');
      setStage('confirm');
      return;
    }

    const result = await extractBpFromMonitorPhoto(dataUrl, (pct) => setOcrProgress(pct));
    setSystolic(result.systolic !== null ? String(result.systolic) : '');
    setDiastolic(result.diastolic !== null ? String(result.diastolic) : '');
    setPulse(result.pulse !== null ? String(result.pulse) : '');
    setOcrConfidence(result.confidence);
    setOcrEngine(result.engine ?? null);
    setStage('confirm');
  };

  const handleCaptureFrame = async () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) {
      fileInputRef.current?.click();
      return;
    }
    try {
      const thumb = await compressImageToDataUrl(video, 720, 0.8);
      await processCapturedImage(thumb);
    } catch {
      setCameraError('Could not capture photo. Try uploading an image instead.');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rawUrl = await readFileAsDataUrl(file);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = rawUrl;
      });
      const compressed = await compressImageToDataUrl(img, 720, 0.8);
      await processCapturedImage(compressed);
    } catch {
      setCameraError('Could not read that photo. Please try another one.');
    } finally {
      e.target.value = '';
    }
  };

  const handleUseSamplePhoto = async () => {
    await processCapturedImage('/images/bp_monitor_photo.jpg', true);
  };

  const handleRetake = () => {
    setPhotoDataUrl(null);
    setFormError(null);
    setStage('camera');
  };

  const sysNum = parseInt(systolic, 10);
  const diaNum = parseInt(diastolic, 10);
  const pulseNum = pulse.trim() ? parseInt(pulse, 10) : undefined;
  const hasValidNumbers =
    !Number.isNaN(sysNum) &&
    !Number.isNaN(diaNum) &&
    sysNum >= 50 &&
    sysNum <= 260 &&
    diaNum >= 30 &&
    diaNum <= 180 &&
    sysNum > diaNum;

  const previewStatus = hasValidNumbers ? classifyBP(sysNum, diaNum) : 'steady';
  const statusMeta = getStatusMeta(previewStatus);
  const sysRange = !Number.isNaN(sysNum) && sysNum >= 50 && sysNum <= 260 ? classifySystolic(sysNum) : null;
  const diaRange = !Number.isNaN(diaNum) && diaNum >= 30 && diaNum <= 180 ? classifyDiastolic(diaNum) : null;
  const pulseRange =
    pulseNum !== undefined && !Number.isNaN(pulseNum) && pulseNum >= 30 && pulseNum <= 220
      ? classifyPulse(pulseNum)
      : null;

  const handleSave = () => {
    if (!hasValidNumbers) {
      setFormError('Please enter valid Systolic and Diastolic numbers (top higher than bottom).');
      return;
    }
    if (pulseNum !== undefined && (Number.isNaN(pulseNum) || pulseNum < 30 || pulseNum > 220)) {
      setFormError('Pulse should be between 30 and 220 bpm (or leave blank).');
      return;
    }

    const reading: BloodPressureReading = {
      id: `bp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      profileId: activeProfile.id,
      systolic: sysNum,
      diastolic: diaNum,
      pulse: pulseNum,
      capturedAt: capturedAtIso,
      photoUri: photoDataUrl ?? undefined,
      status: classifyBP(sysNum, diaNum),
    };
    onSaveReading(reading);
  };

  return (
    <div className="min-h-screen max-w-md mx-auto bg-light-surface flex flex-col justify-between pb-gutter-lg animate-surface-enter">
      <div>
        {/* Contextual Task Header */}
        <header className="px-page-margin pt-gutter-lg pb-gutter-sm flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to home"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low active:scale-95 transition-transform duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
          </button>

          <div className="inline-flex items-center gap-gutter-xs pl-1.5 pr-3 py-1 rounded-full bg-light-surface-container-lowest border border-light-outline-variant">
            <img
              src={resolveAvatarSrc(activeProfile.avatarId)}
              alt={activeProfile.shortName}
              className="w-6 h-6 rounded-full object-cover"
            />
            <span className="font-label text-label-sm text-light-on-surface">
              Logging for: {activeProfile.shortName}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleTorch}
            aria-label={torchOn ? 'Turn flash off' : 'Toggle camera flash'}
            disabled={!torchSupported || stage !== 'camera'}
            className={`inline-flex items-center justify-center w-10 h-10 rounded-full border transition-colors duration-state-change ease-state-change ${
              torchOn
                ? 'bg-light-tertiary-container border-light-tertiary text-light-on-tertiary-container'
                : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-45'
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {torchOn ? 'flash_on' : 'flash_auto'}
            </span>
          </button>
        </header>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Main Camera & Confirm Flow */}
        <main className="px-page-margin pt-gutter-sm flex flex-col gap-gutter-md">
          {/* Viewfinder Frame */}
          <section
            aria-label="Monitor photo viewfinder"
            className="relative rounded-xl overflow-hidden border-2 border-light-primary bg-light-inverse-surface shadow-warm"
          >
            {stage === 'camera' ? (
              <div className="relative h-72 w-full bg-light-inverse-surface flex items-center justify-center">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className={`w-full h-full object-cover ${cameraError ? 'hidden' : 'block'}`}
                />
                {cameraError && (
                  <div className="px-6 text-center flex flex-col items-center gap-3 text-light-inverse-on-surface">
                    <span className="material-symbols-outlined text-[40px] opacity-80" aria-hidden="true">
                      photo_camera
                    </span>
                    <p className="font-body text-body-md opacity-90">{cameraError}</p>
                  </div>
                )}

                {/* Framing Guide */}
                {!cameraError && (
                  <div className="pointer-events-none absolute inset-6 rounded-lg border-2 border-dashed border-white/75 flex items-end justify-center pb-2">
                    <span className="px-2.5 py-1 rounded-full bg-black/50 text-white font-label text-label-sm">
                      Line up monitor numbers inside the box
                    </span>
                  </div>
                )}

                <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-container-lowest/95 text-light-on-surface shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-light-primary animate-pulse" aria-hidden="true" />
                  <span className="font-label text-label-sm">Ready to Snap</span>
                </div>
              </div>
            ) : (
              <div className="relative h-64 w-full bg-light-surface-container-low">
                {photoDataUrl && (
                  <img
                    src={photoDataUrl}
                    alt="Captured blood pressure monitor"
                    className="w-full h-full object-cover"
                  />
                )}

                {stage === 'scanning' ? (
                  <div className="absolute inset-0 bg-light-inverse-surface/55 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 text-white px-6 text-center">
                    <div className="w-12 h-12 rounded-full border-4 border-white/30 border-t-white animate-spin" />
                    <div className="flex flex-col gap-0.5">
                      <span className="font-headline text-title-md">Reading monitor numbers…</span>
                      <span className="font-mono text-mono-sm opacity-90 tabular-nums">
                        {ocrProgress > 0 ? `${ocrProgress}% complete` : 'Scanning LCD screen'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full shadow-sm ${
                      ocrConfidence === 'low'
                        ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                        : 'bg-light-secondary-container text-light-on-secondary-container'
                    }`}
                  >
                    <span
                      className="material-symbols-outlined icon-filled text-body-md"
                      aria-hidden="true"
                    >
                      {ocrConfidence === 'low' ? 'edit_note' : 'check_circle'}
                    </span>
                    <span className="font-label text-label-sm">
                      {ocrConfidence === 'low' ? 'Please Double-Check' : 'Numbers Detected!'}
                    </span>
                  </div>
                )}
              </div>
            )}
          </section>

          {stage === 'camera' && (
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-warm flex flex-col gap-gutter-sm">
              <div className="flex flex-col gap-0.5">
                <h1 className="font-headline text-headline-md text-light-on-surface">
                  Snap Your Monitor
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  We will read Systolic, Diastolic, and Pulse automatically and stamp your phone&rsquo;s clock.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCaptureFrame}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg shadow-warm-lg hover:bg-light-primary-container active:scale-95 transition-transform duration-state-change ease-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  photo_camera
                </span>
                <span>Capture Photo</span>
              </button>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-sm hover:bg-light-surface-container-low active:scale-95 transition-transform duration-state-change ease-state-change"
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    photo_library
                  </span>
                  <span>Upload Photo</span>
                </button>
                <button
                  type="button"
                  onClick={handleUseSamplePhoto}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full bg-light-tertiary-container text-light-on-tertiary-container font-label text-label-sm hover:brightness-95 active:scale-95 transition-transform duration-state-change ease-state-change"
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    auto_awesome
                  </span>
                  <span>Try Sample</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setCapturedAtIso(new Date().toISOString());
                  setPhotoDataUrl(null);
                  setSystolic('118');
                  setDiastolic('76');
                  setPulse('72');
                  setOcrConfidence('medium');
                  setStage('confirm');
                }}
                className="text-center font-label text-label-sm text-light-on-surface-variant hover:text-light-primary py-1"
              >
                Or enter numbers manually
              </button>
            </article>
          )}

          {stage === 'confirm' && (
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-warm flex flex-col gap-gutter-md animate-surface-enter">
              <header className="flex items-center justify-between gap-gutter-sm">
                <div className="flex flex-col">
                  <h1 className="font-headline text-headline-md text-light-on-surface">
                    Ready to Save!
                  </h1>
                  <span className="font-body text-body-md text-light-on-surface-variant">
                    {photoDataUrl
                      ? ocrEngine === 'gemini-vision'
                        ? 'Auto-read with Gemini Vision — tap to adjust'
                        : 'Tap any number to adjust if needed'
                      : 'Check your numbers below'}
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-label-sm shrink-0 whitespace-nowrap ${statusMeta.pillClass}`}
                >
                  {statusMeta.label}
                </span>
              </header>

              {/* Editable Extracted Numbers with live Good / Elevated / High / Low range */}
              <div className="grid grid-cols-3 gap-gutter-sm bg-light-surface-container-low rounded-md p-3">
                <label className="flex flex-col gap-1 items-center">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Systolic
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={50}
                    max={260}
                    value={systolic}
                    onChange={(e) => {
                      setSystolic(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="—"
                    aria-label="Systolic mmHg"
                    className={`w-full px-2 py-1.5 rounded-sm bg-light-surface-container-lowest border-2 font-mono text-mono-lg text-light-primary tabular-nums text-center focus:border-light-primary focus:ring-light-primary placeholder:text-light-outline-variant ${
                      sysRange ? sysRange.borderClass : 'border-light-outline-variant'
                    }`}
                  />
                  <span className="font-label text-[11px] text-light-on-surface-variant text-center">
                    mmHg
                  </span>
                  {sysRange && (
                    <span className={`font-label text-[11px] px-2 py-0.5 rounded-full ${sysRange.badgeClass}`}>
                      {sysRange.label}
                    </span>
                  )}
                </label>

                <label className="flex flex-col gap-1 items-center">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Diastolic
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={30}
                    max={180}
                    value={diastolic}
                    onChange={(e) => {
                      setDiastolic(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="—"
                    aria-label="Diastolic mmHg"
                    className={`w-full px-2 py-1.5 rounded-sm bg-light-surface-container-lowest border-2 font-mono text-mono-lg text-light-secondary tabular-nums text-center focus:border-light-secondary focus:ring-light-secondary placeholder:text-light-outline-variant ${
                      diaRange ? diaRange.borderClass : 'border-light-outline-variant'
                    }`}
                  />
                  <span className="font-label text-[11px] text-light-on-surface-variant text-center">
                    mmHg
                  </span>
                  {diaRange && (
                    <span className={`font-label text-[11px] px-2 py-0.5 rounded-full ${diaRange.badgeClass}`}>
                      {diaRange.label}
                    </span>
                  )}
                </label>

                <label className="flex flex-col gap-1 items-center">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Pulse
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={30}
                    max={220}
                    value={pulse}
                    onChange={(e) => {
                      setPulse(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="—"
                    aria-label="Pulse bpm"
                    className={`w-full px-2 py-1.5 rounded-sm bg-light-surface-container-lowest border-2 font-mono text-mono-lg text-light-tertiary tabular-nums text-center focus:border-light-tertiary focus:ring-light-tertiary placeholder:text-light-outline-variant ${
                      pulseRange ? pulseRange.borderClass : 'border-light-outline-variant'
                    }`}
                  />
                  <span className="font-label text-[11px] text-light-on-surface-variant text-center">
                    bpm
                  </span>
                  {pulseRange && (
                    <span className={`font-label text-[11px] px-2 py-0.5 rounded-full ${pulseRange.badgeClass}`}>
                      {pulseRange.label}
                    </span>
                  )}
                </label>
              </div>

              {formError && (
                <p className="font-body text-body-md text-light-error bg-light-error-container px-3 py-2 rounded-md">
                  {formError}
                </p>
              )}

              {/* Phone Date & Time Auto-Fill */}
              <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-md bg-light-surface-container border border-light-outline-variant">
                <div className="flex items-center gap-gutter-xs shrink-0">
                  <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                    schedule
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface whitespace-nowrap">
                    Date &amp; Time
                  </span>
                </div>
                <span className="font-mono text-mono-sm text-light-on-surface tabular-nums whitespace-nowrap">
                  {formatFullTimestamp(capturedAtIso)}
                </span>
              </div>

              {/* Confirm Actions */}
              <footer className="flex flex-col gap-gutter-sm">
                <button
                  type="button"
                  onClick={handleSave}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg shadow-warm-lg hover:bg-light-primary-container active:scale-95 transition-transform duration-state-change ease-state-change"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    favorite
                  </span>
                  <span>Save to {activeProfile.shortName}&rsquo;s Log</span>
                </button>

                <button
                  type="button"
                  onClick={handleRetake}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-full bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low active:scale-95 transition-transform duration-state-change ease-state-change"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    photo_camera
                  </span>
                  <span>Retake Photo</span>
                </button>
              </footer>
            </article>
          )}
        </main>
      </div>
    </div>
  );
};
