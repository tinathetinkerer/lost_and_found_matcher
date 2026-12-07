import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Camera, CameraOff, Loader2, RefreshCw, Trash2 } from "lucide-react";

type CameraCaptureProps = {
  /** Captured photo as a JPEG data URL, or "" when no photo has been taken. */
  value: string;
  /** Receives the captured data URL, or "" when the photo is removed. */
  onChange: (dataUrl: string) => void;
  disabled?: boolean | undefined;
};

// Longest edge of the stored photo. Keeps the base64 payload small enough to
// post to the API and keep in the JSON store without losing useful detail.
const MAX_IMAGE_DIMENSION = 1280;
const JPEG_QUALITY = 0.85;

/**
 * Live camera capture for the lost/found report forms.
 *
 * Opens the device camera with getUserMedia, lets the person take a photo on
 * the spot, then hands back a downscaled JPEG data URL. Works with a phone's
 * rear camera and with desktop webcams.
 */
export function CameraCapture({ value, onChange, disabled = false }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const disposedRef = useRef(false);

  const [isStarting, setIsStarting] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasPhoto = value.length > 0;

  const stopStream = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    stopStream();
    setIsCameraActive(false);
  }, [stopStream]);

  // Release the camera when the form unmounts so the indicator light goes off.
  useEffect(() => {
    disposedRef.current = false;
    return () => {
      disposedRef.current = true;
      stopStream();
    };
  }, [stopStream]);

  // Attach the stream once the <video> element is actually mounted.
  useEffect(() => {
    if (!isCameraActive) {
      return;
    }
    const video = videoRef.current;
    const stream = streamRef.current;
    if (!video || !stream) {
      return;
    }
    video.muted = true;
    video.srcObject = stream;
    void video.play().catch(() => undefined);
  }, [isCameraActive]);

  const startCamera = useCallback(async () => {
    if (disabled || streamRef.current) {
      return;
    }

    setError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        "This browser can't open the camera here. Camera access needs a secure connection (HTTPS or localhost).",
      );
      return;
    }

    setIsStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });

      if (disposedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      setIsCameraActive(true);
    } catch (err) {
      if (!disposedRef.current) {
        setError(describeCameraError(err));
      }
    } finally {
      if (!disposedRef.current) {
        setIsStarting(false);
      }
    }
  }, [disabled]);

  const capturePhoto = useCallback(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    const sourceWidth = video.videoWidth;
    const sourceHeight = video.videoHeight;
    if (sourceWidth === 0 || sourceHeight === 0) {
      setError("The camera is still starting up. Give it a second, then take the photo again.");
      return;
    }

    const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(sourceWidth, sourceHeight));
    const width = Math.round(sourceWidth * scale);
    const height = Math.round(sourceHeight * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) {
      setError("This browser couldn't capture the photo. Try a different browser.");
      return;
    }

    context.drawImage(video, 0, 0, width, height);
    onChange(canvas.toDataURL("image/jpeg", JPEG_QUALITY));
    setError(null);
    stopCamera();
  }, [onChange, stopCamera]);

  const retake = useCallback(() => {
    onChange("");
    void startCamera();
  }, [onChange, startCamera]);

  const removePhoto = useCallback(() => {
    onChange("");
    setError(null);
    stopCamera();
  }, [onChange, stopCamera]);

  return (
    <div className="space-y-3">
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {hasPhoto ? (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-lg border border-input bg-muted/30">
            <img
              src={value}
              alt="Captured item"
              className="mx-auto max-h-64 w-full object-contain"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={retake} disabled={disabled || isStarting}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Retake photo
            </Button>
            <Button type="button" variant="ghost" onClick={removePhoto} disabled={disabled}>
              <Trash2 className="mr-2 h-4 w-4" />
              Remove
            </Button>
          </div>
        </div>
      ) : isCameraActive ? (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-lg border border-input bg-black">
            <video
              ref={videoRef}
              className="h-64 w-full object-cover"
              autoPlay
              muted
              playsInline
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={capturePhoto} disabled={disabled}>
              <Camera className="mr-2 h-4 w-4" />
              Take photo
            </Button>
            <Button type="button" variant="ghost" onClick={stopCamera} disabled={disabled}>
              <CameraOff className="mr-2 h-4 w-4" />
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-input bg-muted/30 px-4 py-8 text-center">
          <Camera className="h-8 w-8 text-muted-foreground" />
          <div>
            <p className="text-sm font-medium text-foreground">No photo yet</p>
            <p className="text-xs text-muted-foreground">
              Take a photo of the item right now with your camera.
            </p>
          </div>
          <Button type="button" onClick={startCamera} disabled={disabled || isStarting}>
            {isStarting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Opening camera...
              </>
            ) : (
              <>
                <Camera className="mr-2 h-4 w-4" />
                Open camera
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}

function describeCameraError(error: unknown): string {
  if (error instanceof DOMException) {
    switch (error.name) {
      case "NotAllowedError":
      case "SecurityError":
        return "Camera access was blocked. Allow camera permission for this site, then try again.";
      case "NotFoundError":
      case "OverconstrainedError":
        return "No camera was found on this device.";
      case "NotReadableError":
        return "The camera is already in use by another app. Close it, then try again.";
      default:
        break;
    }
  }
  return "Couldn't open the camera. Check your camera permissions and try again.";
}
