import QRCode from "qrcode";
import { blobJSON } from "../lib/blob-json.mjs";
import { createLiveHandler } from "../lib/live.mjs";

const handle = createLiveHandler({
  store: blobJSON,
  renderQR: (url) => QRCode.toString(url, { type: "svg", margin: 4, errorCorrectionLevel: "M" }),
});

export const GET = handle;
export const POST = handle;
