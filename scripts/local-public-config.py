"""Read only public local Supabase client values; do not export service credentials."""
import shlex
import sys
from pathlib import Path

values = {}
for line in Path(sys.argv[1]).read_text().splitlines():
    key, separator, value = line.partition("=")
    if separator and key in {"API_URL", "ANON_KEY", "PUBLISHABLE_KEY"}:
        parts = shlex.split(value)
        if len(parts) == 1:
            values[key] = parts[0]
url = values.get("API_URL", "")
if url not in {"http://127.0.0.1:54321", "http://localhost:54321"}:
    raise RuntimeError("Refusing to target a non-disposable database")
if sys.argv[2] == "url":
    print(url)
else:
    key = values.get("PUBLISHABLE_KEY") or values.get("ANON_KEY")
    if not key:
        raise RuntimeError("Local public key unavailable")
    print(key)
