import http.server
import ssl
import os
import json

class StoreHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/api/products":
            products_dir = "products"
            os.makedirs(products_dir, exist_ok=True)
            files = sorted([
                f for f in os.listdir(products_dir)
                if f.lower().endswith(".txt")
            ])
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps(files).encode("utf-8"))
        else:
            super().do_GET()

server = http.server.HTTPServer(("localhost", 8443), StoreHandler)
ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
ctx.load_cert_chain("localhost+1.pem", "localhost+1-key.pem")
server.socket = ctx.wrap_socket(server.socket, server_side=True)
print("Serving at https://localhost:8443")
server.serve_forever()
