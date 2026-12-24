const LOOK_EVERY_MS = 150;
const LONGEST_SIDE = 800;

export type CameraFailure = 'denied' | 'no-camera' | 'unsupported' | 'failed';

const failureOf = (error: unknown): CameraFailure => {
  if (!(error instanceof DOMException)) return 'failed';
  if (error.name === 'NotAllowedError') return 'denied';
  return error.name === 'NotFoundError' ? 'no-camera' : 'failed';
};

export const scanQr = (
  video: HTMLVideoElement,
  onText: (text: string) => boolean,
  onFailure: (failure: CameraFailure) => void,
) => {
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  let stream: MediaStream | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let isStopped = false;

  const stop = () => {
    isStopped = true;
    clearTimeout(timer);
    stream?.getTracks().forEach((track) => {
      track.stop();
    });
  };

  const readFrame = () => {
    const scale = Math.min(1, LONGEST_SIDE / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);
    if (!context || !width || !height) return null;
    context.canvas.width = width;
    context.canvas.height = height;
    context.drawImage(video, 0, 0, width, height);
    return context.getImageData(0, 0, width, height);
  };

  const start = async () => {
    if (!('mediaDevices' in navigator)) {
      onFailure('unsupported');
      return;
    }
    try {
      const { default: decodeQr } = await import('qr/decode.js');
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (isStopped) {
        stop();
        return;
      }
      video.srcObject = stream;
      await video.play();

      const look = () => {
        if (isStopped) return;
        const frame = readFrame();
        let text = '';
        try {
          if (frame) text = decodeQr(frame);
        } catch {
          text = '';
        }
        if (text && onText(text)) stop();
        else timer = setTimeout(look, LOOK_EVERY_MS);
      };
      look();
    } catch (error) {
      if (isStopped) return;
      stop();
      onFailure(failureOf(error));
    }
  };

  void start();
  return stop;
};
