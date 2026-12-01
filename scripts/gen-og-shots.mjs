import sharp from "sharp";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ids = ["nexshop", "arus", "akuntuntas", "luna", "lumawall"];

for (const id of ids) {
  const src = path.join(root, "public/products", `${id}.webp`);
  const out = path.join(root, "public/products/og", `${id}.png`);
  const info = await sharp(src)
    .resize(936, 584, { fit: "contain", background: "#0B0E11" })
    .png({ compressionLevel: 9 })
    .toFile(out);
  console.log(`${id}.png  ${Math.round(info.size / 1024)}KB`);
}
