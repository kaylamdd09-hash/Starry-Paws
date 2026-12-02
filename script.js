
// =============================================
// PENGATURAN AWAL
// =============================================

var isMoving = false;
let isJumping = false;

const audio_coin = new Audio("audio/audio-coin.mp3");
const audio_jump = new Audio("audio/audio-jump.mp3");
const audio_kalah = new Audio("audio/ledakan-kalah.mp3");

// DITAMBAH: suara saat target tantangan tercapai
const audio_menang = new Audio("audio/menang.mp3");
const audio_explosion = new Audio("audio/explosion.ogg");

const audio_bgm = new Audio("audio/audio-bg.mp3");

audio_bgm.loop = true;
audio_bgm.volume = 0.4;

audio_coin.preload = "auto";
audio_jump.preload = "auto";
audio_kalah.preload = "auto"; // DIUBAH
audio_menang.preload = "auto"; // DITAMBAH
audio_explosion.preload = "auto";
audio_bgm.preload = "auto";

const board = document.getElementById("board");
const area = document.getElementById("area");
const hewan = document.getElementById("hewan");


// =============================================
// SISTEM NYAWA
// =============================================

let nyawa = 3;

// DITAMBAH: pengaturan tambahan dari menu mode
let nyawaMaks = 3;              // 3 biasa, 1 kalau Nyawa Tunggal aktif
let opsiNyawaTunggal = false;
let opsiMisi = false;           // Misi Khusus aktif atau tidak
let pengaliKecepatan = 1;       // tetap 1 (kecepatan normal)

const NYAWA_AWAL = 3;
const NYAWA_TUNGGAL = 1;

function updateLives() {
    document.getElementById("lives").innerHTML =
        "❤️".repeat(nyawa) + "🖤".repeat(Math.max(0, nyawaMaks - nyawa));
}

// Dipanggil dari menu: mengaktifkan / mematikan pilihan tambahan
function toggleOpsi(nama, event) {

    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    if (nama === "nyawa") {
        opsiNyawaTunggal = !opsiNyawaTunggal;
        document.getElementById("opt-nyawa")
            .classList.toggle("active", opsiNyawaTunggal);
    }

    if (nama === "misi") {
        opsiMisi = !opsiMisi;
        document.getElementById("opt-misi")
            .classList.toggle("active", opsiMisi);
        document.getElementById("misi-list")
            .style.display = opsiMisi ? "grid" : "none";
    }

    tampilkanSkorTertinggi(); // rekor menyesuaikan 1 nyawa / 3 nyawa
}

// Menyiapkan nyawa dan misi sesuai pilihan (dipanggil saat main)
function terapkanPengaturanTambahan() {

    // Misi "Nekat Bertahan" otomatis hanya punya 1 nyawa
    const satuNyawa = opsiNyawaTunggal ||
        (opsiMisi && misiTerpilih === "nekat");

    nyawaMaks = satuNyawa ? NYAWA_TUNGGAL : NYAWA_AWAL;
    nyawa = nyawaMaks;
    pengaliKecepatan = 1;
    updateLives();

    // Hitungan misi mulai dari nol
    misiSelesai = false;
    menangDariMisi = false;
    rintanganLewat = 0;
    rintanganLewatTanpaLuka = 0;
    updateMisiHud();
}


// =============================================
// MISI KHUSUS (DITAMBAH)
// =============================================

const DAFTAR_MISI = {
    nekat: {
        nama: "Nekat Bertahan",
        ikon: "🔥",
        tujuan: 2000,
        satuan: "m"
    },
    anti: {
        nama: "Si Anti Tabrakan",
        ikon: "🛡️",
        tujuan: 10,
        satuan: "rintangan"
    },
    penakluk: {
        nama: "Sang Penakluk",
        ikon: "👑",
        tujuan: 20,
        satuan: "rintangan"
    }
};

let misiTerpilih = "nekat";
let misiSelesai = false;
let menangDariMisi = false;
let rintanganLewat = 0;            // semua rintangan yang berhasil dilewati
let rintanganLewatTanpaLuka = 0;   // putus kalau kehilangan nyawa

function pilihMisi(nama, event) {

    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    if (gameStarted || !DAFTAR_MISI[nama]) return;

    misiTerpilih = nama;

    tampilkanSkorTertinggi();

    document.querySelectorAll(".misi-option").forEach(function(item, i) {
        item.classList.toggle(
            "active",
            Object.keys(DAFTAR_MISI)[i] === nama
        );
    });
}

function nilaiMisi() {

    if (misiTerpilih === "nekat") {
        return parseInt(document.getElementById("score").textContent) || 0;
    }

    return misiTerpilih === "anti"
        ? rintanganLewatTanpaLuka
        : rintanganLewat;
}

function updateMisiHud() {

    if (!opsiMisi) return;

    const misi = DAFTAR_MISI[misiTerpilih];
    const nilai = Math.min(nilaiMisi(), misi.tujuan);

    document.getElementById("misi-title").textContent =
        misi.ikon + " " + misi.nama + (misiSelesai ? " Selesai!" : "");

    document.getElementById("misi-progress-fill").style.width =
        (nilai / misi.tujuan * 100) + "%";

    document.getElementById("misi-progress-text").textContent =
        misiSelesai
            ? "Misi berhasil!"
            : nilai.toLocaleString("id-ID") + " / " +
              misi.tujuan.toLocaleString("id-ID") + " " + misi.satuan;
}

function tampilkanHudMisi() {

    const hud = document.getElementById("misi-hud");

    hud.style.display = opsiMisi ? "block" : "none";

    // Kalau HUD tantangan juga tampil, HUD misi turun di bawahnya
    hud.classList.toggle("di-bawah", selectedMode === "challenge");

    updateMisiHud();
}

function cekMisi() {

    if (!opsiMisi || misiSelesai || !isMoving) return;

    updateMisiHud();

    const misi = DAFTAR_MISI[misiTerpilih];

    if (nilaiMisi() >= misi.tujuan) {

        misiSelesai = true;

        updateMisiHud();

        menang("Misi " + misi.nama + " berhasil diselesaikan!");
    }
}

// Dipanggil saat rintangan berhasil dilewati
function misiRintanganLewat() {

    rintanganLewat++;
    rintanganLewatTanpaLuka++;

    if (misiTerpilih !== "nekat") cekMisi();
}

// Dipanggil saat hewan kehilangan nyawa
function misiKehilanganNyawa() {

    rintanganLewatTanpaLuka = 0;

    updateMisiHud();
}

updateLives();


// =============================================
// SISTEM MODE PERMAINAN
// =============================================

let selectedMode = "normal";
let selectedChallenge = null;
let gameStarted = false;
let challengeCompleted = false;
let sudahMenang = false; // DITAMBAH

const daftarTantangan = {
    pemula: {
        nama: "Pemula",
        target: 3000      // DIUBAH
    },

    menengah: {
        nama: "Menengah",
        target: 7000      // DIUBAH
    },

    master: {
        nama: "Master",
        target: 12000      // DIUBAH
    },

    legenda: {
        nama: "Legenda",
        target: 20000      // DIUBAH
    }
};


// =============================================
// MEMILIH MODE
// =============================================

function selectMode(mode, event) {

    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    if (gameStarted) return;

    selectedMode = mode;
    selectedChallenge = null;
    challengeCompleted = false;

    document.querySelectorAll(".mode-option").forEach(function(item) {
        item.classList.remove("active");
    });

    const selectedCard = document.querySelector(
        mode === "normal" ? ".normal-mode" : ".challenge-mode"
    );

    if (selectedCard) {
        selectedCard.classList.add("active");
    }

    const levels = document.getElementById("challenge-levels");
    const hud = document.getElementById("challenge-hud");

    document.querySelectorAll(".challenge-option").forEach(function(item) {
        item.classList.remove("active");
    });

    if (mode === "normal") {
        levels.style.display = "none";
        hud.style.display = "none";
    }

    if (mode === "challenge") {
        levels.style.display = "block";
        hud.style.display = "none";
    }
}


// =============================================
// MEMILIH LEVEL TANTANGAN
// =============================================

function selectChallenge(level, event) {

    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    if (gameStarted || selectedMode !== "challenge") return;

    if (!daftarTantangan[level]) return;

    selectedChallenge = level;

    document.querySelectorAll(".challenge-option").forEach(function(item) {
        item.classList.remove("active");
    });

    if (event && event.currentTarget) {
        event.currentTarget.classList.add("active");
    }
}


// =============================================
// PENGATURAN AWAL MENU
// =============================================

document.getElementById("challenge-levels").style.display = "none";
document.getElementById("challenge-hud").style.display = "none";

document.querySelector(".normal-mode").classList.add("active");


// =============================================
// PROGRES TANTANGAN
// =============================================

function updateChallengeProgress() {

    if (selectedMode !== "challenge" || !selectedChallenge) {
        return;
    }

    const tantangan = daftarTantangan[selectedChallenge];

    const scoreSekarang =
        parseInt(document.getElementById("score").textContent) || 0;

    const target = tantangan.target;

    const persen = Math.min((scoreSekarang / target) * 100, 100);

    const scoreTampilan = Math.min(scoreSekarang, target);

    document.getElementById("challenge-title").textContent =
        challengeCompleted
            ? "Tantangan Selesai!"
            : "Tantangan " + tantangan.nama;

    document.getElementById("challenge-progress-fill").style.width =
        persen + "%";

    document.getElementById("challenge-progress-text").textContent =
        challengeCompleted
            ? "Target " + target.toLocaleString("id-ID") + " tercapai!"
            : scoreTampilan.toLocaleString("id-ID") + " / " +
              target.toLocaleString("id-ID");

    // DIUBAH: target tercapai, tampilkan layar menang
    if (scoreSekarang >= target && !challengeCompleted && isMoving) {

        challengeCompleted = true;

        document.getElementById("challenge-title").textContent =
            "Tantangan Selesai!";

        document.getElementById("challenge-progress-text").textContent =
            "Target " + target.toLocaleString("id-ID") + " tercapai!";

        menang();
    }
}


// =============================================
// DAFTAR KARAKTER
// =============================================

const DAFTAR_KARAKTER = [
    "rubah",
    "panda",
    "kucing",
    "kelinci"
];

