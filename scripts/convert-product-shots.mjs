import sharp from "sharp";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const P = (...parts) => path.join(root, ...parts);

const jobs = [
  // main product shots
  [P(".captures", "nexshop.png"), P("public/products/nexshop.webp")],
  ["C:/Users/ariel/Documents/Qoder/2026-11-06/8d0b7816/arus/site/assets/app-main.png", P("public/products/arus.webp")],
  ["C:/Users/ariel/Desktop/Hasil-Redesign-AkunTuntas/1-Dashboard.png", P("public/products/akuntuntas.webp")],
  [P(".captures", "luna-demo.png"), P("public/products/luna.webp")],
  // galleries
  [P(".captures", "nexshop-catalog.png"), P("public/products/nexshop-gallery-catalog.webp")],
  [P(".captures", "nexshop-game.png"), P("public/products/nexshop-gallery-game.webp")],
  ["C:/Users/ariel/Documents/Qoder/2026-11-06/8d0b7816/arus/.scratch/vis/main.png", P("public/products/arus-gallery-queue.webp")],
  ["C:/Users/ariel/Documents/Qoder/2026-11-06/8d0b7816/arus/.scratch/branding-check/about-1160-dark-id.png", P("public/products/arus-gallery-about.webp")],
  ["C:/Users/ariel/Desktop/Hasil-Redesign-AkunTuntas/2-Penjualan.png", P("public/products/akuntuntas-gallery-penjualan.webp")],
  ["C:/Users/ariel/Desktop/Hasil-Redesign-AkunTuntas/4-Laporan-Keuangan.png", P("public/products/akuntuntas-gallery-laporan.webp")],
  [P(".captures", "luna-phone.png"), P("public/products/luna-gallery-phone.webp")],
  [P(".captures", "luna-features.png"), P("public/products/luna-gallery-features.webp")],
];

for (const [src, out] of jobs) {
  const info = await sharp(src).webp({ quality: 90, effort: 6 }).toFile(out);
  console.log(`${path.basename(out)}  ${info.width}x${info.height}  ${Math.round(info.size / 1024)}KB`);
}
