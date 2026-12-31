from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT=Path("dist-web").resolve()
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(ROOT),**kwargs)
    def do_GET(self):
        path=Path(self.translate_path(self.path))
        if not path.exists() and "." not in path.name:
            self.path="/index.html"
        return super().do_GET()
if __name__=="__main__":
    ThreadingHTTPServer(("127.0.0.1",4173),Handler).serve_forever()
