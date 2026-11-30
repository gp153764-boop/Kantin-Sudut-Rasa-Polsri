"""Server lokal Kantin Sudut Rasa.

Cara pakai:
    python server.py              -> hanya bisa dibuka di komputer ini
    python server.py --lan        -> bisa dibuka dari HP di Wi-Fi yang sama
    python server.py --port 8080  -> ganti port
"""
import argparse
import socket
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

FOLDER = Path(__file__).resolve().parent

# Hanya file ini yang boleh diakses lewat browser
FILE_PUBLIK = {
    "index.html",
    "penjual.html",
    "admin.html",
    "kasir.html",
    "staf.css",
    "staf.js",
    "tiket.js",
    "tiket.css",
    "pembeli.css",
    "poto1.jpeg",
    "index.css",
    "penjual.css",
    "firebase-config.js",
    "animasi.js",
    "elemen.css",
    "tema.css",
    "elemen.js",
    "animasi-penjual.js",
}


class KantinHandler(SimpleHTTPRequestHandler):
    def send_head(self):
        nama = unquote(urlsplit(self.path).path).lstrip("/") or "index.html"
        if nama not in FILE_PUBLIK:
            self.send_error(404, "Halaman tidak ditemukan")
            return None
        return super().send_head()

    def end_headers(self):
        # Supaya perubahan file langsung terlihat saat halaman dimuat ulang
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def ip_lokal():
    """Cari alamat IP komputer di jaringan Wi-Fi/LAN."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))  # tidak mengirim data apa pun
            return s.getsockname()[0]
    except OSError:
        return None


def main():
    parser = argparse.ArgumentParser(description="Server Kantin Sudut Rasa")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--lan", action="store_true", help="izinkan akses dari HP")
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()

    host = "0.0.0.0" if args.lan else "127.0.0.1"
    handler = partial(KantinHandler, directory=str(FOLDER))

    try:
        server = ThreadingHTTPServer((host, args.port), handler)
    except OSError as e:
        raise SystemExit(f"Port {args.port} tidak bisa dipakai ({e}). Coba: python server.py --port 8080")

    alamat = f"http://localhost:{args.port}"
    print("Kantin Sudut Rasa berjalan")
    print(f"  Pembeli : {alamat}/index.html")
    print(f"  Penjual : {alamat}/penjual.html")
    print(f"  Kasir   : {alamat}/kasir.html")
    print(f"  Admin   : {alamat}/admin.html")
    if args.lan:
        ip = ip_lokal()
        if ip:
            print(f"  Dari HP : http://{ip}:{args.port}/index.html")
    print("Tekan Ctrl+C untuk berhenti.")

    if not args.no_browser:
        webbrowser.open(f"{alamat}/index.html")

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer dihentikan.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
