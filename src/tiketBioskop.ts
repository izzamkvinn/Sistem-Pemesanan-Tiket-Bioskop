
// ========================================================================== 
// SISTEM PEMESANAN TIKET BIOSKOP
//  UAS Pemrograman Dasar - Aplikasi Console TypeScript (CRUD + Search)
// ==========================================================================

export {};

declare const process: {
    stdin: any;
    stdout: any;
};

declare function require(moduleName: string): any;

const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const tanya = (pertanyaan: string): Promise<string> => {
    return new Promise((resolve) => rl.question(pertanyaan, resolve));
};


// ==========================================================================
//  BAGIAN 1 : TIPE DATA DAN KONSTANTA
// ==========================================================================

type TipeHari = 'Weekday' | 'Weekend';

interface Film {
    judul: string;
    batasUmur: number;
}

// Entitas utama: satu data pemesanan tiket beserta propertinya
interface Pemesanan {
    id: number;             // id unik pemesanan (number)
    namaPemesan: string;    // nama pemesan (string)
    umur: number;           // umur pemesan (number)
    judulFilm: string;      // judul film yang dipilih
    jumlahTiket: number;    // jumlah tiket yang dibeli (number)
    tipeHari: TipeHari;     // menonton saat weekday atau weekend
    hargaPerTiket: number;  // harga satu tiket (sudah termasuk biaya weekend)
    diskon: number;         // potongan harga dalam rupiah
    totalBayar: number;     // total yang harus dibayar setelah diskon
    sudahBayar: boolean;    // status pembayaran: true = lunas (boolean)
}

interface RincianHarga {
    hargaPerTiket: number;
    diskon: number;
    totalBayar: number;
}

const HARGA_FILM: Record<string, number> = {
    'Avengers: Doomsday': 35000,
    'Laut Bercerita': 35000,
    'The Hunger Games: Sunrise On The Reaping': 35000,
    "3726 MDPL": 35000,
    'Hexed': 35000
};
const BIAYA_WEEKEND = 15000;        // biaya tambahan per tiket saat weekend
const BATAS_DISKON = 150000;        // total minimal untuk mendapat diskon
const PERSEN_DISKON = 10;           // besar diskon dalam persen
const DAFTAR_FILM: Film[] = [       // 5 pilihan film beserta batas umurnya
    { judul: 'Avengers: Doomsday', batasUmur: 15 },
    { judul: 'Laut Bercerita', batasUmur: 17 },
    { judul: 'The Hunger Games: Sunrise On The Reaping', batasUmur: 13 },
    { judul: '3726 MDPL', batasUmur: 13 },
    { judul: 'Hexed', batasUmur: 0 }
];
const UMUR_MINIMAL = 0;            // umur minimal untuk memesan tiket
const UMUR_MAKSIMAL = 80;          // batas atas umur yang masuk akal
const MAKS_TIKET = 10;              // maksimal tiket per satu pemesanan
const ID_MAKSIMAL = 999999;         // batas atas input ID
const HARGA_MAKSIMAL = 1000000;   // batas atas input nominal harga
const LEBAR_TABEL = 85;             // lebar garis tabel di terminal
const PESAN_UMUR = `Maaf, usia minimum untuk memesan tiket bioskop ini adalah ${UMUR_MINIMAL} tahun.`;


// ==========================================================================
//  BAGIAN 2 : FUNGSI PERHITUNGAN DAN UTILITAS
// ==========================================================================

// Mengubah angka menjadi format rupiah, contoh: 175500 -> "Rp 175.500"
const formatRupiah = (angka: number): string => {
    let sisa: number = Math.round(angka);

    // angka nol atau kurang dari nol langsung ditampilkan sebagai Rp 0
    if (sisa <= 0) {
        return "Rp 0";
    }

    let hasil = "";
    while (sisa > 0) {
        const kelompok = sisa % 1000;   // operator modulus: 3 digit terakhir
        sisa -= kelompok;               // compound: buang 3 digit terakhir
        sisa /= 1000;                   // compound: geser ke ribuan berikutnya

        // kelompok yang bukan paling depan wajib 3 digit (contoh: 5 -> 005)
        if (sisa > 0) {
            hasil = "." + String(kelompok).padStart(3, "0") + hasil;
        } else {
            hasil = String(kelompok) + hasil;
        }
    }
    return "Rp " + hasil;
};

