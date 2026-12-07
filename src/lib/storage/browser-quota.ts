/** Result of `navigator.storage.estimate()` for this origin (best effort). */
export interface BrowserStorageQuota {
  usage: number;
  quota: number;
  /** False when the Storage API is missing or estimate failed. */
  supported: boolean;
}

/** Reads how much disk the browser allows this site and how much is in use (all storage types). */
export async function readBrowserStorageQuota(): Promise<BrowserStorageQuota> {
  if (typeof navigator === "undefined" || !navigator.storage?.estimate) {
    return { usage: 0, quota: 0, supported: false };
  }
  try {
    const { usage = 0, quota = 0 } = await navigator.storage.estimate();
    return {
      usage: usage ?? 0,
      quota: quota ?? 0,
      supported: Number.isFinite(usage) && Number.isFinite(quota) && (quota ?? 0) > 0,
    };
  } catch {
    return { usage: 0, quota: 0, supported: false };
  }
}