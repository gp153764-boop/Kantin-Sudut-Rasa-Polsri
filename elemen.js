// Elemen interaktif tambahan halaman pembeli
(() => {
  const $ = s => document.querySelector(s);
  const aman = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const toko = id => window.state.stores.find(s => s.id === id);
  const menuAda = () => window.state.products.filter(p => p.available !== false && toko(p.storeId));
  const bisaDipesan = () => menuAda().filter(p => p.stock > 0 && toko(p.storeId).open !== false);

  const rupiah = n => "Rp " + Number(n).toLocaleString("id-ID");

  // Tiga menu andalan (rating tertinggi) di bagian atas
  let isiAndalan = "";
  function perbaruiAndalan() {
    if (!window.state || !window.state.loaded) return;
    const html = bisaDipesan().sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 3).map(p => `
      <button data-id="${aman(p.id)}" aria-label="Tambah ${aman(p.name)} ke keranjang">
        <span class="foto">${p.img ? `<img src="${aman(p.img)}" alt="">` : aman(p.emoji || "🍽️")}</span>
        ${p.rating ? `<span class="bintang">★ ${Number(p.rating).toFixed(1)}</span>` : ""}
        <span class="nama">${aman(p.name)}</span><b>${rupiah(p.price)}</b>
      </button>`).join("");
    if (html !== isiAndalan) $("#andalan").innerHTML = isiAndalan = html;
  }
  new MutationObserver(perbaruiAndalan).observe($("#grid"), { childList: true });
  new MutationObserver(perbaruiAndalan).observe($("#stores"), { childList: true });
  $("#andalan").addEventListener("click", e => {
    const tombol = e.target.closest("[data-id]");
    if (tombol) window.addToCart(tombol.dataset.id);
  });

  // Pencarian di bagian atas
  new MutationObserver(() => {
    const pilih = $("#cariKat"), lama = pilih.value;
    const daftar = [...new Set(menuAda().map(p => p.cat))];
    pilih.innerHTML = `<option value="Semua">Semua Kategori</option>` + daftar.map(c => `<option>${aman(c)}</option>`).join("");
    pilih.value = daftar.includes(lama) ? lama : "Semua";
  }).observe($("#cats"), { childList: true });
  $("#formCari").addEventListener("submit", e => {
    e.preventDefault();
    const kategori = $("#cariKat").value, kata = $("#cariTeks").value;
    $('#stores [data-s="all"]')?.click();
    [...document.querySelectorAll("#cats .chip")].find(c => c.dataset.cat === kategori)?.click();
    $("#q").value = kata;
    $("#q").dispatchEvent(new Event("input"));
    $("#menu").scrollIntoView({ behavior: "smooth" });
  });

  // Hitung mundur jam kantin: Senin–Sabtu, 06.30–16.00 (ubah di sini bila berbeda)
  const BUKA = [6, 30], TUTUP = [16, 0];
  function jamKantin() {
    const kini = new Date();
    const waktu = ([j, m]) => new Date(kini).setHours(j, m, 0, 0);
    const buka = kini.getDay() !== 0 && kini >= waktu(BUKA) && kini < waktu(TUTUP);
    $("#jamLabel").textContent = buka ? "Kantin tutup dalam" : "Kantin sedang tutup";
    $("#hitung").classList.toggle("tutup", !buka);
    const d = Math.floor((waktu(TUTUP) - kini) / 1000);
    $("#jam").hidden = !buka;
    if (buka) $("#jam").textContent = [d / 3600, (d % 3600) / 60, d % 60].map(n => String(Math.floor(n)).padStart(2, "0")).join(" : ");
  }
  jamKantin();
  setInterval(jamKantin, 1000);

  // Pilih menu acak
  let berputar = false;
  $("#btnAcak").addEventListener("click", () => {
    if (berputar) return;
    if (!window.state || !bisaDipesan().length) {
      $("#hasilAcak").innerHTML = `<div class="t"><b>Belum ada menu yang bisa diacak</b><small>Semua menu sedang habis atau tokonya tutup.</small></div>`;
      return;
    }
    berputar = true;
    let n = 0;
    const putar = setInterval(() => {
      const list = bisaDipesan();
      const p = list[Math.floor(Math.random() * list.length)];
      const selesai = ++n >= 12 || !p;
      if (p) $("#hasilAcak").innerHTML = `<div class="e">${aman(p.emoji || "🍽️")}</div>
        <div class="t"><b>${aman(p.name)}</b><small>${aman(toko(p.storeId).name)} · Rp ${Number(p.price).toLocaleString("id-ID")}</small></div>
        ${selesai ? `<button class="btn pri sm" data-id="${aman(p.id)}">+ Keranjang</button>` : ""}`;
      if (selesai) { clearInterval(putar); berputar = false; }
    }, 90);
  });
  $("#hasilAcak").addEventListener("click", e => {
    const tombol = e.target.closest("[data-id]");
    if (tombol) window.addToCart(tombol.dataset.id);
  });

  // Tombol kembali ke atas
  const atas = $("#keAtas");
  addEventListener("scroll", () => atas.classList.toggle("on", scrollY > 500), { passive: true });
  atas.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));
})();
