// Hosts such as Vercel refuse requests above 4.5 MB, and an image grows by a third when it is
// sent as text. Larger photos are scaled down in the browser first; they are never cropped.
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

const readAsDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Couldn't read that file."));
    reader.readAsDataURL(blob);
  });

const loadImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Couldn't open that image. Try saving it as a JPG or PNG first."));
    };
    img.src = url;
  });

/** Returns the image as a data URL that is small enough to upload. */
export const imageToUploadDataUrl = async (file) => {
  if (file.size <= MAX_UPLOAD_BYTES) return readAsDataUrl(file);

  if (file.type === "image/gif" || file.type === "image/svg+xml") {
    throw new Error("GIF and SVG files can be at most 3 MB. Choose a smaller file, or use a JPG or PNG.");
  }

  const img = await loadImage(file);
  for (const [maxSide, quality] of [[2560, 0.9], [2048, 0.85], [1600, 0.8]]) {
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    // WebP keeps transparent backgrounds. Browsers without it return a PNG here instead.
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", quality));
    if (blob && blob.size <= MAX_UPLOAD_BYTES) return readAsDataUrl(blob);
  }
  throw new Error("That image is too large to upload. Save a smaller copy and try again.");
};
