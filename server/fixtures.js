// DEMO DATA — fictional, on purpose, and labelled as such in the UI.
// No real channel, video, view count or comment is claimed here. This exists
// so a judge can run `npm start` with no keys and see the real screen, the
// real scoring code and the real OpenUI Lang stream. Live mode replaces
// `videos` and `questions` with Monid output; the angles stay as the
// creator's own playbook, which is the point: copy the angle, never the video.

export const NICHES = {
  "hewan-raksasa": {
    label: "Hewan raksasa",
    query: "hewan raksasa lucu shorts",
    videos: [
      { title: "[Contoh] Kucing sebesar rumah minta makan jam 3 pagi", channel: "Channel Contoh A", platform: "YouTube Shorts", views: 842000, audience: 9100, ageDays: 3, url: "" },
      { title: "[Contoh] Gajah raksasa jadi ojek antar kampung", channel: "Channel Contoh B", platform: "TikTok", views: 2100000, audience: 480000, ageDays: 6, url: "" },
      { title: "[Contoh] Ikan mas raksasa di selokan depan rumah", channel: "Channel Contoh C", platform: "YouTube Shorts", views: 391000, audience: 22000, ageDays: 2, url: "" },
      { title: "[Contoh] Ayam raksasa ngejar maling sandal", channel: "Channel Contoh D", platform: "TikTok", views: 5600000, audience: 3900000, ageDays: 21, url: "" },
      { title: "[Contoh] Kura-kura raksasa jadi bus sekolah", channel: "Channel Contoh E", platform: "YouTube Shorts", views: 128000, audience: 5400, ageDays: 5, url: "" },
    ],
    questions: [
      { text: "Makannya sehari berapa karung itu?", source: "komentar contoh" },
      { text: "Kalau dia bersin, rumahnya gimana?", source: "komentar contoh" },
      { text: "Part 2: diajak ke pasar dong", source: "komentar contoh" },
    ],
    angles: [
      {
        name: "Masalah sepele, hewan raksasa",
        hooks: [
          ["Kaget", "Jam 3 pagi. Yang bangunin aku bukan alarm.", "JAM 3 PAGI 😳"],
          ["Angka", "Kucing ini makan 40 karung sehari. Hari ini karungnya habis.", "40 KARUNG / HARI"],
          ["Tanya", "Kalau hewan peliharaanmu sebesar rumah, kamu kasih makan apa?", "KAMU KASIH APA?"],
        ],
        shots: [
          [3, "Close-up mata raksasa di jendela, kamera goyang dikit", "…itu bukan bulan."],
          [6, "Zoom out: hewan raksasa duduk sopan depan rumah, mangkuk kosong", "Dia lapar. Dan dia sopan banget."],
          [8, "Tokoh buka gudang — kosong. Hening 1 detik", "Masalahnya… makanannya habis."],
          [8, "Montase cepat: warung, pasar, tetangga ikut angkat karung", "Satu kampung turun tangan."],
          [5, "Hewan kenyang, tidur, rumah jadi bantal. Teks: besok lagi?", "Besok dia minta apa lagi?"],
        ],
      },
      {
        name: "Hewan raksasa jadi pahlawan kampung",
        hooks: [
          ["Kaget", "Banjir datang. Yang nolong kami bukan perahu.", "BUKAN PERAHU"],
          ["Angka", "30 orang di punggung satu kura-kura.", "30 ORANG. 1 KURA-KURA."],
          ["Tanya", "Berani naik ini ke sekolah?", "BERANI?"],
        ],
        shots: [
          [3, "Air naik sampai lutut, orang panik", "Jalanannya hilang."],
          [6, "Bayangan raksasa lewat di atas air", "Terus… dia datang."],
          [8, "Warga naik satu-satu, anak kecil melambai", "Pelan. Tapi semua sampai."],
          [8, "Sampai seberang, hewan menoleh minta upah", "Upahnya cuma satu."],
          [5, "Satu semangka. Habis sekali gigit", "Besok dia nolong siapa?"],
        ],
      },
      {
        name: "Sehari jadi pemilik hewan raksasa",
        hooks: [
          ["Kaget", "Ini biaya pelihara hewan sebesar rumah. Sehari.", "BIAYA SEHARI 💸"],
          ["Angka", "Mandi: 200 ember. Makan: 40 karung. Tidur: di mana?", "200 EMBER"],
          ["Tanya", "Sanggup seminggu?", "SANGGUP?"],
        ],
        shots: [
          [3, "Struk belanja panjang sampai lantai", "Baru hari pertama."],
          [7, "Mandi pakai selang pemadam, tokoh basah kuyup", "Mandinya aja dua jam."],
          [8, "Jalan pagi: motor-mobil minggir sendiri", "Macet? Nggak pernah."],
          [7, "Tetangga protes, lalu dikasih tumpangan", "Sekarang mereka yang antre."],
          [5, "Malam, tokoh tidur di kaki hewan", "Mahal. Tapi nggak dijual."],
        ],
      },
    ],
  },
  "nenek-kaya": {
    label: "Nenek kaya",
    query: "nenek kaya lucu tiktok",
    videos: [
      { title: "[Contoh] Nenek beli warung cuma karena kasirnya jutek", channel: "Akun Contoh A", platform: "TikTok", views: 615000, audience: 7400, ageDays: 2, url: "" },
      { title: "[Contoh] Nenek saingan pohon Natal sama tetangga", channel: "Akun Contoh B", platform: "TikTok", views: 980000, audience: 210000, ageDays: 8, url: "" },
      { title: "[Contoh] Nenek ngasih tip seharga motor", channel: "Akun Contoh C", platform: "YouTube Shorts", views: 240000, audience: 18000, ageDays: 4, url: "" },
      { title: "[Contoh] Nenek main golf di halaman sendiri", channel: "Akun Contoh D", platform: "TikTok", views: 3400000, audience: 2900000, ageDays: 30, url: "" },
    ],
    questions: [
      { text: "Nenek uangnya dari mana sih sebenernya?", source: "komentar contoh" },
      { text: "Tetangganya bales apa besok?", source: "komentar contoh" },
      { text: "Nenek adopsi aku dong", source: "komentar contoh" },
    ],
    angles: [
      {
        name: "Diremehkan, lalu dibeli",
        hooks: [
          ["Kaget", "Kasirnya jutek. Nenek cuma senyum. Terus telepon.", "DIA CUMA SENYUM"],
          ["Angka", "Ditolak beli roti 15 ribu. Pulangnya bawa warungnya.", "15 RIBU → 1 WARUNG"],
          ["Tanya", "Kamu bakal ngapain kalau diremehin gini?", "KALAU KAMU?"],
        ],
        shots: [
          [3, "Nenek ditolak di kasir, kamera dekat ke wajah kasir", "“Nek, ini mahal.”"],
          [6, "Nenek senyum, keluarkan HP jadul", "“Halo. Yang ini ya.”"],
          [8, "Pemilik warung datang lari-lari, salaman", "Lima menit kemudian…"],
          [8, "Nenek kasih roti gratis ke semua antrean", "“Yang jutek tetap dapat.”"],
          [5, "Papan warung ganti nama. Nenek kedip ke kamera", "Besok toko apa lagi?"],
        ],
      },
      {
        name: "Saingan tetangga",
        hooks: [
          ["Kaget", "Tetangga pasang lampu. Nenek pasang… ini.", "NENEK NGALAH? NGGAK."],
          ["Angka", "Pohon 2 meter vs pohon 9 meter.", "2 m vs 9 m"],
          ["Tanya", "Tim nenek atau tim tetangga?", "TIM MANA?"],
        ],
        shots: [
          [3, "Tetangga pamer dekorasi, musik bangga", "Dia mulai duluan."],
          [6, "Nenek ngintip dari jendela, angkat alis", "“Oh. Gitu.”"],
          [9, "Montase: truk, tangga, lampu satu kampung", "Nenek nggak pernah setengah-setengah."],
          [7, "Lampu nyala, tetangga melongo, lalu ketawa", "Kalah, tapi dikasih kue."],
          [5, "Dua rumah nyala bareng", "Besok saingan apa?"],
        ],
      },
      {
        name: "Nenek dan harga yang tidak masuk akal",
        hooks: [
          ["Kaget", "Nenek nawar. Ke atas.", "NAWAR KE ATAS?!"],
          ["Angka", "Harga 50 ribu. Nenek bayar 5 juta. Alasannya?", "50 RB → 5 JT"],
          ["Tanya", "Penjualnya harus terima nggak?", "TERIMA NGGAK?"],
        ],
        shots: [
          [3, "Pedagang sebut harga, nenek geleng", "“Kemurahan.”"],
          [7, "Nenek hitung uang pelan-pelan, pedagang bingung", "“Cucumu sekolah kan?”"],
          [8, "Flashback 3 detik: nenek muda jualan di tempat yang sama", "Dulu dia di sini juga."],
          [7, "Pedagang nangis, nenek pura-pura cuek", "“Udah, jangan drama.”"],
          [5, "Nenek jalan pulang, senyum kecil", "Kaya itu gini caranya."],
        ],
      },
    ],
  },
  kurir: {
    label: "Kurir",
    query: "kurir lucu paket shorts",
    videos: [
      { title: "[Contoh] Paket terakhir alamatnya cuma 'rumah yang ada kucingnya'", channel: "Channel Contoh F", platform: "YouTube Shorts", views: 470000, audience: 6200, ageDays: 3, url: "" },
      { title: "[Contoh] Kurir antar paket ke tengah sawah", channel: "Channel Contoh G", platform: "TikTok", views: 760000, audience: 150000, ageDays: 7, url: "" },
      { title: "[Contoh] Paket bunyi sendiri di dalam tas", channel: "Channel Contoh H", platform: "YouTube Shorts", views: 195000, audience: 11000, ageDays: 2, url: "" },
      { title: "[Contoh] Kurir vs anjing penjaga, hari ke-30", channel: "Channel Contoh I", platform: "TikTok", views: 2800000, audience: 2400000, ageDays: 18, url: "" },
    ],
    questions: [
      { text: "Isi paketnya apa?? Part 2 plis", source: "komentar contoh" },
      { text: "Kucingnya yang mana, semua rumah punya kucing", source: "komentar contoh" },
      { text: "Kurirnya dibayar berapa sih sampai segitunya", source: "komentar contoh" },
    ],
    angles: [
      {
        name: "Alamat mustahil",
        hooks: [
          ["Kaget", "Alamat paket terakhirku cuma lima kata.", "CUMA 5 KATA"],
          ["Angka", "40 rumah. 40 kucing. 1 paket.", "40 RUMAH. 1 PAKET."],
          ["Tanya", "Kamu mulai dari rumah yang mana?", "MULAI DARI MANA?"],
        ],
        shots: [
          [3, "Close-up label paket: 'rumah yang ada kucingnya'", "…serius?"],
          [7, "Montase pintu dibuka, semua ada kucing", "Semua. Rumah. Punya. Kucing."],
          [8, "Satu kucing mengikuti terus dari tadi", "Kecuali yang ini. Dia ngikut."],
          [7, "Kucing berhenti di rumah kosong, paket dibuka pemiliknya", "Ternyata buat dia."],
          [5, "Isi paket: kalung baru. Kucing bangga", "Paket besok alamatnya apa?"],
        ],
      },
      {
        name: "Paket yang bunyi",
        hooks: [
          ["Kaget", "Paket di tasku bunyi. Tiga kali.", "BUNYI 3× 😳"],
          ["Angka", "2 kilo. Hangat. Bergerak.", "2 KG. BERGERAK."],
          ["Tanya", "Kamu buka atau antar?", "BUKA / ANTAR?"],
        ],
        shots: [
          [3, "Tas bergetar, kurir berhenti", "Itu bukan HP-ku."],
          [7, "Perjalanan tegang, bunyi makin sering", "Makin dekat, makin bunyi."],
          [8, "Sampai tujuan, anak kecil lari keluar", "“Itu jam alarmku!”"],
          [7, "Alarm bentuk ayam, semua ketawa", "Aku takut sama ayam plastik."],
          [5, "Kurir pulang, tas bunyi lagi", "…yang ini apa lagi?"],
        ],
      },
      {
        name: "Musuh jadi teman",
        hooks: [
          ["Kaget", "Hari ke-30 aku vs anjing ini. Hari ini beda.", "HARI KE-30"],
          ["Angka", "29 kali dikejar. 1 kali dibawain sandal.", "29 : 1"],
          ["Tanya", "Kamu berani turun dari motor?", "BERANI TURUN?"],
        ],
        shots: [
          [3, "Anjing menatap dari gerbang, musik duel", "Kita lagi."],
          [7, "Flashback cepat 3 kejaran", "29 hari dia menang."],
          [8, "Hari ini anjing bawa sandal kurir yang hilang", "…itu sandalku."],
          [7, "Kurir kasih biskuit, jabat kaki", "Perang selesai."],
          [5, "Anjing naik motor ikut antar", "Sekarang dia partnerku."],
        ],
      },
    ],
  },
};

export const fixtureReceipt = (niche) => ({
  provider: "DEMO — data contoh fiktif",
  endpoint: `local fixture: ${niche}`,
  runId: "demo (belum ada panggilan Monid)",
  cost: "$0",
  fetchedAt: new Date().toISOString(),
  note: "Bukan data live. Pasang MONID_API_KEY + hasil inspect untuk data asli — lihat README.",
});