// Memotong teks yang terlalu panjang supaya tabel tetap rapi
const potongTeks = (teks: string, panjang: number): string => {
    return teks.length > panjang ? teks.slice(0, panjang - 2) + ".." : teks;
};

const hitungRincian = (judulFilm: string, tipeHari: TipeHari, jumlahTiket: number): RincianHarga => {
    // harga dasar mengikuti judul film
    let hargaPerTiket: number = HARGA_FILM[judulFilm] ?? 0;

    // saat weekend harga per tiket ditambah biaya weekend
    if (tipeHari === 'Weekend') {
        hargaPerTiket += BIAYA_WEEKEND;
    }

    // total sebelum diskon = harga per tiket dikali jumlah tiket
    let totalHarga: number = hargaPerTiket;
    totalHarga *= jumlahTiket;

    // diskon 10% jika total sudah mencapai batas diskon
    let diskon = 0;
    if (totalHarga >= BATAS_DISKON) {
        diskon = totalHarga * PERSEN_DISKON / 100;
        totalHarga -= diskon;
    }

    return { hargaPerTiket: hargaPerTiket, diskon: diskon, totalBayar: totalHarga };
};

const bangunPemesanan = (
    id: number,
    namaPemesan: string,
    umur: number,
    judulFilm: string,
    jumlahTiket: number,
    tipeHari: TipeHari,
    sudahBayar: boolean
): Pemesanan => {
    // hitung harga terlebih dahulu, lalu gabungkan dengan data input
    const rincian = hitungRincian(judulFilm, tipeHari, jumlahTiket);
    return {
        id,
        namaPemesan,
        umur,
        judulFilm,
        jumlahTiket,
        tipeHari,
        hargaPerTiket: rincian.hargaPerTiket,
        diskon: rincian.diskon,
        totalBayar: rincian.totalBayar,
        sudahBayar
    };
};

// Mencari data film berdasarkan judul, mengembalikan undefined jika tidak ada
const cariFilm = (judul: string): Film | undefined => {
    return DAFTAR_FILM.find((f: Film): boolean => f.judul === judul);
};

  // Mengubah batas umur menjadi teks, contoh: 15 -> "15+", 0 -> "Semua umur"
const teksBatasUmur = (batasUmur: number): string => {
    return batasUmur > 0 ? `${batasUmur}+` : "Semua umur";
};
   // Memeriksa apakah pemesan boleh menonton film tertentu.
// Mengembalikan teks pesan kesalahan, atau "" jika pemesan layak.
const cekKelayakan = (umur: number, judulFilm: string): string => {
    let pesan = "";

    const film = cariFilm(judulFilm);

    if (film === undefined) {
        pesan = "Maaf, film tidak dikenal.";
    } else if (umur < film.batasUmur) {
        // umur pemesan di bawah batas umur film yang dipilih
        pesan = `Maaf, film ${film.judul} hanya untuk usia minimal ${film.batasUmur} tahun.`;
    }

    return pesan;
};

// Menjumlahkan total bayar dari semua data yang diberikan
const hitungTotalNilai = (data: Pemesanan[]): number => {
    let total = 0;
    // forEach: tambahkan total bayar tiap pemesanan
    data.forEach((p: Pemesanan): void => {
        total += p.totalBayar;
    });
    return total;
};


// ==========================================================================
//  BAGIAN 3 : PENYIMPANAN DATA (ARRAY) DAN DATA AWAL (SEED)
// ==========================================================================