// =============================================

// TOKO BINTANG (DITAMBAH)

// Bintang yang dikumpulkan disimpan di browser. Bintang dipakai untuk

// membuka karakter, dan efek menang.

// =============================================



// Harga karakter (rubah gratis sejak awal)

const HARGA_KARAKTER = {

    rubah: 0,

    panda: 500,

    kucing: 1000,

    kelinci: 1500

};



const FOTO_KARAKTER = {

    rubah: "images/hewan/imut_1.png",

    panda: "images/hewan/panda_1.png",

    kucing: "images/hewan/kucing_1.png",

    kelinci: "images/hewan/kelinci_1.png"

};






// Efek menang (bentuk benda yang jatuh saat misi/tantangan selesai)

const DAFTAR_EFEK = [

    { id: "warna",   nama: "Konfeti Warna", ikon: "🎊", harga: 0,   bentuk: null },

    { id: "bintang", nama: "Hujan Bintang", ikon: "⭐", harga: 60,  bentuk: ["⭐", "🌟", "✨"] },

    { id: "hati",    nama: "Hujan Hati",    ikon: "💖", harga: 80,  bentuk: ["💖", "💗", "💕"] },

    { id: "sakura",  nama: "Bunga Sakura",  ikon: "🌸", harga: 100, bentuk: ["🌸", "🌺", "💮"] }

];



const KUNCI_TOKO = "starryPawsToko";



let dataToko = {

    bintang: 0,

    karakter: ["rubah"],

    efek: ["warna"],

    efekPakai: "warna"

};



function muatToko() {



    try {



        const tersimpan = JSON.parse(localStorage.getItem(KUNCI_TOKO));



        if (tersimpan && typeof tersimpan === "object") {

            Object.assign(dataToko, tersimpan);

        }



    } catch (e) {

        console.warn("Data toko tidak dapat dibaca.");

    }



    // Pastikan data selalu lengkap dan masuk akal

    dataToko.bintang = Math.max(0, parseInt(dataToko.bintang) || 0);



    if (!Array.isArray(dataToko.karakter)) dataToko.karakter = [];

    if (!Array.isArray(dataToko.efek)) dataToko.efek = [];



    if (!dataToko.karakter.includes("rubah")) dataToko.karakter.push("rubah");


    if (!dataToko.efek.includes("warna")) dataToko.efek.push("warna");




    if (!dataToko.efek.includes(dataToko.efekPakai)) dataToko.efekPakai = "warna";

}



function simpanToko() {



    try {

        localStorage.setItem(KUNCI_TOKO, JSON.stringify(dataToko));

    } catch (e) {

        console.warn("Data toko tidak dapat disimpan.");

    }

}



muatToko();



function karakterTerbuka(nama) {

    return dataToko.karakter.includes(nama);

}



// Menampilkan jumlah bintang di semua tempat yang memakainya

function perbaruiSaldo() {



    const teks = dataToko.bintang.toLocaleString("id-ID");



    document.querySelectorAll(".saldo-bintang").forEach(function(el) {

        el.textContent = teks;

    });

}



// Dipanggil setiap kali hewan mengambil bintang

function tambahBintangTotal(jumlah) {



    dataToko.bintang += jumlah;



    simpanToko();

    perbaruiSaldo();

}



function tampilPesanToko(idElemen, teks, berhasil) {



    const el = document.getElementById(idElemen);



    if (!el) return;



    el.textContent = teks;

    el.className = "pesan-toko " + (berhasil ? "ok" : "gagal");



    clearTimeout(el.timerPesan);



    el.timerPesan = setTimeout(function() {

        el.textContent = "";

    }, 2800);

}



// Mengurangi bintang kalau cukup dan pemain setuju

function bayar(harga, nama, idPesan) {



    if (dataToko.bintang < harga) {



        tampilPesanToko(

            idPesan,

            "Bintangmu belum cukup, kurang " +

            (harga - dataToko.bintang).toLocaleString("id-ID") + " ⭐",

            false

        );



        return false;

    }



    if (!window.confirm("Beli " + nama + " dengan " + harga + " ⭐?")) {

        return false;

    }



    dataToko.bintang -= harga;



    return true;

}



function efekMenangAktif() {



    return DAFTAR_EFEK.find(function(e) {

        return e.id === dataToko.efekPakai;

    }) || DAFTAR_EFEK[0];

}



// ----- Panel Toko -----



function bukaToko() {



    renderToko();



    document.getElementById("toko-pesan").textContent = "";

    document.getElementById("toko-panel").style.display = "block";

}



function tutupToko() {



    document.getElementById("toko-panel").style.display = "none";

}



function renderDaftarToko(jenis) {



    const daftar = DAFTAR_EFEK;

    const dimiliki = dataToko[jenis];

    const dipakaiId = dataToko.efekPakai;



    document.getElementById("toko-" + jenis).innerHTML = daftar.map(function(item) {



        const punya = dimiliki.includes(item.id);

        const dipakai = dipakaiId === item.id;



        const status = dipakai

            ? "✔ Dipakai"

            : punya ? "Pakai" : "⭐ " + item.harga;



        const contoh = '<div class="toko-emoji">' + item.ikon + '</div>';



        return '<div class="toko-item' + (dipakai ? " dipakai" : "") +

               (punya ? "" : " belum") + '" ' +

               'onclick="klikItemToko(\'' + jenis + '\',\'' + item.id + '\')">' +

               contoh +

               '<b>' + item.nama + '</b>' +

               '<small class="toko-status">' + status + '</small>' +

               '</div>';



    }).join("");

}



function renderToko() {



    perbaruiSaldo();




    renderDaftarToko("efek");

}



function klikItemToko(jenis, id) {



    const daftar = DAFTAR_EFEK;



    const item = daftar.find(function(x) { return x.id === id; });



    if (!item) return;



    if (!dataToko[jenis].includes(id)) {



        if (!bayar(item.harga, item.nama, "toko-pesan")) return;



        dataToko[jenis].push(id);

    }



    dataToko.efekPakai = id;



    simpanToko();

    renderToko();



    tampilPesanToko("toko-pesan", item.nama + " dipakai!", true);

}



// ----- Membuka karakter -----



// Memberi tanda kunci dan harga pada kartu karakter

function perbaruiKartuKarakter() {



    perbaruiSaldo();



    document.querySelectorAll(".character-option").forEach(function(kartu) {



        const gambar = kartu.querySelector("img");



        if (!gambar) return;



        const nama = gambar.alt.toLowerCase();

        const terkunci = !karakterTerbuka(nama);



        kartu.classList.toggle("terkunci", terkunci);



        let label = kartu.querySelector(".harga-karakter");



        if (!label) {

            label = document.createElement("div");

            label.className = "harga-karakter";

            kartu.appendChild(label);

        }



        label.textContent = terkunci

            ? "🔒 ⭐ " + (HARGA_KARAKTER[nama] || 0).toLocaleString("id-ID")

            : "";

    });

}



function cobaBukaKarakter(nama) {



    const harga = HARGA_KARAKTER[nama];



    if (harga === undefined) return false;



    const namaTampil = nama.charAt(0).toUpperCase() + nama.slice(1);



    if (!bayar(harga, "karakter " + namaTampil, "karakter-pesan")) return false;



    dataToko.karakter.push(nama);



    simpanToko();

    perbaruiKartuKarakter();



    tampilPesanToko("karakter-pesan", namaTampil + " berhasil dibuka! 🎉", true);



    return true;

}



perbaruiSaldo();


function bacaKarakterTersimpan() {

    try {

        const tersimpan = localStorage.getItem("selectedCharacter");

        // DIUBAH: hanya karakter yang sudah dibuka
        if (DAFTAR_KARAKTER.includes(tersimpan) && karakterTerbuka(tersimpan)) {
            return tersimpan;
        }

    } catch (e) {
        console.warn("Penyimpanan karakter tidak tersedia.");
    }

    return "rubah";
}

hewan.dataset.character = bacaKarakterTersimpan();

let selectedCharacter = hewan.dataset.character;


// =============================================
// BACKGROUND PERMAINAN
// =============================================

const backgrounds = {
    0: "url('images/background/bg-semi.png')",
    1: "url('images/background/bg-gugur.png')",
    2: "url('images/background/bg-dingin.png')",
    3: "url('images/background/bg-gurun.png')",
    4: "url('images/background/bg-senja.png')",
    5: "url('images/background/bg-malam.png')"
};

let backgroundIndex = 0;
let backgroundPositionX = 0;

board.style.backgroundImage = backgrounds[0];
board.style.backgroundSize = "cover";
board.style.backgroundPosition = "0px bottom";
board.style.backgroundRepeat = "repeat-x";


// >>> DITAMBAH: pergantian latar dengan efek memudar

// Semua gambar latar dimuat di awal supaya tidak berkedip
const gambarLatar = Object.values(backgrounds).map(function(latar) {

    const img = new Image();

    // Mengambil alamat file dari tulisan url('...')
    img.src = latar.slice(5, -2);

    return img;
});

// Lapisan untuk latar baru, berada di belakang hewan dan rintangan
const lapisanPudar = document.createElement("div");

lapisanPudar.id = "bg-fade";

board.prepend(lapisanPudar);

function gantiLatar(index) {

    lapisanPudar.style.backgroundImage = backgrounds[index];

    lapisanPudar.style.backgroundPosition =
        backgroundPositionX + "px bottom";

    lapisanPudar.classList.add("memudar");
}

// Setelah memudar selesai, latar baru menjadi latar utama
lapisanPudar.addEventListener("animationend", function() {

    board.style.backgroundImage = lapisanPudar.style.backgroundImage;

    lapisanPudar.classList.remove("memudar");
});
// <<< DITAMBAH


// =============================================
// BGM / MUSIK LATAR
// =============================================

function startBgm() {

    if (!isMoving || isPaused) return; // DIUBAH

    audio_bgm.play().catch(function() {});
}

function removeBgmFallback() {

    ["keydown", "mousedown", "touchstart"].forEach(function(evt) {
        window.removeEventListener(evt, startBgm);
    });
}

function stopBgm() {

    audio_bgm.pause();
    audio_bgm.currentTime = 0;

    removeBgmFallback();
}

