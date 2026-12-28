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
      "Mechanical engineering graduate from Institut Teknologi Bandung who builds software for education, community organizations, and industrial systems. That includes founding Zyx Academy, delivering web applications for clients, and writing the motion control and browser interface for a laboratory robot.",
      "Lulusan Teknik Mesin Institut Teknologi Bandung yang membangun software untuk pendidikan, organisasi, komunitas, dan sistem industri. Mulai dari mendirikan Zyx Academy, mengerjakan aplikasi web untuk klien, hingga mengembangkan kendali gerak dan antarmuka browser untuk robot laboratorium.",
    ],
    [
      "Teaching shows where people get stuck. The next tools and study materials start from there.",
      "Dari mengajar, terlihat bagian mana yang sering membingungkan. Dari sana alat dan materi belajar berikutnya dibuat.",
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
      label: ["Software", "Software"],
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
        "Membangun platform dengan 100+ materi belajar untuk 30+ mahasiswa, dilengkapi kuis, flashcard berulang, tutor AI Zyra, serta deployment Cloud Run lewat GitHub Actions.",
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
        "Merancang dan membangun iamitb.org dengan direktori alumni yang bisa dicari, lowongan kerja, serta draf, pratinjau langsung, dan penerbitan terjadwal di Payload CMS agar editor bekerja mandiri.",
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
        "Memeriksa peralatan penanganan batu bara Suralaya Unit 8 dan menganalisis kerusakan idler BC-54 lewat ANSYS FEA (tegangan puncak 68,77 MPa, faktor keamanan 1,74), lalu menyarankan uji ketebalan ultrasonik.",
      ],
      kind: "engineering",
    },
    {
      period: "2022–2025",
      role: ["Mechanical Engineer", "Mechanical Engineer"],
      org: "Unit Robotika ITB",
      note: [
        "Designed robot parts and assemblies in SOLIDWORKS, coordinated mechanical, electrical, and software interfaces, and led internal technical training at Sekolah URO.",
        "Merancang komponen dan rakitan robot di SOLIDWORKS, menyelaraskan bagian mekanik, elektrikal, dan software, serta memimpin pelatihan teknis internal Sekolah URO.",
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
        "Dasar STEM dan mata kuliah jurusan teknik",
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
} as const;
