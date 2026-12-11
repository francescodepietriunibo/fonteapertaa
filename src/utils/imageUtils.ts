export interface CompressedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  kb: number;
}

/**
 * Compresses and resizes an uploaded photo using HTML5 <canvas>
 * (maxWidth 1000px, JPEG 0.8 quality) so localStorage never overflows on mobile.
 */
export function compressImageFile(
  file: File,
  maxWidth = 1000,
  quality = 0.8
): Promise<CompressedImageResult> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Il file selezionato non è un’immagine valida.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossibile leggere il file immagine.'));

    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Impossibile decodificare l’immagine selezionata.'));

      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetWidth = Math.max(1, Math.round(img.width * scale));
        const targetHeight = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas 2D non disponibile su questo dispositivo.'));
          return;
        }

        // Fill white background for transparent PNGs converted to JPEG
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const approxBytes = Math.round((dataUrl.length * 3) / 4);
        const kb = Math.max(1, Math.round(approxBytes / 1024));

        resolve({
          dataUrl,
          width: targetWidth,
          height: targetHeight,
          kb,
        });
      };

      img.src = reader.result as string;
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Center-crops and compresses an uploaded profile photo into a crisp square avatar
 * (240x240px JPEG) suitable for localStorage persistence on mobile devices.
 */
export function compressAvatarFile(
  file: File,
  size = 240,
  quality = 0.82
): Promise<CompressedImageResult> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Il file selezionato non è un’immagine valida.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossibile leggere il file immagine.'));

    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Impossibile decodificare l’immagine selezionata.'));

      img.onload = () => {
        const minSide = Math.min(img.width, img.height);
        const sx = Math.round((img.width - minSide) / 2);
        const sy = Math.round((img.height - minSide) / 2);

        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas 2D non disponibile su questo dispositivo.'));
          return;
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const approxBytes = Math.round((dataUrl.length * 3) / 4);
        const kb = Math.max(1, Math.round(approxBytes / 1024));

        resolve({
          dataUrl,
          width: size,
          height: size,
          kb,
        });
      };

      img.src = reader.result as string;
    };

    reader.readAsDataURL(file);
  });
}
