import type { L } from "./projects";

export const ui = {
  about: ["About", "Tentang"],
  experience: ["Experience", "Pengalaman"],
  skills: ["Skills", "Keahlian"],
  education: ["Education", "Pendidikan"],
  based: ["Based in", "Domisili"],
  now: ["Currently", "Saat ini"],
} as const satisfies Record<string, L>;

type About = {
  readonly bio: readonly L[];
  readonly facts: readonly { readonly label: L; readonly value: L }[];
  readonly skills: readonly {
    readonly label: L;
    readonly items: readonly string[];
  }[];
  readonly experience: readonly {
    readonly period: string;
    readonly role: L;
    readonly org: string;
    readonly note: L;
    readonly kind: "software" | "engineering" | "teaching" | "leadership";
  }[];
};

export const about = {
  bio: [
    [
      "I'm a mechanical engineering graduate from Institut Teknologi Bandung who builds software for education, community organizations, and industrial systems. I founded Zyx Academy, delivered web applications for clients, and built a laboratory robot students can control from a browser.",
      "Saya lulusan Teknik Mesin Institut Teknologi Bandung yang membangun software untuk pendidikan, organisasi komunitas, dan sistem industri. Saya mendirikan Zyx Academy, mengerjakan aplikasi web untuk klien, dan membangun robot laboratorium yang bisa dikendalikan mahasiswa lewat browser.",
    ],
    [
      "Alongside engineering, I've taught STEM and major-specific university courses to 100+ students. Teaching shows me where learners get stuck, which directly shapes the tools, platforms, and study materials I build.",
      "Di luar itu, saya mengajar mata kuliah STEM dan mata kuliah jurusan kepada lebih dari 100 mahasiswa. Dari kelas-kelas itu saya melihat langsung bagian mana yang sering membingungkan, lalu menjadikannya acuan saat merancang alat dan materi belajar.",
    ],
  ],
  facts: [
    {
      label: ["Education", "Pendidikan"],
      value: [
        "B.Eng. Mechanical Engineering, ITB (2022–2026)",
        "S.T. Teknik Mesin, ITB (2022–2026)",
      ],
    },
    {
      label: ["GPA & honors", "IPK & prestasi"],
      value: [
        "GPA 3.91/4.00 · Mechanical Engineering Outstanding Student (1 of 3)",
        "IPK 3,91/4,00 · Mahasiswa Berprestasi Teknik Mesin (1 dari 3)",
      ],
    },
    {
      label: ["Currently", "Saat ini"],
      value: [
        "Building Zyx Academy & tutoring university students",
        "Membangun Zyx Academy & mengajar mahasiswa",
      ],
    },
    {
      label: ["Based in", "Domisili"],
      value: ["Bandung, Indonesia", "Bandung, Indonesia"],
    },
  ],
  skills: [
    {
      label: ["Software", "Perangkat Lunak"],
      items: [
        "TypeScript",
        "JavaScript",
        "React",
        "Next.js",
        "Node.js",
        "PHP",
        "Laravel",
        "REST APIs",
        "automated testing",
      ],
    },
    {
      label: ["Data, Cloud & AI", "Data, Cloud & AI"],
      items: [
        "PostgreSQL",
        "SQLite",
        "Google Cloud Run",
        "Cloudflare Workers",
        "GitHub Actions",
        "Docker",
        "Gemini",
        "RAG",
      ],
    },
    {
      label: ["Automation & Robotics", "Otomasi & Robotika"],
      items: [
        "ESP32",
        "C/C++",
        "PID",
        "telemetry",
        "Web Serial",
        "MQTT",
        "industrial IoT",
        "Python",
        "MATLAB",
      ],
    },
    {
      label: ["Mechanical", "Mekanik"],
      items: [
        "SOLIDWORKS",
        "ANSYS Workbench",
        "finite element analysis",
        "prototyping",
        "failure analysis",
      ],
    },
  ],
  experience: [
    {
      period: "2024–now",
      role: [
        "Founder & Lead Full-Stack Engineer",
        "Pendiri & Lead Full-Stack Engineer",
      ],
      org: "Zyx Academy",
      note: [
        "Built a platform with 100+ study materials for 30+ learners, featuring assessments, spaced flashcards, the Zyra AI tutor, and Cloud Run deploys via GitHub Actions.",
        "Membangun platform dengan 100+ materi belajar untuk 30+ siswa, dilengkapi kuis, flashcard berulang, tutor AI Zyra, serta deployment Cloud Run lewat GitHub Actions.",
      ],
      kind: "software",
    },
    {
      period: "2025–2026",
      role: [
        "Software Engineer (project contract)",
        "Software Engineer (kontrak proyek)",
      ],
      org: "Pamoka Garut",
      note: [
        "Built organizer tools for participant selection, content publishing, and voting campaigns with Google sign-in, admin access controls, and two-step media uploads.",
        "Membangun alat panitia untuk seleksi peserta, publikasi konten, dan kampanye voting dengan login Google, kontrol akses admin, dan unggah media dua tahap.",
      ],
      kind: "software",
    },
    {
      period: "2026",
      role: [
        "Full-Stack Engineer & UI/UX Designer",
        "Full-Stack Engineer & Desainer UI/UX",
      ],
      org: "IAM ITB",
      note: [
        "Designed and built iamitb.org with a searchable alumni directory, job listings, and Payload CMS drafts, live previews, and scheduled publishing for independent editors.",
        "Merancang dan membangun iamitb.org dengan direktori alumni, lowongan kerja, serta draf, pratinjau langsung, dan penerbitan terjadwal di Payload CMS agar editor bekerja mandiri.",
      ],
      kind: "software",
    },
    {
      period: "2024–2026",
      role: ["Head of IT Development", "Kepala Pengembangan TI"],
      org: "HMM ITB",
      note: [
        "Built and maintained a platform for courses, assessments, discussions, and events with role-based access, notifications, and database migrations using Next.js, tRPC, and PostgreSQL.",
        "Membangun dan merawat platform materi kuliah, penilaian, diskusi, dan acara dengan akses berbasis peran, notifikasi, dan migrasi basis data menggunakan Next.js, tRPC, dan PostgreSQL.",
      ],
      kind: "software",
    },
    {
      period: "2025",
      role: ["Mechanical Maintenance Intern", "Magang Pemeliharaan Mekanik"],
      org: "PLN Indonesia Power (Cilegon)",
      note: [
        "Inspected coal-handling equipment at Suralaya Unit 8 and analyzed recurring BC-54 idler failures with ANSYS FEA (68.77 MPa peak stress, 1.74 safety factor), recommending ultrasonic thickness checks.",
        "Memeriksa peralatan batu bara Suralaya Unit 8 dan menganalisis kerusakan idler BC-54 lewat ANSYS FEA (tegangan puncak 68,77 MPa, faktor keamanan 1,74), lalu menyarankan uji ketebalan ultrasonik.",
      ],
      kind: "engineering",
    },
    {
      period: "2022–2025",
      role: ["Mechanical Engineer", "Mechanical Engineer"],
      org: "Unit Robotika ITB",
      note: [
        "Designed robot parts and assemblies in SOLIDWORKS, coordinated mechanical, electrical, and software interfaces, and led internal technical training at Sekolah URO.",
        "Merancang komponen dan rakitan robot di SOLIDWORKS, menyelaraskan antarmuka mekanik, elektrikal, dan software, serta memimpin pelatihan teknis internal Sekolah URO.",
      ],
      kind: "engineering",
    },
    {
      period: "2024–2025",
      role: ["Academic Tutor", "Tutor Akademik"],
      org: "Excelsis Learning Center",
      note: [
        "Taught mathematics and physics through guided practice.",
        "Mengajar matematika dan fisika melalui latihan soal terarah.",
      ],
      kind: "teaching",
    },
    {
      period: "2025",
      role: ["President", "Ketua"],
      org: "Forum Mahasiswa Garut ITB",
      note: [
        "Relaunched the organization after five years of inactivity, re-established its governance, and restarted member programs.",
        "Mengaktifkan kembali organisasi setelah lima tahun vakum, menata ulang tata kelola, dan menjalankan lagi program anggota.",
      ],
      kind: "leadership",
    },
    {
      period: "2026",
      role: ["Chairperson", "Ketua"],
      org: "Gumelar",
      note: [
        "Directed collaboration across 10+ universities for programs involving 30 children, 14 student volunteers, and a 94-participant gathering.",
        "Memimpin kolaborasi lintas 10+ universitas untuk program yang melibatkan 30 anak, 14 relawan mahasiswa, dan pertemuan 94 peserta.",
      ],
      kind: "leadership",
    },
  ],
} as const satisfies About;

