import { get, head, list, put, BlobNotFoundError, BlobPreconditionFailedError } from "@vercel/blob";

export const blobJSON = {
  async read(path, forWrite = false) {
    let version;
    if (forWrite) {
      // Use the upload validator, independently of HTTP content encoding.
      try { version = (await head(path)).etag; }
      catch (error) {
        if (error instanceof BlobNotFoundError) return null;
        throw error;
      }
      if (!version) throw new Error("Blob write validator is missing");
    }
    const blob = await get(path, { access: "private", useCache: false });
    if (!blob) return null;
    return { data: await new Response(blob.stream).json(), version };
  },
  async write(path, data, version = null) {
    try {
      await put(path, JSON.stringify(data), {
        access: "private", contentType: "application/json", addRandomSuffix: false,
        allowOverwrite: version !== null, ...(version ? { ifMatch: version } : {}),
      });
      return true;
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) return false;
      if (version === null && await this.read(path)) return false;
      throw error;
    }
  },
  async keys(prefix) {
    const keys = [];
    let cursor;
    do {
      const page = await list({ prefix, cursor, limit: 1000 });
      keys.push(...page.blobs.map((blob) => blob.pathname.slice(prefix.length)));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return keys;
  },
};
