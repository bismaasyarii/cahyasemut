/* ============================================================
   PERJUANGAN SEMUT — DATA
   Semua angka, cerita, item, musuh, upgrade, dan bab permainan.
   ============================================================ */

const DATA = {
  config: {
    saveKey: 'perjuangan-semut-save-v1',
    worldW: 2200,
    worldH: 1600,
    nestX: 1100,
    nestY: 990,
    dayLength: 120,          // detik per hari penuh
    startTime: 0.26,         // pagi
    startFood: 10,
    startLeaves: 0,
    startWorkers: 2,
    startSoldiers: 1,
    startScouts: 0,
    playerSpeed: 172,
    playerHp: 100,
    playerDmg: 11,
    attackCd: 0.4,
    attackRange: 76,
    carryBase: 5,
    baseFoodCap: 80,
    foodCapPerGudang: 40,
    speedPerKaki: 0.08,
    dmgPerRahang: 0.35,
    carryPerKantong: 3,
    fungusEvery: 4,          // detik per 1 makanan per level kebun jamur
    nestHpBase: 100,
    nestHpPerJaga: 45,
    depositRadius: 78,
    maxWorldFood: 26,
    maxNearNestFood: 12,
    maxWild: 5,
    workerSeekRadius: 560,
    workerSpeed: 118,
    soldierSpeed: 132,
    soldierDmg: 6,
    soldierHp: 34
  },

  /* ---------- Item yang bisa diangkut ---------- */
  items: {
    remah:    { name: 'Remah Roti', emoji: '🍞', food: 1, weight: 1, size: 23, desc: 'Sisa roti di tanah.' },
    nasi:     { name: 'Butir Nasi', emoji: '🍚', food: 1, weight: 1, size: 23, desc: 'Butir nasi yang tercecer.' },
    permen:   { name: 'Permen', emoji: '🍬', food: 2, weight: 1, size: 24, desc: 'Manis dan lengket.' },
    buah:     { name: 'Buah Jatuh', emoji: '🍓', food: 3, weight: 2, size: 26, desc: 'Buah ranum dari pohon jambu.' },
    jamur:    { name: 'Jamur', emoji: '🍄', food: 3, weight: 2, size: 26, desc: 'Tumbuh di batang kayu busuk.' },
    biskuit:  { name: 'Biskuit', emoji: '🍪', food: 4, weight: 2, size: 27, desc: 'Biskuit renyah.' },
    madu:     { name: 'Tetes Madu', emoji: '🍯', food: 5, weight: 3, size: 27, rare: true, desc: 'Langka dan sangat bergizi!' },
    semangka: { name: 'Semangka', emoji: '🍉', food: 6, weight: 4, size: 31, desc: 'Berat, tapi menggiurkan.' },
    daun:     { name: 'Daun', emoji: '🍃', food: 0, leaf: 1, weight: 1, size: 25, desc: 'Bahan bangunan sarang.' },
    obat:     { name: 'Daun Obat', emoji: '🌿', food: 0, special: 'obat', weight: 1, size: 26, glow: '#7cff8a', desc: 'Obat untuk Ratu Sekar.' },
    embun:    { name: 'Tetes Embun', emoji: '💧', food: 0, special: 'embun', weight: 1, size: 25, glow: '#7fd8ff', desc: 'Segar, untuk ramuan ratu.' },
    keju:     { name: 'Keju', emoji: '🧀', food: 5, weight: 3, size: 28, desc: 'Dari tikar piknik.' },
    roti:     { name: 'Roti', emoji: '🥖', food: 6, weight: 4, size: 31, desc: 'Roti panjang dari piknik.' },
    kue:      { name: 'Kue Manis', emoji: '🧁', food: 5, weight: 3, size: 28, desc: 'Kue ulang tahun yang tercecer.' }
  },

  /* ---------- Musuh ---------- */
  enemies: {
    redAnt: {
      name: 'Semut Merah', hp: 16, dmg: 4, speed: 86, r: 16, aggro: 170,
      atkRange: 34, atkCd: 0.95, size: 0.95, boss: false,
      color: '#c9342b', dark: '#7d1f1a', body: '#e04a36'
    },
    beetle: {
      name: 'Kumbang', hp: 40, dmg: 8, speed: 50, r: 24, aggro: 150,
      atkRange: 46, atkCd: 1.25, size: 1.45, boss: false, kind: 'beetle'
    },
    spider: {
      name: 'Laba-laba', hp: 28, dmg: 9, speed: 108, r: 21, aggro: 190,
      atkRange: 40, atkCd: 1.0, size: 1.3, boss: false, kind: 'spider'
    },
    kingBeetle: {
      name: 'Kumbang Raja', hp: 300, dmg: 14, speed: 46, r: 44, aggro: 900,
      atkRange: 74, atkCd: 1.45, size: 2.35, boss: true, kind: 'beetle', bossKey: 'kingBeetle'
    },
    redGeneral: {
      name: 'Panglima Merah', hp: 360, dmg: 16, speed: 76, r: 28, aggro: 900,
      atkRange: 54, atkCd: 1.15, size: 1.95, boss: true, bossKey: 'redGeneral',
      color: '#b3202a', dark: '#5e1014', body: '#e0323a'
    }
  },

  /* ---------- Semut koloni ---------- */
  ants: {
    worker: {
      name: 'Pekerja', emoji: '🐜', desc: 'Mencari makanan di sekitar sarang dan membawanya pulang.',
      cost: { food: 8, leaves: 0 }, color: '#4a2f1f', dark: '#2b1a10'
    },
    soldier: {
      name: 'Tentara', emoji: '🛡️', desc: 'Berpatroli menjaga sarang dan menyerang musuh yang mendekat.',
      cost: { food: 16, leaves: 3 }, color: '#6b2c1c', dark: '#3b160d'
    },
    scout: {
      name: 'Pengintai', emoji: '🧭', desc: 'Melaporkan lokasi makanan langka (+1 makanan tiap 14 dtk & memperbesar peluang makanan langka).',
      cost: { food: 12, leaves: 2 }, color: '#5a4632', dark: '#33261a'
    }
  },

  /* ---------- Upgrade koloni ---------- */
  upgrades: [
    {
      id: 'gudang', name: 'Gudang Makanan', emoji: '🏚️', max: 3,
      costs: [{ food: 25, leaves: 0 }, { food: 45, leaves: 6 }, { food: 70, leaves: 12 }],
      desc: 'Kapasitas makanan sarang +40 per level.',
      effect: l => `Kapasitas +${l * 40}`
    },
    {
      id: 'kamarRatu', name: 'Kamar Ratu', emoji: '👑', max: 3,
      costs: [{ food: 20, leaves: 4 }, { food: 40, leaves: 10 }, { food: 65, leaves: 16 }],
      desc: 'Biaya menetaskan semut baru berkurang 10% per level.',
      effect: l => `Biaya tetas -${l * 10}%`
    },
    {
      id: 'posJaga', name: 'Pos Penjaga', emoji: '🏕️', max: 3,
      costs: [{ food: 20, leaves: 6 }, { food: 40, leaves: 12 }, { food: 65, leaves: 18 }],
      desc: 'Ketahanan sarang +45 dan serangan tentara +15% per level.',
      effect: l => `Sarang +${l * 45} • Tentara +${l * 15}%`
    },
    {
      id: 'kakiCepat', name: 'Kaki Cepat', emoji: '👟', max: 3,
      costs: [{ food: 18, leaves: 3 }, { food: 35, leaves: 8 }, { food: 55, leaves: 14 }],
      desc: 'Kecepatan lari Kecil +8% per level.',
      effect: l => `Kecepatan +${l * 8}%`
    },
    {
      id: 'rahang', name: 'Rahang Baja', emoji: '⚔️', max: 3,
      costs: [{ food: 18, leaves: 3 }, { food: 35, leaves: 8 }, { food: 55, leaves: 14 }],
      desc: 'Kekuatan gigitan Kecil +35% per level.',
      effect: l => `Serangan +${l * 35}%`
    },
    {
      id: 'kantong', name: 'Kantong Daun', emoji: '🎒', max: 3,
      costs: [{ food: 15, leaves: 4 }, { food: 32, leaves: 9 }, { food: 50, leaves: 15 }],
      desc: 'Kapasitas angkut Kecil +3 barang per level.',
      effect: l => `Angkut +${l * 3}`
    },
    {
      id: 'kebunJamur', name: 'Kebun Jamur', emoji: '🌱', max: 3,
      costs: [{ food: 28, leaves: 8 }, { food: 50, leaves: 15 }, { food: 80, leaves: 22 }],
      desc: 'Setiap 4 detik, 1 daun diubah menjadi 1 makanan per level.',
      effect: l => `+${l} makanan / 4 dtk`
    },
    {
      id: 'pintuDarurat', name: 'Pintu Darurat', emoji: '🚪', max: 3,
      costs: [{ food: 22, leaves: 5 }, { food: 42, leaves: 11 }, { food: 62, leaves: 17 }],
      desc: 'Sarang pulih +2/dtk dan Kecil bangun lebih cepat saat pingsan.',
      effect: l => `Pulih +${l * 2}/dtk`
    }
  ],

  /* ---------- Bab / Misi ---------- */
  chapters: [
    {
      id: 1, title: 'Semut Kecil Berangkat', icon: '🐜', weather: 'cerah',
      intro: [
        "Ratu Sekar menepuk punggung Kecil dengan lembut. \"Hari ini kamu bertugas mencari makanan, Kecil. Jangan jauh-jauh dari sarang dulu, ya.\"",
        "Di sekitar pohon jambu banyak remah roti, buah jatuh, dan daun berserakan. Dekatkan diri ke makanan untuk mengangkutnya, lalu bawa pulang ke sarang!"
      ],
      objectives: [{ type: 'food', target: 15, label: 'Kumpulkan makanan' }],
      outro: "Kecil berhasil membawa pulang 15 makanan! Ratu Sekar tersenyum bangga. \"Kerja bagus, Kecil. Mulai besok tugasmu makin berat.\"",
      reward: { leaves: 6 },
      tip: 'Jalan: WASD / panah (atau sentuh & geser di layar). Gigit: Spasi / tombol ⚔️. Masuk lingkaran sarang untuk menyimpan makanan.'
    },
    {
      id: 2, title: 'Bekal Musim Kering', icon: '☀️', weather: 'cerah',
      intro: [
        "Musim kemarau datang lebih cepat dari biasanya. Embun pagi menguap sebelum sempat diminum, dan perut seluruh koloni mulai keroncongan.",
        "\"Kita butuh cadangan makanan dan lebih banyak tenaga kerja,\" kata Ratu Sekar. \"Tetaskan pekerja baru di menu Koloni, lalu kumpulkan bekal.\""
      ],
      objectives: [
        { type: 'food', target: 35, label: 'Kumpulkan makanan' },
        { type: 'pop', target: 6, label: 'Jumlah semut koloni' }
      ],
      outro: "Gudang mulai terisi! Dengan 6 semut pekerja, sarang terasa lebih hidup dan ramai.",
      reward: { food: 15, leaves: 6 },
      tip: 'Buka menu 🏰 Koloni untuk menetaskan Pekerja. Pekerja otomatis mencari makanan di dekat sarang!'
    },
    {
      id: 3, title: 'Tetangga yang Iri', icon: '😠',
      intro: [
        "Dari balik batu di ujung halaman, sepasang mata merah mengintai. Suku Semut Merah mulai mencuri remah-remah di wilayah kita!",
        "\"Mereka belum menyerang sarang, tapi jangan biarkan mereka seenaknya,\" kata Bang Totok, prajurit senior. \"Gigit mereka, dan kumpulkan daun untuk memperkuat sarang.\""
      ],
      objectives: [
        { type: 'killsRed', target: 5, label: 'Kalahkan semut merah' },
        { type: 'leaves', target: 10, label: 'Kumpulkan daun' }
      ],
      outro: "Lima semut merah kocar-kacir! Kabar tentang keberanian Kecil mulai terdengar sampai ke sarang Suku Merah.",
      reward: { food: 20, leaves: 8 },
      tip: 'Semut merah menyerang dengan menggigit. Gigit balik berkali-kali, dan jangan biarkan nyawa Kecil habis!'
    },
    {
      id: 4, title: 'Pos Penjaga', icon: '🛡️', raidAfter: 22,
      intro: [
        "Panglima Merah tidak suka anak buahnya dikalahkan. Ia bersiap mengirim pasukan untuk menyerang sarang!",
        "\"Kita perlu penjaga!\" seru Ratu Sekar. \"Tetaskan tentara, beli satu peningkatan di menu Koloni, lalu bertahanlah saat mereka datang. Serangan tiba dalam hitungan detik!\""
      ],
      objectives: [
        { type: 'pop', target: 8, label: 'Jumlah semut koloni' },
        { type: 'upgrades', target: 1, label: 'Peningkatan dibeli' },
        { type: 'raids', target: 1, label: 'Serangan berhasil digagalkan' }
      ],
      outro: "Serangan pertama berhasil digagalkan! Sarang tetap utuh berkat kerja sama Kecil, para tentara, dan seluruh koloni.",
      reward: { food: 25, leaves: 10 },
      tip: 'Tentara otomatis menyerang musuh di dekat sarang. Saat raid, jangan biarkan semut merah menggerogoti sarang terlalu lama!'
    },
    {
      id: 5, title: 'Hujan Pertama', icon: '🌧️', weather: 'hujan',
      intro: [
        "Awan gelap menggantung di atas halaman. Tetes air pertama jatuh—dan makanan di tanah mulai hanyut terbawa air!",
        "\"Cepat selamatkan makanan sebelum hanyut!\" Terjang hujan, hindari genangan yang memperlambat langkah, dan jangan biarkan gudang kosong."
      ],
      objectives: [
        { type: 'food', target: 30, label: 'Kumpulkan makanan' },
        { type: 'upgrades', target: 1, label: 'Peningkatan dibeli' }
      ],
      outro: "Hujan reda. Meski basah kuyup, Kecil berhasil menyelamatkan banyak makanan. Di kejauhan, pelangi mulai muncul.",
      reward: { food: 25, leaves: 12 },
      tip: 'Saat hujan, makanan di tanah akan hanyut setelah beberapa saat (berkedip sebelum hilang). Genangan air memperlambat gerakan.'
    },
    {
      id: 6, title: 'Ratu Sakit', icon: '🌿', spawnSpecial: true,
      intro: [
        "Malam yang basah membuat Ratu Sekar demam. Ia menggigil di kamar ratu, dan seluruh koloni cemas.",
        "\"Ada dua obat yang bisa menyembuhkannya,\" bisik tabib sarang. \"Daun obat dari semak hijau di utara, dan tetes embun dari taman bunga. Cepat, Kecil!\""
      ],
      objectives: [
        { type: 'obat', target: 3, label: 'Daun obat (semak utara 🌿)' },
        { type: 'embun', target: 5, label: 'Tetes embun (taman bunga 💧)' }
      ],
      outro: "Ratu Sekar meneguk ramuan daun obat dan embun, lalu tersenyum. \"Terima kasih, Kecil. Kamu bukan lagi semut kecil yang dulu kucubit pipinya.\"",
      reward: { food: 30, leaves: 12 },
      tip: 'Daun obat berkilau hijau di semak utara, embun berkilau biru di taman bunga barat daya. Barang ini langsung tersimpan saat dibawa ke sarang.'
    },
    {
      id: 7, title: 'Pesta Piknik', icon: '🧺', picnic: true,
      intro: [
        "Hari Minggu! Keluarga pemilik rumah menggelar tikar piknik di bawah pohon. Roti, keju, semangka, dan kue berserakan di atas tikar!",
        "Tapi aroma makanan juga menarik Suku Semut Merah. Ambil sebanyak mungkin sebelum manusia beres-beres—dan usir para pencuri itu!"
      ],
      objectives: [
        { type: 'food', target: 60, label: 'Kumpulkan makanan' },
        { type: 'killsRed', target: 6, label: 'Kalahkan semut merah' }
      ],
      outro: "Tikar piknik hampir bersih! Kecil membawa pulang pesta kecil-kecilan untuk seluruh koloni. Malam itu semua semut tidur dengan perut kenyang.",
      reward: { food: 35, leaves: 15 },
      tip: 'Makanan besar seperti roti dan semangka membuat Kecil lambat. Kosongkan angkutan di sarang sesering mungkin!'
    },
    {
      id: 8, title: 'Kumbang Raja', icon: '🐞', boss: 'kingBeetle',
      intro: [
        "Dari balik batang kayu busuk keluarlah Kumbang Raja—raksasa berbaju perisai cokelat dengan cula sebesar ranting. Ia marah karena wilayahnya terusik.",
        "\"Kumbang itu akan menghancurkan sarang kita!\" seru Bang Totok. \"Kecil, kita harus mengalahkannya bersama-sama!\""
      ],
      objectives: [{ type: 'boss', target: 1, label: 'Kalahkan Kumbang Raja' }],
      outro: "Dengan satu gigitan terakhir, Kumbang Raja terguling dan lari tunggang-langgang. Halaman kembali aman... untuk sementara.",
      reward: { food: 40, leaves: 18 },
      tip: 'Kumbang Raja bergerak lambat tetapi pukulannya berat. Gigit lalu menghindar, dan biarkan tentara membantu memancing perhatiannya.'
    },
    {
      id: 9, title: 'Banjir Besar', icon: '🌊', weather: 'badai',
      intro: [
        "Hujan turun tanpa henti. Air merembes dari mana-mana, dan genangan mulai meluas ke arah sarang.",
        "\"Bertahanlah!\" seru Ratu Sekar. \"Kumpulkan makanan di tempat tinggi dan tunggu sampai badai reda. Kita harus melewati ini bersama!\""
      ],
      objectives: [
        { type: 'time', target: 45, label: 'Bertahan dari badai (detik)' },
        { type: 'food', target: 30, label: 'Kumpulkan makanan' }
      ],
      outro: "Badai akhirnya berlalu. Air surut, dan sarang masih berdiri kokoh. Namun di ujung halaman, ribuan kaki merah mulai berbaris...",
      reward: { food: 40, leaves: 20 },
      tip: 'Genangan air akan meluas saat badai. Hindari genangan agar tidak lambat, dan jangan berhenti mengumpulkan makanan.'
    },
    {
      id: 10, title: 'Perang Besar Halaman', icon: '⚔️', boss: 'redGeneral',
      intro: [
        "Fajar menyingsing. Di ujung halaman, ribuan kaki merah berbaris rapi. Panglima Merah berdiri di depan, matanya menyala penuh dendam.",
        "\"Hari ini kita rebut sarang itu!\" gertaknya. Pasukannya mulai menyerbu!",
        "Kecil menarik napas panjang, lalu melangkah maju di samping para tentara sarang. Ini dia perjuangan terbesar seekor semut kecil."
      ],
      objectives: [{ type: 'boss', target: 1, label: 'Kalahkan Panglima Merah' }],
      outro: "Panglima Merah mundur terhuyung, dan pasukannya tercerai-berai. Seluruh halaman bersorak! Ratu Sekar mengangkat Kecil tinggi-tinggi. \"Mulai hari ini, kamulah Pahlawan Halaman!\"",
      reward: { food: 50, leaves: 25 },
      tip: 'Panglima Merah memanggil bala bantuan saat nyawanya tinggal separuh. Tetap bergerak, gigit, lalu mundur sebentar untuk memulihkan tenaga!'
    }
  ],

  story: {
    intro: [
      { emoji: '🐜', bg: 'siang', text: 'Di bawah pohon jambu yang rimbun, hiduplah koloni semut hitam yang damai. Mereka dipimpin Ratu Sekar yang bijaksana, dan bekerja sama setiap hari.' },
      { emoji: '🌿', bg: 'siang', text: 'Di antara mereka ada seekor semut kecil pemberani bernama Kecil. Hari ini, untuk pertama kalinya, Kecil dipercaya mencari makanan sendirian di halaman.' },
      { emoji: '😠', bg: 'sore', text: 'Namun musim mulai berubah. Makanan makin sulit dicari, dan di seberang pagar, Suku Semut Merah yang dipimpin Panglima Merah mulai melirik sarang mereka.' },
      { emoji: '⚔️', bg: 'malam', text: 'Mau tidak mau, Kecil harus tumbuh dewasa. Kumpulkan makanan, besarkan koloni, lindungi sarang, dan buktikan bahwa semut kecil pun bisa menjadi pahlawan halaman! 🌿' }
    ],
    ending: [
      { emoji: '🏆', bg: 'pagi', text: 'Perjuangan Kecil berbuah manis. Sarang di bawah pohon jambu kini menjadi koloni terbesar dan paling disegani di seluruh halaman.' },
      { emoji: '🌻', bg: 'siang', text: 'Namun kisah ini tidak berhenti di sini. Mode Bebas terbuka: terus kumpulkan makanan, besarkan koloni, dan hadapi serangan yang datang. Halaman masih butuh pahlawannya!' }
    ]
  },

  help: [
    { icon: '🕹️', title: 'Bergerak', text: 'Desktop: tombol W A S D atau panah. HP: sentuh & geser di area permainan (joystick muncul otomatis).' },
    { icon: '⚔️', title: 'Menggigit', text: 'Tekan Spasi (atau tombol ⚔️ di kanan bawah) untuk menggigit musuh terdekat. Ada waktu jeda singkat antar gigitan.' },
    { icon: '🍞', title: 'Mengangkut', text: 'Dekati makanan untuk mengangkatnya otomatis. Bawa ke lingkaran sarang untuk menyimpannya. Semakin berat bawaan, semakin lambat Kecil.' },
    { icon: '🍃', title: 'Daun', text: 'Daun adalah bahan bangunan untuk upgrade, menetaskan tentara & pengintai, dan diubah menjadi makanan oleh Kebun Jamur.' },
    { icon: '🏰', title: 'Koloni', text: 'Tetaskan Pekerja (mencari makan otomatis), Tentara (menjaga sarang), dan Pengintai (makanan langka). Beli upgrade untuk memperkuat semuanya.' },
    { icon: '🛡️', title: 'Sarang', text: 'Semut merah menyerang secara bergelombang. Jika ketahanan sarang habis, sebagian makanan hilang. Sarang pulih sendiri saat aman.' },
    { icon: '🌧️', title: 'Cuaca & Waktu', text: 'Malam lebih berbahaya (laba-laba muncul). Saat hujan makanan bisa hanyut dan genangan memperlambat gerakan.' },
    { icon: '💾', title: 'Simpan', text: 'Progres tersimpan otomatis di browser (localStorage). Jangan hapus data situs jika ingin melanjutkan permainan.' }
  ],

  tips: [
    'Pekerja di koloni otomatis mengambil makanan di sekitar sarang—tetap bantu mereka di area yang lebih jauh.',
    'Simpan makanan sebelum pergi jauh: bawaan yang berat membuat Kecil mudah dikejar musuh.',
    'Semut merah yang menyerang sarang bisa dipancing dengan menggigit mereka dari samping.',
    'Saat malam tiba, laba-laba muncul. Tetap dekat sarang atau lari cepat!',
    'Di musim hujan, makanan yang berkedip sebentar lagi hanyut. Dahulukan yang berkilau!',
    'Tentara yang tumbang akan bangun kembali beberapa detik kemudian di sarang.',
    'Kebun Jamur sangat berguna saat daun menumpuk dan makanan sedang habis.',
    'Musuh yang dikalahkan kadang menjatuhkan makanan—jangan lupa pungut!'
  ],

  weatherNames: { cerah: 'Cerah', mendung: 'Mendung', hujan: 'Hujan', badai: 'Badai' },
  weatherIcons: { cerah: '☀️', mendung: '⛅', hujan: '🌧️', badai: '⛈️' }
};
