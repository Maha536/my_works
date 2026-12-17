import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import type { RefObject } from "react";
import { captureRef } from "react-native-view-shot";

function asFileUri(pathOrUri: string): string {
  if (pathOrUri.startsWith("file:") || pathOrUri.startsWith("content:")) return pathOrUri;
  return `file://${pathOrUri.startsWith("/") ? pathOrUri : `/${pathOrUri}`}`;
}

/** Capture a rendered voter card view and open the system share sheet. */
export async function shareVoterCardImage(viewRef: RefObject<unknown>, fileId: number): Promise<void> {
  const target = viewRef.current;
  if (!target) return;
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
  const tmpUri = await captureRef(target as Parameters<typeof captureRef>[0], { format: "jpg", quality: 0.92, result: "tmpfile" });
  const dest = new File(Paths.cache, `voter-card-${fileId}.jpg`);
  if (dest.exists) dest.delete();
  await new File(asFileUri(tmpUri)).copy(dest, { overwrite: true });
  await Sharing.shareAsync(dest.uri, { mimeType: "image/jpeg" });
}
