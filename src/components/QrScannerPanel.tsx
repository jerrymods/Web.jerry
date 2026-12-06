import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff, ScanLine, Upload } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface QrScannerPanelProps {
  mode: 'invite' | 'checkin';
  sampleValue: string;
  onScanSuccess: (decodedText: string) => void;
}

export const QrScannerPanel: React.FC<QrScannerPanelProps> = ({
  mode,
  sampleValue,
  onScanSuccess,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [simulatingScan, setSimulatingScan] = useState(false);
  const [scanMessage, setScanMessage] = useState('');

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setCameraError('');
    setScanMessage('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not available in this browser. Try uploading a QR image or using the interactive pass scan.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
          scanVideoFrame();
        }
      });
    } catch {
      setCameraError('Camera permission was declined or no camera was detected. You can upload a QR screenshot or run the reel pass scan below.');
      setCameraActive(false);
    }
  };

  const scanVideoFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });
        if (code?.data) {
          stopCamera();
          setScanMessage('QR pass verified.');
          onScanSuccess(code.data);
          return;
        }
      }
    }
    rafRef.current = requestAnimationFrame(scanVideoFrame);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraError('');
    setScanMessage('');

    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        if (code?.data) {
          setScanMessage('QR image verified.');
          onScanSuccess(code.data);
        } else {
          setCameraError('No readable QR code found in that image. Please try a clearer screenshot.');
        }
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setCameraError('Could not read the selected image file.');
    };
    img.src = url;
  };

  const handleInteractiveDemoScan = () => {
    if (simulatingScan) return;
    setCameraError('');
    setSimulatingScan(true);
    setScanMessage('Scanning invitation QR code...');
    window.setTimeout(() => {
      setSimulatingScan(false);
      setScanMessage('Pass verified. Opening check-in.');
      onScanSuccess(sampleValue);
    }, 1150);
  };

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-xl border border-[#C89D4C]/25 bg-[#090807] p-6 flex flex-col items-center justify-center min-h-[260px]">
        {cameraActive ? (
          <div className="relative w-full max-w-[260px] aspect-square overflow-hidden rounded-lg border border-[#C89D4C]/50">
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-[#E2BE74] shadow-[0_0_14px_2px_rgba(226,190,116,0.85)] animate-scan-sweep"
            />
            <div className="pointer-events-none absolute inset-3 border border-[#C89D4C]/40 rounded" />
          </div>
        ) : (
          <div className="relative flex flex-col items-center">
            <div className="relative p-4 rounded-xl bg-[#F8F4EC] border border-[#C89D4C]/40">
              <QRCodeSVG
                value={sampleValue}
                size={168}
                bgColor="#F8F4EC"
                fgColor="#111010"
                level="M"
              />
              {simulatingScan && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-2 top-2 h-0.5 bg-[#7A1E2E] shadow-[0_0_16px_3px_rgba(200,157,76,0.95)] animate-scan-sweep"
                />
              )}
            </div>
            <p className="mt-4 text-xs text-[#A89F92] text-center max-w-xs">
              {mode === 'invite'
                ? 'Point your camera at the invitation QR poster, upload a screenshot, or tap Scan Pass below.'
                : 'Point the gate camera at a student VIP pass QR code to verify and mark attendance.'}
            </p>
          </div>
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {cameraError && (
        <p className="text-xs text-[#F2B8B5] leading-relaxed" role="alert">
          {cameraError}
        </p>
      )}
      {scanMessage && (
        <p className="text-xs text-[#E2BE74] font-medium" role="status">
          {scanMessage}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {!cameraActive ? (
          <button
            type="button"
            onClick={startCamera}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#C89D4C]/40 bg-[#1B1815] text-[#F5EFE6] text-xs font-medium hover:border-[#C89D4C] transition-colors whitespace-nowrap shrink-0"
          >
            <Camera className="w-4 h-4 text-[#C89D4C]" />
            Open Camera Scanner
          </button>
        ) : (
          <button
            type="button"
            onClick={stopCamera}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#7A1E2E] bg-[#7A1E2E]/25 text-[#F5EFE6] text-xs font-medium hover:bg-[#7A1E2E]/40 transition-colors whitespace-nowrap shrink-0"
          >
            <CameraOff className="w-4 h-4" />
            Stop Camera
          </button>
        )}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#2C2722] bg-[#141210] text-[#D8D0C5] text-xs font-medium hover:border-[#C89D4C]/50 transition-colors whitespace-nowrap shrink-0"
        >
          <Upload className="w-4 h-4 text-[#C89D4C]" />
          Upload QR Image
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileUpload}
          className="hidden"
        />

        {mode === 'invite' && (
          <button
            type="button"
            onClick={handleInteractiveDemoScan}
            disabled={simulatingScan}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C89D4C] text-[#0C0B0A] text-xs font-semibold hover:bg-[#D8AF60] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <ScanLine className="w-4 h-4" />
            {simulatingScan ? 'Verifying Pass...' : 'Scan Pass Now'}
          </button>
        )}
      </div>
    </div>
  );
};
