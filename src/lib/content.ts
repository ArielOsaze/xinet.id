/**
 * Xinet bilingual content dictionary (ID / EN).
 * Every user-facing string lives here so copy stays consistent and auditable.
 */

export type Lang = "id" | "en";
export type Bi = Record<Lang, string>;

export type Product = {
  id: string;
  name: string;
  category: Bi;
  description: Bi;
  cta: Bi;
  /** Live product URL, or null when the product has no public destination yet. */
  url: string | null;
  /**
   * Where the product actually runs, for schema.org `operatingSystem`.
   * Explicit rather than inferred: most of the products are native or desktop
   * applications, and deriving this from the category reported "Web" for all of
   * them.
   */
  platform: string;
  /** Restrained per-product hue used only for the card artwork surface. */
  hue: string;
  /** Real product screenshot shown inside the macOS-style window frame. */
  shot: string;
  /** Caption for the window title bar (the product's own name/domain). */
  shotTitle: string;
  /** Alt text describing what the screenshot actually shows. */
  shotAlt: Bi;
};

export const NAV: { id: string; label: Bi }[] = [
  { id: "products", label: { id: "Produk", en: "Products" } },
  { id: "about", label: { id: "Tentang", en: "About" } },
  { id: "labs", label: { id: "Labs", en: "Labs" } },
  { id: "contact", label: { id: "Kontak", en: "Contact" } },
];

export const PRODUCTS: Product[] = [
  {
    id: "tokenqu",
    name: "TokenQu",
    category: { id: "Platform AI", en: "AI Platform" },
    description: {
      id: "Kredit AI prabayar: satu saldo untuk chat di web, API kompatibel OpenAI & Anthropic, dan agent di desktop.",
      en: "Prepaid AI credits: one balance for web chat, an OpenAI- and Anthropic-compatible API, and a desktop agent.",
    },
    cta: { id: "Buka TokenQu", en: "Open TokenQu" },
    url: "https://tokenqu.xinet.id",
    platform: "Web · API · Windows",
    hue: "139 92 246",
    shot: "/products/tokenqu.webp",
    shotTitle: "TokenQu · Chat, API & Studio",
    shotAlt: {
      id: "Beranda TokenQu dengan judul besar, tombol mulai gratis, dan tangkapan TokenQu Studio di bawahnya.",
      en: "TokenQu's home page with the large headline, a start-free button and a TokenQu Studio capture below.",
    },
  },
  {
    id: "nexshop",
    name: "NexShop",
    category: { id: "Digital Commerce", en: "Digital Commerce" },
    description: {
      id: "Platform perdagangan digital untuk top up game, produk digital, dan layanan reseller.",
      en: "A digital commerce platform for game top-ups, digital products and reseller services.",
    },
    cta: { id: "Kunjungi NexShop", en: "Visit NexShop" },
    url: "https://nexshop.cloud",
    platform: "Web",
    hue: "34 199 232",
    shot: "/products/nexshop.webp",
    shotTitle: "nexshop.cloud",
    shotAlt: {
      id: "Beranda NexShop dengan banner Mobile Legends, formulir top up, dan katalog kategori.",
      en: "NexShop home page with the Mobile Legends banner, top-up form and category catalog.",
    },
  },
  {
    id: "arus",
    name: "Arus",
    category: { id: "Perangkat Desktop", en: "Desktop Software" },
    description: {
      id: "Manajer unduhan Windows yang ringan: banyak koneksi per file, antrean, jadwal, dan berbagi folder ke HP lewat Wi-Fi lokal.",
      en: "A lightweight Windows download manager: multiple connections per file, queues, schedules and folder sharing to your phone over local Wi-Fi.",
    },
    cta: { id: "Buka Arus", en: "Open Arus" },
    url: "https://arus.xinet.id",
    platform: "Windows",
    hue: "96 165 250",
    shot: "/products/arus.webp",
    shotTitle: "Arus · Download Manager",
    shotAlt: {
      id: "Jendela Arus menampilkan throughput aktif, antrean, dan daftar unduhan yang selesai.",
      en: "The Arus window showing live throughput, the active queue and completed downloads.",
    },
  },
  {
    id: "akuntuntas",
    name: "AkunTuntas",
    category: { id: "Alat Bisnis", en: "Business Tools" },
    description: {
      id: "Aplikasi pembukuan dan perpajakan untuk UMKM dan PT di Indonesia. Menghitung PPh 21, PPh Badan, dan PPN, dengan seluruh data tersimpan di komputer sendiri.",
      en: "Bookkeeping and tax software for Indonesian small businesses and PT entities. Computes PPh 21, corporate income tax and VAT, with all data kept on your own machine.",
    },
    cta: { id: "Buka AkunTuntas", en: "Open AkunTuntas" },
    url: "https://akuntuntas.xinet.id",
    platform: "Windows",
    hue: "167 139 250",
    shot: "/products/akuntuntas.webp",
    shotTitle: "AkunTuntas · Dashboard",
    shotAlt: {
      id: "Dashboard AkunTuntas dengan ringkasan penjualan, arus kas, dan grafik bulanan.",
      en: "The AkunTuntas dashboard with sales, cash-flow and monthly chart summaries.",
    },
  },
  {
    id: "luna",
    name: "Luna",
    category: { id: "Kecerdasan Artifisial", en: "Artificial Intelligence" },
    description: {
      id: "Asisten suara untuk Windows dengan avatar VRM, kendali PC, dan pendamping Android lewat jaringan rumah.",
      en: "A voice assistant for Windows with a VRM avatar, PC control and an Android companion over your home network.",
    },
    cta: { id: "Kenali Luna", en: "Discover Luna" },
    url: "https://luna.xinet.id",
    platform: "Windows & Android",
    hue: "212 180 131",
    shot: "/products/luna.webp",
    shotTitle: "Luna · Desktop Assistant",
    shotAlt: {
      id: "Demo Luna menampilkan percakapan suara, perintah Spotify, pengingat, dan kendali PC.",
      en: "The Luna demo showing voice conversation, Spotify commands, reminders and PC control.",
    },
  },
  {
    id: "lumawall",
    name: "LumaWall",
    category: { id: "Alat Desktop", en: "Desktop Tools" },
    description: {
      id: "Mesin wallpaper hidup untuk Windows dengan katalog multi-monitor.",
      en: "A live wallpaper engine for Windows with a multi-monitor catalog.",
    },
    cta: { id: "Buka LumaWall", en: "Open LumaWall" },
    url: "https://lumawall.xinet.id",
    platform: "Windows",
    hue: "125 211 252",
    shot: "/products/lumawall.webp",
    shotTitle: "LumaWall · Desktop Engine",
    shotAlt: {
      id: "Katalog wallpaper LumaWall dengan pilihan monitor.",
      en: "The LumaWall wallpaper catalog with monitor selection.",
    },
  },
];

