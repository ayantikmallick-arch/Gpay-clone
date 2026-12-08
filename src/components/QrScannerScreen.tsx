import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  AlertCircle,
  Flashlight,
  Image as ImageIcon,
  MoreVertical,
  QrCode,
  X,
} from 'lucide-react';
import { ParsedUpiData, ThemeMode } from '../types';
import { buildUpiUri, parseUpiQrPayload } from '../utils/upiParser';
import { SAMPLE_TEST_QRS } from '../data/mockData';

interface QrScannerScreenProps {
  theme: ThemeMode;
  onBack: () => void;
  onOpenYourQr: () => void;
  onScanSuccess: (data: ParsedUpiData) => void;
}

type BarcodeDetectorLike = {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
};

async function decodeQrFromImage(img: HTMLImageElement): Promise<string | null> {
  // 1. Try native hardware-accelerated BarcodeDetector first (Chrome / Android WebView)
  const BD = (window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike })
    .BarcodeDetector;
  if (BD) {
    try {
      const detector = new BD({ formats: ['qr_code'] });
      const results = await detector.detect(img);
      const val = results.find((r) => r.rawValue)?.rawValue;
      if (val) return val;
    } catch {
      // Fall back to jsQR passes
    }
  }

  const runJsQrOnRegion = (
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    targetMax: number,
    highContrast = false
  ): string | null => {
    if (sw <= 0 || sh <= 0) return null;
    const scale = Math.min(1, targetMax / Math.max(sw, sh));
    const dw = Math.max(1, Math.round(sw * scale));
    const dh = Math.max(1, Math.round(sh * scale));
    const pad = 40; // White quiet-zone border for zero-margin QR PNGs
    const w = dw + pad * 2;
    const h = dh + pad * 2;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, sx, sy, sw, sh, pad, pad, dw, dh);

    const imageData = ctx.getImageData(0, 0, w, h);
    if (highContrast) {
      const d = imageData.data;
      for (let i = 0; i < d.length; i += 4) {
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        const v = lum > 140 ? 255 : 0;
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
      }
    }

    const code = jsQR(imageData.data, w, h, {
      inversionAttempts: 'attemptBoth',
    });
    return code?.data || null;
  };

  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;

  // 2. Full image up to 1800px
  const pass1 = runJsQrOnRegion(0, 0, iw, ih, 1800, false);
  if (pass1) return pass1;

  // 3. Center 68% crop (for tall phone screenshots of GPay/PhonePe/Paytm QRs)
  const cw = Math.round(iw * 0.72);
  const ch = Math.round(ih * 0.65);
  const cx = Math.round((iw - cw) / 2);
  const cy = Math.round((ih - ch) / 2);
  const pass2 = runJsQrOnRegion(cx, cy, cw, ch, 1400, false);
  if (pass2) return pass2;

  // 4. High-contrast binarized full image
  const pass3 = runJsQrOnRegion(0, 0, iw, ih, 1600, true);
  if (pass3) return pass3;

  // 5. High-contrast center crop
  return runJsQrOnRegion(cx, cy, cw, ch, 1200, true);
}

