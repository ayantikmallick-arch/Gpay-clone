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

  const [cameraStatus, setCameraStatus] = useState<'starting' | 'active' | 'unavailable'>('starting');
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showSampleSheet, setShowSampleSheet] = useState(false);

  const isDark = theme === 'dark';

  useEffect(() => {
    let active = true;

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraStatus('unavailable');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const track = stream.getVideoTracks()[0];
        const caps = track?.getCapabilities?.() as MediaTrackCapabilities & { torch?: boolean };
        if (caps?.torch) setTorchSupported(true);

        setCameraStatus('active');
        scanLoop();
      } catch {
        if (active) setCameraStatus('unavailable');
      }
    };

    const scanLoop = () => {
      if (!active) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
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
                active = false;
                onScanSuccess(parsed);
                return;
              } else {
                setErrorMsg(`Scanned "${code.data.slice(0, 38)}", not a valid UPI QR.`);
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
    if (!file) return;
    setErrorMsg(null);

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1200;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          const scale = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * scale);
          h = Math.round(h * scale);
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        const imageData = ctx.getImageData(0, 0, w, h);
        const code = jsQR(imageData.data, w, h, {
          inversionAttempts: 'attemptBoth',
        });

        if (!code?.data) {
          setErrorMsg('No QR code found in image. Try a clearer crop.');
          return;
        }

        const parsed = parseUpiQrPayload(code.data);
        if (!parsed) {
          setErrorMsg(`Decoded "${code.data.slice(0, 42)}", which is not a UPI payment QR.`);
          return;
        }

        onScanSuccess(parsed);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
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
      {/* Top Bar matching Google Pay Scanner Figma */}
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
            aria-label="Test QR options"
            title="Test QRs"
            className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center transition"
          >
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Viewfinder */}
      <div className="relative flex-1 flex flex-col items-center justify-center px-6 overflow-hidden">
        {cameraStatus === 'active' && (
          <video
            ref={videoRef}
            playsInline
            muted
            className="absolute inset-0 w-full h-full object-cover opacity-90"
          />
        )}
        <canvas ref={canvasRef} className="hidden" />

        <div className="relative z-10 flex flex-col items-center">
          {/* 4-Color Google Corner Brackets */}
          <div className="w-64 h-64 relative rounded-3xl bg-black/35 backdrop-blur-[2px] border border-white/10 overflow-hidden shadow-2xl">
            {/* Red top-left */}
            <span className="absolute top-0 left-0 w-10 h-10 border-t-[4px] border-l-[4px] border-[#EA4335] rounded-tl-3xl" />
            {/* Yellow top-right */}
            <span className="absolute top-0 right-0 w-10 h-10 border-t-[4px] border-r-[4px] border-[#FBBC04] rounded-tr-3xl" />
            {/* Blue bottom-left */}
            <span className="absolute bottom-0 left-0 w-10 h-10 border-b-[4px] border-l-[4px] border-[#4285F4] rounded-bl-3xl" />
            {/* Green bottom-right */}
            <span className="absolute bottom-0 right-0 w-10 h-10 border-b-[4px] border-r-[4px] border-[#34A853] rounded-br-3xl" />

            <div className="scan-laser" />

            {cameraStatus !== 'active' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                <QrCode className="w-10 h-10 text-[#A8C7FA] mb-2.5" />
                <p className="text-xs font-medium text-white">
                  {cameraStatus === 'starting'
                    ? 'Starting camera...'
                    : 'Camera unavailable on this device'}
                </p>
                <p className="text-[11px] text-[#C4C7C5] mt-1 leading-relaxed">
                  Tap "Upload from gallery" or "Sample QRs" below
                </p>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="mt-4 max-w-[300px] bg-rose-500/20 border border-rose-400/40 text-rose-100 px-3.5 py-2 rounded-xl text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Upload from gallery pill matching Figma */}
          <div className="mt-6 flex items-center gap-2.5">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#E3E3E3] hover:bg-white text-[#1F1F1F] text-[13px] font-medium shadow-md active:scale-[0.98] transition"
            >
              <ImageIcon className="w-4 h-4 text-[#303030]" />
              Upload from gallery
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

      {/* Bottom Sheet matching Figma 116:961 */}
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
        <p
          className={`text-[13px] mt-1 ${
            isDark ? 'text-[#C4C7C5]' : 'text-[#454647]'
          }`}
        >
          Google Pay • PhonePe • PayTM • UPI
        </p>
      </div>

      {/* Test QRs Bottom Sheet */}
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
