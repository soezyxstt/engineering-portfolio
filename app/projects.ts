export const projects = [
  {
    slug: "zyx",
    name: "Zyx Academy",
    url: "https://www.zyxacademy.com",
    image: "/current/zyx.webp",
    category: ["AI Learning Platform", "Platform Belajar AI"],
    summary: [
      "A web, Android, and desktop learning app I founded and lead as CEO, with offline lessons, math practice, and an AI tutor.",
      "Aplikasi belajar untuk web, Android, dan desktop yang saya dirikan dan pimpin sebagai CEO, dilengkapi modul offline, latihan matematika, dan tutor AI.",
    ],
    detail: [
      "I lead product and engineering for Zyx Academy. Students can study offline modules, work through interactive math exercises, and take quizzes without needing a steady internet connection. They can also ask the Zyra AI tutor, which explains answers using the structured course material.",
      "Saya menangani produk dan pengembangan teknis Zyx Academy. Siswa bisa mempelajari modul secara offline, mengerjakan latihan matematika interaktif, dan mengisi kuis meski koneksi internet tidak stabil. Mereka juga bisa bertanya ke tutor AI Zyra yang menjawab berdasarkan materi pelajaran terstruktur.",
    ],
    stack: [
      "Next.js",
      "TypeScript",
      "Drizzle",
      "PostgreSQL",
      "Cloudflare R2",
      "Gemini",
    ],
  },
  {
    slug: "tampiloka",
    name: "Tampiloka",
    url: "https://tampiloka.site",
    image: "/current/tampiloka.webp",
    category: ["Web Platform & Templates", "Platform Web & Template"],
    summary: [
      "Ready-to-use website templates for digital invitations, booking sites, cafes, and schools, managed through one portal.",
      "Template situs siap pakai untuk undangan digital, pemesanan, kafe, dan sekolah yang dikelola lewat satu portal.",
    ],
    detail: [
      "I designed and built Tampiloka to turn recurring client requests into reusable website templates. Each template is quick to adapt to a business's layout, so visitors can browse and send inquiries without confusion. Behind the sites, a central app portal and shared login manage access and workspace operations from one place.",
      "Saya merancang dan membangun Tampiloka agar situs klien yang kebutuhannya berulang tidak perlu dibuat dari nol. Setiap template cepat disesuaikan dengan tata letak usaha, sehingga pengunjung bisa menelusuri halaman dan mengirim pertanyaan atau pemesanan dengan jelas. Di balik situs-situs itu, portal aplikasi terpusat dan sistem akun bersama mengatur akses serta operasional dari satu tempat.",
    ],
    stack: ["Next.js", "TypeScript", "Tailwind CSS"],
  },
  {
    slug: "pamoka",
    name: "Pamoka Garut",
    url: "https://pamokagarut.com",
    image: "/current/pamoka.webp",
    category: ["Event & Voting Platform", "Platform Acara & Voting"],
    summary: [
      "The official website for the 2026 Pasanggiri Mojang Jajaka Kabupaten Garut, covering participant registration, finalist profiles, and public voting.",
      "Situs resmi Pasanggiri Mojang Jajaka Kabupaten Garut 2026 untuk pendaftaran peserta, profil finalis, dan voting publik.",
    ],
    detail: [
      "Visitors can browse finalists across four teen and adult categories, vote for their picks, and follow the competition through the agenda, photo gallery, and news pages. Participants also register directly on the site, keeping entries and public event updates in one place.",
      "Pengunjung bisa melihat finalis dari empat kategori remaja dan dewasa, memberi suara lewat halaman voting, serta mengikuti jalannya acara melalui agenda, galeri foto, dan berita. Peserta juga mendaftar langsung di situs yang sama sehingga pendaftaran dan kabar acara berada di satu tempat.",
    ],
    stack: ["Next.js", "TypeScript", "Tailwind CSS"],
  },
  {
    slug: "scara",
    name: "SCARA",
    url: "https://github.com/soezyxstt/scara-final-year-project",
    image: "/work/scara/hardware.jpg",
    category: ["Robotics & Control", "Robotika & Kendali"],
    summary: [
      "A two-DOF planar SCARA teaching robot built for my final-year project, pairing mechanical hardware and ESP32 firmware with a browser HMI.",
      "Robot pengajar SCARA planar 2-DOF untuk tugas akhir, menggabungkan perangkat mekanik, firmware ESP32, dan HMI di browser.",
    ],
    detail: [
      "I designed the mechanics, implemented the motion control, and connected the Next.js HMI to the robot over Web Serial. A shared telemetry format keeps live browser plots matched with the controller across five experiment groups and Python CSV analysis. In tests, a tracking differentiator cut mean absolute tracking error by 38.7%, and a trapezoidal trajectory lowered end-effector RMSE by 50.4%. Toggling inertia, Coriolis, and gravity compensation separately showed real model behavior: gravity compensation cut final uphill error from 97.77 mm to 8.45 mm, while inertia compensation raised contour error and exposed model mismatch.",
      "Saya merancang mekaniknya, menyusun kendali gerak, dan menghubungkan HMI Next.js ke robot lewat Web Serial. Format telemetri yang sama menjaga grafik di browser sesuai dengan data kendali untuk lima kelompok eksperimen dan analisis CSV di Python. Dalam pengujian, tracking differentiator menurunkan rata-rata galat pelacakan sebesar 38,7%, dan profil gerak trapesium menurunkan RMSE ujung lengan sebesar 50,4%. Karena kompensasi inersia, Coriolis, dan gravitasi bisa dinyalakan terpisah, perilaku model terlihat langsung: kompensasi gravitasi menurunkan galat akhir di tanjakan dari 97,77 mm menjadi 8,45 mm, sedangkan kompensasi inersia memperbesar galat kontur dan menunjukkan ketidaksesuaian model.",
    ],
    stack: ["ESP32", "C++", "Next.js", "TypeScript", "Python", "Web Serial"],
  },
];