["keydown", "mousedown", "touchstart"].forEach(function(evt) {
    window.addEventListener(evt, startBgm);
});

window.addEventListener("keydown", function(e) {

    // DIUBAH: tombol M sama dengan tombol suara di layar
    if ((e.key === "m" || e.key === "M") && !e.repeat) {
        toggleSuara();
    }
});


// =============================================
// SOUND LOMPAT
// =============================================

const JUMP_SOUND_START = 0;

let jumpCtx = null;
let jumpBuffer = null;
let jumpOffset = 0;
let jumpSource = null;


function findSilenceEnd(buffer) {

    const data = buffer.getChannelData(0);
    const threshold = 0.02;

    for (let i = 0; i < data.length; i++) {

        if (Math.abs(data[i]) > threshold) {
            return Math.max(0, (i / buffer.sampleRate) - 0.005);
        }
    }

    return 0;
}


function setupJumpSound() {

    const AC = window.AudioContext || window.webkitAudioContext;

    if (!AC) return;

    try {

        jumpCtx = new AC({
            latencyHint: "interactive"
        });

        fetch(audio_jump.src)
            .then(function(response) {
                if (!response.ok) {
                    throw new Error("File suara tidak ditemukan.");
                }

                return response.arrayBuffer();
            })
            .then(function(buffer) {
                return jumpCtx.decodeAudioData(buffer);
            })
            .then(function(decoded) {

                jumpBuffer = decoded;
                jumpOffset = findSilenceEnd(decoded);

                console.log("Sound lompat siap.");

            })
            .catch(function() {

                jumpCtx = null;

                console.warn("Memakai audio lompat cadangan.");
            });

    } catch (e) {

        jumpCtx = null;
    }
}

setupJumpSound();


["keydown", "mousedown", "touchstart"].forEach(function(evt) {

    window.addEventListener(evt, function() {

        if (jumpCtx && jumpCtx.state === "suspended") {
            jumpCtx.resume();
        }
    });
});

audio_jump.preload = "auto";

audio_jump.onerror = function() {
    console.error("File sound lompat tidak ditemukan: " + audio_jump.src);
};

audio_jump.load();


function stopJumpSound() {

    if (jumpSource) {

        try {
            jumpSource.stop();
        } catch (e) {}

        jumpSource = null;
    }

    audio_jump.pause();
}


function playJumpSound() {

    if (!isMoving || suaraMati) return; // DIUBAH

    if (jumpCtx && jumpBuffer) {

        if (jumpCtx.state === "suspended") {
            jumpCtx.resume();
        }

        stopJumpSound();

        jumpSource = jumpCtx.createBufferSource();

        jumpSource.buffer = jumpBuffer;
        jumpSource.connect(jumpCtx.destination);

        jumpSource.start(0, jumpOffset + JUMP_SOUND_START);

    } else {

        audio_jump.currentTime = JUMP_SOUND_START;

        audio_jump.play().catch(function() {});
    }
}


// =============================================
// HEWAN GOSONG
// =============================================

const GOSONG_IMAGES = {
    panda: "images/hewan/panda-gosong.png",
    kucing: "images/hewan/kucing-gosong.png",
    kelinci: "images/hewan/kelinci-gosong.png"
};

const gosongAda = {};

Object.keys(GOSONG_IMAGES).forEach(function(nama) {

    const img = new Image();

    img.onload = function() {
        gosongAda[nama] = true;
        console.log("Gambar gosong OK: " + img.src);
    };

    img.onerror = function() {
        gosongAda[nama] = false;
        console.warn("Gambar gosong tidak ditemukan: " + img.src);
    };

    img.src = GOSONG_IMAGES[nama];
});

const BURN_DELAY = 300;
const BURN_FADE = 600;


let timerGosong = [];   // DITAMBAH

function makeHewanBurnt() {

    const karakter = hewan.dataset.character || "rubah";

    timerGosong.push(setTimeout(function() {   // DIUBAH

        if (gosongAda[karakter]) {

            const burnt = document.createElement("div");

            burnt.style.position = "absolute";
            burnt.style.top = "0";
            burnt.style.left = "0";
            burnt.style.width = "100%";
            burnt.style.height = "100%";

            burnt.style.background =
                "url('" + GOSONG_IMAGES[karakter] + "') no-repeat";

            burnt.style.backgroundSize = "100% 100%";
            burnt.style.pointerEvents = "none";
            burnt.style.opacity = "0";

            burnt.style.transition =
                "opacity " + BURN_FADE + "ms ease-in";

            hewan.appendChild(burnt);

            void burnt.offsetWidth;

            burnt.style.opacity = "1";

            timerGosong.push(setTimeout(function() {   // DIUBAH

                hewan.style.setProperty("animation", "none", "important");
                hewan.style.setProperty("background", "none", "important");

            }, BURN_FADE));   // DIUBAH

        } else {

            hewan.style.transition =
                "filter " + BURN_FADE + "ms ease-in";

            hewan.style.filter = "sepia(1) brightness(0.3)";
        }

    }, BURN_DELAY));   // DIUBAH
}


// =============================================
// SKOR TERTINGGI (DITAMBAH)
// =============================================

// Apakah permainan (atau pilihan di menu) memakai 1 nyawa?
function modeSatuNyawa() {

    if (gameStarted) return nyawaMaks === NYAWA_TUNGGAL;

    return opsiNyawaTunggal || (opsiMisi && misiTerpilih === "nekat");
}

// Rekor 1 nyawa dipisah dari rekor 3 nyawa
function kunciSkor() {
    return modeSatuNyawa() ? "highScoreSatu" : "highScore";
}

function bacaSkorTertinggi() {

    try {
        return parseInt(localStorage.getItem(kunciSkor())) || 0;
    } catch (e) {
        return skorTertinggiSementara;
    }
}

let skorTertinggiSementara = 0;

function tampilkanSkorTertinggi() {

    const teks = bacaSkorTertinggi().toLocaleString("id-ID");

    document.getElementById("menu_high_score").textContent = teks;
    document.getElementById("high_score").textContent = teks;
    document.getElementById("start_high_score").textContent = teks; // DITAMBAH
}

// Menyimpan skor kalau lebih besar dari rekor lama
function catatSkor(skor) {

    const rekorBaru = skor > bacaSkorTertinggi();

    if (rekorBaru) {

        skorTertinggiSementara = skor;

        try {
            localStorage.setItem(kunciSkor(), skor);
        } catch (e) {
            console.warn("Skor tertinggi tidak dapat disimpan.");
        }
    }

    document.getElementById("new-record").style.display =
        rekorBaru ? "block" : "none";

    tampilkanSkorTertinggi();
}

tampilkanSkorTertinggi();


// =============================================
// TOMBOL PAUSE (DITAMBAH)
// =============================================

let isPaused = false;

const tombolPause = document.getElementById("pause-button");
const layarPause = document.getElementById("pause-screen");

function pauseGame() {

    if (!isMoving || isPaused) return;

    isPaused = true;

    // Menghentikan animasi lari, bintang, ledakan, dan kelelawar
    board.classList.add("dijeda");

    layarPause.style.display = "flex";
    tombolPause.style.display = "none";

    audio_bgm.pause();
    stopJumpSound();
}

function resumeGame() {

    // DIUBAH: tombol P/Esc tidak berlaku di layar menang
    if (!isPaused || sebelumMenu || sudahMenang) return;

    isPaused = false;

    board.classList.remove("dijeda");

    layarPause.style.display = "none";
    tombolPause.style.display = "block";

    // Supaya tombol Spasi tidak menekan tombol lagi
    if (document.activeElement) document.activeElement.blur();

    startBgm();
}

// Tombol P atau Esc untuk jeda dan lanjut
window.addEventListener("keydown", function(e) {

    if (e.repeat) return;

    if (e.code === "KeyP" || e.code === "Escape") {

        if (isPaused) {
            resumeGame();
        } else {
            pauseGame();
        }
    }
});


// =============================================
// BACKGROUND BERGERAK DAN SCORE
// =============================================

let timerLatar = null; // DITAMBAH

function setBackgroundMoving() {

    if (!isMoving) return;

    timerLatar = setTimeout(function() { // DIUBAH

        if (!isMoving) return;

        // DITAMBAH: saat pause, tunggu tanpa bergerak
        if (isPaused) {
            setBackgroundMoving();
            return;
        }

        backgroundPositionX -= 2 * pengaliKecepatan; // DIUBAH

        board.style.backgroundPosition =
            backgroundPositionX + "px bottom";

        // DITAMBAH: latar baru ikut bergerak
        lapisanPudar.style.backgroundPosition =
            board.style.backgroundPosition;


        let score =
            parseInt(document.getElementById("score").textContent) || 0;

        score++;

        document.getElementById("score").textContent = score;

        updateChallengeProgress();

        // DITAMBAH: misi Nekat Bertahan dihitung dari skor
        if (opsiMisi && misiTerpilih === "nekat") cekMisi();


        const key = Math.floor(score / 3000) % 6;

        if (key !== backgroundIndex) {

            backgroundIndex = key;

            gantiLatar(backgroundIndex); // DIUBAH

            ubahMusimRintangan(); // DITAMBAH: rintangan ikut ganti musim
        }

        setBackgroundMoving();

    }, 3);
}


// =============================================
// MEMULAI PERMAINAN
// =============================================

