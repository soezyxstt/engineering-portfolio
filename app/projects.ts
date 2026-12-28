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
      "A learning app for web, Android, and desktop with offline lessons, math practice, and an AI tutor.",
      "Aplikasi belajar untuk web, Android, dan desktop dengan modul offline, latihan matematika, dan tutor AI.",
    ],
    role: [
      "Founder & CEO · Product and engineering lead",
      "Pendiri & CEO · Pemimpin produk dan teknis",
    ],
    detail: [
      "Students can work through lessons, interactive math exercises, and quizzes even without steady internet, while the Zyra AI tutor answers questions from structured course material.",
      "Siswa tetap bisa mempelajari modul serta mengerjakan latihan matematika interaktif dan kuis meski koneksi internet tidak stabil, sementara tutor AI Zyra menjawab pertanyaan dari materi pelajaran yang terstruktur.",
    ],
    challenge: [
      "Turn fragmented learning content, practice, progress, and tutoring into one coherent product that supports students between live sessions.",
      "Menyatukan materi belajar, latihan, pelacakan progres, dan bimbingan tutor yang sebelumnya terpisah ke dalam satu produk utuh yang tetap bisa dipakai siswa di luar sesi tatap muka.",
    ],
    response: [
      "Product architecture and full-stack development across learner apps, relational and vector data, cloud infrastructure, AI workflows, and internal authoring systems.",
      "Arsitektur produk dan pengembangan full-stack untuk aplikasi belajar siswa, data relasional dan vektor, infrastruktur cloud, alur kerja AI, serta sistem penyusunan materi internal.",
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
    slug: "stemblocks",
    name: "StemBlocks",
    year: "2026–now",
    tier: "featured",
    category: ["Open Source Physics Simulations", "Simulasi Fisika Open Source"],
    summary: [
      "Interactive physics models that teachers and students can build by hand or with their own AI assistant, then change and discuss in class.",
      "Model fisika interaktif yang bisa dibuat pengajar maupun pelajar, sendiri atau dengan asisten AI, lalu diubah dan dibahas di kelas.",
    ],
    role: ["Creator and lead developer", "Penggagas dan pengembang utama"],
    detail: [
      "A gyroscope or a heat exchanger is hard to show on a whiteboard. StemBlocks turns it into a 3D model that runs from its own equations in the browser. Making one takes no CAD or programming skills: describe it to an AI assistant, or start from one of 111 finished models and change it in the Studio.",
      "Giroskop atau penukar panas sulit digambarkan di papan tulis. StemBlocks mengubahnya menjadi model 3D di browser yang digerakkan langsung oleh persamaannya. Membuatnya tidak perlu keahlian CAD atau pemrograman: jelaskan ke asisten AI, atau pilih dari 111 model siap pakai lalu ubah di Studio.",
    ],
    challenge: [
      "A good simulation usually needs someone who knows the physics, 3D modeling, and programming. Most teachers do not have that person, or the time.",
      "Simulasi yang baik biasanya butuh orang yang paham fisika, pemodelan 3D, dan pemrograman sekaligus. Kebanyakan pengajar tidak punya tenaga seperti itu, apalagi waktunya.",
    ],
    response: [
      "Every model is one JSON document with its equations, parts, and explanation. People edit it in the Studio, AI assistants edit it through tools, and a checker tests its units and the laws it names before it reaches a class.",
      "Setiap model berupa satu dokumen JSON berisi persamaan, komponen, dan penjelasannya. Pengajar menyuntingnya di Studio, asisten AI lewat tool, lalu pemeriksa otomatis menguji satuan dan hukum yang tertulis di dalamnya sebelum dipakai di kelas.",
    ],
    outcome: [
      "Version 0.1 is public under the MIT license, with 111 models from mechanics to medicine, a Studio in the browser, and a desktop app in beta for Windows, macOS, and Linux.",
      "Versi 0.1 sudah dirilis terbuka dengan lisensi MIT, berisi 111 model dari mekanika sampai kedokteran, Studio di browser, dan aplikasi desktop versi beta untuk Windows, macOS, dan Linux.",
    ],
    highlights: [
      ["111 models that can be changed", "111 model yang bisa diubah"],
      ["First AI draft in about a minute, the full model in one to five", "Draf awal dari AI muncul sekitar semenit, model utuhnya 1–5 menit"],
      ["Desktop app uses an AI subscription people already have", "Aplikasi desktop memakai langganan AI yang sudah ada"],
      ["Teaching mode with questions, pen, and pointer", "Mode mengajar dengan pertanyaan, pena, dan penunjuk"],
    ],
    architecture: [
      {
        label: ["Document", "Dokumen"],
        detail: [
          "One JSON file holds the equations, the parts, the steps of the explanation, and the laws that must stay true.",
          "Satu berkas JSON menyimpan persamaan, bagian model, langkah penjelasan, dan hukum yang harus selalu berlaku.",
        ],
      },
      {
        label: ["AI assistant", "Asisten AI"],
        detail: [
          "Claude Code, Codex, Antigravity, or OpenCode writes and edits models with the user's own account. No API key is needed in the desktop app.",
          "Claude Code, Codex, Antigravity, atau OpenCode membuat dan mengubah model dengan akun pengguna sendiri. Di aplikasi desktop, API key tidak diperlukan.",
        ],
      },
      {
        label: ["Studio", "Studio"],
        detail: [
          "Teachers edit values, names, colors, and steps without code, and choose what students may adjust.",
          "Pengajar mengubah nilai, nama, warna, dan langkah tanpa menyentuh kode, serta memilih apa yang boleh diatur pelajar.",
        ],
      },
      {
        label: ["Checker", "Pemeriksa otomatis"],
        detail: [
          "Catches unknown names, mismatched units, and overlapping labels, then tests the laws in the document across many settings.",
          "Menemukan nama yang tidak dikenal, satuan yang tidak cocok, dan label bertumpuk, lalu menguji hukum di dalam dokumen pada berbagai nilai.",
        ],
      },
      {
        label: ["Engine", "Mesin simulasi"],
        detail: [
          "Solves the equations in the browser and draws the result with WebGL2, or as an SVG when WebGL2 is missing.",
          "Menyelesaikan persamaan di browser dan menggambar hasilnya dengan WebGL2, atau SVG jika WebGL2 tidak tersedia.",
        ],
      },
      {
        label: ["Classroom", "Kelas"],
        detail: [
          "Fills the screen with the model and large text. The class predicts first, and the answer stays hidden until the teacher shows it.",
          "Menampilkan model layar penuh dengan teks besar. Peserta memprediksi dulu, dan jawabannya baru muncul saat pengajar membukanya.",
        ],
      },
    ],
    decisions: [
      {
        title: ["Make a model data, not code", "Jadikan model sebagai data, bukan kode"],
        detail: [
          "A document cannot run scripts, so it can be shared, checked, and edited by people and AI in the same way.",
          "Dokumen tidak bisa menjalankan skrip, sehingga bisa dibagikan, diperiksa, dan diubah dengan cara yang sama oleh pengguna maupun AI.",
        ],
      },
      {
        title: ["Let people bring their own AI", "Pakai AI milik pengguna"],
        detail: [
          "The desktop app starts the assistant that the user has already signed in to. It never reads the password or token.",
          "Aplikasi desktop menjalankan asisten yang sudah terhubung ke akun pengguna, tanpa membaca kata sandi atau tokennya.",
        ],
      },
      {
        title: ["Send only what changes", "Kirim yang berubah saja"],
        detail: [
          "An agent reads parts of a document and sends an edit of a few lines. All errors come back at once, so it needs fewer steps and tokens.",
          "Agen AI membaca bagian yang diperlukan lalu mengirim perubahan beberapa baris. Semua kesalahan dilaporkan sekaligus, sehingga langkah dan token lebih hemat.",
        ],
      },
      {
        title: ["Draw only when needed", "Render hanya saat perlu"],
        detail: [
          "An off-screen model pauses, and a still one is not redrawn. A slower device lowers the resolution before losing smooth motion.",
          "Model di luar layar dijeda, dan yang diam tidak dirender ulang. Di perangkat yang lebih lambat, ketajaman diturunkan lebih dulu agar gerakannya tetap mulus.",
        ],
      },
    ],
    stack: ["React 19", "TypeScript", "UI SDK", "WebGL2", "MCP", "Tauri"],
    image: "/work/stemblocks/home.webp",
    gallery: [
      {
        src: "/work/stemblocks/studio.webp",
        caption: [
          "The Studio with a gyroscope: what students can change, the steps of the explanation, and a live chart.",
          "Studio dengan model giroskop: nilai yang bisa diatur pelajar, langkah penjelasan, dan grafik yang ikut bergerak.",
        ],
      },
      {
        src: "/work/stemblocks/teach.webp",
        caption: [
          "Teaching mode asks the class to predict before the wheel moves.",
          "Mode mengajar meminta peserta memprediksi gerakannya sebelum roda bergerak.",
        ],
      },
    ],
    url: "https://stemblocks.org",
    repo: "https://github.com/STEM-Blocks/stemblocks",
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
      "Tampiloka turns recurring client requests into reusable website templates. Each template is quick to adapt to a business's layout, so visitors can browse and send inquiries without confusion. Behind the sites, a central app portal and shared login manage access and workspace operations from one place.",
      "Tampiloka mengubah kebutuhan situs klien yang berulang menjadi template yang bisa dipakai ulang. Setiap template cepat disesuaikan dengan tata letak usaha, sehingga pengunjung bisa menelusuri halaman dan mengirim pertanyaan atau pemesanan dengan jelas. Di balik situs-situs itu, portal aplikasi terpusat dan sistem akun bersama mengatur akses serta operasional dari satu tempat.",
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
      "New motion control and a browser HMI for a two-DOF planar SCARA teaching robot, a final-year project on ESP32.",
      "Kendali gerak baru dan HMI di browser untuk robot peraga SCARA planar 2-DOF, tugas akhir berbasis ESP32.",
    ],
    role: [
      "Control, firmware, and HMI engineering",
      "Rekayasa kendali, firmware, dan HMI",
    ],
    detail: [
      "The robot hardware came from earlier ITB final-year projects. This project rewrote the motion control, connected a Next.js HMI over Web Serial, and added the tilt wedges, electronics box, and cable guard used in testing. A shared telemetry format keeps live browser plots matched with the controller across five experiment groups and Python CSV analysis. In tests, a tracking differentiator cut mean absolute tracking error by 38.7%, and a trapezoidal trajectory lowered end-effector RMSE by 50.4%. Toggling inertia, Coriolis, and gravity compensation separately showed real model behavior: gravity compensation cut final uphill error from 97.77 mm to 8.45 mm, while inertia compensation raised contour error and exposed model mismatch.",
      "Perangkat keras robot ini berasal dari tugas akhir mahasiswa ITB sebelumnya. Proyek ini menulis ulang kendali geraknya, menghubungkan HMI Next.js lewat Web Serial, serta menambahkan ganjal kemiringan, kotak elektronik, dan pelindung kabel untuk pengujian. Format telemetri yang sama menjaga grafik di browser sesuai dengan data kendali untuk lima kelompok eksperimen dan analisis CSV di Python. Dalam pengujian, tracking differentiator menurunkan rata-rata galat pelacakan sebesar 38,7%, dan profil gerak trapesium menurunkan RMSE ujung lengan sebesar 50,4%. Karena kompensasi inersia, Coriolis, dan gravitasi bisa dinyalakan terpisah, perilaku model terlihat langsung: kompensasi gravitasi menurunkan galat akhir di tanjakan dari 97,77 mm menjadi 8,45 mm, sedangkan kompensasi inersia memperbesar galat kontur dan menunjukkan ketidaksesuaian model.",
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
    image: "/work/scara/monitor.webp",
    gallery: [
      {
        src: "/work/scara/analysis.webp",
        caption: [
          "Experiment analysis view comparing phase portrait, end-effector tracking error, and actual vs. ideal trapezoidal velocity.",
          "Tampilan analisis eksperimen yang membandingkan diagram fasa, galat posisi ujung lengan, serta kecepatan aktual terhadap profil trapesium ideal.",
        ],
      },
      {
        src: "/work/scara/hardware.webp",
        caption: [
          "Physical 2-DOF planar SCARA test rig (L1 = 100 mm, L2 = 70 mm) with CNC-lightened aluminum forearm, belt-driven base joint, and ESP32 controller enclosure.",
          "Perangkat fisik SCARA planar 2-DOF (L1 = 100 mm, L2 = 70 mm) dengan lengan aluminium CNC, penggerak sabuk pada sendi pangkal, dan kotak kendali ESP32.",
        ],
      },
    ],
    url: "https://tugasakhir.adihnursyam.com",
    repo: "https://github.com/soezyxstt/scara-final-year-project",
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
          "A team built this platform. The contribution here was technical leadership, not solo work.",
          "Platform ini hasil kerja tim. Kontribusinya di sini memimpin sisi teknis, bukan kerja sendiri.",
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
    slug: "tutor",
    name: "Tutor Platform",
    year: "2026",
    tier: "build",
    category: ["Interactive Course Monorepo", "Monorepo Materi Kuliah"],
    summary: [
      "A monorepo of seven bilingual ITB engineering course sites with step-by-step exam walkthroughs, interactive simulations, and an AI tutor on Cloudflare Workers.",
      "Monorepo berisi tujuh situs mata kuliah teknik ITB dalam dua bahasa dengan pembahasan ujian bertahap, simulasi interaktif, dan tutor AI di Cloudflare Workers.",
    ],
    role: [
      "Architecture and full-stack development",
      "Arsitektur dan pengembangan full-stack",
    ],
    stack: [
      "TypeScript",
      "React 19",
      "Vite",
      "Hono",
      "KaTeX",
      "Cloudflare Workers",
    ],
    url: "https://tutor.adihnursyam.com",
    repo: "https://github.com/soezyxstt/tutor",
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
