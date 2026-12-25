import * as ExpoCrypto from "expo-crypto";

/** Supabase's PKCE helper needs secure randomness and SHA-256 on Hermes.
 * Fill only missing functionality; never downgrade to Math.random or plain PKCE.
 * This is not a general-purpose Web Crypto polyfill. */
export function installNativePkceCrypto() {
  type CryptoSubset = {
    getRandomValues?: typeof ExpoCrypto.getRandomValues;
    subtle?: { digest?: (algorithm: string | {name: string}, data: ArrayBuffer | ArrayBufferView) => Promise<ArrayBuffer> };
  };
  const root = globalThis as unknown as { crypto?: CryptoSubset };
  if (!root.crypto) Object.defineProperty(root, "crypto", {value: {}, configurable: true});
  const crypto = root.crypto!;
  if (typeof crypto.getRandomValues !== "function") {
    Object.defineProperty(crypto, "getRandomValues", { value: ExpoCrypto.getRandomValues, configurable: true });
  }
  if (!crypto.subtle) Object.defineProperty(crypto, "subtle", {value: {}, configurable: true});
  if (typeof crypto.subtle!.digest !== "function") {
    Object.defineProperty(crypto.subtle!, "digest", {
      configurable: true,
      value: (algorithm: string | {name: string}, data: ArrayBuffer | ArrayBufferView) => {
        if ((typeof algorithm === "string" ? algorithm : algorithm.name).toUpperCase() !== "SHA-256") {
          return Promise.reject(new Error("Only SHA-256 is provided by the native PKCE adapter."));
        }
        const bytes = data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
        // Copy into an owned ArrayBuffer; Expo 54+ rejects SharedArrayBuffer-backed views.
        const input = new Uint8Array(bytes.byteLength);
        input.set(bytes);
        return ExpoCrypto.digest(ExpoCrypto.CryptoDigestAlgorithm.SHA256, input);
      }
    });
  }
}
