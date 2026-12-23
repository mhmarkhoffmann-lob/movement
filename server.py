"""Kleiner Webserver nur für diesen Mac. Startet das Spiel im Browser."""
import http.server, os, socket, subprocess, sys, threading, urllib.request, webbrowser

PORT = 8347
ROOT = os.path.dirname(os.path.abspath(__file__))
URL = f"http://localhost:{PORT}/"
CHROME = "/Applications/Google Chrome.app"


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".woff2": "font/woff2"}

    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Movement", "1")
        super().end_headers()

    def log_message(self, *a):
        pass


def open_browser():
    if sys.platform == "darwin" and os.path.exists(CHROME):
        subprocess.run(["open", "-a", CHROME, URL])
    else:
        webbrowser.open(URL)


def running():
    try:
        with urllib.request.urlopen(URL, timeout=1) as r:
            return r.headers.get("X-Movement") == "1"
    except OSError:
        return False


class Server(http.server.ThreadingHTTPServer):
    address_family = socket.AF_INET
    daemon_threads = True


if __name__ == "__main__":
    try:
        srv = Server(("127.0.0.1", PORT), Handler)
    except OSError:
        if running():
            print("Movement läuft schon, ich öffne nur den Browser.")
            open_browser()
            sys.exit()
        sys.exit(f"Der Anschluss {PORT} ist von einem anderen Programm belegt.")
    print(f"Movement läuft: {URL}\nZum Beenden dieses Fenster schließen.")
    if "--kein-browser" not in sys.argv:
        threading.Timer(0.5, open_browser).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