function startGame(event) {

    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    if (gameStarted) return;

    if (selectedMode === "challenge" && !selectedChallenge) {
        alert("Silakan pilih tingkat tantangan terlebih dahulu!");
        return;
    }

    // DITAMBAH: kalau menu dibuka dari Ganti Mode,
    // permainan lama direset dulu
    if (sebelumMenu) {

        resetGame();

        ["keydown", "mousedown", "touchstart"].forEach(function(evt) {
            window.addEventListener(evt, startBgm);
        });
    }

    // DITAMBAH: nyawa dan kecepatan sesuai Pengaturan Tambahan
    terapkanPengaturanTambahan();

    // DITAMBAH: hewan baru hidup lagi saat permainan dimulai
    resetHewan();

    // DIPINDAH: latar baru kembali ke awal saat permainan dimulai,
    // jadi di menu Ganti Mode latar terakhir tetap tampil
    backgroundIndex = 0;
    backgroundPositionX = 0;
    lapisanPudar.classList.remove("memudar"); // DITAMBAH
    board.style.backgroundImage = backgrounds[0];
    board.style.backgroundPosition = "0px bottom";

    // DITAMBAH: pastikan layar pembuka sudah hilang
    sembunyikanLayarAwal();

    gameStarted = true;
    isMoving = true;

    document.getElementById("mode-menu").style.display = "none";

    if (selectedMode === "challenge") {

        document.getElementById("challenge-hud").style.display = "block";

        updateChallengeProgress();

    } else {

        document.getElementById("challenge-hud").style.display = "none";
    }

    tombolPause.style.display = "block"; // DITAMBAH

    tampilkanHudMisi(); // DITAMBAH

    startBgm();
    setBackgroundMoving();
    startBoxMovement();

    // DITAMBAH: putaran waktu untuk Nyaris dan Perisai
    mulaiPutaranEfek();
}


// =============================================
// EFFECT EXPLODE
// =============================================

// >>> DIUBAH: ledakan muncul di tengah hewan dan ikut geraknya
const GESER_LEDAKAN_X = 0;   // positif = ke kanan
const GESER_LEDAKAN_Y = 0;   // positif = ke atas

function show_explode() {

    const explode = document.createElement("div");

    explode.className = "explode";

    area.appendChild(explode);

    function ikutiHewan() {

        if (!explode.isConnected) return;

        const kotakHewan = hewan.getBoundingClientRect();
        const kotakArea = area.getBoundingClientRect();

        const tengahX =
            kotakHewan.left + kotakHewan.width / 2 - kotakArea.left;

        const tengahY =
            kotakArea.bottom - kotakHewan.top - kotakHewan.height / 2;

        explode.style.left =
            (tengahX - explode.offsetWidth / 2 + GESER_LEDAKAN_X) + "px";

        explode.style.bottom =
            (tengahY - explode.offsetHeight / 2 + GESER_LEDAKAN_Y) + "px";

        requestAnimationFrame(ikutiHewan);
    }

    ikutiHewan();

    explode.addEventListener("animationend", function() {
        explode.remove();
    });
}
// <<< DIUBAH


// =============================================
// SISTEM KOIN / BINTANG
// =============================================

function createCoin(box, bottom, marginLeft) {

    const coin = document.createElement("div");

    coin.className = "coin_sprite";

    coin.style.marginLeft =
        (parseInt(box.style.marginLeft) + marginLeft) + "px";

    coin.style.bottom = (bottom + 55) + "px";

    area.appendChild(coin);

    moveCoin(coin);
}


function moveCoin(coin) {

    function move() {

        if (!isMoving || !coin.isConnected) return;

        // DITAMBAH: saat pause, tunggu tanpa bergerak
        if (isPaused) {
            setTimeout(move, 50);
            return;
        }

        const posisiKoin =
            parseFloat(coin.style.marginLeft) - 2 * pengaliKecepatan; // DIUBAH

        coin.style.marginLeft = posisiKoin + "px";


        if (posisiKoin < -100) {

            coin.remove();

            return;
        }


        const hewanRect = hewan.getBoundingClientRect();
        const coinRect = coin.getBoundingClientRect();

        const terkena =
            hewanRect.left < coinRect.right &&
            hewanRect.right > coinRect.left &&
            hewanRect.top < coinRect.bottom &&
            hewanRect.bottom > coinRect.top;

        if (terkena) {

            document.getElementById("coin").innerHTML =
                (parseInt(document.getElementById("coin").innerHTML) || 0) + 1;

            tambahBintangTotal(1); // DITAMBAH: masuk tabungan bintang

            // DITAMBAH: cek bonus nyawa
            cekBonusNyawa(
                parseInt(document.getElementById("coin").innerHTML)
            );

            audio_coin.currentTime = 0;
            audio_coin.play().catch(function() {});

            coin.remove();

        } else {

            setTimeout(move, 3);
        }
    }

    move();
}


// =============================================
// BOX / RINTANGAN
// =============================================

function createBox() {

    const box = document.createElement("div");

    box.className = "box";

    box.style.marginLeft = "1400px";
    box.style.bottom = "55px";

    area.appendChild(box);

    moveBox(box);


    if (Math.random() < 0.4) {

        createCoin(box, 10, -170);
        createCoin(box, 10, -120);
        createCoin(box, 10, -70);

        createCoin(box, 80, -30);
        createCoin(box, 120, 30);
        createCoin(box, 80, 90);

        createCoin(box, 10, 120);
        createCoin(box, 10, 170);
        createCoin(box, 10, 220);
    }

    mungkinMunculkanPerisai(box); // DITAMBAH
}


// =============================================
// KELELAWAR TERBANG (DITAMBAH)
// =============================================

const PELUANG_KELELAWAR = 0.4;   // 0 = tidak ada, 1 = selalu
const SKOR_MUNCUL_KELELAWAR = 300;
const TERBANG_RENDAH = 65;       // harus dilompati
const TERBANG_TINGGI = 185;      // jangan lompat
const KECEPATAN_KELELAWAR = 3;   // kotak = 2, makin besar makin cepat
const AYUNAN_KELELAWAR = 10;     // naik turun saat terbang

// DIUBAH: kelelawar memakai file gambar.
// Gambar dimuat di awal supaya kepakannya tidak berkedip
const FRAME_KELELAWAR = [1, 2, 3, 4].map(function(nomor) {

    const img = new Image();

    img.src = "images/obstacle/kelelawar_" + nomor + ".png";

    img.onerror = function() {
        console.warn("Gambar tidak ditemukan: " + img.src);
    };

    return img;
});

// Bagian dalam kelelawar: gambar + 3 garis angin dari CSS
const ISI_KELELAWAR = `
    <div class="gambar-kelelawar"></div>
    <div class="angin"><span></span><span></span><span></span></div>
`;

function createBat() {

    const bat = document.createElement("div");

    // Memakai class "box" juga supaya gerak dan tabrakannya sama
    bat.className = "box bat";
    bat.innerHTML = ISI_KELELAWAR; // DIUBAH

    const rendah = Math.random() < 0.5;

    // DIUBAH: karena lebih cepat, kelelawar mulai dari lebih jauh
    // supaya tidak menyusul rintangan di depannya
    const rintangan = document.querySelectorAll(".box:not(.terpental)"); // DIUBAH

    const posisiDepan = rintangan.length > 0
        ? parseInt(rintangan[rintangan.length - 1].style.marginLeft)
        : 0;

    const posisiAwal = Math.max(
        window.innerWidth,
        100 + (posisiDepan - 100) * KECEPATAN_KELELAWAR / 2 + 600
    );

    // Tinggi dasar disimpan untuk gerak naik turun
    bat.dataset.tinggi = rendah ? TERBANG_RENDAH : TERBANG_TINGGI;

    bat.style.marginLeft = Math.round(posisiAwal) + "px";
    bat.style.bottom = bat.dataset.tinggi + "px";

    area.appendChild(bat);

    moveBox(bat);
}

// Memilih rintangan berikutnya: kotak atau kelelawar
function createObstacle() {

    const skor =
        parseInt(document.getElementById("score").textContent) || 0;

    if (skor >= SKOR_MUNCUL_KELELAWAR && Math.random() < PELUANG_KELELAWAR) {
        createBat();
    } else if (skor >= SKOR_MUNCUL_MUSIM && Math.random() < PELUANG_MUSIM) {
        createObstacleMusim(); // DIUBAH: rintangan khas tiap musim
    } else {
        createBox();
    }
}


// =============================================
// CEK TABRAKAN
// =============================================

// >>> DITAMBAH: area tabrakan dipersempit, bagian kosong
// di sekitar gambar hewan dan kotak tidak ikut dihitung

// DIUBAH: kotak tabrakan dipisah jadi fungsi sendiri, supaya
// dipakai juga untuk mendeteksi "Nyaris!"
function hitboxHewan() {

    const d = hewan.getBoundingClientRect();

    return {
        left:   d.left + d.width * 0.25,    // ekor
        right:  d.right - d.width * 0.18,   // depan
        top:    d.top + d.height * 0.15,    // kepala
        bottom: d.bottom - d.height * 0.08  // kaki
    };
}

function hitboxRintangan(box) {

    const b = box.getBoundingClientRect();

    // Untuk kelelawar hanya badannya yang dihitung,
    // sayap dan garis angin tidak ikut
    if (box.classList.contains("bat")) {

        return {
            left:   b.left + b.width * 0.36,
            right:  b.right - b.width * 0.36,
            top:    b.top + b.height * 0.385,
            bottom: b.bottom - b.height * 0.2
        };
    }

    // DITAMBAH: rintangan musim, tepinya membulat jadi dipersempit
    // sebanding dengan ukurannya (sama seperti kotak pink)
    if (box.classList.contains("musim")) {

        return {
            left:   b.left + b.width * 0.14,
            right:  b.right - b.width * 0.14,
            top:    b.top + b.height * 0.2,
            bottom: b.bottom - b.height * 0.12
        };
    }

    return {
        left:   b.left + 10,
        right:  b.right - 10,
        top:    b.top + 12,
        bottom: b.bottom - 10
    };
}

function cekTabrakan(a, r) {

    return (
        a.left < r.right &&
        a.right > r.left &&
        a.top < r.bottom &&
        a.bottom > r.top
    );
}
// <<< DITAMBAH


// =============================================
// MENGGERAKKAN BOX
// =============================================

