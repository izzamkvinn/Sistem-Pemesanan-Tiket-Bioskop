"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const readline = require('readline');
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});
const tanya = (pertanyaan) => {
    return new Promise((resolve) => rl.question(pertanyaan, resolve));
};
const HARGA_GENRE = {
    Action: 50000,
    Drama: 40000,
    Horor: 45000
};
const DAFTAR_GENRE = ['Action', 'Drama', 'Horor']; // urutan menu genre
const BIAYA_WEEKEND = 15000; // biaya tambahan per tiket saat weekend
const BATAS_DISKON = 150000; // total minimal untuk mendapat diskon
const PERSEN_DISKON = 10; // besar diskon dalam persen
const UMUR_MINIMAL = 13; // umur minimal untuk memesan tiket
const UMUR_MINIMAL_HOROR = 17; // umur minimal khusus genre Horor
const UMUR_MAKSIMAL = 120; // batas atas umur yang masuk akal
const MAKS_TIKET = 10; // maksimal tiket per satu pemesanan
const ID_MAKSIMAL = 999999; // batas atas input ID
const HARGA_MAKSIMAL = 100000000; // batas atas input nominal harga
const LEBAR_TABEL = 85; // lebar garis tabel di terminal
const PESAN_UMUR = `Maaf, usia minimum untuk memesan tiket bioskop ini adalah ${UMUR_MINIMAL} tahun.`;
// ==========================================================================
//  BAGIAN 2 : FUNGSI PERHITUNGAN DAN UTILITAS
// ==========================================================================
// Mengubah angka menjadi format rupiah, contoh: 175500 -> "Rp 175.500"
const formatRupiah = (angka) => {
    let sisa = Math.round(angka);
    // angka nol atau kurang dari nol langsung ditampilkan sebagai Rp 0
    if (sisa <= 0) {
        return "Rp 0";
    }
    let hasil = "";
    while (sisa > 0) {
        const kelompok = sisa % 1000; // operator modulus: 3 digit terakhir
        sisa -= kelompok; // compound: buang 3 digit terakhir
        sisa /= 1000; // compound: geser ke ribuan berikutnya
        // kelompok yang bukan paling depan wajib 3 digit (contoh: 5 -> 005)
        if (sisa > 0) {
            hasil = "." + String(kelompok).padStart(3, "0") + hasil;
        }
        else {
            hasil = String(kelompok) + hasil;
        }
    }
    return "Rp " + hasil;
};
// Memotong teks yang terlalu panjang supaya tabel tetap rapi
const potongTeks = (teks, panjang) => {
    return teks.length > panjang ? teks.slice(0, panjang - 2) + ".." : teks;
};
const hitungRincian = (genre, tipeHari, jumlahTiket) => {
    // harga dasar mengikuti genre film
    let hargaPerTiket = HARGA_GENRE[genre];
    // saat weekend harga per tiket ditambah biaya weekend
    if (tipeHari === 'Weekend') {
        hargaPerTiket += BIAYA_WEEKEND;
    }
    // total sebelum diskon = harga per tiket dikali jumlah tiket
    let totalHarga = hargaPerTiket;
    totalHarga *= jumlahTiket;
    // diskon 10% jika total sudah mencapai batas diskon
    let diskon = 0;
    if (totalHarga >= BATAS_DISKON) {
        diskon = totalHarga * PERSEN_DISKON / 100;
        totalHarga -= diskon;
    }
    return { hargaPerTiket: hargaPerTiket, diskon: diskon, totalBayar: totalHarga };
};
const bangunPemesanan = (id, namaPemesan, umur, genre, judulFilm, jumlahTiket, tipeHari, sudahBayar) => {
    // hitung harga terlebih dahulu, lalu gabungkan dengan data input
    const rincian = hitungRincian(genre, tipeHari, jumlahTiket);
    return {
        id,
        namaPemesan,
        umur,
        genre,
        judulFilm,
        jumlahTiket,
        tipeHari,
        hargaPerTiket: rincian.hargaPerTiket,
        diskon: rincian.diskon,
        totalBayar: rincian.totalBayar,
        sudahBayar
    };
};
// Memeriksa apakah pemesan boleh menonton genre tertentu.
// Mengembalikan teks pesan kesalahan, atau "" jika pemesan layak.
const cekKelayakan = (umur, genre) => {
    let pesan = "";
    // tingkat 1: cek umur minimal untuk bioskop
    if (umur >= UMUR_MINIMAL) {
        // tingkat 2: cek aturan khusus tiap genre
        switch (genre) {
            case 'Horor':
                // tingkat 3: genre Horor punya batas umur yang lebih tinggi
                if (umur < UMUR_MINIMAL_HOROR) {
                    pesan = `Maaf, genre Horor hanya untuk usia minimal ${UMUR_MINIMAL_HOROR} tahun.`;
                }
                break;
            case 'Action':
            case 'Drama':
                // Action dan Drama tidak punya batas umur tambahan
                break;
            default:
                pesan = "Maaf, genre film tidak dikenal.";
                break;
        }
    }
    else {
        pesan = PESAN_UMUR;
    }
    return pesan;
};
const hitungTotalNilai = (data) => {
    let total = 0;
    // forEach: tambahkan total bayar tiap pemesanan
    data.forEach((p) => {
        total += p.totalBayar;
    });
    return total;
};
// ==========================================================================
//  BAGIAN 3 : PENYIMPANAN DATA (ARRAY) DAN DATA AWAL (SEED)
// ==========================================================================
const daftarPemesanan = [
    bangunPemesanan(1, "Budi Santoso", 21, "Action", "Fast Strike", 3, "Weekend", true),
    bangunPemesanan(2, "Siti Aminah", 17, "Drama", "Senja di Malang", 2, "Weekday", true),
    bangunPemesanan(3, "Rizky Pratama", 25, "Horor", "Rumah Kosong", 4, "Weekday", false),
    bangunPemesanan(4, "Dewi Lestari", 14, "Drama", "Langit Biru", 1, "Weekend", false),
    bangunPemesanan(5, "Andi Wijaya", 30, "Action", "Misi Terakhir", 2, "Weekday", true),
    bangunPemesanan(6, "Maya Putri", 19, "Horor", "Malam Jumat", 3, "Weekend", true)
];
// Mencari posisi (indeks) data berdasarkan id, mengembalikan -1 jika tidak ada
const cariIndeksById = (id) => {
    return daftarPemesanan.findIndex((p) => p.id === id);
};
// Membuat id baru yang unik
const buatIdBaru = () => {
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
const dataKosong = () => {
    const kosong = daftarPemesanan.length === 0;
    if (kosong) {
        console.log("Data pemesanan masih kosong. Silakan tambah data terlebih dahulu.");
    }
    return kosong;
};
const tampilkanJudul = () => {
    console.log("==========================================");
    console.log("     SISTEM PEMESANAN TIKET BIOSKOP       ");
    console.log("==========================================");
};
// Menampilkan daftar menu
const tampilkanMenu = () => {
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
function tambahdata() {
    console.log("Fitur tambah data belum diimplementasikan.");
}
async function main() {
    tampilkanJudul();
    let pilihan = "";
    // menu diulang terus sampai pengguna memilih 0 (keluar)
    do {
        tampilkanMenu();
        pilihan = (await tanya("Pilih menu (0-6): ")).trim();
        // jalankan fitur sesuai pilihan menu
        switch (pilihan) {
            case '1':
                await tambahdata();
                break;
            case '2':
                break;
            case '3':
                break;
            case '4':
                break;
            case '5':
                break;
            case '6':
                break;
            case '0':
                console.log("\nTerima kasih telah menggunakan sistem ini. Sampai jumpa!");
                break;
            default:
                // input menu yang tidak dikenal tidak menghentikan program
                console.log("Error: Pilihan menu tidak valid! Masukkan angka 0-6.");
                break;
        }
    } while (pilihan !== '0');
    // tutup input terminal setelah keluar dari loop
    rl.close();
}
main();
//# sourceMappingURL=tiketBioskop.js.map