const daftarPemesanan: Pemesanan[] = [
    bangunPemesanan(1, "Budi Santoso", 21, "Avengers: Doomsday", 3, "Weekend", true),
    bangunPemesanan(2, "Siti Aminah", 17, "Laut Bercerita", 2, "Weekday", true),
    bangunPemesanan(3, "Rizky Pratama", 25, "Hexed", 4, "Weekday", false),
    bangunPemesanan(4, "Dewi Lestari", 14, "3726 MDPL", 1, "Weekend", false),
    bangunPemesanan(5, "Andi Wijaya", 30, "The Hunger Games: Sunrise On The Reaping", 2, "Weekday", true),
    bangunPemesanan(6, "Maya Putri", 19, "Laut Bercerita", 3, "Weekend", true)
];



// Mencari posisi (indeks) data berdasarkan id, mengembalikan -1 jika tidak ada
const cariIndeksById = (id: number): number => {
    return daftarPemesanan.findIndex((p: Pemesanan): boolean => p.id === id);
};

// Membuat id baru yang unik
const buatIdBaru = (): number => {
    let idTerbesar = 0;

    // cari id terbesar yang sudah dipakai
    for (const p of daftarPemesanan) {
        if (p.id > idTerbesar) {
            idTerbesar = p.id;
        }
    }

    // id baru = id terbesar + 1, pasti belum dipakai data lain
    let idBaru = idTerbesar + 1;

    // pengaman tambahan: ulangi jika ternyata id masih terpakai
    while (cariIndeksById(idBaru) !== -1) {
        idBaru += 1;
    }
    return idBaru;
};

// Menampilkan pesan jika data kosong, mengembalikan true bila data kosong
const dataKosong = (): boolean => {
    const kosong = daftarPemesanan.length === 0;
    if (kosong) {
        console.log("Data pemesanan masih kosong. Silakan tambah data terlebih dahulu.");
    }
    return kosong;
};


const tampilkanJudul = (): void => {
    console.log("==========================================");
    console.log("     SISTEM PEMESANAN TIKET BIOSKOP       ");
    console.log("==========================================");
};

// Menampilkan daftar menu
const tampilkanMenu = (): void => {
    console.log("\n============== MENU UTAMA ==============");
    console.log("1. Tambah Pemesanan   (Create)");
    console.log("2. Lihat Semua Data   (Read)");
    console.log("3. Lihat Detail by ID (Read)");
    console.log("4. Ubah Pemesanan     (Update)");
    console.log("5. Hapus Pemesanan    (Delete)");
    console.log("6. Cari Pemesanan     (Search)");
    console.log("0. Keluar");
    console.log("========================================");
};
const inputTeks = async (label: string, nilaiLama?: string): Promise<string> => {
    // ulangi terus sampai pengguna memberi input yang valid
    while (true) {
        const petunjuk = nilaiLama !== undefined ? ` [${nilaiLama}, Enter = tetap]` : "";
        const jawab = (await tanya(`${label}${petunjuk}: `)).trim();

        // Enter kosong saat Update berarti memakai nilai lama
        if (jawab === "" && nilaiLama !== undefined) {
            return nilaiLama;
        }

        if (jawab === "") {
            console.log(`Error: ${label} tidak boleh kosong!`);
        } else {
            return jawab;
        }
    }
};

// Input angka bulat: tidak kosong, angka valid, tidak negatif, dan dalam rentang
const inputAngka = async (
    label: string,
    min: number,
    maks: number,
    nilaiLama?: number,
    tampilkanRentang: boolean = true
): Promise<number> => {
    while (true) {
        const rentang = tampilkanRentang ? ` (${min}-${maks})` : "";
        const petunjuk = nilaiLama !== undefined ? ` [${nilaiLama}, Enter = tetap]` : "";
        const jawab = (await tanya(`${label}${rentang}${petunjuk}: `)).trim();

        // Enter kosong saat Update berarti memakai nilai lama
        if (jawab === "" && nilaiLama !== undefined) {
            return nilaiLama;
        }

        // input kosong tidak diterima
        if (jawab === "") {
            console.log(`Error: ${label} tidak boleh kosong!`);
            continue;
        }

        const angka = Number(jawab);

        // periksa satu per satu jenis kesalahan input
        if (isNaN(angka)) {
            console.log("Error: Masukkan angka yang valid!");
        } else if (!Number.isInteger(angka)) {
            console.log("Error: Angka harus berupa bilangan bulat!");
        } else if (angka < 0) {
            console.log("Error: Angka tidak boleh negatif!");
        } else if (angka < min || angka > maks) {
            console.log(`Error: Angka harus antara ${min} sampai ${maks}!`);
        } else {
            return angka;
        }
    }
};