function moveBox(box) {

    function move() {

        if (!isMoving || !box.isConnected) return;

        // DITAMBAH: rintangan yang sedang terpental tidak bergerak lagi
        if (box.classList.contains("terpental")) return;

        // DITAMBAH: saat pause, tunggu tanpa bergerak
        if (isPaused) {
            setTimeout(move, 50);
            return;
        }

        // DIUBAH: kelelawar lebih cepat dan terbang meliuk
        const kelelawar = box.classList.contains("bat");

        const langkah = kelelawar
            ? KECEPATAN_KELELAWAR
            : 2;

        const posisiBox =
            parseFloat(box.style.marginLeft) - langkah * pengaliKecepatan; // DIUBAH

        box.style.marginLeft = posisiBox + "px";

        if (kelelawar) {
            box.style.bottom =
                (Number(box.dataset.tinggi) +
                 Math.sin(posisiBox / 55) * AYUNAN_KELELAWAR) + "px";
        }


        if (posisiBox < -100) {

            box.remove();

            return;
        }


        // >>> DIUBAH: kotak tabrakan dihitung sekali, dipakai untuk
        // tabrakan dan untuk mendeteksi "Nyaris!"
        const kotakA = hitboxHewan();
        const kotakR = hitboxRintangan(box);

        const terkena = cekTabrakan(kotakA, kotakR);
        // <<< DIUBAH

        // DITAMBAH: perisai menahan satu tabrakan, rintangan terpental
        if (terkena && perisaiAktif) {

            pecahPerisai(box);

            return;
        }

        // DITAMBAH: sesaat setelah perisai pecah, rintangan lewat begitu saja
        if (terkena && kebal()) {

            setTimeout(move, 3);

            return;
        }

        // DITAMBAH: lolos tipis dari rintangan
        if (!terkena) cekNyaris(box, kotakA, kotakR);

        if (terkena) {

            nyawa--;

            kombo = 0; // DITAMBAH: kombo putus kalau terkena

            misiKehilanganNyawa(); // DITAMBAH

            updateLives();

            box.remove();

            // >>> DIUBAH: posisi ledakan dihitung dari posisi hewan
            show_explode();
            // <<< DIUBAH

            // DITAMBAH: layar bergetar dan kedip putih
            efekKena(nyawa <= 0);

            // >>> DITAMBAH: hewan berkedip kalau masih punya nyawa
            if (nyawa > 0) {
                hewan.animate(
                    [{ opacity: 1 }, { opacity: 0.3 }, { opacity: 1 }],
                    { duration: 220, iterations: 4 }
                );
            }
            // <<< DITAMBAH

            // DIUBAH: ledakan biasa hanya saat nyawa masih ada
            if (nyawa > 0) {
                audio_explosion.currentTime = 0;
                audio_explosion.play().catch(function() {});
            }


            if (nyawa <= 0) {

                const gameOverBox =
                    document.getElementById("game-over");

                gameOverBox.style.display = "block";

                gameOverBox.animate(
                    [{ opacity: 0 }, { opacity: 1 }],
                    {
                        duration: 500,
                        delay: 800,
                        fill: "backwards"
                    }
                );


                document.getElementById("final_score").innerHTML =
                    parseInt(document.getElementById("score").innerHTML); // DIUBAH: tanpa +1, sama dengan skor di layar


                hewan.style.animationPlayState = "paused";

                isMoving = false;

                // DITAMBAH: simpan skor dan sembunyikan tombol pause
                catatSkor(
                    parseInt(document.getElementById("final_score").textContent)
                );
                tombolPause.style.display = "none";

                // DITAMBAH: bintang yang didapat di permainan ini
                document.getElementById("go_bintang").textContent =
                    parseInt(document.getElementById("coin").textContent) || 0;

                makeHewanBurnt();

                stopBgm();
                stopJumpSound();


                // DIUBAH: satu suara ledakan sekaligus suara kalah
                audio_explosion.pause();
                audio_kalah.currentTime = 0;
                audio_kalah.play().catch(function() {});
            }

        } else {

            setTimeout(move, 3);
        }
    }

    move();
}


// =============================================
// MEMULAI PERGERAKAN BOX
// =============================================

// >>> DIUBAH: memunculkan kotak dan kelelawar, bisa di-pause
let timerRintangan = null;

function startBoxMovement() {

    createBox();

    timerRintangan = setInterval(function() {

        if (!isMoving) {
            clearInterval(timerRintangan);
            return;
        }

        if (isPaused) return;

        const boxes = document.querySelectorAll(".box:not(.terpental)"); // DIUBAH

        // Kalau rintangan habis, buat yang baru
        if (boxes.length === 0) {
            createObstacle();
            return;
        }

        const lastBoxPosition =
            parseInt(boxes[boxes.length - 1].style.marginLeft);

        // Dibatasi 900 supaya jarak antar rintangan tidak terlalu rapat
        if (lastBoxPosition <= Math.max(300, Math.min(window.innerWidth - 500, 900))) {
            createObstacle();
        }

    }, 20);
}
// <<< DIUBAH


// =============================================
// FUNGSI LOMPAT
// =============================================

// >>> DIUBAH: lompatan memakai gerak melengkung (parabola)
const POSISI_TANAH = 55;     // sama dengan bottom #hewan di CSS
const TINGGI_LOMPAT = 145;   // makin besar, makin tinggi
const DURASI_LOMPAT = 750;   // milidetik, makin besar makin lambat
let frameLompat = null;      // DITAMBAH: untuk membatalkan lompatan

function jump() {

    if (!isMoving || isPaused) return; // DIUBAH

    if (isJumping) return;

    isJumping = true;

    playJumpSound();

    hewan.classList.add("freeze");

    // DIUBAH: waktu lompat tidak dihitung saat pause
    let waktuSebelum = null;
    let lamaLompat = 0;

    function gerakLompat(waktu) {

        if (waktuSebelum !== null && !isPaused) {
            lamaLompat += waktu - waktuSebelum;
        }

        waktuSebelum = waktu;

        // p berjalan dari 0 (mulai) sampai 1 (mendarat)
        const p = Math.min(lamaLompat / DURASI_LOMPAT, 1);

        // Naik cepat, melambat di puncak, lalu turun
        const tinggi = 4 * TINGGI_LOMPAT * p * (1 - p);

        hewan.style.bottom = (POSISI_TANAH + tinggi) + "px";

        if (p < 1) {

            frameLompat = requestAnimationFrame(gerakLompat); // DIUBAH

        } else {

            isJumping = false;

            if (isMoving) {
                hewan.classList.remove("freeze");
            }
        }
    }

    frameLompat = requestAnimationFrame(gerakLompat); // DIUBAH
}
// <<< DIUBAH


// =============================================
// LOMPAT DENGAN KLIK
// =============================================

area.style.pointerEvents = "auto";


// =============================================
// LOMPAT DENGAN TOMBOL SPASI
// =============================================

window.addEventListener("keydown", function(e) {

    if (e.code === "Space") {

        e.preventDefault();

        jump();
    }
});


// =============================================
// GAME OVER DAN RETRY
// =============================================

// >>> DIUBAH: permainan direset tanpa memuat ulang halaman

// >>> DITAMBAH: menghidupkan lagi hewan yang gosong
function resetHewan() {

    // Batalkan lompatan dan efek gosong yang masih berjalan
    cancelAnimationFrame(frameLompat);
    isJumping = false;

    timerGosong.forEach(clearTimeout);
    timerGosong = [];

    // Hentikan efek kedip
    hewan.getAnimations().forEach(function(anim) {
        if (!anim.animationName) anim.cancel();
    });

    // Hapus gambar gosong dan kembalikan posisi serta animasi
    hewan.innerHTML = "";
    hewan.removeAttribute("style");
    hewan.classList.remove("freeze");
}
// <<< DITAMBAH


// Mengembalikan keadaan permainan (hewan tidak ikut direset)
function resetGame() {

    tutupMenuGantiMode(); // DITAMBAH

    tutupLayarMenang(); // DITAMBAH
    sudahMenang = false;

    isMoving = false;
    gameStarted = false;

    // DITAMBAH: bersihkan timer dan keadaan pause
    clearTimeout(timerLatar);
    clearInterval(timerRintangan);

    isPaused = false;
    board.classList.remove("dijeda");
    layarPause.style.display = "none";
    tombolPause.style.display = "none";

    if (document.activeElement) document.activeElement.blur();

    // Hentikan semua suara
    stopBgm();
    stopJumpSound();

    audio_explosion.pause();
    audio_kalah.pause();          // DIUBAH
    audio_kalah.currentTime = 0;  // DIUBAH

    hentikanEfekKena(); // DITAMBAH
    resetFiturBaru();   // DITAMBAH: Perisai dan Nyaris kembali ke awal

    // Hapus kotak, bintang, ledakan, dan item perisai
    document.querySelectorAll(".box, .coin_sprite, .explode, .pesan-bonus, .popup-skor, .item-perisai")
        .forEach(function(item) {
            item.remove();
        });

    // Nyawa, skor, dan bintang
    terapkanPengaturanTambahan(); // DIUBAH: nyawa awal bisa 3 atau 1

    document.getElementById("score").textContent = "0";
    document.getElementById("coin").textContent = "0";

    document.getElementById("misi-hud").style.display = "none"; // DITAMBAH

    // Tantangan
    challengeCompleted = false;
    document.getElementById("challenge-notice").style.display = "none";
    document.getElementById("challenge-progress-fill").style.width = "0%";

    // Tutup tampilan game over
    closeCharacter();
    document.getElementById("game-over").style.display = "none";
}


// Retry: langsung main lagi dengan mode yang sama
function retryGame() {

    resetGame();

    // Musik bisa dinyalakan lagi lewat klik atau tombol
    ["keydown", "mousedown", "touchstart"].forEach(function(evt) {
        window.addEventListener(evt, startBgm);
    });

    startGame();
}


// >>> DIUBAH: Ganti Mode hanya membuka menu. Permainan baru
// direset saat tombol Mulai Bermain ditekan, jadi bisa dibatalkan

// Menyimpan keadaan sebelum menu dibuka (null = tidak dari Ganti Mode)
let sebelumMenu = null;

// Ganti Mode: membuka menu pilihan mode
function backToMenu() {

    // Skor dari permainan yang dijeda tetap dicatat
    if (nyawa > 0) {
        catatSkor(
            parseInt(document.getElementById("score").textContent) || 0
        );
    }

    const hud = document.getElementById("challenge-hud");

    sebelumMenu = {
        mode: selectedMode,
        level: selectedChallenge,
        selesai: challengeCompleted,
        hud: hud.style.display,
        pause: isPaused,
        menang: sudahMenang // DITAMBAH
    };

    // Supaya pilihan mode bisa diklik
    gameStarted = false;

    // Hentikan suara kalah
    audio_kalah.pause(); // DIUBAH
    audio_menang.pause(); // DITAMBAH

    if (document.activeElement) document.activeElement.blur();

    closeCharacter();
    document.getElementById("game-over").style.display = "none";
    document.getElementById("challenge-notice").style.display = "none";
    layarPause.style.display = "none";
    tombolPause.style.display = "none";
    hud.style.display = "none";
    layarMenang.style.display = "none"; // DITAMBAH

    // Menyembunyikan rintangan dan bintang di belakang menu
    board.classList.add("di-menu");

    document.getElementById("mode-menu").style.display = "flex";

    // Menu selalu terbuka dari bagian paling atas
    document.querySelector(".mode-box").scrollTop = 0;
}


