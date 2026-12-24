"""Configure a fresh, disposable Supabase CLI stack for authenticated browser CI."""
from pathlib import Path
import re

path = Path("supabase/config.toml")
text = path.read_text()
def set_field(section, key, value):
    global text
    pattern = r"(?ms)(^\[" + re.escape(section) + r"\]\s*\n)(.*?)(?=^\[|\Z)"
    match = re.search(pattern, text)
    if not match:
        raise RuntimeError("Missing disposable config section: " + section)
    body, count = re.subn(r"(?m)^" + re.escape(key) + r"\s*=.*$", lambda _: key + " = " + value, match.group(2))
    if count != 1:
        raise RuntimeError("Missing/duplicate disposable setting: " + key)
    text = text[:match.start(2)] + body + text[match.end(2):]
set_field("auth", "site_url", '"http://127.0.0.1:4173"')
set_field("auth", "additional_redirect_urls", '["http://127.0.0.1:4173/auth/callback", "http://127.0.0.1:4173/auth/callback?type=recovery"]')
set_field("auth.email", "enable_confirmations", "true")
set_field("auth.email", "max_frequency", '"1s"')
path.write_text(text)
