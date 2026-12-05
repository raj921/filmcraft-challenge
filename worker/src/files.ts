import { createHash, randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, readdir, rename, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream } from "node:stream/web";

export const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };
export const MEDIA_ID = /^[a-f0-9]{64}\.(mp4|mov|webm)$/;

export class TooLarge extends Error {}

// ponytail: files live on the worker's disk, ceiling: one instance only; swap these two functions for R2 (S3 API) when there is a second instance.
export async function ensureDirs(dataDir: string) {
  await mkdir(join(dataDir, "media"), { recursive: true });
  await mkdir(join(dataDir, "out"), { recursive: true });
}

/** Streams the body to disk while hashing it; the id is the content hash, so the same upload is stored once. */
export async function saveUpload(body: ReadableStream, ext: string, dataDir: string, maxBytes: number) {
  const dir = join(dataDir, "media");
  const tmp = join(dir, `.${randomUUID()}.part`);
  const hash = createHash("sha256");
  let bytes = 0;
  const meter = new Transform({
    transform(chunk: Buffer, _enc, cb) {
      bytes += chunk.length;
      if (bytes > maxBytes) return cb(new TooLarge(`upload is over ${maxBytes} bytes`));
      hash.update(chunk);
      cb(null, chunk);
    },
  });
  try {
    await pipeline(Readable.fromWeb(body), meter, createWriteStream(tmp));
  } catch (e) {
    await rm(tmp, { force: true });
    throw e;
  }
  const id = `${hash.digest("hex")}.${ext}`;
  await rename(tmp, join(dir, id)); // atomic; the same content lands on the same name
  return { id, bytes };
}

/** Deletes media and outputs older than `maxAgeMs`, so a free-tier disk never fills. */
export async function sweep(dataDir: string, maxAgeMs: number) {
  let removed = 0;
  for (const sub of ["media", "out"]) {
    const dir = join(dataDir, sub);
    for (const name of await readdir(dir)) {
      const path = join(dir, name);
      if (Date.now() - (await stat(path)).mtimeMs > maxAgeMs) {
        await rm(path, { force: true });
        removed++;
      }
    }
  }
  return removed;
}