// Input ID pemesanan (dipakai oleh Read detail, Update, dan Delete)
const inputId = async (aksi: string): Promise<number> => {
    return inputAngka(`Masukkan ID pemesanan yang akan ${aksi}`, 1, ID_MAKSIMAL, undefined, false);
};

// Input Y/N, mengembalikan true untuk Y dan false untuk N
const inputYaTidak = async (pertanyaan: string, nilaiLama?: boolean): Promise<boolean> => {
    while (true) {
        const petunjuk = nilaiLama !== undefined ? ` [${nilaiLama ? "Y" : "N"}, Enter = tetap]` : "";
        const jawab = (await tanya(`${pertanyaan} (Y/N)${petunjuk}: `)).trim().toUpperCase();

        if (jawab === "" && nilaiLama !== undefined) {
            return nilaiLama;
        }
        if (jawab === "Y") {
            return true;
        }
        if (jawab === "N") {
            return false;
        }
        console.log("Error: Jawab dengan Y atau N saja!");
    }
};

// Input pilihan film dari daftar menu
const pilihFilm = async (filmLama?: string): Promise<string> => {
    while (true) {
        // tampilkan daftar film beserta harganya dengan for...of
        console.log("\nPilih Film:");
        let nomor = 1;
        for (const film of DAFTAR_FILM) {
            console.log(`${nomor}. ${film.judul} (${formatRupiah(HARGA_FILM[film.judul]!)})`);
            nomor += 1;
        }

        const petunjuk = filmLama !== undefined ? ` [${filmLama}, Enter = tetap]` : "";
        const jawab = (await tanya(`Pilihan (1-${DAFTAR_FILM.length})${petunjuk}: `)).trim();

        if (jawab === "" && filmLama !== undefined) {
            return filmLama;
        }

        // ubah nomor pilihan menjadi indeks array (nomor 1 = indeks 0)
        const indeks = Number(jawab) - 1;
        if (jawab !== "" && Number.isInteger(indeks) && indeks >= 0 && indeks < DAFTAR_FILM.length) {
            return DAFTAR_FILM[indeks]!.judul;
        }
        console.log("Error: Pilihan film tidak valid!");
    }
};

// Input pilihan hari menonton
const pilihHari = async (hariLama?: TipeHari): Promise<TipeHari> => {
    while (true) {
        const petunjuk = hariLama !== undefined ? ` [${hariLama}, Enter = tetap]` : "";
        const jawab = (await tanya(`Pilih hari menonton (1. Weekday / 2. Weekend)${petunjuk}: `)).trim();

        if (jawab === "" && hariLama !== undefined) {
            return hariLama;
        } else if (jawab === '1') {
            return 'Weekday';
        } else if (jawab === '2') {
            return 'Weekend';
        } else {
            console.log("Error: Pilihan hari tidak valid!");
        }
    }
};


// ==========================================================================
//  BAGIAN 5 : TAMPILAN (STRUK DAN TABEL) - dipakai oleh fitur Read & Search
// ==========================================================================

// Menampilkan satu pemesanan lengkap dalam bentuk struk
const cetakStruk = (p: Pemesanan): void => {
    console.log("\n========== STRUK TIKET ==========");
    console.log(`ID Pemesanan   : ${p.id}`);
    console.log(`Nama Pemesan   : ${p.namaPemesan} (${p.umur} tahun)`);
    console.log(`Film           : ${p.judulFilm}`);
    console.log(`Hari           : ${p.tipeHari}`);
    console.log(`Harga/Tiket    : ${formatRupiah(p.hargaPerTiket)}`);
    console.log(`Jumlah Tiket   : ${p.jumlahTiket}`);

    // baris diskon hanya muncul jika pemesan mendapat diskon
    if (p.diskon > 0) {
        console.log(`Diskon         : ${formatRupiah(p.diskon)} (${PERSEN_DISKON}%)`);
    }

    console.log(`Total Bayar    : ${formatRupiah(p.totalBayar)}`);
    console.log(`Status         : ${p.sudahBayar ? "Lunas" : "Belum dibayar"}`);
    console.log("=================================\n");
};

