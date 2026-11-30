// Tiket pesanan bersama. Pakai: Tiket.buka(pesanan, pilihan)
window.Tiket = (() => {
  const aman = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const rp = n => "Rp " + Number(n || 0).toLocaleString("id-ID");
  const STATUS = { "-1": "Dibatalkan", 0: "Diterima", 1: "Dimasak", 2: "Siap", 3: "Selesai" };

  // Barcode Code 39 (bisa dibaca alat pemindai). n = garis tipis, w = garis tebal
  const POLA = {"0":"nnnwwnwnn","1":"wnnwnnnnw","2":"nnwwnnnnw","3":"wnwwnnnnn","4":"nnnwwnnnw","5":"wnnwwnnnn","6":"nnwwwnnnn","7":"nnnwnnwnw","8":"wnnwnnwnn","9":"nnwwnnwnn",
    A:"wnnnnwnnw",B:"nnwnnwnnw",C:"wnwnnwnnn",D:"nnnnwwnnw",E:"wnnnwwnnn",F:"nnwnwwnnn",G:"nnnnnwwnw",H:"wnnnnwwnn",I:"nnwnnwwnn",J:"nnnnwwwnn",K:"wnnnnnnww",L:"nnwnnnnww",M:"wnwnnnnwn",
    N:"nnnnwnnww",O:"wnnnwnnwn",P:"nnwnwnnwn",Q:"nnnnnnwww",R:"wnnnnnwwn",S:"nnwnnnwwn",T:"nnnnwnwwn",U:"wwnnnnnnw",V:"nwwnnnnnw",W:"wwwnnnnnn",X:"nwnnwnnnw",Y:"wwnnwnnnn",Z:"nwwnwnnnn",
    "-":"nwnnnnwnw","*":"nwnnwnwnn"};
  function barcode(kode) {
    const teks = String(kode).toUpperCase();
    if (!/^[0-9A-Z-]{1,24}$/.test(teks)) return "";
    let x = 10, kotak = "";
    for (const huruf of "*" + teks + "*") {
      [...POLA[huruf]].forEach((p, i) => {
        const lebar = p === "w" ? 3 : 1;
        if (i % 2 === 0) kotak += `<rect x="${x}" y="0" width="${lebar}" height="40"/>`;
        x += lebar;
      });
      x += 1; // jarak antar huruf
    }
    return `<svg viewBox="0 0 ${x + 9} 40" preserveAspectRatio="none" shape-rendering="crispEdges" role="img" aria-label="Barcode ${teks}">${kotak}</svg>`;
  }

  const nomorWa = n => { const d = String(n || "").replace(/\D/g, "").replace(/^0/, "62"); return d.length >= 10 ? d : ""; };
  const data = (label, isi, kelas = "") => `<div class="${kelas}"><span class="tk-label">${label}</span>${isi}</div>`;

  function kartu(o, opsi) {
    const kode = o.code || o.id, items = Array.isArray(o.items) ? o.items.filter(Boolean) : [];
    const batal = o.status === -1, lunas = !!o.paid && !batal;
    const status = batal ? "Dibatalkan" : lunas ? "Lunas" : STATUS[o.status] || "Diterima";
    const teks = `*Pesanan ${o.storeName}* #${kode}\nNama: ${o.name}\n` + items.map(i => `- ${i.name} x${i.qty} = ${rp(i.price * i.qty)}`).join("\n") +
      `\nTotal: ${rp(o.total)}\nStatus: ${STATUS[o.status] || "-"} · ${o.paid ? "Lunas" : "Belum bayar"}`;
    const wa = opsi.waKe === "toko" ? nomorWa(o.storeWa) : nomorWa(o.wa);
    return `<div class="tk">
      <div class="tk-kepala"><div><b>${aman(o.storeName || "Kantin")}</b><small>KANTIN SUDUT RASA · POLSRI</small></div>
        <div class="tk-kanan"><span class="tk-status">${status}</span><span class="tk-kode">${aman(kode)}</span></div></div>
      <div class="tk-sobek"></div>
      <div class="tk-isi">
        <div class="tk-data">
          ${data("Nama Pemesan", aman(o.name))}
          ${data("No. WhatsApp", aman(nomorWa(o.wa) ? o.wa : "-"))}
          ${data("Tanggal", new Date(o.createdAt).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }))}
          ${data("Jam Pesan", new Date(o.createdAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + " WIB")}
          ${data("Penerimaan", o.type === "antar" ? "Diantar ke " + aman(o.place) : "Ambil di kantin", "lebar")}
          ${data("Pembayaran", aman(o.pay || "-") + (o.paymentDetails ? " · " + aman(o.paymentDetails) : "") + " · <b>" + (o.paid ? "Lunas" : "Belum bayar") + "</b>", "lebar")}
          ${o.note ? data("Catatan", aman(o.note), "lebar") : ""}
        </div>
        <div class="tk-daftar">${items.map(i => `<div class="tk-item"><span>${aman(i.name)} × ${aman(i.qty)}</span><span>${rp(i.price * i.qty)}</span></div>`).join("")}</div>
        <div class="tk-total"><span>Total</span><span>${rp(o.total)}</span></div>
        <div class="tk-bawah">
          <div class="tk-barcode">${barcode(kode)}${aman(kode)}</div>
          <div class="tk-cap ${lunas ? "lunas" : ""}">SUDUT RASA<b>${batal ? "BATAL" : lunas ? "LUNAS" : "PESANAN"}</b></div>
        </div>
        ${lunas || batal ? "" : `<div class="tk-catat">Tiket ini bukti pesanan, bukan bukti pembayaran.</div>`}
        ${wa && !batal ? `<a class="tk-wa" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(teks)}">💬 ${opsi.waKe === "toko" ? "Konfirmasi ke WhatsApp Toko" : "Kirim ke WhatsApp Pembeli"}</a>` : ""}
      </div></div>`;
  }

  let layar = null, asal = null;
  function tutup() {
    if (!layar) return;
    layar.remove(); layar = null;
    document.body.classList.remove("tk-buka");
    document.removeEventListener("keydown", tombolEsc);
    asal?.focus?.();
  }
  const tombolEsc = e => { if (e.key === "Escape") tutup(); };

  // opsi: { judul, pesan, waKe: "toko" | "pembeli", tunai, lanjut: { label, aksi } }
  function buka(pesanan, opsi = {}) {
    const daftar = [].concat(pesanan).filter(Boolean);
    if (!daftar.length) return;
    tutup();
    asal = document.activeElement;
    const total = daftar.reduce((s, o) => s + (Number(o.total) || 0), 0);
    layar = document.createElement("div");
    layar.className = "tk-layar";
    layar.innerHTML = `<div class="tk-kotak" role="dialog" aria-modal="true" aria-label="Tiket pesanan">
      <button type="button" class="tk-x" aria-label="Tutup">×</button>
      <div class="tk-logo">🍽️</div><div class="tk-atas">TIKET PESANAN</div>
      <div class="tk-judul">${aman(opsi.judul || "Detail Pesanan")}</div>
      ${opsi.pesan ? `<div class="tk-pesan">${aman(opsi.pesan)}</div>` : ""}
      ${daftar.map(o => kartu(o, opsi)).join("")}
      ${opsi.tunai != null ? `<div class="tk"><div class="tk-isi"><div class="tk-item"><span>Tunai diterima</span><span>${rp(opsi.tunai)}</span></div><div class="tk-total"><span>Kembalian</span><span>${rp(opsi.tunai - total)}</span></div></div></div>` : ""}
      <div class="tk-tombol"><button type="button" data-cetak>🖨️ Cetak / Simpan Tiket</button>${opsi.lanjut ? `<button type="button" class="utama" data-lanjut>${aman(opsi.lanjut.label)}</button>` : ""}<button type="button" data-tutup>Tutup</button></div>
    </div>`;
    layar.addEventListener("click", e => {
      if (e.target === layar || e.target.closest(".tk-x,[data-tutup]")) tutup();
      else if (e.target.closest("[data-cetak]")) window.print();
      else if (e.target.closest("[data-lanjut]")) { tutup(); opsi.lanjut.aksi(); }
    });
    document.body.appendChild(layar);
    document.body.classList.add("tk-buka");
    document.addEventListener("keydown", tombolEsc);
    layar.querySelector(".tk-x").focus();
  }
  return { buka, tutup, barcode };
})();