/**
 * Per-product detail, shown on /projects/<id>.
 *
 * These pages exist so a visitor can click a card and actually see what the
 * product IS: the problem it answers, the vision behind it, what it does today,
 * and real captures of it running. Everything here is derived from the shipped
 * products; no roadmap items are presented as features, and no metric is
 * invented.
 */
export type ProjectDetail = {
  id: string;
  /** One line that states the product's purpose. */
  tagline: Bi;
  /** The problem this product exists to solve. */
  problem: Bi;
  /** The vision: where it is going and why it matters. */
  vision: Bi;
  /** What it does today, as shipped. */
  features: { title: Bi; body: Bi }[];
  /** Honest build status. */
  status: Bi;
  /** Real captures, in order. Paths live under /public/products. */
  gallery: { src: string; caption: Bi }[];
  /**
   * A short closing statement, animated, that every project page ends on.
   *
   * This exists so every project page carries the same amount of motion. Without it,
   * the pages that happen to have a gallery got an extra animated heading and
   * the others did not, which read as an unfinished page.
   */
  closing: Bi;
  /** Optional facts shown as a spec list. */
  facts?: { label: Bi; value: Bi }[];
};

export const PROJECT_DETAILS: ProjectDetail[] = [
  {
    id: "tokenqu",
    tagline: {
      id: "Satu saldo AI untuk web, API, dan desktop.",
      en: "One AI balance for the web, the API and the desktop.",
    },
    problem: {
      id: "Langganan AI menagih tiap bulan walau jarang dipakai, dan tiap kebutuhan punya tagihannya sendiri: satu untuk chat, satu untuk API, satu lagi untuk alat coding. Pemakaian sulit ditebak, jadi biayanya juga sulit dijaga.",
      en: "AI subscriptions bill every month even when barely used, and each need carries its own bill: one for chat, one for the API, another for coding tools. Usage is hard to predict, so the cost is hard to keep in check.",
    },
    vision: {
      id: "TokenQu menjual kredit, bukan langganan. Satu saldo dipakai di Chat TokenQu di browser, gateway API yang mengikuti format OpenAI dan Anthropic, serta Studio di desktop. Paket berbayar punya masa aktif yang jelas (Pekan 7 hari, sisanya 30 hari), Credit Pack tidak hangus, dan tarif tiap model ditulis terbuka per satu juta token. Semua dibayar lewat QRIS dalam Rupiah.",
      en: "TokenQu sells credits, not subscriptions. One balance works in Chat TokenQu in the browser, an API gateway that follows the OpenAI and Anthropic formats, and Studio on the desktop. Paid plans have a clear active period (a week is 7 days, the rest 30), Credit Packs never expire, and every model's rate is published per million tokens. Everything is paid by QRIS in rupiah.",
    },
    status: { id: "Rilis · Web, API & Studio 0.5.8", en: "Shipped · Web, API & Studio 0.5.8" },
    features: [
      {
        title: { id: "Satu saldo, tiga tempat", en: "One balance, three places" },
        body: {
          id: "Saldo yang sama dipakai di Chat TokenQu, API, dan Studio. Setelah pembayaran QRIS terdeteksi, kredit biasanya masuk dalam hitungan detik sampai dua menit.",
          en: "The same balance is spent in Chat TokenQu, the API and Studio. Once the QRIS payment is detected, credits usually arrive within seconds to two minutes.",
        },
      },
      {
        title: { id: "Tanpa langganan yang menganggur", en: "No subscription sitting idle" },
        body: {
          id: "Paket Pekan sampai Ultra berlaku 7 atau 30 hari tanpa perpanjangan otomatis, dan tidak ada batas request: yang membatasi hanya saldo kredit. Naik paket dalam 7 hari cukup membayar selisihnya, tanpa saldo baru.",
          en: "Plans from Week to Ultra run 7 or 30 days with no auto-renewal, and no request limits: only the credit balance restricts you. Upgrading within 7 days costs just the difference, with no separate balance.",
        },
      },
      {
        title: { id: "19 model dengan tarif terbuka", en: "19 models with published rates" },
        body: {
          id: "Dari Qu Efficient di 21 kredit per juta token sampai GPT-6.2 Astra dengan konteks 1.050.000 token. Tarif input dan output tiap model tampil di katalog, dan model baru bisa ditambah tanpa mengganti paket.",
          en: "From Qu Efficient at 21 credits per million tokens to GPT-6.2 Astra with a 1,050,000-token context. Input and output rates are listed for every model, and new models arrive without changing plans.",
        },
      },
      {
        title: { id: "Studio bekerja di komputermu", en: "Studio works on your machine" },
        body: {
          id: "Studio 0.5.8 membaca folder proyek, mengubah file, menjalankan perintah, memakai skill dan server MCP, serta computer use Windows dengan izin per sesi. Satu akun bisa menghubungkan maksimal tiga perangkat, dan semuanya bisa dicabut dari dashboard.",
          en: "Studio 0.5.8 reads project folders, edits files, runs commands, uses skills and MCP servers, and does Windows computer use with per-session approval. One account can link up to three devices, all revocable from the dashboard.",
        },
      },
    ],
    gallery: [
      {
        src: "/products/tokenqu-gallery-chat.webp",
        caption: {
          id: "Chat TokenQu: ringkasan rapat dengan tabel target per tim, dijawab Qu Efficient di masa trial.",
          en: "Chat TokenQu: a meeting summary with a per-team target table, answered by Qu Efficient during the trial.",
        },
      },
      {
        src: "/products/tokenqu-gallery-studio.webp",
        caption: {
          id: "TokenQu Studio: agent memperbaiki parser CSV dan menulis tes regresi, dengan panel skill dan konteks.",
          en: "TokenQu Studio: the agent fixes a CSV parser and writes regression tests, with the skill and context panels open.",
        },
      },
      {
        src: "/products/tokenqu-site.webp",
        caption: {
          id: "Halaman harga: trial tujuh hari, paket Pekan sampai Ultra, dan Credit Pack yang tidak hangus.",
          en: "The pricing page: a seven-day trial, plans from Week to Ultra and a Credit Pack that never expires.",
        },
      },
    ],
    facts: [
      { label: { id: "Platform", en: "Platform" }, value: { id: "Web · API · Windows", en: "Web · API · Windows" } },
      { label: { id: "Pembayaran", en: "Payment" }, value: { id: "QRIS · Rupiah", en: "QRIS · Rupiah" } },
      { label: { id: "Model", en: "Models" }, value: { id: "19 model · tarif per token", en: "19 models · per-token rates" } },
    ],
    closing: {
      id: "Bayar sesuai pemakaian, bukan tanggal jatuh tempo.",
      en: "Pay for what you use, not for a due date.",
    },
  },
  {
    id: "nexshop",
    tagline: {
      id: "Tempat orang membeli produk digital tanpa ribet.",
      en: "Where people buy digital products without friction.",
    },
    problem: {
      id: "Membeli top up game dan produk digital di Indonesia masih penuh langkah: transfer manual, konfirmasi lewat chat, lalu menunggu tanpa kejelasan. Pembeli tidak tahu pesanannya diproses atau tidak, dan penjual menghabiskan waktu menjawab pertanyaan yang sama berulang kali.",
      en: "Buying game top-ups and digital products in Indonesia is still full of steps: manual transfer, confirmation over chat, then waiting with no clarity. Buyers cannot tell whether their order is being processed, and sellers spend their day answering the same questions.",
    },
    vision: {
      id: "NexShop dibangun supaya jarak antara \"aku mau beli\" dan \"pesananku selesai\" sesingkat mungkin: tanpa chat, tanpa menunggu tanpa kabar. Ke depan, NexShop jadi tulang punggung commerce digital Xinet: satu tempat untuk produk, pembayaran, dan reseller yang semuanya jalan otomatis.",
      en: "NexShop exists to make the distance between \"I want to buy\" and \"my order is done\" as short as possible: no chat, no silent waiting. Going forward it becomes the backbone of Xinet's digital commerce: one place for products, payments and resellers, all running automatically.",
    },
    status: {
      id: "Berjalan & melayani pesanan nyata",
      en: "Live and serving real orders",
    },
    features: [
      {
        title: { id: "Katalog yang jelas", en: "A clear catalog" },
        body: {
          id: "Produk tersusun rapi dengan harga dan ketersediaan yang terlihat langsung, jadi pembeli tidak perlu bertanya.",
          en: "Products laid out with visible pricing and availability, so buyers never have to ask.",
        },
      },
      {
        title: { id: "Pesanan otomatis", en: "Automatic fulfilment" },
        body: {
          id: "Pesanan diproses sistem tanpa campur tangan manual, sehingga pembeli tidak menunggu admin bangun.",
          en: "Orders are processed by the system without manual handling, so no buyer waits for an admin to wake up.",
        },
      },
      {
        title: { id: "Program reseller", en: "A reseller program" },
        body: {
          id: "Orang lain bisa menjual ulang produk NexShop dengan harga dan margin yang sudah diatur.",
          en: "Others can resell NexShop products with pricing and margins already handled.",
        },
      },
      {
        title: { id: "Marketplace", en: "A marketplace" },
        body: {
          id: "Katalog penyedia yang dihimpun NexShop, jadi pembeli menemukan lebih banyak layanan di satu tempat.",
          en: "A catalog of providers aggregated by NexShop, so buyers find more services in one place.",
        },
      },
    ],
    gallery: [
      {
        src: "/products/nexshop-gallery-catalog.webp",
        caption: {
          id: "Katalog game di beranda: cover asli, kategori, dan pencarian.",
          en: "The game catalog on the home page: real covers, categories and search.",
        },
      },
      {
        src: "/products/nexshop-gallery-game.webp",
        caption: {
          id: "Halaman Mobile Legends: formulir ID, pilihan nominal, dan ringkasan pesanan.",
          en: "The Mobile Legends page: ID form, nominal options and the order summary.",
        },
      },
      {
        src: "/products/nexshop-site.webp",
        caption: {
          id: "Beranda publik NexShop: top up instan, kategori layanan, dan katalog game.",
          en: "NexShop's public home page: instant top-up, service categories and the game catalog.",
        },
      },
    ],
    facts: [
      { label: { id: "Kategori", en: "Category" }, value: { id: "Perdagangan digital", en: "Digital commerce" } },
      { label: { id: "Platform", en: "Platform" }, value: { id: "Web", en: "Web" } },
      { label: { id: "Status", en: "Status" }, value: { id: "Rilis", en: "Shipped" } },
    ],
    closing: {
      id: "Satu tempat untuk katalog, pembayaran, dan reseller. Semuanya jalan tanpa admin.",
      en: "One place for catalog, payment and resellers. All of it runs without an admin.",
    },
  },
  {
    id: "arus",
    tagline: {
      id: "Unduhan besar selesai tanpa mengganggu kerja.",
      en: "Big downloads finish without getting in the way.",
    },
    problem: {
      id: "Unduhan di browser putus di tengah jalan, kecepatannya tidak bisa diatur, dan tidak ada antrean: file besar menahan file lain, sementara berbagi file ke HP masih butuh kabel atau layanan cloud. Download manager yang ada biasanya penuh iklan, langganan, atau berjalan berat di latar belakang.",
      en: "Browser downloads drop halfway, cannot be throttled, and have no queue: one large file blocks everything else, while moving files to a phone still needs a cable or a cloud service. Existing download managers are full of ads, subscriptions, or run heavy in the background.",
    },
    vision: {
      id: "Arus dibangun untuk mesin yang benar-benar dipakai: kecil, cepat, dan diam. Antarmuka memakai WebView2 bawaan Windows, engine unduhan berjalan di Rust, dan data ditulis per bagian ke disk sehingga file besar tidak membesarkan pemakaian RAM. Tidak ada telemetri otomatis, iklan, atau langganan.",
      en: "Arus is built for machines that are actually used: small, fast and quiet. The interface uses Windows' built-in WebView2, the download engine runs in Rust, and data is written to disk in chunks so large files do not inflate memory use. No automatic telemetry, ads or subscriptions.",
    },
    status: { id: "Rilis · Windows 10/11", en: "Released · Windows 10/11" },
    features: [
      {
        title: { id: "Banyak koneksi per file", en: "Many connections per file" },
        body: {
          id: "Default 16 koneksi paralel, bisa diatur antara 1 sampai 32, sehingga satu file besar tidak lagi bergantung pada satu koneksi lambat.",
          en: "16 parallel connections by default, adjustable from 1 to 32, so one large file no longer depends on a single slow connection.",
        },
      },
      {
        title: { id: "Antrean, jadwal, prioritas", en: "Queues, schedules, priorities" },
        body: {
          id: "Unduhan disusun, dijadwalkan, dan dibatasi kecepatannya secara global maupun per file. HLS dan DASH diunduh per segmen lalu digabung dengan ffmpeg.",
          en: "Downloads are queued, scheduled and throttled globally or per file. HLS and DASH streams download as segments, then merge with ffmpeg.",
        },
      },
      {
        title: { id: "Bagikan folder ke HP", en: "Share a folder to your phone" },
        body: {
          id: "Pilih folder, pindai QR, lalu jelajahi subfolder, lihat foto, dan simpan file dari HP lewat Wi-Fi lokal. Akses 1 jam sampai tanpa batas, dengan kata sandi opsional.",
          en: "Pick a folder, scan the QR code, then browse subfolders, view photos and save files from your phone over local Wi-Fi. Access lasts from one hour to unlimited, with an optional password.",
        },
      },
      {
        title: { id: "Pembaruan bertanda tangan", en: "Signed updates" },
        body: {
          id: "Arus memeriksa rilis, mengunduh paket pembaruan yang ditandatangani, memverifikasinya, lalu menerapkannya tanpa installer. Clipboard watch dan ekstensi Chromium menangkap tautan yang disalin atau diunduh browser.",
          en: "Arus checks for releases, downloads the signed update package, verifies it, then applies it without an installer. Clipboard watch and a Chromium extension capture links you copy or download in the browser.",
        },
      },
    ],
    gallery: [
      {
        src: "/products/arus-gallery-queue.webp",
        caption: {
          id: "Antrean dengan status aktif, terjadwal, ditunda, dan gagal dalam satu layar.",
          en: "One screen holding active, scheduled, paused and failed downloads.",
        },
      },
      {
        src: "/products/arus-gallery-about.webp",
        caption: {
          id: "Pengaturan dan Tentang: engine Rust, versi, dan pembaruan yang bisa dicek sendiri.",
          en: "Settings and About: the Rust engine, version and update check.",
        },
      },
      {
        src: "/products/arus-site.webp",
        caption: {
          id: "Halaman unduh Arus: installer 5,2 MB, lisensi MIT, dan tangkapan aplikasi asli.",
          en: "Arus' download page: a 5.2 MB installer, MIT licence and a real app capture.",
        },
      },
    ],
    facts: [
      { label: { id: "Kategori", en: "Category" }, value: { id: "Perangkat desktop", en: "Desktop software" } },
      { label: { id: "Platform", en: "Platform" }, value: { id: "Windows 10/11 64-bit", en: "Windows 10/11 64-bit" } },
      { label: { id: "Lisensi", en: "License" }, value: { id: "MIT · gratis", en: "MIT · free" } },
    ],
    closing: {
      id: "Unduhan berjalan di latar belakang, bukan di tengah jalan.",
      en: "Downloads run in the background, not in the way.",
    },
  },
  {
    id: "akuntuntas",
    tagline: {
      id: "Pembukuan yang akhirnya bisa dituntaskan sendiri.",
      en: "Bookkeeping you can actually finish on your own.",
    },
    problem: {
      id: "Pemilik usaha kecil tahu uangnya masuk dan keluar, tapi tidak tahu labanya berapa. Software akuntansi yang ada dirancang untuk akuntan, penuh istilah yang harus dipelajari dulu sebelum bisa dipakai.",
      en: "Small business owners know money comes in and goes out, but not what their profit is. Existing accounting software is built for accountants, full of terms you must learn before you can use it.",
    },
    vision: {
      id: "AkunTuntas dibangun supaya pemilik usaha bisa menutup buku sendiri, tanpa harus paham debit-kredit lebih dulu. Visinya sederhana: laporan keuangan yang bisa dipercaya, dihasilkan oleh orang yang menjalankan bisnisnya sendiri.",
      en: "AkunTuntas exists so owners can close their own books without first understanding debits and credits. The vision is simple: trustworthy financial reports, produced by the people actually running the business.",
    },
    status: { id: "Tersedia untuk Windows", en: "Available for Windows" },
    features: [
      {
        title: { id: "Jurnal yang rapi", en: "Tidy journals" },
        body: {
          id: "Pencatatan transaksi harian yang otomatis tersusun ke laporan, bukan buku besar yang harus dijejali manual.",
          en: "Daily transactions that assemble themselves into reports, rather than a ledger you have to force entries into.",
        },
      },
      {
        title: { id: "Bagan akun yang jelas", en: "A readable chart of accounts" },
        body: {
          id: "Struktur akun yang bisa dipahami orang non-akuntan, dengan nama yang masuk akal.",
          en: "An account structure a non-accountant can follow, with names that make sense.",
        },
      },
      {
        title: { id: "Laporan laba rugi", en: "Income statements" },
        body: {
          id: "Pendapatan, laba, dan margin dalam satu layar, jawaban atas pertanyaan paling sering pemilik usaha.",
          en: "Revenue, profit and margin on one screen: the answer to an owner's most common question.",
        },
      },
      {
        title: { id: "Pemeriksaan kesehatan", en: "Health checks" },
        body: {
          id: "Sistem menandai pembukuan yang perlu perhatian, supaya masalah ketahuan sebelum jadi besar.",
          en: "The system flags bookkeeping that needs attention, so problems surface before they grow.",
        },
      },
    ],
    gallery: [
      {
        src: "/products/akuntuntas-gallery-penjualan.webp",
        caption: {
          id: "Penjualan: daftar transaksi dengan total dan status pembayaran.",
          en: "Sales: the transaction list with totals and payment status.",
        },
      },
      {
        src: "/products/akuntuntas-gallery-laporan.webp",
        caption: {
          id: "Laporan keuangan: laba rugi, margin, dan ringkasan pendapatan dalam satu layar.",
          en: "Financial reports: income statement, margin and revenue summary on one screen.",
        },
      },
      {
        src: "/products/akuntuntas-site.webp",
        caption: {
          id: "Situs AkunTuntas: edisi regulasi 2026 dan tangkapan dashboard 1.4.6.",
          en: "The AkunTuntas site: the 2026 regulation edition and a 1.4.6 dashboard capture.",
        },
      },
    ],
    facts: [
      { label: { id: "Kategori", en: "Category" }, value: { id: "Alat bisnis", en: "Business tools" } },
      { label: { id: "Platform", en: "Platform" }, value: { id: "Windows", en: "Windows" } },
      { label: { id: "Status", en: "Status" }, value: { id: "Publik", en: "Public" } },
    ],
    closing: {
      id: "Pembukuan yang biasanya menumpuk di akhir bulan, sekarang jalan tiap hari.",
      en: "Bookkeeping that used to pile up at month end now happens every day.",
    },
  },
  {
    id: "luna",
    tagline: {
      id: "Asisten yang tinggal di PC, bukan di tab browser.",
      en: "An assistant that lives on your PC, not in a browser tab.",
    },
    problem: {
      id: "Perintah sehari-hari tersebar di banyak tempat: buka aplikasi, atur volume, cari file, pasang pengingat. Asisten AI berbasis web bisa menjawab pertanyaan, tetapi tidak bisa menyentuh isi komputer, dan percakapannya hilang begitu tab ditutup.",
      en: "Daily commands are scattered across many places: open an app, set the volume, find a file, add a reminder. Web-based AI assistants can answer questions but cannot touch the contents of your computer, and the conversation disappears when the tab closes.",
    },
    vision: {
      id: "Luna mencoba bentuk lain dari asisten: satu panggilan suara, satu wajah yang hadir di desktop, dan akses nyata ke isi PC. Ingatan, jurnal, dan pengaturannya disimpan sebagai file di komputermu, dan otak AI-nya bisa diganti ke penyedia mana pun yang kompatibel dengan format OpenAI, termasuk server lokal.",
      en: "Luna explores a different shape for an assistant: one spoken call, a face present on the desktop, and real access to the contents of the PC. Memory, journal and settings are stored as files on your machine, and the AI brain can be swapped for any OpenAI-compatible provider, including a local server.",
    },
    status: { id: "Rilis 1.3.19 · Windows & Android", en: "Release 1.3.19 · Windows & Android" },
    features: [
      {
        title: { id: "Panggil, lalu bicara", en: "Call, then speak" },
        body: {
          id: "Ucapkan nama Luna sekali tanpa klik. Potong di tengah jawaban, Luna berhenti dan mendengarkan kalimat baru. Suara Jepang bawaan dengan subtitle Indonesia.",
          en: "Say Luna's name once, with no click. Cut in mid-answer and Luna stops to listen to your new sentence. A Japanese voice ships by default with Indonesian subtitles.",
        },
      },
      {
        title: { id: "Wajah yang ikut bicara", en: "A face that speaks" },
        body: {
          id: "Avatar VRM berkedip, berganti ekspresi, dan menggerakkan bibir mengikuti suara. Model bawaan bisa diganti dengan file VRM milik sendiri.",
          en: "The VRM avatar blinks, changes expression and moves its lips with the voice. The built-in model can be swapped for your own VRM file.",
        },
      },
      {
        title: { id: "Menjangkau isi PC", en: "Reaching into the PC" },
        body: {
          id: "Buka aplikasi, ubah volume, cari file, sampai menjalankan PowerShell. Tindakan berisiko seperti mematikan PC berhenti dulu di konfirmasi.",
          en: "Open apps, change the volume, search files, even run PowerShell. Risky actions such as shutting down stop at a confirmation first.",
        },
      },
      {
        title: { id: "HP jadi remot", en: "Your phone as a remote" },
        body: {
          id: "Aplikasi Android tersambung ke Luna di PC lewat jaringan rumah, dipasangkan dengan token. Percakapan dan wajah Luna tetap sama di kedua layar.",
          en: "The Android app connects to Luna on the PC over the home network, paired with a token. The same conversation and the same Luna face stay open on both screens.",
        },
      },
    ],
    gallery: [
      {
        src: "/products/luna-gallery-phone.webp",
        caption: {
          id: "Mulai di PC, lanjut di HP: percakapan dan avatar Luna tetap sama.",
          en: "Start on the PC, continue on the phone: the conversation and Luna's avatar stay the same.",
        },
      },
      {
        src: "/products/luna-gallery-features.webp",
        caption: {
          id: "Suara, wajah VRM, dan kendali PC dalam satu asisten.",
          en: "Voice, a VRM face and PC control in one assistant.",
        },
      },
      {
        src: "/products/luna-site.webp",
        caption: {
          id: "Intro situs Luna: orb pembuka sebelum masuk ke percakapan.",
          en: "The Luna site intro: the opening orb before the conversation.",
        },
      },
    ],
    facts: [
      { label: { id: "Platform", en: "Platform" }, value: { id: "Windows & Android", en: "Windows & Android" } },
      { label: { id: "Model AI", en: "AI model" }, value: { id: "Groq · API kompatibel OpenAI", en: "Groq · OpenAI-compatible API" } },
      { label: { id: "Data", en: "Data" }, value: { id: "File lokal di PC", en: "Local files on the PC" } },
    ],
    closing: {
      id: "Satu panggilan untuk aplikasi, file, dan jadwal di PC-mu.",
      en: "One call for the apps, files and schedule on your PC.",
    },
  },
  {
    id: "lumawall",
    tagline: {
      id: "Desktop yang bergerak, bukan gambar mati.",
      en: "A desktop that moves, not a still image.",
    },
    problem: {
      id: "Wallpaper hidup yang ada kebanyakan berat, boros baterai, atau hanya jalan di satu monitor. Begitu pakai dua layar, semuanya berantakan.",
      en: "Most live wallpaper tools are heavy, drain battery, or only work on one monitor. The moment you use two screens, everything falls apart.",
    },
    vision: {
      id: "LumaWall dibuat untuk desktop yang benar-benar dipakai kerja: banyak monitor, seharian menyala, dan tidak boleh mengganggu. Visinya wallpaper yang hidup tanpa mengorbankan mesin yang menjalankannya.",
      en: "LumaWall is built for desktops that are actually worked on: many monitors, on all day, and not allowed to get in the way. The vision is a wallpaper that lives without taxing the machine running it.",
    },
    status: { id: "Rilis", en: "Shipped" },
    features: [
      {
        title: { id: "Dukungan multi-monitor", en: "Multi-monitor support" },
        body: {
          id: "Setiap layar bisa punya wallpaper sendiri, dengan pengaturan per monitor.",
          en: "Each screen can carry its own wallpaper, with per-monitor settings.",
        },
      },
      {
        title: { id: "Katalog wallpaper", en: "A wallpaper catalog" },
        body: {
          id: "Galeri bawaan yang bisa ditelusuri, bukan folder yang harus diisi sendiri.",
          en: "A built-in gallery you can browse, not a folder you must fill yourself.",
        },
      },
      {
        title: { id: "Ringan saat dipakai kerja", en: "Light under real work" },
        body: {
          id: "Dirancang supaya tetap jalan saat aplikasi berat sedang terbuka.",
          en: "Designed to keep running while heavy applications are open.",
        },
      },
    ],
    gallery: [
      {
        src: "/products/tile-lumawall-library.webp",
        caption: {
          id: "Koleksi sendiri: wallpaper yang sudah diunduh, siap diterapkan.",
          en: "Your own library: downloaded wallpapers, ready to apply.",
        },
      },
      {
        src: "/products/tile-lumawall-displays.webp",
        caption: {
          id: "Monitor: satu wallpaper berbeda untuk tiap layar.",
          en: "Displays: a different wallpaper assigned to each screen.",
        },
      },
      {
        src: "/products/tile-lumawall-performance.webp",
        caption: {
          id: "Performa: batas FPS, telemetri GPU, dan jeda otomatis.",
          en: "Performance: the frame-rate limit, GPU telemetry and automatic pause.",
        },
      },
      {
        src: "/products/lumawall-site.webp",
        caption: {
          id: "Situs LumaWall: harga sekali bayar dan angka katalog yang sebenarnya.",
          en: "The LumaWall site: the one-time price and the real catalog numbers.",
        },
      },
    ],
    facts: [
      { label: { id: "Kategori", en: "Category" }, value: { id: "Alat desktop", en: "Desktop tools" } },
      { label: { id: "Platform", en: "Platform" }, value: { id: "Windows", en: "Windows" } },
      { label: { id: "Status", en: "Status" }, value: { id: "Rilis", en: "Shipped" } },
    ],
    closing: {
      id: "Dua layar, seharian menyala, dan tidak ada yang terasa berat.",
      en: "Two screens, on all day, and nothing that feels heavy.",
    },
  },
];