// Menampilkan banyak data dalam bentuk tabel rapi
const tampilkanTabel = (data: Pemesanan[]): void => {
    // judul kolom
    console.log("=".repeat(LEBAR_TABEL));
    console.log(
        "ID".padEnd(5) + "Nama".padEnd(16) + "Film".padEnd(26) +
        "Tiket".padEnd(7) + "Hari".padEnd(9) + "Total".padEnd(13) + "Status"
    );
    console.log("-".repeat(LEBAR_TABEL));

    // for biasa: cetak satu baris untuk setiap data
    for (let i = 0; i < data.length; i++) {
        const p = data[i];
        if (!p) continue;
        console.log(
            String(p.id).padEnd(5) +
            potongTeks(p.namaPemesan, 14).padEnd(16) +
            potongTeks(p.judulFilm, 24).padEnd(26) +
            String(p.jumlahTiket).padEnd(7) +
            p.tipeHari.padEnd(9) +
            formatRupiah(p.totalBayar).padEnd(13) +
            (p.sudahBayar ? "Lunas" : "Belum")
        );
    }
    console.log("=".repeat(LEBAR_TABEL));
};


// ==========================================================================
//  BAGIAN 6 : FITUR CREATE (TAMBAH DATA)
// ==========================================================================

const tambahData = async (): Promise<void> => {
    console.log("\n--- TAMBAH PEMESANAN TIKET ---");

    // data pemesan: nama tidak boleh kosong, umur harus angka valid
    const nama = await inputTeks("Nama pemesan");
    const umur = await inputAngka("Umur", 1, UMUR_MAKSIMAL);

    // pemesan di bawah umur minimal langsung ditolak
    if (umur < UMUR_MINIMAL) {
        console.log(PESAN_UMUR);
        return;
    }

    // pilih genre lalu periksa apakah umur pemesan memenuhi syarat genre tersebut
    const judulFilm = await pilihFilm();
    const pesanKelayakan = cekKelayakan(umur, judulFilm);
    if (pesanKelayakan !== "") {
        console.log(pesanKelayakan);
        return;
    }

    // data film dan tiket
    const jumlah = await inputAngka("Jumlah tiket", 1, MAKS_TIKET);
    const hari = await pilihHari();
    const sudahBayar = await inputYaTidak("Apakah pembayaran sudah dilakukan?");

    // susun data baru dengan id unik, lalu simpan ke array memakai push
    const pemesananBaru = bangunPemesanan(buatIdBaru(), nama, umur, judulFilm, jumlah, hari, sudahBayar);
    daftarPemesanan.push(pemesananBaru);

    console.log(`\nTiket berhasil dipesan untuk hari ${hari}.`);
    if (pemesananBaru.diskon > 0) {
        console.log(`[!] Selamat! Anda mendapatkan diskon ${PERSEN_DISKON}% (Potongan ${formatRupiah(pemesananBaru.diskon)})`);
    }
    cetakStruk(pemesananBaru);
};


// ==========================================================================
//  BAGIAN 7 : FITUR READ (TAMPIL SEMUA DAN DETAIL BERDASARKAN ID)
// ==========================================================================

// Menampilkan seluruh data dalam tabel beserta ringkasan
const tampilkanSemuaData = (): void => {
    console.log("\n--- DAFTAR SEMUA PEMESANAN ---");

    // hentikan jika belum ada data
    if (dataKosong()) {
        return;
    }

    tampilkanTabel(daftarPemesanan);

    // ringkasan: jumlah data, total nilai, dan rata-rata (operator pembagian)
    const totalNilai = hitungTotalNilai(daftarPemesanan);
    const rataRata = totalNilai / daftarPemesanan.length;
    console.log(`Jumlah data : ${daftarPemesanan.length} pemesanan`);
    console.log(`Total nilai : ${formatRupiah(totalNilai)}`);
    console.log(`Rata-rata   : ${formatRupiah(rataRata)} per pemesanan`);
};
    // Menampilkan detail satu pemesanan berdasarkan ID
