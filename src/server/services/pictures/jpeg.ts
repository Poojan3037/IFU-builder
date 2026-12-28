import "server-only";

export interface CleanJpeg {
  bytes: Uint8Array;
  width: number;
  height: number;
}

/** JFIF, ICC colour profile and Adobe colour transform: needed to display the picture correctly. */
const KEPT_APP_MARKERS = new Set([0xe0, 0xe2, 0xee]);
const ICC_SIGNATURE = "ICC_PROFILE\0";
const isFrameHeader = (marker: number) => marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
const isStandalone = (marker: number) => marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7);

/**
 * Walks a JPEG's structure rather than trusting its name or type. Returns it without EXIF, XMP, comments or
 * anything after the end of the image, or null when it isn't a well-formed greyscale or RGB JPEG.
 */
export const cleanJpeg = (input: Uint8Array): CleanJpeg | null => {
  if (input.length < 4 || input[0] !== 0xff || input[1] !== 0xd8) return null;
  const kept: Uint8Array[] = [input.subarray(0, 2)];
  let size: { width: number; height: number } | null = null;
  let hasScan = false;
  let offset = 2;

  while (offset + 1 < input.length) {
    if (input[offset] !== 0xff) return null;
    const marker = input[offset + 1];
    if (marker === 0xff) {
      offset += 1; // Fill byte before a marker.
      continue;
    }
    if (marker === 0xd9) {
      if (!size || !hasScan) return null;
      kept.push(input.subarray(offset, offset + 2));
      return { bytes: new Uint8Array(Buffer.concat(kept)), ...size };
    }
    if (isStandalone(marker)) {
      kept.push(input.subarray(offset, offset + 2));
      offset += 2;
      continue;
    }

    if (offset + 4 > input.length) return null;
    const length = (input[offset + 2] << 8) | input[offset + 3];
    let end = offset + 2 + length;
    if (length < 2 || end > input.length) return null;

    if (isFrameHeader(marker)) {
      if (size || length < 8) return null;
      const components = input[offset + 9];
      size = { height: (input[offset + 5] << 8) | input[offset + 6], width: (input[offset + 7] << 8) | input[offset + 8] };
      if (size.width === 0 || size.height === 0 || (components !== 1 && components !== 3)) return null;
    }
    if (marker === 0xda) {
      if (!size) return null;
      hasScan = true;
      // Compressed data runs until a marker that isn't a stuffed byte or a restart marker.
      while (end + 1 < input.length && !(input[end] === 0xff && input[end + 1] !== 0x00 && !isStandalone(input[end + 1]))) end += 1;
    }

    const isAppOrComment = (marker >= 0xe0 && marker <= 0xef) || marker === 0xfe;
    const isColourProfile = marker !== 0xe2 || Buffer.from(input.subarray(offset + 4, offset + 16)).toString("latin1") === ICC_SIGNATURE;
    if (!isAppOrComment || (KEPT_APP_MARKERS.has(marker) && isColourProfile)) kept.push(input.subarray(offset, end));
    offset = end;
  }
  return null; // Truncated: no end-of-image marker.
};