export const teaching = {
  facts: [
    {
      label: ["Students", "Mahasiswa"],
      value: ["100+ university students", "100+ mahasiswa"],
    },
    {
      label: ["Universities", "Kampus"],
      value: [
        "ITB (across majors), University of Malaya, and other campuses",
        "ITB (berbagai jurusan), University of Malaya, dan kampus lain",
      ],
    },
    {
      label: ["Subjects", "Mata kuliah"],
      value: [
        "STEM fundamentals and major-specific engineering courses",
        "Mata kuliah dasar STEM dan mata kuliah khusus jurusan",
      ],
    },
    {
      label: ["Format", "Format"],
      value: [
        "Private & group · Online & in-person (Bandung)",
        "Privat & kelompok · Daring & tatap muka (Bandung)",
      ],
    },
  ],
  courses: [
    {
      code: "MS3103",
      name: ["Heat & Mass Transfer", "Perpindahan Panas dan Massa"],
      detail: [
        "16 chapters, 136 exam walkthroughs, 43 reference tables, and 3D thermal labs.",
        "16 bab, 136 pembahasan ujian, 43 tabel acuan, dan lab termal 3D.",
      ],
      url: "https://perpan.tutor.adihnursyam.com",
    },
    {
      code: "MS2103",
      name: ["Engineering Thermodynamics", "Termodinamika Teknik"],
      detail: [
        "12 chapters, 41 essay exam problems, 25 property tables, and a 3D piston lab.",
        "12 bab, 41 soal esai ujian, 25 tabel sifat zat, dan lab piston 3D.",
      ],
      url: "https://termo.tutor.adihnursyam.com",
    },
    {
      code: "MS3104",
      name: ["Mechanical Vibrations", "Getaran Mekanik Dasar"],
      detail: [
        "10 chapters, 38 concept units, 25 exam walkthroughs with 127 steps and 36 visuals.",
        "10 bab, 38 unit konsep, 25 pembahasan ujian berisi 127 langkah dan 36 visual.",
      ],
      url: "https://gmd.tutor.adihnursyam.com",
    },
    {
      code: "MS3105",
      name: [
        "Instrumentation, Measurement & Experiments",
        "Instrumentasi, Pengukuran & Eksperimen",
      ],
      detail: [
        "8 modules, 47 exam problems with 419 step-by-step solutions and 90 visuals.",
        "8 modul, 47 soal ujian dengan 419 langkah pembahasan dan 90 visual.",
      ],
      url: "https://ipe.tutor.adihnursyam.com",
    },
    {
      code: "MS2105",
      name: ["Kinematics & Dynamics", "Kinematika dan Dinamika"],
      detail: [
        "8 chapters, 28 exam problems, free-body diagrams, and slider-crank simulations.",
        "8 bab, 28 soal ujian, diagram benda bebas, serta simulasi engkol-peluncur.",
      ],
      url: "https://kindin.tutor.adihnursyam.com",
    },
    {
      code: "WF2101",
      name: ["Mechanics of Materials", "Mekanika Material"],
      detail: [
        "10 chapters, exam walkthroughs, and interactive beam, shaft, and Mohr's circle labs.",
        "10 bab, pembahasan UTS/UAS, serta lab interaktif balok, poros, dan lingkaran Mohr.",
      ],
      url: "https://mekmat.tutor.adihnursyam.com",
    },
    {
      code: "WF2102",
      name: [
        "Linear Algebra & Differential Equations",
        "Aljabar Linear dan Persamaan Diferensial",
      ],
      detail: [
        "8 chapters, 14 concept units, 15 exam walkthroughs, and 3 interactive labs.",
        "8 bab, 14 unit konsep, 15 pembahasan ujian, dan 3 lab interaktif.",
      ],
      url: "https://alpd.tutor.adihnursyam.com",
    },
  ],
} as const;