const tampilkanDetail = async (): Promise<void> => {
    console.log("\n--- DETAIL PEMESANAN ---");

    if (dataKosong()) {
        return;
    }

    const id = await inputId("dilihat");

    // find mengembalikan data yang cocok, atau undefined jika tidak ada
    const data = daftarPemesanan.find((p: Pemesanan): boolean => p.id === id);

    if (data === undefined) {
        console.log(`Error: Data dengan ID ${id} tidak ditemukan.`);
    } else {
        cetakStruk(data);
    }
};

// ==========================================================================
//  BAGIAN 8 : FITUR UPDATE (UBAH DATA)
// ==========================================================================

const ubahData = async (): Promise<void> => {
    console.log("\n--- UBAH DATA PEMESANAN ---");

    if (dataKosong()) {
        return;
    }

    // cari data yang akan diubah berdasarkan ID
    const id = await inputId("diubah");
    const indeks = cariIndeksById(id);
    const lama = daftarPemesanan[indeks];

    if (indeks === -1 || lama === undefined) {
        console.log(`Error: Data dengan ID ${id} tidak ditemukan.`);
        return;
    }

    // tampilkan nilai lama terlebih dahulu
    console.log("\nData saat ini:");
    cetakStruk(lama);
    console.log("Isi data baru. Tekan Enter untuk melewati kolom yang tidak ingin diubah.\n");

    // tiap kolom divalidasi seperti saat Create, Enter = pakai nilai lama
    const nama = await inputTeks("Nama pemesan", lama.namaPemesan);
    const umur = await inputAngka("Umur", 1, UMUR_MAKSIMAL, lama.umur);
    const judulFilm = await pilihFilm(lama.judulFilm);
    const jumlah = await inputAngka("Jumlah tiket", 1, MAKS_TIKET, lama.jumlahTiket);
    const hari = await pilihHari(lama.tipeHari);
    const sudahBayar = await inputYaTidak("Apakah pembayaran sudah dilakukan?", lama.sudahBayar);

    // umur atau film bisa berubah, jadi kelayakan harus diperiksa ulang
    const pesanKelayakan = cekKelayakan(umur, judulFilm);
    if (pesanKelayakan !== "") {
        console.log(pesanKelayakan);
        console.log("Perubahan dibatalkan, data tidak diubah.");
        return;
    }

    // ganti data lama dengan data baru (id tetap, harga dihitung ulang)
    const baru = bangunPemesanan(lama.id, nama, umur, judulFilm, jumlah, hari, sudahBayar);
    daftarPemesanan[indeks] = baru;

    console.log("\nData berhasil diubah.");
    cetakStruk(baru);
};
// ==========================================================================
//  BAGIAN 9 : FITUR DELETE (HAPUS DATA)
// ==========================================================================

const hapusData = async (): Promise<void> => {
    console.log("\n--- HAPUS DATA PEMESANAN ---");

    if (dataKosong()) {
        return;
    }

    // cari data yang akan dihapus berdasarkan ID
    const id = await inputId("dihapus");
    const indeks = cariIndeksById(id);
    const data = daftarPemesanan[indeks];

    if (indeks === -1 || data === undefined) {
        console.log(`Error: Data dengan ID ${id} tidak ditemukan.`);
        return;
    }

    // tampilkan data lalu minta konfirmasi Y/N
    cetakStruk(data);
    const yakin = await inputYaTidak("Yakin ingin menghapus data ini?");

    if (yakin) {
        // splice membuang 1 data pada posisi indeks, array tetap rapat
        daftarPemesanan.splice(indeks, 1);
        console.log(`Data dengan ID ${id} berhasil dihapus.`);
    } else {
        console.log("Penghapusan dibatalkan.");
    }
};
// ==========================================================================
//  BAGIAN 10 : FITUR SEARCH (KATA KUNCI + FILTER)
// ==========================================================================

