type KeyValueStore = {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
};

type ChunkManifest = { version: string; count: number };
const DEFAULT_CHUNK_BYTES = 1800;
const MANIFEST_SUFFIX = ".__chunk_manifest";

function utf8Length(character: string): number {
  const point = character.codePointAt(0) ?? 0;
  if (point <= 0x7f) return 1;
  if (point <= 0x7ff) return 2;
  if (point <= 0xffff) return 3;
  return 4;
}

export function splitUtf8(value: string, maxBytes = DEFAULT_CHUNK_BYTES): string[] {
  if (!Number.isInteger(maxBytes) || maxBytes < 4 || maxBytes > 2048) {
    throw new Error("Chunk size must be between 4 and 2048 bytes.");
  }
  const chunks: string[] = [];
  let current = "";
  let currentBytes = 0;

  for (const character of Array.from(value)) {
    const bytes = utf8Length(character);
    if (currentBytes + bytes > maxBytes && current) {
      chunks.push(current);
      current = "";
      currentBytes = 0;
    }
    current += character;
    currentBytes += bytes;
  }

  if (current || chunks.length === 0) chunks.push(current);
  return chunks;
}

function readManifest(value: string | null): ChunkManifest | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Partial<ChunkManifest>;
    if (
      typeof parsed.version === "string" &&
      /^[a-z0-9]+$/.test(parsed.version) &&
      Number.isInteger(parsed.count) &&
      (parsed.count ?? 0) > 0 &&
      (parsed.count ?? 0) <= 4096
    ) {
      return { version: parsed.version, count: parsed.count as number };
    }
  } catch {
    // A malformed manifest is treated as absent; legacy storage is checked below.
  }
  return null;
}

/**
 * Adapts SecureStore to Supabase's AsyncStorage-compatible interface while
 * keeping every stored value below SecureStore's historical iOS item limit.
 * A manifest is committed only after all versioned chunks have been written.
 */
export function createChunkedStorageAdapter(store: KeyValueStore) {
  const manifestKey = (key: string) => `${key}${MANIFEST_SUFFIX}`;
  const chunkKey = (key: string, version: string, index: number) =>
    `${key}.__chunk_${version}_${index}`;

  return {
    async getItem(key: string): Promise<string | null> {
      const manifestValue = await store.getItemAsync(manifestKey(key));
      const manifest = readManifest(manifestValue);
      if (!manifest) return store.getItemAsync(key);

      const chunks = await Promise.all(
        Array.from({ length: manifest.count }, (_, index) =>
          store.getItemAsync(chunkKey(key, manifest.version, index))
        )
      );
      if (chunks.some((chunk) => chunk === null)) {
        await store.deleteItemAsync(manifestKey(key));
        return null;
      }
      return (chunks as string[]).join("");
    },

    async setItem(key: string, value: string): Promise<void> {
      const manifestStorageKey = manifestKey(key);
      const previousManifest = readManifest(await store.getItemAsync(manifestStorageKey));
      const version = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
      const chunks = splitUtf8(value);
      let written = 0;

      try {
        for (let index = 0; index < chunks.length; index += 1) {
          await store.setItemAsync(chunkKey(key, version, index), chunks[index]);
          written += 1;
        }
        await store.setItemAsync(manifestStorageKey, JSON.stringify({ version, count: chunks.length }));
      } catch (error) {
        await Promise.all(
          Array.from({ length: written }, (_, index) =>
            store.deleteItemAsync(chunkKey(key, version, index)).catch(() => undefined)
          )
        );
        throw error;
      }

      if (previousManifest) {
        await Promise.all(
          Array.from({ length: previousManifest.count }, (_, index) =>
            store.deleteItemAsync(chunkKey(key, previousManifest.version, index)).catch(() => undefined)
          )
        );
      } else {
        await store.deleteItemAsync(key).catch(() => undefined);
      }
    },

    async removeItem(key: string): Promise<void> {
      const manifestStorageKey = manifestKey(key);
      const manifest = readManifest(await store.getItemAsync(manifestStorageKey));
      await store.deleteItemAsync(manifestStorageKey);
      if (manifest) {
        await Promise.all(
          Array.from({ length: manifest.count }, (_, index) =>
            store.deleteItemAsync(chunkKey(key, manifest.version, index))
          )
        );
      }
      await store.deleteItemAsync(key);
    }
  };
}
