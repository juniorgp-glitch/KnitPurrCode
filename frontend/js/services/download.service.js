/**
 * Layer 3: desktop installer availability.
 * Reads /downloads/latest.json, so publishing KnitPurrCode.exe only requires uploading the
 * file and setting "available": true. No 404 probing of a missing binary.
 */
import { DOWNLOAD } from "../config/constants.js";

export async function getWindowsRelease() {
  try {
    const response = await fetch(DOWNLOAD.manifestUrl, { cache: "no-store" });
    if (!response.ok) return { available: false };
    const { windows } = await response.json();
    return {
      available: Boolean(windows?.available && windows.file),
      url: windows?.file ?? DOWNLOAD.windowsUrl,
      version: windows?.version ?? null,
    };
  } catch {
    return { available: false };
  }
}