const cariData = async (): Promise<void> => {
    console.log("\n--- CARI DATA PEMESANAN ---");

    if (dataKosong()) {
        return;
    }

    // kata kunci diubah ke huruf kecil agar pencarian tidak sensitif huruf besar/kecil
    const kataKunci = (await tanya("Kata kunci nama pemesan / judul film (Enter = semua): ")).trim().toLowerCase();

    // menu filter tambahan
    console.log("\nFilter tambahan:");
    console.log("1. Judul film");
    console.log("2. Rentang total bayar");
    console.log("3. Status pembayaran");
    console.log("4. Tanpa filter tambahan");
    const pilihanFilter = (await tanya("Pilih filter (1-4): ")).trim();

    // nilai filter, awalnya tidak membatasi apa pun
    let filmFilter: string | null = null;
    let hargaMin = 0;
    let hargaMaks = HARGA_MAKSIMAL;
    let statusFilter: boolean | null = null;

    switch (pilihanFilter) {
        case '1':
            filmFilter = await pilihFilm();
            break;
        case '2':
            hargaMin = await inputAngka("Total bayar minimum (Rp)", 0, HARGA_MAKSIMAL, undefined, false);
            hargaMaks = await inputAngka("Total bayar maksimum (Rp)", 0, HARGA_MAKSIMAL, undefined, false);
            // batas minimum tidak boleh lebih besar dari maksimum
            if (hargaMin > hargaMaks) {
                console.log("Error: Batas minimum tidak boleh lebih besar dari batas maksimum!");
                return;
            }
            break;
        case '3':
            statusFilter = await inputYaTidak("Tampilkan hanya yang sudah dibayar?");
            break;
        case '4':
            // tidak ada filter tambahan, hanya kata kunci
            break;
        default:
            console.log("Error: Pilihan filter tidak valid!");
            return;
    }

    // filter menyaring data: sebuah data lolos jika cocok dengan semua kriteria
    const hasil = daftarPemesanan.filter((p: Pemesanan): boolean => {
        const cocokKataKunci = kataKunci === "" ||
            p.namaPemesan.toLowerCase().includes(kataKunci) ||
            p.judulFilm.toLowerCase().includes(kataKunci);
        const cocokFilm = filmFilter === null || p.judulFilm === filmFilter;
        const cocokHarga = p.totalBayar >= hargaMin && p.totalBayar <= hargaMaks;
        const cocokStatus = statusFilter === null || p.sudahBayar === statusFilter;
        return cocokKataKunci && cocokFilm &&cocokHarga && cocokStatus;
    });

    // tampilkan jumlah hasil, atau pesan jika tidak ada yang cocok
    if (hasil.length === 0) {
        console.log("Data tidak ditemukan. Coba ubah kata kunci atau filter.");
    } else {
        console.log(`\nDitemukan ${hasil.length} data:`);
        tampilkanTabel(hasil);
    }
};

async function main(): Promise<void> {
    tampilkanJudul();

    let pilihan = "";

    // menu diulang terus sampai pengguna memilih 0 (keluar)
    do {
        tampilkanMenu();
        pilihan = (await tanya("Pilih menu (0-6): ")).trim();

        // jalankan fitur sesuai pilihan menu
        switch (pilihan) {
            case '1':
                await tambahData();
                break;
            case '2':
                await tampilkanSemuaData();
                break;
            case '3':
                await tampilkanDetail();
                break;
            case '4':
                await ubahData();
                break;
            case '5':
                await hapusData();
                break;
            case '6':
                await cariData();
                break;
            case '0':
                console.log("\nTerima kasih telah menggunakan sistem ini. Sampai jumpa!");
                break;
            default:
                console.log("Error: Pilihan menu tidak valid! Masukkan angka 0-6.");
                break;
        }
    } while (pilihan !== '0');


    rl.close();
}

main();


