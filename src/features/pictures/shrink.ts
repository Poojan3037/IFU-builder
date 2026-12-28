import { JPEG_QUALITIES, MAX_PICKED_BYTES, MAX_PICTURE_SIDE, MAX_UPLOAD_BYTES, PICTURE_ACCEPT, TARGET_UPLOAD_BYTES } from "./constants";

/** An unsuitable file, with a message the author can act on. */
export class PictureFileError extends Error {}

const encode = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));

/**
 * Browser-side: shrinks a picture and re-encodes it as JPEG. Drawing to a canvas applies the camera's rotation
 * and leaves embedded data such as GPS location behind.
 */
export const shrinkPicture = async (file: File): Promise<File> => {
  if (!(PICTURE_ACCEPT as readonly string[]).includes(file.type)) {
    throw new PictureFileError("Use a JPG or PNG picture. If it's from an iPhone (HEIC), export it as JPG first.");
  }
  if (file.size > MAX_PICKED_BYTES) throw new PictureFileError("This picture is over 5 MB. Choose a smaller one.");

  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
  if (!bitmap) throw new PictureFileError("This picture couldn't be read. It may be damaged; try another one.");

  const scale = Math.min(1, MAX_PICTURE_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new PictureFileError("Your browser couldn't prepare this picture. Try another browser.");
  // JPEG has no transparency; without this, transparent areas would turn black.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  let smallest: Blob | null = null;
  for (const quality of JPEG_QUALITIES) {
    const blob = await encode(canvas, quality);
    if (blob?.type === "image/jpeg") smallest = blob;
    if (blob && blob.size <= TARGET_UPLOAD_BYTES) break;
  }
  if (!smallest || smallest.size > MAX_UPLOAD_BYTES) throw new PictureFileError("This picture couldn't be made small enough. Try a simpler one.");
  return new File([smallest], "picture.jpg", { type: "image/jpeg" });
};