// Tombol silang: batal dan kembali ke layar sebelumnya
function closeModeMenu() {

    // DIUBAH: kalau menu dibuka dari layar pembuka, kembali ke sana
    if (!sebelumMenu) {

        if (!gameStarted) tampilkanLayarAwal();

        return;
    }

    const lama = sebelumMenu;

    // Kembalikan pilihan mode dan level seperti sebelumnya
    gameStarted = false;
    selectMode(lama.mode);

    selectedChallenge = lama.level;
    challengeCompleted = lama.selesai;

    document.querySelectorAll(".challenge-option")
        .forEach(function(item, i) {
            item.classList.toggle(
                "active",
                Object.keys(daftarTantangan)[i] === lama.level
            );
        });

    gameStarted = true;

    tampilkanSkorTertinggi();

    tutupMenuGantiMode();

    document.getElementById("mode-menu").style.display = "none";
    document.getElementById("challenge-hud").style.display = lama.hud;

    if (lama.menang) {
        layarMenang.style.display = "flex"; // DITAMBAH
    } else if (lama.pause) {
        layarPause.style.display = "flex";
    } else {
        document.getElementById("game-over").style.display = "block";
    }
}


// Menghilangkan tanda bahwa menu dibuka dari Ganti Mode
function tutupMenuGantiMode() {

    sebelumMenu = null;

    board.classList.remove("di-menu");
}
// <<< DIUBAH
// <<< DIUBAH


// =============================================
// PILIH KARAKTER
// =============================================

function tandaiKarakterAktif() {

    document.querySelectorAll(".character-option").forEach(function(item) {

        const gambar = item.querySelector("img");

        if (!gambar) return;

        const nama = gambar.alt.toLowerCase();

        item.classList.toggle("active", nama === selectedCharacter);
    });
}


function showCharacter() {

    // DITAMBAH: tandai karakter yang sedang dipakai
    selectedCharacter = hewan.dataset.character;

    tandaiKarakterAktif();

    perbaruiKartuKarakter(); // DITAMBAH: tanda kunci dan harga

    document.getElementById("karakter-pesan").textContent = "";

    document.getElementById("character-panel").style.display = "block";
}


function selectCharacter(character, element) {

    if (!DAFTAR_KARAKTER.includes(character)) return;

    // DITAMBAH: karakter terkunci harus dibuka dulu dengan bintang
    if (!karakterTerbuka(character)) {

        if (!cobaBukaKarakter(character)) return;
    }

    selectedCharacter = character;

    document.querySelectorAll(".character-option").forEach(function(item) {
        item.classList.remove("active");
    });

    if (element) {
        element.classList.add("active");
    }
}


function applyCharacter() {

    // DITAMBAH: jaga-jaga, karakter terkunci tidak boleh dipakai
    if (!karakterTerbuka(selectedCharacter)) return;

    try {
        localStorage.setItem("selectedCharacter", selectedCharacter);
    } catch (e) {
        console.warn("Karakter tidak dapat disimpan.");
    }

    closeCharacter();

    hewan.dataset.character = selectedCharacter;

    tandaiHewanAwal(); // DITAMBAH
}


function closeCharacter() {

    document.getElementById("character-panel").style.display = "none";
}


// =============================================
// LAYAR PEMBUKA DAN CARA MAIN (DITAMBAH)
// =============================================

const layarAwal = document.getElementById("start-screen");

// Memberi bingkai pada hewan yang sedang dipilih
function tandaiHewanAwal() {

    document.querySelectorAll(".hewan-awal").forEach(function(item) {

        item.classList.toggle(
            "dipilih",
            item.dataset.nama === hewan.dataset.character
        );
    });
}

function tampilkanLayarAwal() {

    document.getElementById("mode-menu").style.display = "none";

    layarAwal.style.display = "flex";
    board.classList.add("di-awal");

    tandaiHewanAwal();
}

function sembunyikanLayarAwal() {

    layarAwal.style.display = "none";
    board.classList.remove("di-awal");
}

// Tombol Main
// Mengunci layar ke landscape (jalan di Android Chrome, perlu layar penuh).
// Di perangkat yang tidak mendukung, layar "putar HP" yang muncul.
function kunciLandscape() {

    try {

        const el = document.documentElement;

        const masukPenuh = el.requestFullscreen
            ? el.requestFullscreen()
            : Promise.resolve();

        Promise.resolve(masukPenuh)
            .then(function() {
                if (screen.orientation && screen.orientation.lock) {
                    return screen.orientation.lock("landscape");
                }
            })
            .catch(function() {});

    } catch (e) {}
}

// HP dalam posisi tegak: permainan dijeda sampai diputar
const layarTegak = window.matchMedia("(orientation: portrait) and (max-width: 700px)");

function cekOrientasi() {

    if (layarTegak.matches && isMoving && !isPaused && !sudahMenang) {
        pauseGame();
    }
}

if (layarTegak.addEventListener) {
    layarTegak.addEventListener("change", cekOrientasi);
}

function bukaMenuMode() {

    // Mencoba landscape otomatis hanya di layar sentuh kecil
    if (window.matchMedia("(pointer: coarse) and (max-width: 900px)").matches) {
        kunciLandscape();
    }


    sembunyikanLayarAwal();

    if (document.activeElement) document.activeElement.blur();

    document.getElementById("mode-menu").style.display = "flex";
    document.querySelector(".mode-box").scrollTop = 0;
}

function bukaCaraMain() {

    document.getElementById("howto-panel").style.display = "flex";
}

function tutupCaraMain() {

    document.getElementById("howto-panel").style.display = "none";
}

tandaiHewanAwal();


// =============================================
// LAYAR MENANG (DITAMBAH)
// =============================================

const layarMenang = document.getElementById("win-screen");

const WARNA_KONFETI = [
    "#F4A9C0", "#F2C96B", "#9FD6BA", "#9CC8EA", "#C3AEE6"
];

// Level setelah level sekarang (null kalau sudah Legenda)
function levelBerikutnya() {

    const urutan = Object.keys(daftarTantangan);

    return urutan[urutan.indexOf(selectedChallenge) + 1] || null;
}

function menang(teksMisi) {

    sudahMenang = true;
    menangDariMisi = !!teksMisi; // DITAMBAH: menang karena misi

    // DIUBAH: permainan hanya dijeda, tidak dihentikan
    isPaused = true;
    board.classList.add("dijeda");

    const skor =
        parseInt(document.getElementById("score").textContent) || 0;

    catatSkor(skor);

    // DIUBAH: musik dijeda, nanti lanjut dari bagian yang sama
    audio_bgm.pause();
    stopJumpSound();

    // DITAMBAH: bunyikan suara kemenangan
    audio_menang.currentTime = 0;
    audio_menang.play().catch(function() {});

    tombolPause.style.display = "none";

    // Rintangan dan bintang disembunyikan
    board.classList.add("menang");

    // Hewan melompat-lompat kegirangan
    hewan.animate(
        [
            { transform: "translateY(0)" },
            { transform: "translateY(-25px)" },
            { transform: "translateY(0)" }
        ],
        { duration: 600, iterations: Infinity, easing: "ease-in-out" }
    );

    // Isi tulisan di layar menang
    // DIUBAH: bisa menang karena misi (tanpa level tantangan)
    const tantangan = daftarTantangan[selectedChallenge];
    const berikut = teksMisi ? null : levelBerikutnya();

    document.getElementById("win-text").textContent = teksMisi
        ? teksMisi
        : berikut
            ? "Tantangan " + tantangan.nama + " berhasil diselesaikan!"
            : "Hebat! Level tertinggi berhasil kamu taklukkan!";

    document.getElementById("win-score").textContent =
        skor.toLocaleString("id-ID");

    document.getElementById("win-coin").textContent =
        document.getElementById("coin").textContent;

    document.getElementById("win-lives").textContent =
        "❤️".repeat(nyawa) + "🖤".repeat(Math.max(0, nyawaMaks - nyawa));

    // DIUBAH: tombol lanjut selalu ada
    document.getElementById("next-level-button").textContent = berikut
        ? "Lanjut ke " + daftarTantangan[berikut].nama + " ▶"
        : teksMisi
            ? "Lanjut Bermain ▶"
            : "Lanjut Bermain Bebas ▶";

    buatKonfeti();

    layarMenang.style.display = "flex";
}

function buatKonfeti() {

    const wadah = document.getElementById("konfeti");
    const efek = efekMenangAktif(); // DITAMBAH

    wadah.innerHTML = "";

    for (let i = 0; i < 50; i++) {

        const kertas = document.createElement("span");

        kertas.style.left = (Math.random() * 100) + "%";
        kertas.style.background =
            WARNA_KONFETI[i % WARNA_KONFETI.length];
        kertas.style.animationDelay = (-Math.random() * 3) + "s";
        kertas.style.animationDuration = (2 + Math.random() * 2) + "s";

        // DITAMBAH: efek menang dari toko (bintang, hati, bunga)
        if (efek.bentuk) {

            kertas.textContent = efek.bentuk[i % efek.bentuk.length];
            kertas.style.background = "transparent";
            kertas.style.width = "auto";
            kertas.style.height = "auto";
            kertas.style.fontSize = (16 + Math.random() * 14) + "px";
        }

        wadah.appendChild(kertas);
    }
}

function tutupLayarMenang() {

    audio_menang.pause(); // DITAMBAH: hentikan suara menang

    layarMenang.style.display = "none";

    board.classList.remove("menang");

    document.getElementById("konfeti").innerHTML = "";
}

