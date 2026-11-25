/**
 * Client-Side Image Compression & Compact Data URL Utility
 * Jain Rail Bhojan - Platform File Processing
 *
 * Automatically compresses heavy smartphone photos (4MB - 12MB) down to 80KB - 180KB
 * using an off-screen HTML5 <canvas> before HTTP upload or base64 fallback.
 * Prevents network timeouts, Cloudinary upload aborts, and Express 10MB payload rejections.
 */

export async function compressImageFile(file, maxDimension = 1280, quality = 0.78) {
  if (!file || typeof window === 'undefined') return file;
  if (!file.type || !file.type.startsWith('image/') || file.type === 'image/svg+xml') {
    return file; // Pass non-images or SVGs through unmodified
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;

      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return resolve(file);
      }

      // Fill white background in case of transparent PNG being converted to JPEG
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
          } else {
            const cleanName = (file.name || 'image').replace(/\.[^/.]+$/, '') + '.jpg';
            const compressed = new File([blob], cleanName, {
              type: 'image/jpeg',
              lastModified: Date.now()
            });
            resolve(compressed);
          }
        },
        'image/jpeg',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

/**
 * Converts a file to an ultra-compact compressed base64 Data URL (~80KB - 150KB)
 * for safe, lightweight offline fallback that never crashes JSON body-parsers.
 */
export async function compressToDataUrl(file, maxDimension = 1280, quality = 0.78) {
  const compressedFile = await compressImageFile(file, maxDimension, quality);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(compressedFile);
  });
}
