
import React, { useRef, useEffect, useCallback } from 'react';

interface CameraProps {
  onCapture: (base64: string) => void;
  isProcessing: boolean;
}

const Camera: React.FC<CameraProps> = ({ onCapture, isProcessing }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'environment' }, 
          audio: false 
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Error accessing camera:", err);
      }
    };

    startCamera();

    return () => {
      if (videoRef.current?.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach(track => track.stop());
      }
    };
  }, []);

  const capture = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.8);
        const base64 = dataUrl.split(',')[1];
        onCapture(base64);
      }
    }
  }, [onCapture]);

  return (
    <div className="relative w-full aspect-square max-w-sm mx-auto overflow-hidden rounded-lg bg-gray-50 border border-gray-100">
      <video 
        ref={videoRef} 
        autoPlay 
        playsInline 
        className="w-full h-full object-cover grayscale-[20%]"
      />
      <canvas ref={canvasRef} className="hidden" />
      
      {isProcessing && (
        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center">
          <div className="w-8 h-8 border-2 border-gray-900 border-t-transparent rounded-full animate-spin mb-3"></div>
          <p className="text-[10px] tracking-[0.2em] uppercase font-bold text-gray-900">Анализ...</p>
        </div>
      )}

      {!isProcessing && (
        <button
          onClick={capture}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 w-16 h-16 border-2 border-white rounded-full flex items-center justify-center active:scale-90 transition-transform shadow-sm"
        >
          <div className="w-12 h-12 bg-white rounded-full opacity-80 flex items-center justify-center">
            <i className="fas fa-camera text-gray-900"></i>
          </div>
        </button>
      )}

      {/* Subtle Frame Corners */}
      <div className="absolute top-4 left-4 w-4 h-4 border-t border-l border-[#C41E3A] opacity-40"></div>
      <div className="absolute top-4 right-4 w-4 h-4 border-t border-r border-[#C41E3A] opacity-40"></div>
      <div className="absolute bottom-4 left-4 w-4 h-4 border-b border-l border-[#C41E3A] opacity-40"></div>
      <div className="absolute bottom-4 right-4 w-4 h-4 border-b border-r border-[#C41E3A] opacity-40"></div>
    </div>
  );
};

export default Camera;
