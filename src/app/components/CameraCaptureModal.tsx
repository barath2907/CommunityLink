import React, { useRef, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import { Camera, RefreshCw, CheckCircle2, X } from 'lucide-react';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';

interface CameraCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onCapture: (imageSrc: string) => void;
  title?: string;
  description?: string;
  isVerifying?: boolean;
}

const videoConstraints = {
  width: 400,
  height: 400,
  facingMode: "user"
};

export default function CameraCaptureModal({
  open,
  onClose,
  onCapture,
  title = "Live Photo Matching",
  description = "Please take a clear photo of your face to verify your identity.",
  isVerifying = false
}: CameraCaptureModalProps) {
  const webcamRef = useRef<Webcam>(null);
  const [imgSrc, setImgSrc] = useState<string | null>(null);

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      setImgSrc(imageSrc);
    }
  }, [webcamRef, setImgSrc]);

  const retake = () => {
    setImgSrc(null);
  };

  const confirm = () => {
    if (imgSrc) {
      onCapture(imgSrc);
    }
  };

  const handleClose = () => {
    setImgSrc(null);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <Camera className="w-5 h-5 text-blue-600" />
            {title}
          </DialogTitle>
          <DialogDescription>
            {description}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center space-y-4 py-4">
          <div className="relative w-full max-w-[300px] aspect-square rounded-full overflow-hidden border-4 border-gray-100 shadow-inner bg-gray-50 flex items-center justify-center">
            {!imgSrc ? (
              <Webcam
                audio={false}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                videoConstraints={videoConstraints}
                className="w-full h-full object-cover"
                mirrored={true}
              />
            ) : (
              <img src={imgSrc} alt="Captured" className="w-full h-full object-cover" />
            )}
            
            {/* Overlay grid for alignment */}
            {!imgSrc && (
              <div className="absolute inset-0 pointer-events-none border-[40px] border-black/20 rounded-full" />
            )}
          </div>

          <div className="flex justify-center gap-3 w-full mt-6">
            {!imgSrc ? (
              <Button 
                onClick={capture} 
                className="w-full max-w-[200px] rounded-full h-12 bg-blue-600 hover:bg-blue-700 shadow-md"
              >
                <Camera className="mr-2 h-5 w-5" />
                Capture Photo
              </Button>
            ) : (
              <>
                <Button 
                  onClick={retake} 
                  variant="outline"
                  className="flex-1 rounded-full h-12 border-gray-300"
                  disabled={isVerifying}
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Retake
                </Button>
                <Button 
                  onClick={confirm} 
                  className="flex-1 rounded-full h-12 bg-green-600 hover:bg-green-700 shadow-md"
                  disabled={isVerifying}
                >
                  {isVerifying ? (
                    <span className="flex items-center gap-2">
                       <RefreshCw className="h-4 w-4 animate-spin" /> Verifying...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                       <CheckCircle2 className="h-5 w-5" /> Confirm
                    </span>
                  )}
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
