import QRCode from "qrcode";
import { blobJSON } from "../lib/blob-json.mjs";
import { createRoomHandler } from "../lib/rooms.mjs";

const path = (code) => "rooms/v1/" + code + ".json";

const storage = {
  async read(code, forWrite) {
    const snapshot = await blobJSON.read(path(code), forWrite);
    return snapshot && { room: snapshot.data, version: snapshot.version };
  },
  write: (code, room, version) => blobJSON.write(path(code), room, version),
};

const handle = createRoomHandler({
  storage,
  renderQR: (url) => QRCode.toString(url, { type: "svg", margin: 3, errorCorrectionLevel: "M" }),
});

export const GET = handle;
export const POST = handle;
