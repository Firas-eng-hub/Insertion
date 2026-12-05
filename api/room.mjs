import { get, put, BlobPreconditionFailedError } from "@vercel/blob";
import QRCode from "qrcode";
import { createRoomHandler } from "../lib/rooms.mjs";

const path = (code) => "rooms/v1/" + code + ".json";

const storage = {
  async read(code) {
    const blob = await get(path(code), { access: "private", useCache: false });
    if (!blob) return null;
    const room = await new Response(blob.stream).json();
    return { room, version: blob.blob.etag };
  },
  async write(code, room, version) {
    try {
      await put(path(code), JSON.stringify(room), {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        allowOverwrite: version !== null,
        ...(version ? { ifMatch: version } : {}),
      });
      return true;
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) return false;
      if (version === null && await this.read(code)) return false;
      throw error;
    }
  },
};

const handle = createRoomHandler({
  storage,
  renderQR: (url) => QRCode.toString(url, { type: "svg", margin: 3, errorCorrectionLevel: "M" }),
});

export const GET = handle;
export const POST = handle;
