export type CompressedImage = {
  name: string;
  dataUrl: string;
};

/**
 * Validates and compresses an image file to a JPEG data URL
 * within the message API's 1.4 MB payload limit.
 */
export function compressChatImage(file: File): Promise<CompressedImage> {
  return new Promise((resolve, reject) => {
    if (!/^image\/(jpeg|png|webp|gif)$/i.test(file.type)) {
      reject(new Error("Please choose a JPG, PNG, WEBP, or GIF image."));
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      reject(new Error("Images must be smaller than 15 MB."));
      return;
    }

    const sourceUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(sourceUrl);
      const maxDimension = 1600;
      const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("The image could not be processed. Please try again."));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      let quality = 0.82;
      let dataUrl = canvas.toDataURL("image/jpeg", quality);
      while (dataUrl.length > 1_100_000 && quality > 0.55) {
        quality -= 0.08;
        dataUrl = canvas.toDataURL("image/jpeg", quality);
      }
      if (dataUrl.length > 1_300_000) {
        reject(new Error("This image is too large after compression. Please choose a smaller image."));
        return;
      }
      resolve({ name: file.name, dataUrl });
    };
    image.onerror = () => {
      URL.revokeObjectURL(sourceUrl);
      reject(new Error("The image could not be read. Please try again."));
    };
    image.src = sourceUrl;
  });
}