// >>> DIUBAH: Tombol lanjut meneruskan permainan.
// Skor, bintang, nyawa, dan latar tidak diulang
function mainLevelBerikutnya() {

    if (!sudahMenang) return;

    // DITAMBAH: menang karena misi, cukup lanjut main seperti biasa
    if (menangDariMisi) {
        menangDariMisi = false;
        lanjutPermainan();
        return;
    }

    const berikut = levelBerikutnya();

    if (berikut) {

        // Naik ke target level berikutnya
        selectedChallenge = berikut;

        document.querySelectorAll(".challenge-option")
            .forEach(function(item, i) {
                item.classList.toggle(
                    "active",
                    Object.keys(daftarTantangan)[i] === berikut
                );
            });

    } else {

        // Setelah Legenda: lanjut tanpa target
        gameStarted = false;
        selectMode("normal");
        gameStarted = true; // permainan masih berjalan
    }

    lanjutPermainan();
}

function lanjutPermainan() {

    sudahMenang = false;
    challengeCompleted = false;

    tutupLayarMenang();

    // Hentikan lompat kegirangan
    hewan.getAnimations().forEach(function(anim) {
        if (!anim.animationName) anim.cancel();
    });

    document.getElementById("challenge-hud").style.display =
        selectedMode === "challenge" ? "block" : "none";

    updateChallengeProgress();

    // Sama seperti tombol Lanjut saat pause: latar, musik,
    // rintangan, bintang, dan lompatan diteruskan
    resumeGame();
}
// <<< DIUBAH


// =============================================
// BONUS NYAWA DARI BINTANG (DITAMBAH)
// =============================================

const BINTANG_PER_NYAWA = 30;   // ubah angka ini kalau mau

function cekBonusNyawa(jumlahBintang) {

    // Hanya pada kelipatan 30: 30, 60, 90, dan seterusnya
    if (jumlahBintang % BINTANG_PER_NYAWA !== 0) return;

    // Nyawa maksimal sesuai nyawa awal (3 atau 1)
    if (nyawa >= nyawaMaks) {
        if (nyawaMaks === NYAWA_TUNGGAL) return;
        tampilkanPesanBonus("Nyawa sudah penuh!");
        return;
    }

    nyawa++;

    updateLives();

    tampilkanPesanBonus("+1 Nyawa ❤️");
}

function tampilkanPesanBonus(teks) {

    const pesan = document.createElement("div");

    pesan.className = "pesan-bonus";
    pesan.textContent = teks;

    board.appendChild(pesan);

    pesan.addEventListener("animationend", function() {
        pesan.remove();
    });
}


// =============================================
// FITUR BARU 1: PUTARAN WAKTU DAN MASA KEBAL (DITAMBAH)
// =============================================

// Nyaris dan Perisai memakai satu putaran waktu 50 milidetik
// yang otomatis berhenti saat game dijeda.

let jamGame = 0;         // waktu permainan dalam milidetik
let kebalSampai = 0;     // masa kebal sebentar setelah perisai pecah
let timerEfek = null;

function kebal() {
    return jamGame < kebalSampai;
}

function mulaiPutaranEfek() {

    clearInterval(timerEfek);

    timerEfek = setInterval(putaranEfek, 50);
}

function putaranEfek() {

    if (!isMoving) {
        clearInterval(timerEfek);
        return;
    }

    if (isPaused) return;

    jamGame += 50;
}

// Menambah skor langsung (untuk bonus)
function tambahSkor(jumlah) {

    const skorEl = document.getElementById("score");

    skorEl.textContent = (parseInt(skorEl.textContent) || 0) + jumlah;

    updateChallengeProgress();
}

// Tulisan kecil yang naik dari hewan, contoh "NYARIS! +50"
function popupSkor(teks, gaya) {

    const popup = document.createElement("div");

    popup.className = "popup-skor" + (gaya ? " " + gaya : "");
    popup.innerHTML = teks;

    const kotak = hewan.getBoundingClientRect();

    popup.style.left = (kotak.left + kotak.width / 2) + "px";
    popup.style.top = (kotak.top - 10) + "px";

    board.appendChild(popup);

    popup.addEventListener("animationend", function() {
        popup.remove();
    });
}


// =============================================
// FITUR BARU 2: EFEK "NYARIS!" DAN KOMBO (DITAMBAH)
// =============================================

const JARAK_NYARIS = 14;     // piksel, makin besar makin mudah dapat Nyaris
const SKOR_NYARIS = 50;      // poin dasar
const KOMBO_MAKS = 5;        // pengali poin paling besar
const JEDA_KOMBO = 5000;     // milidetik, lewat dari ini kombo putus

let kombo = 0;
let terakhirNyaris = 0;

// Dipanggil tiap rintangan bergerak dan belum menabrak
function cekNyaris(box, a, r) {

    if (box.dataset.dihitung === "1") return;

    // Hewan melewati rintangan dengan jarak tipis
    if (a.left < r.right && a.right > r.left &&
        a.top - JARAK_NYARIS < r.bottom &&
        a.bottom + JARAK_NYARIS > r.top) {

        box.dataset.nyaris = "1";
    }

    // Rintangan sudah lewat sepenuhnya di belakang hewan
    if (r.right < a.left) {

        box.dataset.dihitung = "1";

        misiRintanganLewat(); // DITAMBAH: hitung untuk misi

        if (box.dataset.nyaris === "1") hadiahNyaris();
    }
}

function hadiahNyaris() {

    if (jamGame - terakhirNyaris > JEDA_KOMBO) kombo = 0;

    kombo++;
    terakhirNyaris = jamGame;

    const pengali = Math.min(kombo, KOMBO_MAKS);
    const poin = SKOR_NYARIS * pengali;

    tambahSkor(poin);

    popupSkor(
        "NYARIS! +" + poin +
        (pengali >= 2 ? "<small>Kombo x" + pengali + " 🔥</small>" : ""),
        "nyaris"
    );
}


// =============================================
// FITUR BARU 3: PERISAI (MENGGANTIKAN MODE SUPER)
// =============================================

// Sebuah item perisai melayang tinggi di atas rintangan. Diambil dengan
// melompat. Perisai menahan satu tabrakan, lalu pecah.

const JEDA_ITEM_PERISAI = 15000;     // ms, jarak minimal antar item
const PELUANG_ITEM_PERISAI = 0.5;    // peluang di tiap rintangan setelah jeda
const TINGGI_ITEM_PERISAI = 235;     // dari bawah layar, makin besar makin tinggi
const KEBAL_SETELAH_PECAH = 1000;    // ms, kebal singkat setelah perisai pecah

// Gambar dimuat di awal supaya tidak berkedip
["images/item/perisai.png", "images/item/perisai-aktif.png"]
    .forEach(function(alamat) {

        const img = new Image();

        img.onerror = function() {
            console.warn("Gambar tidak ditemukan: " + img.src);
        };

        img.src = alamat;
    });

let perisaiAktif = false;
let terakhirItemPerisai = 0;

// Dipanggil setiap rintangan darat dibuat
function mungkinMunculkanPerisai(box) {

    if (perisaiAktif) return;

    if (document.querySelector(".item-perisai")) return;

    if (jamGame - terakhirItemPerisai < JEDA_ITEM_PERISAI) return;

    if (Math.random() >= PELUANG_ITEM_PERISAI) return;

    terakhirItemPerisai = jamGame;

    const item = document.createElement("div");

    item.className = "item-perisai";

    // Tepat di tengah atas rintangan (item lebar 50)
    item.style.marginLeft =
        (parseInt(box.style.marginLeft) + box.offsetWidth / 2 - 25) + "px";

    // Di atas busur bintang, makin tinggi kalau rintangannya tinggi
    item.style.bottom =
        Math.max(TINGGI_ITEM_PERISAI, box.offsetHeight + 140) + "px";

    area.appendChild(item);

    moveItemPerisai(item);
}

function moveItemPerisai(item) {

    function move() {

        if (!isMoving || !item.isConnected) return;

        // Saat pause, tunggu tanpa bergerak
        if (isPaused) {
            setTimeout(move, 50);
            return;
        }

        const posisi = parseFloat(item.style.marginLeft) - 2 * pengaliKecepatan; // DIUBAH

        item.style.marginLeft = posisi + "px";

        if (posisi < -100) {

            item.remove();

            return;
        }

        const d = hewan.getBoundingClientRect();
        const i = item.getBoundingClientRect();

        const terkena =
            d.left < i.right &&
            d.right > i.left &&
            d.top < i.bottom &&
            d.bottom > i.top;

        if (terkena) {

            item.remove();

            aktifkanPerisai();

        } else {

            setTimeout(move, 3);
        }
    }

    move();
}

function aktifkanPerisai() {

    if (perisaiAktif) return;

    perisaiAktif = true;

    // Gelembung perisai mengikuti hewan
    const lapisan = document.createElement("div");

    lapisan.className = "perisai-hewan";

    hewan.appendChild(lapisan);

    tampilkanPesanBonus("🛡️ Perisai aktif!");

    audio_coin.currentTime = 0;
    audio_coin.play().catch(function() {});
}

function hapusPerisaiHewan() {

    document.querySelectorAll(".perisai-hewan").forEach(function(item) {
        item.remove();
    });
}

// Perisai menahan tabrakan: rintangan terpental, perisai pecah
function pecahPerisai(box) {

    perisaiAktif = false;

    hapusPerisaiHewan();

    // Kebal sebentar supaya tidak langsung tertabrak rintangan berikutnya
    kebalSampai = jamGame + KEBAL_SETELAH_PECAH;

    popupSkor("🛡️ Perisai pecah!", "perisai");

    hewan.animate(
        [{ opacity: 1 }, { opacity: 0.4 }, { opacity: 1 }],
        { duration: 250, iterations: 4 }
    );

    pentalkan(box);
}

// Rintangan terpental ke kanan atas
function pentalkan(box) {

    box.classList.add("terpental");

    const gerak = box.animate(
        [
            { transform: "translate(0, 0) rotate(0deg)", opacity: 1 },
            { transform: "translate(380px, -300px) rotate(720deg)", opacity: 0 }
        ],
        { duration: 700, easing: "ease-out", fill: "forwards" }
    );

    gerak.onfinish = function() {
        box.remove();
    };
}


