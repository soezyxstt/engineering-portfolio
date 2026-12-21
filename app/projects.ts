export type L = readonly [en: string, id: string];

export type Project = {
  slug: string;
  name: string;
  year: string;
  tier: "featured" | "case" | "build";
  category: L;
  summary: L;
  role: L;
  detail?: L;
  challenge?: L;
  response?: L;
  outcome?: L;
  highlights?: readonly L[];
  architecture?: readonly { label: L; detail: L }[];
  decisions?: readonly { title: L; detail: L }[];
  stack: readonly string[];
  image?: string;
  gallery?: readonly { src: string; caption: L }[];
  url?: string;
  repo?: string;
};

export const projects: readonly Project[] = [
  {
    slug: "zyx",
    name: "Zyx Academy",
    year: "2024–now",
    tier: "featured",
    category: ["AI Learning Platform", "Platform Belajar AI"],
    summary: [
      "A web, Android, and desktop learning app I founded and lead as CEO, with offline lessons, math practice, and an AI tutor.",
      "Aplikasi belajar untuk web, Android, dan desktop yang saya dirikan dan pimpin sebagai CEO, dilengkapi modul offline, latihan matematika, dan tutor AI.",
    ],
    role: [
      "Founder & CEO · Product and engineering lead",
      "Pendiri & CEO · Pemimpin produk dan teknis",
    ],
    detail: [
      "I lead product and engineering for Zyx Academy. Students can study offline modules, work through interactive math exercises, and take quizzes without needing a steady internet connection. They can also ask the Zyra AI tutor, which explains answers using the structured course material.",
      "Saya menangani produk dan pengembangan teknis Zyx Academy. Siswa bisa mempelajari modul secara offline, mengerjakan latihan matematika interaktif, dan mengisi kuis meski koneksi internet tidak stabil. Mereka juga bisa bertanya ke tutor AI Zyra yang menjawab berdasarkan materi pelajaran terstruktur.",
    ],
    challenge: [
      "Turn fragmented learning content, practice, progress, and tutoring into one coherent product that supports students between live sessions.",
      "Menyatukan materi belajar, latihan, pelacakan progres, dan bimbingan tutor yang sebelumnya terpisah ke dalam satu produk utuh yang tetap bisa dipakai siswa di luar sesi tatap muka.",
    ],
    response: [
      "I lead product architecture and full-stack development across learner apps, relational and vector data, cloud infrastructure, AI workflows, and internal authoring systems.",
      "Saya memimpin arsitektur produk dan pengembangan full-stack untuk aplikasi belajar siswa, data relasional dan vektor, infrastruktur cloud, alur kerja AI, serta sistem penyusunan materi internal.",
    ],
    outcome: [
      "A live learning platform and operating education initiative with ongoing ownership across product, engineering, content operations, and delivery.",
      "Platform belajar aktif sekaligus inisiatif pendidikan yang terus berjalan, dikelola langsung dari sisi produk, pengembangan teknis, operasional materi, hingga rilis.",
    ],
    highlights: [
      ["Founder & CEO", "Pendiri & CEO"],
      ["Offline modules and math practice", "Modul offline dan latihan matematika"],
      ["Retrieval-backed AI tutor (Zyra)", "Tutor AI berbasis materi terstruktur (Zyra)"],
      ["Structured authoring pipeline", "Alur penyusunan materi terstruktur"],
    ],
    architecture: [
      {
        label: ["Learner", "Siswa"],
        detail: [
          "Structured lessons, offline modules, interactive math practice, quizzes, progress tracking, and tutor support.",
          "Materi terstruktur, modul offline, latihan matematika interaktif, kuis, pelacakan progres, dan pendampingan tutor.",
        ],
      },
      {
        label: ["Application", "Aplikasi"],
        detail: [
          "Full-stack flows connecting web, Android, and desktop learning with operational workflows.",
          "Alur aplikasi full-stack yang menghubungkan pengalaman belajar di web, Android, dan desktop dengan operasional harian.",
        ],
      },
      {
        label: ["Knowledge", "Pengetahuan"],
        detail: [
          "Relational records and vector retrieval keep learning material structured and grounded.",
          "Basis data relasional dan pencarian vektor menjaga materi belajar tetap terstruktur dan konsisten.",
        ],
      },
      {
        label: ["AI workflow", "Alur AI"],
        detail: [
          "Retrieval-backed tutoring and internal authoring systems extend the core platform.",
          "Tutor berbasis pencarian materi dan sistem penyusunan konten internal memperluas kemampuan platform.",
        ],
      },
      {
        label: ["Operations", "Operasional"],
        detail: [
          "Teaching, content decisions, and platform iteration continuously inform one another.",
          "Kegiatan mengajar, penyusunan materi, dan pembaruan platform saling memberi masukan secara berkelanjutan.",
        ],
      },
    ],
    decisions: [
      {
        title: [
          "Build around a real learning operation",
          "Dibangun dari operasional belajar yang nyata",
        ],
        detail: [
          "The platform is shaped by the needs of an operating tutoring initiative rather than a hypothetical product brief.",
          "Arah produk dibentuk langsung dari kebutuhan operasional bimbingan belajar yang berjalan, bukan dari skenario buatan.",
        ],
      },
      {
        title: [
          "Ground AI in structured knowledge",
          "Mengikat jawaban AI pada materi terstruktur",
        ],
        detail: [
          "Retrieval and authoring workflows are designed around maintained course material rather than an unbounded general-purpose chat.",
          "Alur pencarian materi dan penyusunan konten dirancang agar tutor menjawab berdasarkan bahan ajar yang dirawat, bukan percakapan umum tanpa batas.",
        ],
      },
    ],
    stack: [
      "Next.js",
      "TypeScript",
      "Drizzle",
      "PostgreSQL",
      "Cloudflare R2",
      "Gemini",
    ],
    image: "/current/zyx.webp",
    url: "https://www.zyxacademy.com",
    repo: "https://github.com/soezyxstt/zyx-academy-showcase",
  },
  {
    slug: "tampiloka",
    name: "Tampiloka",
    year: "2026",
    tier: "featured",
    category: ["Web Platform & Templates", "Platform Web & Template"],
    summary: [
      "Ready-to-use website templates for digital invitations, booking sites, cafes, and schools, managed through one portal.",
      "Template situs siap pakai untuk undangan digital, pemesanan, kafe, dan sekolah yang dikelola lewat satu portal.",
    ],
    role: [
      "Design and full-stack development",
      "Desain dan pengembangan full-stack",
    ],
    detail: [
      "I designed and built Tampiloka to turn recurring client requests into reusable website templates. Each template is quick to adapt to a business's layout, so visitors can browse and send inquiries without confusion. Behind the sites, a central app portal and shared login manage access and workspace operations from one place.",
      "Saya merancang dan membangun Tampiloka agar situs klien yang kebutuhannya berulang tidak perlu dibuat dari nol. Setiap template cepat disesuaikan dengan tata letak usaha, sehingga pengunjung bisa menelusuri halaman dan mengirim pertanyaan atau pemesanan dengan jelas. Di balik situs-situs itu, portal aplikasi terpusat dan sistem akun bersama mengatur akses serta operasional dari satu tempat.",
    ],
    challenge: [
      "Turn recurring website requests across different businesses into reusable templates without making sites hard to adapt or confusing for visitors.",
      "Mengubah kebutuhan situs yang berulang di berbagai usaha menjadi template siap pakai tanpa mengorbankan kemudahan penyesuaian maupun kejelasan alur bagi pengunjung.",
    ],
    response: [
      "Built adaptable website templates for digital invitations, booking sites, cafes, and schools, backed by a central app portal and shared login.",
      "Membangun template situs yang mudah disesuaikan untuk undangan digital, pemesanan, kafe, dan sekolah, didukung portal aplikasi terpusat dan sistem akun bersama.",
    ],
    outcome: [
      "A live platform where businesses can adopt ready-to-use layouts and manage access and workspace operations from one portal.",
      "Platform aktif yang memungkinkan pelaku usaha memakai tata letak siap pakai sekaligus mengatur akses dan operasional ruang kerja dari satu portal.",
    ],
    highlights: [
      ["Templates for four business categories", "Template untuk empat kategori usaha"],
      ["Central app portal", "Portal aplikasi terpusat"],
      ["Shared login and workspace access", "Akun bersama dan pengelolaan akses"],
    ],
    architecture: [
      {
        label: ["Templates", "Template"],
        detail: [
          "Ready-to-use layouts for digital invitations, booking sites, cafes, and schools that adapt quickly to each business.",
          "Tata letak siap pakai untuk undangan digital, pemesanan, kafe, dan sekolah yang cepat disesuaikan dengan kebutuhan tiap usaha.",
        ],
      },
      {
        label: ["Visitor flow", "Alur pengunjung"],
        detail: [
          "Clear browsing, inquiry, and booking paths so visitors know what to do next.",
          "Alur penelusuran, pertanyaan, dan pemesanan yang jelas agar pengunjung tidak bingung menentukan langkah berikutnya.",
        ],
      },
      {
        label: ["Portal", "Portal"],
        detail: [
          "A central app portal manages access and workspace operations from one place.",
          "Portal aplikasi terpusat mengatur akses serta operasional ruang kerja dari satu tempat.",
        ],
      },
      {
        label: ["Identity", "Akun"],
        detail: [
          "Shared login connects the central portal with client workspaces.",
          "Sistem akun bersama menghubungkan portal utama dengan ruang kerja tiap situs.",
        ],
      },
    ],
    decisions: [
      {
        title: [
          "Package recurring requests as templates",
          "Kemas kebutuhan berulang menjadi template",
        ],
        detail: [
          "Turning repeated client layouts into reusable templates avoids rebuilding the same structure from scratch for every new site.",
          "Mengemas pola situs klien yang sering berulang ke dalam template siap pakai menghindari pekerjaan berulang dari nol di setiap proyek.",
        ],
      },
      {
        title: [
          "Keep the next step clear",
          "Pastikan langkah berikutnya selalu jelas",
        ],
        detail: [
          "Each template keeps browsing, inquiries, and booking actions prominent so visitors can move from reading to contacting the business easily.",
          "Setiap template menempatkan informasi dan tombol pertanyaan atau pemesanan secara jelas agar pengunjung mudah menghubungi pemilik usaha.",
        ],
      },
    ],
    stack: ["Next.js", "TypeScript", "Tailwind CSS"],
    image: "/current/tampiloka.webp",
    url: "https://tampiloka.site",
  },
  {
    slug: "pamoka",
    name: "Pamoka Garut",
    year: "2026",
    tier: "featured",
    category: ["Event & Voting Platform", "Platform Acara & Voting"],
    summary: [
      "The official website for the 2026 Pasanggiri Mojang Jajaka Kabupaten Garut, covering participant registration, finalist profiles, and public voting.",
      "Situs resmi Pasanggiri Mojang Jajaka Kabupaten Garut 2026 untuk pendaftaran peserta, profil finalis, dan voting publik.",
    ],
    role: [
      "Product and full-stack development",
      "Produk dan pengembangan full-stack",
    ],
    detail: [
      "Visitors can browse finalists across four teen and adult categories, vote for their picks, and follow the competition through the agenda, photo gallery, and news pages. Participants also register directly on the site, keeping entries and public event updates in one place.",
      "Pengunjung bisa melihat finalis dari empat kategori remaja dan dewasa, memberi suara lewat halaman voting, serta mengikuti jalannya acara melalui agenda, galeri foto, dan berita. Peserta juga mendaftar langsung di situs yang sama sehingga pendaftaran dan kabar acara berada di satu tempat.",
    ],
    challenge: [
      "Bring participant registration, finalist profiles, public voting, and event coverage together in one responsive site for the 2026 competition.",
      "Menyatukan pendaftaran peserta, profil finalis, voting publik, dan informasi acara ke dalam satu situs responsif untuk Pasanggiri 2026.",
    ],
    response: [
      "Built a responsive Next.js platform with direct participant registration, finalist profiles across four teen and adult categories, public voting, agenda, photo gallery, and news pages.",
      "Membangun platform Next.js responsif dengan pendaftaran peserta langsung, profil finalis untuk empat kategori remaja dan dewasa, voting publik, agenda, galeri foto, dan halaman berita.",
    ],
    outcome: [
      "A live official competition website that keeps public voting, event updates, and participant entries in one maintainable home.",
      "Situs resmi acara yang aktif dan menyatukan voting publik, pembaruan acara, serta pendaftaran peserta di satu tempat yang mudah dikelola.",
    ],
    highlights: [
      ["Direct participant registration", "Pendaftaran peserta langsung"],
      ["Four teen and adult finalist categories", "Empat kategori finalis remaja dan dewasa"],
      ["Public voting flow", "Alur voting publik"],
      ["Agenda, photo gallery, and news", "Agenda, galeri foto, dan berita"],
    ],
    architecture: [
      {
        label: ["Public site", "Situs publik"],
        detail: [
          "Agenda, photo gallery, and news pages keep visitors updated throughout the competition.",
          "Halaman agenda, galeri foto, dan berita memudahkan pengunjung mengikuti perkembangan acara.",
        ],
      },
      {
        label: ["Finalists & voting", "Finalis & voting"],
        detail: [
          "Finalist profiles across four teen and adult categories paired with a public voting flow.",
          "Profil finalis untuk empat kategori remaja dan dewasa yang terhubung langsung dengan halaman voting publik.",
        ],
      },
      {
        label: ["Registration", "Pendaftaran"],
        detail: [
          "Participants register directly on the site rather than through disconnected external forms.",
          "Peserta mendaftar langsung di situs utama tanpa harus berpindah ke formulir terpisah.",
        ],
      },
    ],
    decisions: [
      {
        title: [
          "Keep entries and public updates in one place",
          "Satukan pendaftaran dan kabar acara",
        ],
        detail: [
          "Combining registration, finalist profiles, and voting in one application keeps participants and audiences on a single official site.",
          "Menggabungkan pendaftaran, profil finalis, dan voting di satu aplikasi menjaga peserta dan publik tetap merujuk ke satu situs resmi.",
        ],
      },
      {
        title: [
          "Structure content for ongoing updates",
          "Susun konten untuk pembaruan berkala",
        ],
        detail: [
          "Agenda, gallery, and news pages are organized as maintained sections rather than fixed campaign pages.",
          "Bagian agenda, galeri, dan berita disusun agar mudah diperbarui seiring berjalannya tahapan acara.",
        ],
      },
    ],
    stack: ["Next.js", "TypeScript", "Tailwind CSS"],
    image: "/current/pamoka.webp",
    url: "https://pamokagarut.com",
    repo: "https://github.com/soezyxstt/moka",
  },
  {
    slug: "scara",
    name: "SCARA",
    year: "2026",
    tier: "featured",
    category: ["Robotics & Control", "Robotika & Kendali"],
    summary: [
      "A two-DOF planar SCARA teaching robot built for my final-year project, pairing mechanical hardware and ESP32 firmware with a browser HMI.",
      "Robot pengajar SCARA planar 2-DOF untuk tugas akhir, menggabungkan perangkat mekanik, firmware ESP32, dan HMI di browser.",
    ],
    role: [
      "Mechanical, control, firmware, and HMI engineering",
      "Rekayasa mekanik, kendali, firmware, dan HMI",
    ],
    detail: [
      "I designed the mechanics, implemented the motion control, and connected the Next.js HMI to the robot over Web Serial. A shared telemetry format keeps live browser plots matched with the controller across five experiment groups and Python CSV analysis. In tests, a tracking differentiator cut mean absolute tracking error by 38.7%, and a trapezoidal trajectory lowered end-effector RMSE by 50.4%. Toggling inertia, Coriolis, and gravity compensation separately showed real model behavior: gravity compensation cut final uphill error from 97.77 mm to 8.45 mm, while inertia compensation raised contour error and exposed model mismatch.",
      "Saya merancang mekaniknya, menyusun kendali gerak, dan menghubungkan HMI Next.js ke robot lewat Web Serial. Format telemetri yang sama menjaga grafik di browser sesuai dengan data kendali untuk lima kelompok eksperimen dan analisis CSV di Python. Dalam pengujian, tracking differentiator menurunkan rata-rata galat pelacakan sebesar 38,7%, dan profil gerak trapesium menurunkan RMSE ujung lengan sebesar 50,4%. Karena kompensasi inersia, Coriolis, dan gravitasi bisa dinyalakan terpisah, perilaku model terlihat langsung: kompensasi gravitasi menurunkan galat akhir di tanjakan dari 97,77 mm menjadi 8,45 mm, sedangkan kompensasi inersia memperbesar galat kontur dan menunjukkan ketidaksesuaian model.",
    ],
    challenge: [
      "Make a two-joint physical system understandable and testable across mechanics, actuation, motion control, sensing, and experimental analysis.",
      "Membuat sistem fisik dua sendi mudah dipahami dan diuji secara menyeluruh, mulai dari mekanik, aktuasi, kendali gerak, pembacaan sensor, hingga analisis eksperimen.",
    ],
    response: [
      "Built a shared telemetry contract between ESP32 firmware and a Next.js HMI, then tested a tracking differentiator, a trapezoidal motion profile, and independently switchable inertia, Coriolis, and gravity compensation.",
      "Menyusun format telemetri bersama antara firmware ESP32 dan HMI Next.js, lalu menguji tracking differentiator, profil gerak trapesium, serta kompensasi inersia, Coriolis, dan gravitasi yang bisa dinyalakan secara terpisah.",
    ],
    outcome: [
      "The tracking differentiator reduced mean absolute tracking error by 38.7%, while the trapezoidal profile reduced end-effector RMSE by 50.4%. The same experiments also exposed model mismatch: inertia compensation increased contour error, while gravity compensation cut final uphill error from 97.77 mm to 8.45 mm.",
      "Tracking differentiator menurunkan rata-rata galat pelacakan sebesar 38,7%, dan profil trapesium menurunkan RMSE ujung lengan sebesar 50,4%. Pengujian yang sama juga memperlihatkan ketidaksesuaian model: kompensasi inersia memperbesar galat kontur, sementara kompensasi gravitasi menekan galat akhir di tanjakan dari 97,77 mm menjadi 8,45 mm.",
    ],
    highlights: [
      ["38.7% lower tracking error with TD", "Galat pelacakan turun 38,7% dengan TD"],
      ["50.4% lower RMSE with trapezoidal motion", "RMSE turun 50,4% dengan profil gerak trapesium"],
      ["Gravity compensation cut uphill error to 8.45 mm", "Kompensasi gravitasi menekan galat tanjakan ke 8,45 mm"],
      ["Five controlled experiment groups", "Lima kelompok eksperimen terkontrol"],
    ],
    architecture: [
      {
        label: ["Mechanism", "Mekanisme"],
        detail: [
          "Planar two-link SCARA hardware with DC and stepper actuation.",
          "Perangkat keras SCARA planar dua lengan dengan aktuasi motor DC dan stepper.",
        ],
      },
      {
        label: ["Firmware", "Firmware"],
        detail: [
          "PID, tracking differentiator, trapezoidal trajectory, and selectable feedforward terms.",
          "PID, tracking differentiator, lintasan trapesium, dan suku feedforward yang bisa dipilih terpisah.",
        ],
      },
      {
        label: ["Telemetry", "Telemetri"],
        detail: [
          "A shared packet schema keeps firmware and HMI interpretations aligned.",
          "Skema paket bersama menjaga pembacaan data di firmware dan HMI tetap sinkron.",
        ],
      },
      {
        label: ["HMI", "HMI"],
        detail: [
          "Browser-based operation, live visualization, data capture, and experiment review.",
          "Pengoperasian, visualisasi langsung, perekaman data, dan tinjauan eksperimen di browser.",
        ],
      },
      {
        label: ["Analysis", "Analisis"],
        detail: [
          "Python export tooling produces selected CSV datasets for comparison.",
          "Skrip ekspor Python menghasilkan dataset CSV terpilih untuk perbandingan antar eksperimen.",
        ],
      },
    ],
    decisions: [
      {
        title: [
          "Separate the compensation terms",
          "Pisahkan setiap suku kompensasi",
        ],
        detail: [
          "Inertia, Coriolis, and gravity compensation are independently switchable so experiments can make causal comparisons rather than treating feedforward as one opaque feature.",
          "Kompensasi inersia, Coriolis, dan gravitasi bisa dinyalakan secara terpisah agar eksperimen dapat melihat pengaruh masing-masing, bukan memperlakukan feedforward sebagai satu blok tertutup.",
        ],
      },
      {
        title: [
          "Share the telemetry definition",
          "Gunakan satu definisi telemetri bersama",
        ],
        detail: [
          "Firmware and web code follow one packet definition, reducing silent drift between embedded output and interface parsing.",
          "Kode firmware dan web memakai satu definisi paket yang sama, sehingga mengurangi selisih pembacaan antara keluaran mikrokontroler dan antarmuka.",
        ],
      },
      {
        title: [
          "Treat data capture as part of the product",
          "Jadikan perekaman data bagian dari sistem",
        ],
        detail: [
          "Experiment records and export scripts live beside the operating software, making validation a first-class system layer.",
          "Rekaman eksperimen dan skrip ekspor berada langsung di sisi perangkat operasi, sehingga validasi menjadi bagian utama sistem.",
        ],
      },
      {
        title: [
          "Report the result, not the expected story",
          "Laporkan hasil apa adanya",
        ],
        detail: [
          "Inertia compensation increased mean contour error by 95.7% under the tested model. Keeping that negative result visible made model mismatch an engineering finding instead of hiding it behind aggregate performance claims.",
          "Kompensasi inersia meningkatkan rata-rata galat kontur sebesar 95,7% pada model yang diuji. Menampilkan hasil negatif ini menjadikan ketidaksesuaian model sebagai temuan teknis yang nyata, bukan disembunyikan di balik angka rata-rata.",
        ],
      },
    ],
    stack: ["ESP32", "C++", "Next.js", "TypeScript", "Python", "Web Serial"],
    image: "/work/scara/hardware.jpg",
    url: "https://tugasakhir.adihnursyam.com",
    repo: "https://github.com/soezyxstt/scara-final-year-project",
  },
  {
    slug: "mebot",
    name: "MeBot",
    year: "2026",
    tier: "case",
    category: ["Local-First AI Assistant", "Asisten AI Local-First"],
    summary: [
      "A local-first personal assistant for capturing unstructured thoughts, turning them into actions, and managing the workspace through an agent interface.",
      "Asisten pribadi local-first untuk mencatat pikiran secara cepat, mengubahnya menjadi daftar tindakan, dan mengatur ruang kerja lewat antarmuka agen.",
    ],
    role: [
      "Product architecture and full-stack development",
      "Arsitektur produk dan pengembangan full-stack",
    ],
    challenge: [
      "Make fast, messy capture useful without forcing people to organize every thought up front or making private notes depend on a constant network connection.",
      "Membuat pencatatan cepat tetap berguna tanpa memaksa pengguna merapikan setiap catatan sejak awal atau bergantung pada koneksi internet yang selalu stabil.",
    ],
    response: [
      "Designed an IndexedDB-first experience with an offline write queue, structured AI triage, semantic memory, a client-side vault, and an agent mode for changing workspace behavior through natural language.",
      "Merancang pengalaman berbasis IndexedDB dengan antrean tulis offline, pemilahan AI terstruktur, memori semantik, brankas di sisi klien, dan mode agen untuk mengubah pengaturan ruang kerja lewat bahasa alami.",
    ],
    outcome: [
      "A deployed PWA with privacy-conscious product boundaries, resilient local interaction, compound-input handling, and integrations with Google Calendar and Tasks.",
      "PWA aktif dengan batasan privasi yang jelas, interaksi lokal yang tangguh saat offline, penanganan masukan majemuk, serta integrasi dengan Google Calendar dan Google Tasks.",
    ],
    highlights: [
      ["Local-first capture", "Pencatatan local-first"],
      ["Offline write queue", "Antrean tulis offline"],
      ["Semantic memory and agent mode", "Memori semantik dan mode agen"],
      ["Google Calendar and Tasks sync", "Integrasi Google Calendar dan Tasks"],
    ],
    architecture: [
      {
        label: ["Capture", "Pencatatan"],
        detail: [
          "A low-friction dump interface accepts unstructured and compound input.",
          "Antarmuka catat cepat menerima masukan acak maupun beberapa informasi sekaligus.",
        ],
      },
      {
        label: ["Local state", "Status lokal"],
        detail: [
          "IndexedDB and an offline queue keep the primary interaction resilient.",
          "IndexedDB dan antrean offline menjaga interaksi utama tetap berjalan saat jaringan terputus.",
        ],
      },
      {
        label: ["AI triage", "Pemilahan AI"],
        detail: [
          "Structured output turns raw input into notes, tasks, categories, and follow-up actions.",
          "Keluaran terstruktur mengubah catatan mentah menjadi catatan rapi, tugas, kategori, dan tindak lanjut.",
        ],
      },
      {
        label: ["Memory", "Memori"],
        detail: [
          "Vector search and controlled context retrieval support continuity across sessions.",
          "Pencarian vektor dan pengambilan konteks terkontrol menjaga kesinambungan lintas sesi.",
        ],
      },
      {
        label: ["Integrations", "Integrasi"],
        detail: [
          "Cloud services connect reminders with Google Calendar and Tasks.",
          "Layanan cloud menghubungkan pengingat langsung ke Google Calendar dan Google Tasks.",
        ],
      },
    ],
    decisions: [
      {
        title: [
          "Keep capture local-first",
          "Utamakan pencatatan di perangkat lokal",
        ],
        detail: [
          "The interface writes locally before synchronization, so the most frequent action remains fast and available when connectivity is unreliable.",
          "Aplikasi menyimpan catatan di lokal sebelum sinkronisasi, sehingga aktivitas yang paling sering dipakai tetap cepat dan tersedia saat sinyal tidak stabil.",
        ],
      },
      {
        title: [
          "Separate dumping from agent control",
          "Pisahkan mode catat cepat dari kendali agen",
        ],
        detail: [
          "Dump mode is optimized for capture; Agent mode is reserved for deliberate workspace changes such as categories, themes, reminders, and memory rules.",
          "Mode catat cepat difokuskan untuk menangkap ide, sedangkan mode agen dipakai khusus untuk perubahan ruang kerja seperti kategori, tema, pengingat, dan aturan memori.",
        ],
      },
      {
        title: [
          "Publish the system, not private data",
          "Publikasikan sistemnya, bukan data pribadi",
        ],
        detail: [
          "The public case study documents architecture and interaction patterns while excluding notes, database contents, credentials, vault data, and security-sensitive implementation detail.",
          "Studi kasus publik hanya mendokumentasikan arsitektur dan pola interaksi, tanpa menyertakan catatan pribadi, isi basis data, kredensial, data brankas, maupun detail keamanan internal.",
        ],
      },
    ],
    stack: [
      "Next.js 16",
      "React 19",
      "TypeScript",
      "IndexedDB",
      "Cloudflare Workers",
      "D1",
      "R2",
      "Vectorize",
      "Gemini",
    ],
    image: "/work/mebot-dump-brain.webp",
    gallery: [
      {
        src: "/work/mebot-agent-mode.webp",
        caption: [
          "Agent mode for changing workspace configuration through natural language.",
          "Mode agen untuk mengubah konfigurasi ruang kerja lewat perintah bahasa alami.",
        ],
      },
    ],
    url: "https://mebot.adihnursyam.com",
    repo: "https://github.com/soezyxstt/me-bot-showcase",
  },
  {
    slug: "hmm-itb-platform",
    name: "HMM ITB Platform",
    year: "2025–2026",
    tier: "case",
    category: ["Community Infrastructure", "Infrastruktur Komunitas"],
    summary: [
      "A learning and community platform that grew from course management into shared digital infrastructure for HMM ITB.",
      "Platform belajar dan komunitas yang berkembang dari manajemen materi kuliah menjadi infrastruktur digital bersama untuk HMM ITB.",
    ],
    role: [
      "Technical lead and full-stack development",
      "Pemimpin teknis dan pengembangan full-stack",
    ],
    challenge: [
      "Unify academic resources, community information, administrative workflows, and member-facing tools without turning the product into disconnected microsites.",
      "Menyatukan sumber belajar akademik, informasi komunitas, alur administrasi, dan alat bagi anggota tanpa memecahnya menjadi banyak situs kecil yang terpisah.",
    ],
    response: [
      "Developed a typed Next.js platform with authentication, Prisma-backed data, file storage, rich content tooling, notifications, and a worker layer.",
      "Mengembangkan platform Next.js bertipe kuat dengan autentikasi, basis data berbasis Prisma, penyimpanan berkas, editor konten, notifikasi, dan lapisan worker latar belakang.",
    ],
    outcome: [
      "A deployed platform with a broad application surface, documented setup, database migrations, tests, and ongoing organizational use.",
      "Platform aktif yang dipakai rutin oleh organisasi, lengkap dengan dokumentasi instalasi, migrasi basis data, dan pengujian otomatis.",
    ],
    highlights: [
      ["Shared community platform", "Platform komunitas terpadu"],
      ["PWA capability", "Dukungan PWA"],
      ["Database migrations and automated tests", "Migrasi basis data dan pengujian otomatis"],
    ],
    architecture: [
      {
        label: ["Experience", "Antarmuka"],
        detail: [
          "Member, learning, event, content, and administrative interfaces.",
          "Antarmuka untuk anggota, pembelajaran, acara, konten, dan administrasi.",
        ],
      },
      {
        label: ["Application", "Aplikasi"],
        detail: [
          "Typed server and client flows built with Next.js and tRPC.",
          "Alur server dan klien bertipe kuat yang dibangun dengan Next.js dan tRPC.",
        ],
      },
      {
        label: ["Identity", "Identitas"],
        detail: [
          "Authenticated access with an Auth.js and Prisma integration.",
          "Akses terautentikasi menggunakan integrasi Auth.js dan Prisma.",
        ],
      },
      {
        label: ["Data", "Data"],
        detail: [
          "Prisma migrations over a relational application model.",
          "Migrasi Prisma di atas model data relasional.",
        ],
      },
      {
        label: ["Services", "Layanan"],
        detail: [
          "Object storage, notifications, calendar data, and background worker concerns.",
          "Penyimpanan objek, notifikasi, data kalender, dan proses worker latar belakang.",
        ],
      },
    ],
    decisions: [
      {
        title: [
          "Let the platform evolve",
          "Biarkan platform tumbuh mengikuti kebutuhan",
        ],
        detail: [
          "The repository documents its transition from a learning-management tool into a broader community application instead of hiding that product history.",
          "Repositori mencatat secara terbuka pergeseran sistem ini dari aplikasi manajemen belajar menjadi platform komunitas yang lebih luas.",
        ],
      },
      {
        title: [
          "Keep operational tools in the same system",
          "Simpan alat operasional di sistem yang sama",
        ],
        detail: [
          "Member-facing experiences and administrative workflows share the same data and identity foundations.",
          "Halaman untuk anggota dan alur kerja pengurus berbagi fondasi data serta akun yang sama.",
        ],
      },
    ],
    stack: [
      "Next.js",
      "TypeScript",
      "Prisma",
      "PostgreSQL",
      "Auth.js",
      "tRPC",
      "R2",
    ],
    image: "/work/hmmitb.webp",
    gallery: [
      {
        src: "/work/lms-hmmitb.webp",
        caption: [
          "Member dashboard uniting organization workflows, learning data, content, and operational tools.",
          "Dashboard anggota yang menyatukan alur organisasi, data pembelajaran, konten, dan alat operasional.",
        ],
      },
    ],
    url: "https://hmmitb.com",
    repo: "https://github.com/soezyxstt/hmm-lms",
  },
  {
    slug: "iam-itb",
    name: "IAM ITB Digital Platform",
    year: "2026",
    tier: "case",
    category: ["Content Platform", "Platform Konten"],
    summary: [
      "A content-managed digital platform for the ITB mechanical engineering alumni organization, with editorial workflows and migration tooling.",
      "Platform digital berbasis CMS untuk Ikatan Alumni Mesin ITB, lengkap dengan alur kerja redaksi dan perangkat migrasi data.",
    ],
    role: ["Platform engineering", "Rekayasa platform"],
    challenge: [
      "Create a maintainable publishing system for organizational information rather than a static brochure site.",
      "Membangun sistem penerbitan yang mudah dirawat untuk informasi organisasi, bukan sekadar situs profil statis.",
    ],
    response: [
      "Built on Payload CMS with structured content, search and SEO capabilities, form workflows, storage integration, migrations, and automated tests.",
      "Dibangun di atas Payload CMS dengan konten terstruktur, fitur pencarian dan SEO, alur formulir, integrasi penyimpanan berkas, migrasi basis data, serta pengujian otomatis.",
    ],
    outcome: [
      "An actively developed public codebase with deployment, database migration, moderation, and content-authoring concerns represented explicitly.",
      "Basis kode publik yang aktif dikembangkan dengan cakupan deployment, migrasi basis data, moderasi, dan alur penyusunan konten yang terkelola jelas.",
    ],
    highlights: [
      ["Headless CMS (Payload)", "Headless CMS (Payload)"],
      ["Database migration tooling", "Perangkat migrasi basis data"],
      ["End-to-end Playwright tests", "Pengujian E2E dengan Playwright"],
    ],
    architecture: [
      {
        label: ["Publishing", "Penerbitan"],
        detail: [
          "Structured editorial content and authoring workflows.",
          "Konten redaksi terstruktur beserta alur penyuntingannya.",
        ],
      },
      {
        label: ["Application", "Aplikasi"],
        detail: [
          "Next.js presentation integrated with Payload CMS.",
          "Tampilan Next.js yang terintegrasi langsung dengan Payload CMS.",
        ],
      },
      {
        label: ["Data & media", "Data & media"],
        detail: [
          "Relational content, migration scripts, and object storage.",
          "Konten relasional, skrip migrasi, dan penyimpanan media berbasis objek.",
        ],
      },
    ],
    decisions: [
      {
        title: ["Design for editors", "Dirancang untuk pengelola konten"],
        detail: [
          "Development focuses on moderation, authoring guidance, and operational content quality, not only the public UI.",
          "Pengembangan difokuskan pada moderasi, panduan penulisan, dan kualitas pengelolaan konten sehari-hari, bukan hanya tampilan publik.",
        ],
      },
    ],
    stack: [
      "Next.js",
      "Payload CMS",
      "PostgreSQL",
      "Turso",
      "R2",
      "Playwright",
    ],
    image: "/work/iam-itb.webp",
    url: "https://iam-omega.vercel.app",
    repo: "https://github.com/soezyxstt/iam",
  },
  {
    slug: "pemira-platform",
    name: "PEMIRA KM ITB Platform",
    year: "2023–2024",
    tier: "case",
    category: ["Election Infrastructure", "Infrastruktur Pemilu"],
    summary: [
      "The official web platform for the 2023/2024 ITB student election, delivered as a team project with identity, data, statistics, and containerized deployment.",
      "Platform web resmi Pemilu Raya KM ITB 2023/2024 yang dibangun bersama tim, mencakup identitas pengguna, pengelolaan data, statistik, dan deployment berbasis container.",
    ],
    role: [
      "Head of Information Technology",
      "Kepala Divisi Teknologi Informasi",
    ],
    challenge: [
      "Support a visible campus election with clear candidate information and reliable application foundations.",
      "Mendukung pemilihan raya kampus yang diawasi banyak pihak dengan informasi kandidat yang jelas dan fondasi aplikasi yang andal.",
    ],
    response: [
      "Contributed technical leadership and implementation within a Next.js, tRPC, Prisma, NextAuth, and Docker stack.",
      "Memimpin arah teknis sekaligus ikut mengerjakan implementasi dengan tumpukan teknologi Next.js, tRPC, Prisma, NextAuth, dan Docker.",
    ],
    outcome: [
      "A deployed election website with a public team repository and documented production configuration.",
      "Situs pemilu aktif dengan repositori tim yang terbuka dan konfigurasi produksi terdokumentasi.",
    ],
    highlights: [
      ["Team-delivered university platform", "Platform kampus hasil kerja tim"],
      ["Containerized deployment", "Deployment berbasis container"],
      ["Official 2023/2024 election site", "Situs resmi pemilu 2023/2024"],
    ],
    architecture: [
      {
        label: ["Public experience", "Halaman publik"],
        detail: [
          "Election information, candidate profiles, and statistical presentation.",
          "Informasi pemilu, profil kandidat, dan penyajian statistik.",
        ],
      },
      {
        label: ["Application", "Aplikasi"],
        detail: [
          "Typed API flows, identity, and relational data.",
          "Alur API bertipe kuat, manajemen identitas, dan basis data relasional.",
        ],
      },
      {
        label: ["Delivery", "Deployment"],
        detail: [
          "Separate development and production container configuration.",
          "Konfigurasi container terpisah untuk lingkungan pengembangan dan produksi.",
        ],
      },
    ],
    decisions: [
      {
        title: ["Credit the team context", "Menjelaskan peran tim secara jelas"],
        detail: [
          "This was an organizational platform delivered with a team, so my involvement is documented as technical leadership rather than solo work.",
          "Platform organisasi ini dikerjakan bersama tim, sehingga peran saya dicatat sebagai pemimpin teknis, bukan pekerjaan perorangan.",
        ],
      },
    ],
    stack: ["Next.js", "tRPC", "Prisma", "NextAuth", "Docker", "Recharts"],
    image: "/work/pemirakmitb.webp",
    url: "https://pemirakmitb.vercel.app",
    repo: "https://github.com/soezyxstt/web-pemira",
  },
  {
    slug: "mechanical-festival",
    name: "Mechanical Festival 2025",
    year: "2025",
    tier: "case",
    category: ["Event & Competition Platform", "Platform Acara & Kompetisi"],
    summary: [
      "A full-stack event platform combining public program information with authentication, participant registration, team workflows, and administrative tooling.",
      "Platform acara full-stack yang menggabungkan informasi program publik dengan autentikasi, pendaftaran peserta, alur tim, dan alat bantu panitia.",
    ],
    role: ["Full-stack development", "Pengembangan full-stack"],
    challenge: [
      "Bring promotion, participant onboarding, competition registration, and organizer operations into one coherent experience for a public engineering event.",
      "Menyatukan promosi acara, pendaftaran peserta, alur kompetisi, dan operasional panitia ke dalam satu sistem untuk acara teknik terbuka.",
    ],
    response: [
      "Built a typed Next.js application with authenticated participant flows, relational data, managed media, and organizer tooling for the competition lifecycle.",
      "Membangun aplikasi Next.js bertipe kuat dengan alur peserta terautentikasi, basis data relasional, pengelolaan media, dan alat panitia untuk seluruh tahapan kompetisi.",
    ],
    outcome: [
      "A deployed platform serving both the public event presence and the operational workflows behind registration and team management.",
      "Platform aktif yang melayani halaman informasi publik sekaligus alur operasional pendaftaran dan manajemen tim.",
    ],
    highlights: [
      ["Authenticated participant workflows", "Alur peserta terautentikasi"],
      ["Team registration management", "Pengelolaan pendaftaran tim"],
      ["Organizer tooling", "Alat bantu panitia"],
    ],
    architecture: [
      {
        label: ["Public site", "Situs publik"],
        detail: [
          "Program, competition, and event information for prospective participants.",
          "Informasi program, cabang lomba, dan rangkaian acara bagi calon peserta.",
        ],
      },
      {
        label: ["Identity", "Identitas"],
        detail: [
          "Authenticated access connects participants to their registration state.",
          "Akses terautentikasi menghubungkan setiap peserta dengan status pendaftarannya.",
        ],
      },
      {
        label: ["Operations", "Operasional"],
        detail: [
          "Team data, registration records, and managed media support organizer workflows.",
          "Data tim, catatan pendaftaran, dan media terkelola mendukung kerja panitia.",
        ],
      },
    ],
    decisions: [
      {
        title: [
          "Join promotion with operations",
          "Satukan promosi dan operasional",
        ],
        detail: [
          "The public experience and participant workflows share one application rather than splitting the event across unrelated tools.",
          "Halaman promosi dan alur peserta berada di satu aplikasi yang sama, tidak dipecah ke berbagai layanan terpisah.",
        ],
      },
    ],
    stack: ["Next.js", "TypeScript", "Prisma", "Auth.js", "Cloudinary"],
    image: "/work/mfest.webp",
    url: "https://m-fest-theta.vercel.app/",
  },
  {
    slug: "iiot-conveyor",
    name: "IIoT Conveyor Interface",
    year: "2025–2026",
    tier: "case",
    category: ["Industrial Automation", "Otomasi Industri"],
    summary: [
      "A browser-based conveyor HMI connecting MQTT machine data, operator controls, diagnostics, and persisted application state.",
      "HMI konveyor berbasis browser yang menghubungkan data mesin lewat MQTT, kendali operator, diagnostik, dan penyimpanan status aplikasi.",
    ],
    role: ["Full-stack HMI engineering", "Rekayasa HMI full-stack"],
    challenge: [
      "Translate sensor and actuator state into an interface that supports both normal operation and troubleshooting.",
      "Menerjemahkan status sensor dan aktuator menjadi antarmuka yang mendukung pengoperasian harian sekaligus penelusuran gangguan.",
    ],
    response: [
      "Separated monitoring, control, and diagnostic concerns while using MQTT, React Query, Zustand, validation, and a Drizzle-backed data layer.",
      "Memisahkan fungsi pemantauan, kendali, dan diagnostik dengan MQTT, React Query, Zustand, validasi data, serta lapisan basis data berbasis Drizzle.",
    ],
    outcome: [
      "A public deployed interface and broker companion demonstrating hardware-to-web system integration.",
      "Antarmuka publik yang aktif bersama layanan broker pendamping untuk menunjukkan integrasi sistem dari perangkat keras ke web.",
    ],
    highlights: [
      ["Live operator controls", "Kendali operator langsung"],
      ["Dedicated diagnostics view", "Tampilan diagnostik terpisah"],
      ["MQTT broker companion", "Layanan broker MQTT pendamping"],
    ],
    architecture: [
      {
        label: ["Conveyor", "Konveyor"],
        detail: [
          "Sensors, relays, and actuators expose machine state.",
          "Sensor, relai, dan aktuator mengirimkan status kerja mesin.",
        ],
      },
      {
        label: ["Broker", "Broker"],
        detail: [
          "MQTT provides the real-time messaging boundary.",
          "MQTT menjadi penghubung pertukaran pesan secara waktu nyata.",
        ],
      },
      {
        label: ["HMI", "HMI"],
        detail: [
          "Monitoring, controls, and diagnostics are separated by operator intent.",
          "Pemantauan, kendali, dan diagnostik dipisahkan sesuai kebutuhan operator.",
        ],
      },
    ],
    decisions: [
      {
        title: ["Separate operational modes", "Pisahkan mode operasi"],
        detail: [
          "The interface distinguishes routine control from diagnostic actions to keep risky controls contextual.",
          "Antarmuka memisahkan kendali rutin dari tindakan diagnostik agar tombol yang berisiko hanya muncul pada konteks yang tepat.",
        ],
      },
    ],
    stack: ["Next.js", "MQTT", "Zustand", "React Query", "Drizzle", "Zod"],
    image: "/work/iot-convyor.webp",
    url: "https://iiot-conveyor-hmi.vercel.app",
    repo: "https://github.com/soezyxstt/iiot-conveyor-hmi",
  },
  {
    slug: "gumelar",
    name: "Gumelar Collaboration Hub",
    year: "2026",
    tier: "build",
    category: ["Community Platform", "Platform Komunitas"],
    summary: [
      "A public-facing collaboration and information hub for a Garut student organizations initiative, covering shared programs and event communication.",
      "Situs koordinasi dan informasi publik untuk kolaborasi organisasi mahasiswa daerah Garut, mencakup program bersama dan komunikasi acara.",
    ],
    role: ["Web development", "Pengembangan web"],
    stack: ["Next.js", "TypeScript", "Framer Motion"],
    image: "/work/gumelar.webp",
    url: "https://www.ormadagumelar.com/",
  },
  {
    slug: "sentuh-undang",
    name: "Sentuh Undang",
    year: "2026",
    tier: "build",
    category: ["Digital Invitation Product", "Produk Undangan Digital"],
    summary: [
      "A digital invitation product exploring culturally specific presentation, event details, guest RSVP workflows, and administrative access.",
      "Produk undangan digital dengan tampilan bernuansa lokal, informasi acara, alur konfirmasi kehadiran tamu (RSVP), dan akses pengelola.",
    ],
    role: ["Full-stack development", "Pengembangan full-stack"],
    stack: ["Next.js", "TypeScript", "Prisma", "PostgreSQL"],
    image: "/work/sentuhundang.webp",
    url: "https://sentuhundang.vercel.app/",
  },
  {
    slug: "hmm-election-platform",
    name: "HMM ITB Election Platform",
    year: "2024",
    tier: "build",
    category: ["Election Platform", "Platform Pemilu"],
    summary: [
      "An authenticated, database-backed voting workflow with typed APIs for an internal HMM ITB election.",
      "Alur pemungutan suara terautentikasi berbasis basis data dengan API bertipe kuat untuk pemilu internal HMM ITB.",
    ],
    role: ["Full-stack development", "Pengembangan full-stack"],
    stack: ["Next.js", "tRPC", "Prisma", "NextAuth"],
    repo: "https://github.com/soezyxstt/pemilu-hmm",
  },
  {
    slug: "engineering-tryout",
    name: "Engineering Tryout Platform",
    year: "2025",
    tier: "build",
    category: ["Assessment App", "Aplikasi Latihan Ujian"],
    summary: [
      "A subject-based practice-test application for engineering problem sets, backed by a relational application model.",
      "Aplikasi latihan ujian berbasis mata kuliah untuk soal-soal teknik dengan model data relasional.",
    ],
    role: ["Full-stack development", "Pengembangan full-stack"],
    stack: ["Next.js", "Prisma", "Zod", "Recharts"],
    repo: "https://github.com/soezyxstt/try-out",
  },
  {
    slug: "cakrai-attendance",
    name: "CAKRAI Internship Attendance",
    year: "2024",
    tier: "build",
    category: ["Attendance App", "Aplikasi Presensi"],
    summary: [
      "A responsive, authenticated attendance application with sign-in and participant workflows for an organizational internship program.",
      "Aplikasi presensi responsif terautentikasi dengan alur login dan pencatatan peserta untuk program magang organisasi.",
    ],
    role: ["Full-stack development", "Pengembangan full-stack"],
    stack: ["T3 Stack", "Auth", "Prisma", "React"],
    url: "https://presensi-magang-cakrai.vercel.app",
    repo: "https://github.com/soezyxstt/presensi-magang-cakrai",
  },
  {
    slug: "heat-transfer-portal",
    name: "Heat Transfer Summary Portal",
    year: "",
    tier: "build",
    category: ["Academic Reference", "Referensi Akademik"],
    summary: [
      "An academic reference interface for convection, phase change, and heat exchangers.",
      "Antarmuka referensi akademik untuk materi konveksi, perubahan fasa, dan penukar kalor.",
    ],
    role: ["Web development", "Pengembangan web"],
    stack: ["Next.js", "KaTeX", "TypeScript"],
    url: "https://perpan.vercel.app",
    repo: "https://github.com/soezyxstt/perpan",
  },
  {
    slug: "futuregen-prototype",
    name: "FutureGen for Change, v0",
    year: "",
    tier: "build",
    category: ["Web Prototype", "Prototipe Web"],
    summary: [
      "A motion-led early prototype for a sustainability and social-impact initiative.",
      "Prototipe awal berbasis animasi untuk inisiatif keberlanjutan dan dampak sosial.",
    ],
    role: ["Front-end development", "Pengembangan front-end"],
    stack: ["Next.js", "Motion", "Lenis"],
    url: "https://future-lestari-v-0.vercel.app",
    repo: "https://github.com/soezyxstt/future-lestari-v.0",
  },
];