export const QrScannerScreen: React.FC<QrScannerScreenProps> = ({
  theme,
  onBack,
  onOpenYourQr,
  onScanSuccess,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const scannedRef = useRef(false);

  const [cameraStatus, setCameraStatus] = useState<'starting' | 'active' | 'unavailable'>('starting');
  const [cameraReason, setCameraReason] = useState<string>('');
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [decodingImage, setDecodingImage] = useState(false);
  const [showSampleSheet, setShowSampleSheet] = useState(false);

  const isDark = theme === 'dark';

  useEffect(() => {
    let active = true;
    scannedRef.current = false;

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (active) {
          setCameraStatus('unavailable');
          setCameraReason(
            window.isSecureContext === false
              ? 'Camera requires HTTPS or the Android APK. Use "Upload from gallery" below.'
              : 'Camera unavailable on this device.'
          );
        }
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

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => {});
        }

        const track = stream.getVideoTracks()[0];
        const caps = track?.getCapabilities?.() as MediaTrackCapabilities & { torch?: boolean };
        if (caps?.torch) setTorchSupported(true);

        setCameraStatus('active');
        scanLoop();
      } catch (err: unknown) {
        if (active) {
          setCameraStatus('unavailable');
          const name = (err as { name?: string })?.name || '';
          setCameraReason(
            name === 'NotAllowedError'
              ? 'Camera permission denied. Allow camera access or upload a QR image.'
              : 'Could not start camera. Upload any QR image below.'
          );
        }
      }
    };

    const scanLoop = () => {
      if (!active || scannedRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState >= video.HAVE_CURRENT_DATA) {
        const width = video.videoWidth;
        const height = video.videoHeight;
        if (width > 0 && height > 0) {
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, width, height);
            const imageData = ctx.getImageData(0, 0, width, height);
            const code = jsQR(imageData.data, width, height, {
              inversionAttempts: 'dontInvert',
            });
            if (code?.data) {
              const parsed = parseUpiQrPayload(code.data);
              if (parsed) {
                scannedRef.current = true;
                active = false;
                onScanSuccess(parsed);
                return;
              } else {
                setErrorMsg('Invalid QR code — not a UPI payment QR.');
              }
            }
          }
        }
      }
      rafRef.current = requestAnimationFrame(scanLoop);
    };

    startCamera();

    return () => {
      active = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [onScanSuccess]);

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      // ignore if unsupported
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setDecodingImage(true);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = async () => {
        try {
          const rawData = await decodeQrFromImage(img);

          if (!rawData) {
            setDecodingImage(false);
            setErrorMsg('Invalid QR: No readable QR code found in that image.');
            return;
          }

          const parsed = parseUpiQrPayload(rawData);
          if (!parsed) {
            setDecodingImage(false);
            setErrorMsg('Invalid QR: This is not a valid UPI payment QR code.');
            return;
          }

          scannedRef.current = true;
          setDecodingImage(false);
          onScanSuccess(parsed);
        } catch {
          setDecodingImage(false);
          setErrorMsg('Invalid QR: Could not read image.');
        }
      };
      img.onerror = () => {
        setDecodingImage(false);
        setErrorMsg('Invalid image file.');
      };
      img.src = dataUrl;
    };
    reader.onerror = () => {
      setDecodingImage(false);
      setErrorMsg('Could not open image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleSamplePick = (sample: (typeof SAMPLE_TEST_QRS)[number]) => {
    const uri = buildUpiUri({
      upiId: sample.upiId,
      payeeName: sample.payeeName,
      amount: sample.amount,
      note: sample.note,
    });
    const parsed = parseUpiQrPayload(uri);
    if (parsed) onScanSuccess(parsed);
  };

  return (
    <div className="flex flex-col h-full bg-[#131314] text-white relative select-none">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3 z-20">
        <button
          onClick={onBack}
          aria-label="Close scanner"
          className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center transition"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="flex items-center gap-1">
          <button
            onClick={toggleTorch}
            disabled={!torchSupported}
            aria-label="Toggle flashlight"
            className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
              torchOn
                ? 'bg-[#FBBC04] text-[#1F1F1F]'
                : torchSupported
                  ? 'hover:bg-white/10 text-white'
                  : 'text-white/40 cursor-not-allowed'
            }`}
          >
            <Flashlight className="w-5 h-5" />
          </button>

          <button
            onClick={onOpenYourQr}
            aria-label="Your QR code"
            title="Show Your QR Code"
            className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center transition"
          >
            <QrCode className="w-5 h-5" />
          </button>

          <button
            onClick={() => setShowSampleSheet((v) => !v)}
            aria-label="Sample QR options"
            title="Sample QRs"
            className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center transition"
          >
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Viewfinder */}
      <div className="relative flex-1 flex flex-col items-center justify-center px-6 overflow-hidden">
        {/* Always mounted so videoRef.current is available when getUserMedia resolves */}
        <video
          ref={videoRef}
          playsInline
          autoPlay
          muted
          className={`absolute inset-0 w-full h-full object-cover transition-opacity ${
            cameraStatus === 'active' ? 'opacity-90' : 'opacity-0 pointer-events-none'
          }`}
        />
        <canvas ref={canvasRef} className="hidden" />

        <div className="relative z-10 flex flex-col items-center">
          {/* 4-Color Google Corner Brackets */}
          <div className="w-64 h-64 relative rounded-3xl bg-black/25 backdrop-blur-[1px] border border-white/10 overflow-hidden shadow-2xl">
            <span className="absolute top-0 left-0 w-10 h-10 border-t-[4px] border-l-[4px] border-[#EA4335] rounded-tl-3xl" />
            <span className="absolute top-0 right-0 w-10 h-10 border-t-[4px] border-r-[4px] border-[#FBBC04] rounded-tr-3xl" />
            <span className="absolute bottom-0 left-0 w-10 h-10 border-b-[4px] border-l-[4px] border-[#4285F4] rounded-bl-3xl" />
            <span className="absolute bottom-0 right-0 w-10 h-10 border-b-[4px] border-r-[4px] border-[#34A853] rounded-br-3xl" />

            <div className="scan-laser" />

            {cameraStatus !== 'active' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-black/45">
                <QrCode className="w-10 h-10 text-[#A8C7FA] mb-2.5" />
                <p className="text-xs font-medium text-white">
                  {cameraStatus === 'starting'
                    ? 'Starting camera...'
                    : 'Camera unavailable'}
                </p>
                <p className="text-[11px] text-[#C4C7C5] mt-1 leading-relaxed">
                  {cameraReason || 'Tap "Upload from gallery" or "Sample QRs" below'}
                </p>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="mt-4 max-w-[300px] bg-rose-500/25 border border-rose-400/50 text-rose-100 px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Upload from gallery pill */}
          <div className="mt-6 flex items-center gap-2.5">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={decodingImage}
              className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#E3E3E3] hover:bg-white text-[#1F1F1F] text-[13px] font-medium shadow-md active:scale-[0.98] transition disabled:opacity-70"
            >
              <ImageIcon className="w-4 h-4 text-[#303030]" />
              {decodingImage ? 'Reading QR...' : 'Upload from gallery'}
            </button>

            <button
              onClick={() => setShowSampleSheet(true)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-[13px] font-medium border border-white/15 transition"
            >
              Sample QRs
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
        </div>
      </div>

      {/* Bottom Sheet */}
      <div
        className={`rounded-t-[20px] px-5 pt-3 pb-6 text-center z-20 border-t ${
          isDark
            ? 'bg-[#1E1F20] border-[#333537] text-[#E3E3E3]'
            : 'bg-white border-[#EAEAEA] text-[#1F1F1F]'
        }`}
      >
        <div
          className={`w-7 h-1 rounded-full mx-auto mb-3 ${
            isDark ? 'bg-[#444746]' : 'bg-[#C4C7C5]'
          }`}
        />
        <p className="text-[15px] font-medium">Scan any QR code to pay</p>
        <p className={`text-[13px] mt-1 ${isDark ? 'text-[#C4C7C5]' : 'text-[#454647]'}`}>
          Google Pay • PhonePe • PayTM • UPI
        </p>
      </div>

      {/* Sample QRs Bottom Sheet */}
      {showSampleSheet && (
        <div
          className={`absolute inset-x-0 bottom-0 z-30 rounded-t-3xl p-5 shadow-2xl animate-slide-up border-t ${
            isDark
              ? 'bg-[#1E1F20] text-[#E3E3E3] border-[#333537]'
              : 'bg-white text-[#1F1F1F] border-[#E0E3E7]'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold">Merchant UPI QRs</h3>
              <p className={`text-xs ${isDark ? 'text-[#C4C7C5]' : 'text-[#444746]'}`}>
                Scan a merchant QR code
              </p>
            </div>
            <button
              onClick={() => setShowSampleSheet(false)}
              className="text-xs font-semibold text-[#0B57D0] px-3 py-1 rounded-full bg-[#D3E3FD]/50"
            >
              Close
            </button>
          </div>
          <div className="space-y-2">
            {SAMPLE_TEST_QRS.map((sample) => (
              <button
                key={sample.upiId}
                onClick={() => handleSamplePick(sample)}
                className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between ${
                  isDark
                    ? 'border-[#333537] hover:border-[#A8C7FA] hover:bg-[#282A2C]'
                    : 'border-[#E0E3E7] hover:border-[#0B57D0] hover:bg-[#F0F4F9]'
                }`}
              >
                <div>
                  <p className="text-xs font-bold">{sample.label}</p>
                  <p className="text-[11px] font-mono-code opacity-75 mt-0.5">{sample.upiId}</p>
                </div>
                <span className="text-xs font-semibold text-[#0B57D0]">Scan →</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
