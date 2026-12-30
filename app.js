const $ = id => document.getElementById(id);
const KATEGORI = {
  keluar: ["Makan", "Transportasi", "Belanja", "Tagihan", "Kesehatan", "Pendidikan", "Hiburan", "Lainnya"],
  masuk: ["Gaji", "Usaha", "Kiriman", "Bonus", "Lainnya"]
};
let data = JSON.parse(localStorage.getItem("dompetku")) || { transaksi: [], anggaran: {} };
let idEdit = null;

const rupiah = n => (n < 0 ? "-" : "") + "Rp" + Math.abs(n).toLocaleString("id-ID");
const hariIni = () => {
  const d = new Date();
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const jumlahkan = list => list.reduce((a, t) => a + t.jumlah, 0);
const simpan = () => localStorage.setItem("dompetku", JSON.stringify(data));

function buat(tag, kelas, teks) {
  const el = document.createElement(tag);
  if (kelas) el.className = kelas;
  if (teks) el.textContent = teks;
  return el;
}

function isiPilihan(select, daftar, awal) {
  select.innerHTML = "";
  if (awal) select.add(new Option(awal, ""));
  daftar.forEach(k => select.add(new Option(k, k)));
}

function tampilkan() {
  const bulanIni = data.transaksi.filter(t => t.tanggal.startsWith($("bulan").value));
  const masuk = data.transaksi.filter(t => t.jenis === "masuk");
  const keluar = data.transaksi.filter(t => t.jenis === "keluar");
  $("saldo").textContent = rupiah(jumlahkan(masuk) - jumlahkan(keluar));
  $("masuk").textContent = rupiah(jumlahkan(bulanIni.filter(t => t.jenis === "masuk")));
  $("keluar").textContent = rupiah(jumlahkan(bulanIni.filter(t => t.jenis === "keluar")));

  const cari = $("cari").value.toLowerCase();
  const kat = $("filter").value;
  const hasil = bulanIni
    .filter(t => (!kat || t.kategori === kat) && (t.ket + " " + t.kategori).toLowerCase().includes(cari))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.id - a.id);

  const daftar = $("daftar");
  daftar.innerHTML = "";
  if (!hasil.length) daftar.append(buat("p", "kecil", "Belum ada transaksi yang cocok. Ketuk Catat transaksi untuk menambah."));
  let tgl = "";
  hasil.forEach(t => {
    if (t.tanggal !== tgl) {
      tgl = t.tanggal;
      const label = new Date(tgl + "T00:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });
      daftar.append(buat("p", "hari", label));
    }
    const baris = buat("button", "item");
    const kiri = buat("span", "", t.ket || t.kategori);
    kiri.append(buat("small", "", t.kategori));
    baris.append(kiri, buat("b", t.jenis, (t.jenis === "masuk" ? "+" : "-") + rupiah(t.jumlah)));
    baris.onclick = () => buka(t);
    daftar.append(baris);
  });
  tampilkanAnggaran(bulanIni);
}

function tampilkanAnggaran(bulanIni) {
  const pos = $("pos");
  pos.innerHTML = "";
  const pakai = k => jumlahkan(bulanIni.filter(t => t.jenis === "keluar" && t.kategori === k));
  const terbesar = Math.max(1, ...KATEGORI.keluar.map(pakai));
  KATEGORI.keluar.forEach(k => {
    const total = pakai(k);
    const batas = data.anggaran[k] || 0;
    const persen = batas ? total / batas * 100 : total / terbesar * 100;
    const kotak = buat("div", "pos" + (batas && persen >= 80 ? " lewat" : ""));
    const atas = buat("div", "baris");
    const input = buat("input");
    input.type = "number";
    input.min = 0;
    input.placeholder = "Batas (Rp)";
    input.value = batas || "";
    input.setAttribute("aria-label", "Batas " + k);
    input.onchange = () => {
      data.anggaran[k] = Math.max(0, Number(input.value));
      simpan();
      tampilkan();
    };
    atas.append(buat("b", "", k), input);
    const meter = buat("div", "meter");
    const isi = buat("i");
    isi.style.width = Math.min(persen, 100) + "%";
    meter.append(isi);
    let info = rupiah(total) + " terpakai";
    if (batas) info += total > batas ? ", lewat " + rupiah(total - batas) : ", sisa " + rupiah(batas - total);
    kotak.append(atas, meter, buat("small", "", info));
    pos.append(kotak);
  });
}

function buka(t) {
  idEdit = t ? t.id : null;
  $("judul").textContent = t ? "Ubah transaksi" : "Catat transaksi";
  $("jenis").value = t ? t.jenis : "keluar";
  isiPilihan($("kategori"), KATEGORI[$("jenis").value]);
  if (t) $("kategori").value = t.kategori;
  $("jumlah").value = t ? t.jumlah : "";
  $("tanggal").value = t ? t.tanggal : hariIni();
  $("ket").value = t ? t.ket : "";
  $("hapus").hidden = !t;
  $("dialog").showModal();
}

$("baru").onclick = () => buka();
$("batal").onclick = () => $("dialog").close();
$("jenis").onchange = () => isiPilihan($("kategori"), KATEGORI[$("jenis").value]);
$("form").onsubmit = () => {
  const t = {
    id: idEdit || Date.now(),
    jenis: $("jenis").value,
    jumlah: Number($("jumlah").value),
    kategori: $("kategori").value,
    tanggal: $("tanggal").value,
    ket: $("ket").value.trim()
  };
  data.transaksi = data.transaksi.filter(x => x.id !== t.id).concat(t);
  simpan();
  $("bulan").value = t.tanggal.slice(0, 7);
  tampilkan();
};
$("hapus").onclick = () => {
  if (!confirm("Hapus transaksi ini?")) return;
  data.transaksi = data.transaksi.filter(x => x.id !== idEdit);
  simpan();
  $("dialog").close();
  tampilkan();
};
["bulan", "cari", "filter"].forEach(id => $(id).oninput = tampilkan);

document.querySelectorAll("nav button").forEach(b => b.onclick = () => {
  document.querySelectorAll("nav button").forEach(x => x.classList.toggle("aktif", x === b));
  document.querySelectorAll("main section").forEach(s => s.hidden = s.id !== b.dataset.tab);
});

function unduh(nama, isi, tipe) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([isi], { type: tipe }));
  a.download = nama;
  a.click();
}
$("cadang").onclick = () => unduh("dompetku-" + hariIni() + ".json", JSON.stringify(data), "application/json");
$("csv").onclick = () => {
  const aman = v => '"' + String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"';
  const baris = data.transaksi.map(t => [t.tanggal, t.jenis, t.kategori, t.jumlah, t.ket].map(aman).join(","));
  unduh("dompetku.csv", "\ufefftanggal,jenis,kategori,jumlah,keterangan\n" + baris.join("\n"), "text/csv");
};
$("pulih").onchange = async e => {
  try {
    const baru = JSON.parse(await e.target.files[0].text());
    if (!Array.isArray(baru.transaksi) || !baru.anggaran) throw new Error();
    if (!confirm("Ganti semua data dengan cadangan ini?")) return;
    data = baru;
    simpan();
    tampilkan();
    alert("Data dipulihkan.");
  } catch {
    alert("File bukan cadangan Dompetku.");
  }
  e.target.value = "";
};

$("tema").onclick = () => {
  const gelap = document.documentElement.classList.toggle("gelap");
  localStorage.setItem("tema", gelap ? "gelap" : "terang");
};
if (localStorage.getItem("tema") === "gelap") document.documentElement.classList.add("gelap");

$("bulan").value = hariIni().slice(0, 7);
isiPilihan($("filter"), [...new Set([...KATEGORI.keluar, ...KATEGORI.masuk])], "Semua kategori");
tampilkan();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});