/** Look up one project's detail, or undefined when the id is unknown. */
export function getProjectDetail(id: string): ProjectDetail | undefined {
  return PROJECT_DETAILS.find((p) => p.id === id);
}

/** The product row for one id, or undefined. */
export function getProduct(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export const CAPABILITIES: {
  n: string;
  title: Bi;
  description: Bi;
}[] = [
  {
    n: "01",
    title: { id: "Commerce", en: "Commerce" },
    description: {
      id: "Platform transaksi dan distribusi produk digital.",
      en: "Transaction and distribution platforms for digital products.",
    },
  },
  {
    n: "02",
    title: { id: "Perangkat Desktop", en: "Desktop Software" },
    description: {
      id: "Aplikasi Windows yang kecil, cepat, dan tidak mengganggu.",
      en: "Windows applications that stay small, fast and out of the way.",
    },
  },
  {
    n: "03",
    title: { id: "Alat Bisnis", en: "Business Tools" },
    description: {
      id: "Perangkat pembukuan, administrasi, dan operasional.",
      en: "Accounting, administration and operational software.",
    },
  },
  {
    n: "04",
    title: { id: "Otomasi", en: "Automation" },
    description: {
      id: "Alur kerja otomatis yang mengurangi pekerjaan manual.",
      en: "Automated workflows that remove manual work.",
    },
  },
  {
    n: "05",
    title: { id: "Kecerdasan Artifisial", en: "Artificial Intelligence" },
    description: {
      id: "AI praktis yang tertanam pada produk nyata.",
      en: "Practical AI embedded in real products.",
    },
  },
  {
    n: "06",
    title: { id: "Eksperimen", en: "Experiments" },
    description: {
      id: "Riset dan purwarupa untuk hal yang belum ada.",
      en: "Research and prototypes for what does not exist yet.",
    },
  },
];

/** Categories shown in Xinet Labs. */
export const LAB_CATEGORIES: Bi[] = [
  { id: "Perangkat lunak eksperimental", en: "Experimental software" },
  { id: "Purwarupa AI", en: "AI prototypes" },
  { id: "Alat internal", en: "Internal tools" },
  { id: "Alat developer", en: "Developer tools" },
  { id: "Eksperimen open-source", en: "Open-source experiments" },
  { id: "Konsep produk awal", en: "Early product concepts" },
];

/**
 * Projects currently in the lab. These are real Xinet-built projects that sit
 * outside the flagship products, labelled honestly by their stage.
 */
export const LAB_ITEMS: {
  name: string;
  status: Bi;
  description: Bi;
  url: string | null;
}[] = [
  {
    name: "Xinet Community",
    status: { id: "Kit komunitas", en: "Community kit" },
    description: {
      id: "Kit server Discord untuk komunitas belajar AI Xinet: role, channel, onboarding, dan alur moderasi.",
      en: "A Discord server kit for Xinet's AI learning community: roles, channels, onboarding and moderation flows.",
    },
    url: null,
  },
  {
    name: "safe-loadtest",
    status: { id: "Alat internal", en: "Internal tool" },
    description: {
      id: "Penguji ketahanan HTTP dengan batas aman untuk server sendiri.",
      en: "A guarded HTTP resilience tester for servers you own.",
    },
    url: null,
  },
  {
    name: "Arus Segment Engine",
    status: { id: "Alat developer", en: "Developer tool" },
    description: {
      id: "Mesin unduh Rust di belakang Arus: 1–32 koneksi per file, HLS dan DASH diunduh per segmen lalu digabung lewat ffmpeg.",
      en: "The Rust download engine behind Arus: 1–32 connections per file, HLS and DASH fetched as segments then merged with ffmpeg.",
    },
    url: null,
  },
  {
    name: "Arus Share Bridge",
    status: { id: "Alat internal", en: "Internal tool" },
    description: {
      id: "Server Wi-Fi lokal yang membuka folder PC ke HP: pindai QR, jelajahi subfolder, atur masa akses dan kata sandi.",
      en: "A local Wi-Fi server that opens a PC folder to your phone: scan a QR, browse subfolders, set lifetime and a password.",
    },
    url: null,
  },
  {
    name: "NexShop Order Runner",
    status: { id: "Alat internal", en: "Internal tool" },
    description: {
      id: "Pemroses pesanan otomatis NexShop: pembayaran masuk, pesanan dipenuhi, dan pembeli tidak menunggu admin.",
      en: "NexShop's automatic order runner: payment arrives, the order is fulfilled, and no buyer waits on an admin.",
    },
    url: null,
  },
  {
    name: "NexShop Reseller Console",
    status: { id: "Alat developer", en: "Developer tool" },
    description: {
      id: "Harga dan margin reseller diatur sekali di dashboard, lalu dipakai semua mitra NexShop.",
      en: "Reseller pricing and margins set once in the dashboard, then used by every NexShop partner.",
    },
    url: null,
  },
  {
    name: "Luna PC Bridge",
    status: { id: "Purwarupa AI", en: "AI prototype" },
    description: {
      id: "Lapisan perintah Luna ke Windows: buka aplikasi, atur volume, cari file, sampai PowerShell dengan konfirmasi.",
      en: "Luna's command layer into Windows: open apps, set the volume, find files, even PowerShell behind a confirmation.",
    },
    url: null,
  },
  {
    name: "AkunTuntas Tax Map",
    status: { id: "Alat internal", en: "Internal tool" },
    description: {
      id: "Peta aturan PPh 21, PPh Badan, dan PPN yang dipakai AkunTuntas saat menutup buku.",
      en: "The PPh 21, corporate income tax and VAT rule map AkunTuntas uses to close the books.",
    },
    url: null,
  },
  {
    name: "LumaWall Frame Budget",
    status: { id: "Alat internal", en: "Internal tool" },
    description: {
      id: "Batas FPS, telemetri GPU, dan jeda otomatis supaya wallpaper tetap ringan saat PC dipakai kerja.",
      en: "Frame-rate limits, GPU telemetry and automatic pause so the wallpaper stays light while the PC is working.",
    },
    url: null,
  },
  {
    name: "Xinet Site Capture",
    status: { id: "Alat developer", en: "Developer tool" },
    description: {
      id: "Skrip tangkapan layar produk untuk dokumentasi, gambar OG, dan halaman proyek Xinet.",
      en: "A product screenshot script for documentation, OG images and Xinet project pages.",
    },
    url: null,
  },
];

export const FOOTER_PRODUCTS: { name: string; url: string | null }[] = [
  { name: "TokenQu", url: "https://tokenqu.xinet.id" },
  { name: "NexShop", url: "https://nexshop.cloud" },
  { name: "Arus", url: "https://arus.xinet.id" },
  { name: "AkunTuntas", url: "https://akuntuntas.xinet.id" },
  { name: "Luna", url: "https://luna.xinet.id" },
  { name: "LumaWall", url: "https://lumawall.xinet.id" },
];

export const FOOTER_COMPANY: { id: string; label: Bi }[] = [
  { id: "about", label: { id: "Tentang", en: "About" } },
  { id: "labs", label: { id: "Labs", en: "Labs" } },
  { id: "contact", label: { id: "Kontak", en: "Contact" } },
];

export const SOCIALS: { name: string; href: string; label: string }[] = [
  { name: "LinkedIn", href: "https://www.linkedin.com/in/ariel-osaze-koinda-budi-991b5a284", label: "LinkedIn" },
  { name: "GitHub", href: "https://github.com/xinet", label: "GitHub" },
  { name: "Instagram", href: "https://www.instagram.com/xinet.id", label: "Instagram" },
];

export const COPY = {
  brand: {
    name: "XINET",
    tagline: { id: "Bangun yang berikutnya.", en: "Build what's next." },
  },
  nav: {
    cta: { id: "Jelajahi Produk", en: "Explore Products" },
    menuOpen: { id: "Buka menu", en: "Open menu" },
    menuClose: { id: "Tutup menu", en: "Close menu" },
    langLabel: { id: "Bahasa", en: "Language" },
  },
  hero: {
    eyebrow: { id: "Perusahaan Produk Digital", en: "Digital Product Company" },
    heading: { id: "Bangun yang berikutnya.", en: "Build what's next." },
    sub: {
      id: "Xinet membangun produk digital di bidang commerce, perangkat desktop, alat bisnis, otomasi, dan AI.",
      en: "Xinet builds digital products across commerce, desktop software, business tools, automation and AI.",
    },
    ctaPrimary: { id: "Jelajahi produk kami", en: "Explore our products" },
    ctaSecondary: { id: "Tentang Xinet", en: "About Xinet" },
    micro: {
      id: "Produk independen. Satu ekosistem.",
      en: "Independent products. One ecosystem.",
    },
    logoAlt: {
      id: "Logo Xinet",
      en: "Xinet logo",
    },
    // Sits under the constellation. The four-point cross formed by Crux is the
    // same X as the wordmark, so the caption names that connection: the shape is
    // the company's idea of separate products meeting at one point.
    constellationLabel: {
      id: "Empat bintang, satu titik temu. Bentuk X yang sama dengan logo kami.",
      en: "Four stars, one crossing point. The same X as our mark.",
    },
    constellationAlt: {
      id: "Rasi bintang Crux membentuk huruf X",
      en: "The Crux constellation forming an X",
    },
  },
  ecosystem: {
    eyebrow: { id: "Ekosistem Kami", en: "Our Ecosystem" },
    heading: {
      id: "Produk berbeda. Satu arah.",
      en: "Different products. One direction.",
    },
    body: {
      id: "Kami membangun produk digital yang terfokus, masing-masing dirancang untuk masalah tertentu namun berbagi komitmen yang sama terhadap teknologi yang berguna.",
      en: "We create focused digital products, each designed around a specific problem while sharing the same commitment to useful technology.",
    },
    galleryLabel: {
      id: "Tunnel cuplikan produk Xinet",
      en: "Xinet product capture tunnel",
    },
    hint: {
      id: "Tahan atau seret untuk mempercepat. Klik cuplikan untuk melihatnya lebih besar.",
      en: "Hold or drag to speed up. Click a capture to see it larger.",
    },
    projectsLabel: { id: "Semua proyek Xinet", en: "Every Xinet project" },
    close: { id: "Tutup", en: "Close" },
    soundEnable: { id: "Nyalakan suara", en: "Turn sound on" },
    soundDisable: { id: "Matikan suara", en: "Turn sound off" },
    soundHint: {
      id: "Klik di mana saja untuk menyalakan suara",
      en: "Click anywhere for sound",
    },
  },
  products: {
    eyebrow: { id: "Produk Unggulan", en: "Featured Products" },
    heading: { id: "Produk kami", en: "Our products" },
    soon: { id: "Segera hadir", en: "Coming soon" },
    external: { id: "buka di tab baru", en: "opens in a new tab" },
    liveSite: { id: "Situs langsung", en: "Live site" },
  },
  philosophy: {
    heading: {
      id: "Teknologi yang berguna dimulai dari masalah yang layak diselesaikan.",
      en: "Useful technology starts with a problem worth solving.",
    },
    body: {
      id: "Kami tidak membangun produk mengikuti tren. Kami menemukan masalah nyata, merancang solusi praktis, dan terus menyempurnakan apa yang kami rilis.",
      en: "We don't build products around trends. We identify real problems, design practical solutions and continuously improve what we ship.",
    },
    statement: {
      id: "Teknologi adalah alat. Kegunaan adalah tujuan.",
      en: "Technology is the tool. Utility is the goal.",
    },
  },
  build: {
    eyebrow: { id: "Yang Kami Bangun", en: "What We Build" },
    heading: { id: "Bidang yang kami kerjakan.", en: "The areas we work in." },
  },
  stats: {
    eyebrow: { id: "Ekosistem Sekilas", en: "Ecosystem at a glance" },
    heading: { id: "Terukur, bukan klaim.", en: "Measured, not claimed." },
    body: {
      id: "Angka di bawah hanya menghitung yang benar-benar sudah berjalan: produk yang dirilis, dan bidang yang kami kerjakan.",
      en: "The numbers below count only what is actually running: products that shipped, and the areas we work in.",
    },
  },
  how: {
    eyebrow: { id: "Cara Kerja", en: "How It Works" },
    heading: { id: "Dari ide ke produk yang berjalan.", en: "From idea to a running product." },
    stepLabel: { id: "Langkah", en: "Step" },
    back: { id: "Kembali", en: "Back" },
    next: { id: "Lanjut", en: "Next" },
  },
  labs: {
    eyebrow: { id: "Ruang Eksperimen", en: "Experimental Space" },
    heading: { id: "Xinet Labs", en: "Xinet Labs" },
    body: {
      id: "Ruang untuk ide yang masih dalam proses menjadi produk.",
      en: "A space for ideas that are still becoming products.",
    },
    cta: { id: "Jelajahi eksperimen", en: "Explore experiments" },
    categoriesLabel: { id: "Bidang eksperimen", en: "Experiment areas" },
    currentLabel: { id: "Sedang dikerjakan", en: "Currently in the lab" },
    tileLabel: { id: "Xinet Labs", en: "Xinet Labs" },
    tileActiveLabel: { id: "Dalam eksperimen", en: "In experiment" },
    tileIndexLabel: { id: "Indeks eksperimen", en: "Experiment index" },
    tilePreview: { id: "Pratinjau otomatis", en: "Auto preview" },
    tileRunning: { id: "eksperimen berjalan", en: "experiments running" },
  },
  about: {
    eyebrow: { id: "Tentang Xinet", en: "About Xinet" },
    heading: {
      id: "Satu ekosistem. Dibangun untuk terus tumbuh.",
      en: "One ecosystem. Built to keep growing.",
    },
    body: {
      id: "Xinet mengembangkan produk digital independen dalam satu ekosistem bersama. Setiap produk memiliki identitas, audiens, dan tujuan sendiri, sambil berbagi teknologi, eksperimen, dan cara berpikir produk jangka panjang.",
      en: "Xinet develops independent digital products under one shared ecosystem. Each product has its own identity, audience and purpose while sharing technology, experimentation and long-term product thinking.",
    },
  },
  finalCta: {
    heading: { id: "Punya sesuatu yang layak dibangun?", en: "Have something worth building?" },
    body: {
      id: "Mari bicara tentang produk, teknologi, dan apa yang berikutnya.",
      en: "Let's talk about products, technology and what comes next.",
    },
    primary: { id: "Hubungi Xinet", en: "Contact Xinet" },
    secondary: { id: "Jelajahi produk", en: "Explore products" },
  },
  footer: {
    tagline: { id: "Bangun yang berikutnya.", en: "Build what's next." },
    productsLabel: { id: "Produk", en: "Products" },
    companyLabel: { id: "Perusahaan", en: "Company" },
    connectLabel: { id: "Terhubung", en: "Connect" },
    rights: { id: "© 2026 Xinet. Seluruh hak cipta dilindungi.", en: "© 2026 Xinet. All rights reserved." },
    madeIn: { id: "Dibangun di Indonesia.", en: "Built in Indonesia." },
  },
  builtBy: {
    label: { id: "Dibuat oleh Xinet", en: "Built by Xinet" },
  },
} as const;