// =============================================
// FITUR BARU 4: RINTANGAN KHAS TIAP MUSIM (MENGGANTIKAN BATU RUNCING)
// =============================================

const SKOR_MUNCUL_MUSIM = 150;   // mulai muncul setelah skor ini
const PELUANG_MUSIM = 0.35;      // 0 = tidak ada, 1 = selalu

// Urutannya sama dengan latar: 0 semi, 1 gugur, 2 dingin, 3 gurun,
// 4 senja, 5 malam. Gambar: images/obstacle/NAMA-obstacle.png
const NAMA_MUSIM = ["semi", "gugur", "dingin", "gurun", "senja", "malam"];

// Gambar dimuat di awal supaya tidak berkedip saat pertama muncul
NAMA_MUSIM.forEach(function(nama) {

    const img = new Image();

    img.onerror = function() {
        console.warn("Gambar tidak ditemukan: " + img.src);
    };

    img.src = "images/obstacle/" + nama + "-obstacle.png";
});

// Batas isi gambar setelah bagian kosongnya (transparan) dipotong,
// dalam pecahan 0 sampai 1 dari lebar/tinggi gambar. "rasio" = lebar : tinggi
// isinya. Kalau gambar diganti, ubah angka ini (atau isi 0, 0, 1, 1 dan
// rasio = lebar : tinggi gambar kalau gambarnya sudah dipotong rapat).
const ISI_OBSTACLE_MUSIM = {
    semi:   { kiri: 0.1162, atas: 0.2615, kanan: 0.8917, bawah: 0.7957, rasio: 1.477 },
    gugur:  { kiri: 0.1396, atas: 0.1571, kanan: 0.8604, bawah: 0.8844, rasio: 0.991 },
    dingin: { kiri: 0.1531, atas: 0.1292, kanan: 0.8469, bawah: 0.9163, rasio: 0.881 },
    gurun:  { kiri: 0.1419, atas: 0.1810, kanan: 0.8549, bawah: 0.8660, rasio: 1.041 },
    senja:  { kiri: 0.1292, atas: 0.3317, kanan: 0.8724, bawah: 0.8022, rasio: 1.580 },
    malam:  { kiri: 0.2576, atas: 0.2177, kanan: 0.7392, bawah: 0.8349, rasio: 0.780 }
};

// Ukuran tampilan di layar (piksel). Kotak pink = 60 x 60.
const TINGGI_OBSTACLE = 64;        // tinggi untuk rintangan yang tidak terlalu lebar
const LEBAR_MAKS_OBSTACLE = 82;    // rintangan lebih lebar dari ini dipendekkan

// Jarak antar bintang (piksel) dan tinggi busurnya
const JARAK_BINTANG = 44;
const BINTANG_TENGAH = [-3, -2, -1, 0, 1, 2, 3];   // 7 bintang

// Memasang gambar, ukuran, dan pemotongan musim tertentu pada sebuah rintangan
function terapkanMusim(box, musim) {

    const isi = ISI_OBSTACLE_MUSIM[musim];

    // Ukuran mengikuti bentuk isi gambar, bukan kotak kosongnya
    let tinggi = TINGGI_OBSTACLE;
    let lebar = tinggi * isi.rasio;

    if (lebar > LEBAR_MAKS_OBSTACLE) {
        lebar = LEBAR_MAKS_OBSTACLE;
        tinggi = lebar / isi.rasio;
    }

    lebar = Math.round(lebar);
    tinggi = Math.round(tinggi);

    // Class musim lama diganti dengan yang baru
    Array.from(box.classList).forEach(function(nama) {
        if (nama.indexOf("musim-") === 0) box.classList.remove(nama);
    });

    box.classList.add("musim", "musim-" + musim);

    box.dataset.musim = musim;

    box.style.width = lebar + "px";
    box.style.height = tinggi + "px";

    // Bagian kosong di tepi gambar dipotong, jadi yang tampil
    // hanya isinya dan tabrakannya pas dengan yang terlihat
    const gambarLebar = lebar / (isi.kanan - isi.kiri);
    const gambarTinggi = tinggi / (isi.bawah - isi.atas);

    box.style.backgroundSize = gambarLebar + "px " + gambarTinggi + "px";

    box.style.backgroundPosition =
        (-isi.kiri * gambarLebar) + "px " + (-isi.atas * gambarTinggi) + "px";

    return { lebar: lebar, tinggi: tinggi };
}

// Dipanggil saat latar berganti: rintangan musim yang belum dilewati
// ikut berganti ke musim baru (dengan memudar sebentar)
function ubahMusimRintangan() {

    const musim = NAMA_MUSIM[backgroundIndex] || NAMA_MUSIM[0];

    const batasKiri = hewan.getBoundingClientRect().left;

    document.querySelectorAll(".box.musim:not(.terpental)")
        .forEach(function(box) {

            if (box.dataset.musim === musim) return;

            // Sudah lewat di belakang hewan, biarkan
            if (box.getBoundingClientRect().right < batasKiri) return;

            const lebarLama = box.offsetWidth;

            terapkanMusim(box, musim);

            // Tetap di tengah yang sama walaupun lebarnya berubah
            box.style.marginLeft =
                (parseInt(box.style.marginLeft) +
                 (lebarLama - box.offsetWidth) / 2) + "px";

            box.animate(
                [{ opacity: 0 }, { opacity: 1 }],
                { duration: 500, easing: "ease-out" }
            );
        });
}

function createObstacleMusim() {

    const musim = NAMA_MUSIM[backgroundIndex] || NAMA_MUSIM[0];

    const box = document.createElement("div");

    // Memakai class "box" juga supaya gerak dan tabrakannya sama
    box.className = "box";

    const ukuran = terapkanMusim(box, musim);

    const lebar = ukuran.lebar;
    const tinggi = ukuran.tinggi;

    box.style.marginLeft = "1400px";
    box.style.bottom = "55px";

    area.appendChild(box);

    moveBox(box);

    // Bintang melengkung di atas rintangan, berjarak lega (tidak menumpuk)
    const tengah = lebar / 2 - 7.5;     // bintang lebar 15, dari tepi kiri
    const puncak = tinggi + 35;         // tinggi bintang paling atas
    const setengahLebar = JARAK_BINTANG * 3;

    BINTANG_TENGAH.forEach(function(urutan) {

        const geser = urutan * JARAK_BINTANG;

        // Parabola: puncak di tengah, rendah di kedua ujung
        const t = Math.abs(geser) / setengahLebar;

        let tinggiBintang = puncak - (puncak - 30) * t * t;

        // Bintang yang tepat di atas rintangan harus cukup tinggi
        if (Math.abs(geser) < lebar / 2 + 15) {
            tinggiBintang = Math.max(tinggiBintang, tinggi + 25);
        }

        createCoin(box, Math.round(tinggiBintang), tengah + geser);
    });

    mungkinMunculkanPerisai(box);
}


// =============================================
// FITUR BARU 6: RESET SAAT PERMAINAN DIULANG (DITAMBAH)
// =============================================

function resetFiturBaru() {

    clearInterval(timerEfek);

    jamGame = 0;
    kebalSampai = 0;

    kombo = 0;
    terakhirNyaris = 0;

    perisaiAktif = false;
    terakhirItemPerisai = 0;

    hapusPerisaiHewan();
}


// =============================================
// TOMBOL SUARA (DITAMBAH)
// =============================================

const tombolSuara = document.getElementById("sound-button");

let suaraMati = false;

// Mengingat pilihan terakhir
try {
    suaraMati = localStorage.getItem("suaraMati") === "ya";
} catch (e) {}

function aturSuara() {

    [audio_bgm, audio_coin, audio_jump, audio_explosion,
     audio_kalah, audio_menang] // DIUBAH
        .forEach(function(audio) {
            audio.muted = suaraMati;
        });

    if (suaraMati) stopJumpSound();

    tombolSuara.textContent = suaraMati ? "🔇" : "🔊";
}

function toggleSuara() {

    suaraMati = !suaraMati;

    try {
        localStorage.setItem("suaraMati", suaraMati ? "ya" : "tidak");
    } catch (e) {}

    aturSuara();
}

aturSuara();


// =============================================
// LAYAR BERGETAR DAN KEDIP PUTIH (DITAMBAH)
// =============================================

const KEKUATAN_GETAR = 8;    // piksel, makin besar makin kuat
const DURASI_GETAR = 350;    // milidetik
const PEKAT_KEDIP = 0;       // 0 sampai 1

const kilatKena = document.createElement("div");

kilatKena.id = "kilat-kena";

board.appendChild(kilatKena);

let animasiKena = [];

function hentikanEfekKena() {

    animasiKena.forEach(function(anim) {
        anim.cancel();
    });

    animasiKena = [];
}

// terakhir = true kalau nyawa habis (efek lebih kuat)
function efekKena(terakhir) {

    hentikanEfekKena();

    const kuat = KEKUATAN_GETAR * (terakhir ? 1.8 : 1);
    const lama = DURASI_GETAR * (terakhir ? 1.6 : 1);

    // Hanya area permainan yang bergetar, jadi skor dan tombol
    // tetap di tempatnya
    function posisi(x, y) {
        return {
            transform:
                "translate(" + (x * kuat) + "px, " + (y * kuat) + "px)"
        };
    }

    animasiKena.push(area.animate(
        [
            posisi(0, 0),
            posisi(-1, 0.6),
            posisi(0.9, -0.5),
            posisi(-0.7, -0.4),
            posisi(0.5, 0.4),
            posisi(-0.3, 0.2),
            posisi(0, 0)
        ],
        { duration: lama, easing: "linear" }
    ));

    animasiKena.push(kilatKena.animate(
        [
            { opacity: 0 },
            { opacity: PEKAT_KEDIP, offset: 0.15 },
            { opacity: 0 }
        ],
        { duration: lama + 150, easing: "ease-out" }
    ));
}


// =============================================
// AUTO-PAUSE SAAT PINDAH TAB (DITAMBAH)
// =============================================

// Pindah tab atau browser diperkecil
document.addEventListener("visibilitychange", function() {

    if (document.hidden) pauseGame();
});

// Pindah ke jendela atau aplikasi lain
window.addEventListener("blur", function() {

    pauseGame();
});

