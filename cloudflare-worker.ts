// @ts-expect-error generated at build time by @opennextjs/cloudflare
import openNextWorker from "./.open-next/worker.js";

const R2_MEDIA_MAP: Record<string, { key: string; contentType: string }> = {
  "/models/fess-rotor.glb": {
    key: "cloudflare-public/a7d09444e83f7b32b155/models/fess-rotor.glb",
    contentType: "model/gltf-binary",
  },
  "/models/fess/full.glb": {
    key: "cloudflare-public/a7d09444e83f7b32b155/models/fess/full.glb",
    contentType: "model/gltf-binary",
  },
  "/work/scara/controller-tuning.mp4": {
    key: "cloudflare-public/c114a31a79bac57359ff/work/scara/controller-tuning.mp4",
    contentType: "video/mp4",
  },
  "/work/scara/run-demo.mp4": {
    key: "cloudflare-public/dd54c587abd2dc765a1a/work/scara/run-demo.mp4",
    contentType: "video/mp4",
  },
};

type R2BucketLike = {
  get(key: string, options?: { range?: Headers }): Promise<{
    body: ReadableStream;
    size: number;
    httpEtag: string;
    range?: { offset?: number; length?: number };
    writeHttpMetadata?(headers: Headers): void;
  } | null>;
};

const worker = {
  async fetch(request: Request, env: Record<string, unknown>, ctx: unknown): Promise<Response> {
    const url = new URL(request.url);
    const media = R2_MEDIA_MAP[url.pathname];
    const bucket = env.PUBLIC_MEDIA as R2BucketLike | undefined;

    if (media && bucket && (request.method === "GET" || request.method === "HEAD")) {
      const hasRange = request.headers.has("range");
      const object = await bucket.get(media.key, hasRange ? { range: request.headers } : undefined);
      if (!object) return new Response("Not found", { status: 404 });

      const headers = new Headers();
      object.writeHttpMetadata?.(headers);
      if (!headers.has("content-type")) headers.set("content-type", media.contentType);
      headers.set("etag", object.httpEtag);
      headers.set("accept-ranges", "bytes");
      headers.set("cache-control", "public, max-age=31536000, immutable");

      if (hasRange && object.range && typeof object.range.offset === "number" && typeof object.range.length === "number") {
        const start = object.range.offset;
        const end = start + object.range.length - 1;
        headers.set("content-range", `bytes ${start}-${end}/${object.size}`);
        headers.set("content-length", String(object.range.length));
        return new Response(request.method === "HEAD" ? null : object.body, { status: 206, headers });
      }

      headers.set("content-length", String(object.size));
      return new Response(request.method === "HEAD" ? null : object.body, { status: 200, headers });
    }

    return openNextWorker.fetch(request, env, ctx);
  },
};

export default worker;
