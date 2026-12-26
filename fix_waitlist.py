"""Run from the project folder (the one with build.mjs):  python fix_waitlist.py"""
from pathlib import Path

path = Path("assets/js/site.js")
text = path.read_text(encoding="utf-8")

if "signup_type" in text:
    raise SystemExit("already done")

changes = [
    # Send only the columns that exist in waitlist_signups (id and created_at fill themselves)
    ("const { synced, ...row } = entry;",
     "const row = { name: entry.full_name, email: entry.email, phone: entry.phone, signup_type: 'waitlist' };"),
    # A repeat sign up (409) counts as saved
    ("return res.ok;", "return res.ok || res.status === 409;"),
    # Show success (and fire the Lead event) only when Supabase accepts the row
    ("await saveWaitlist(entry);",
     """let saved = false;
      try { saved = await sendEntry(entry); } catch {}
      let err = f.querySelector('[data-wl-error]');
      if (!err) {
        err = document.createElement('p');
        err.setAttribute('data-wl-error', '');
        err.setAttribute('role', 'alert');
        f.append(err);
      }
      err.textContent = saved ? '' : 'We could not save your details. Check your connection and try again.';
      if (!saved) { btn.disabled = false; return; }"""),
]

for old, new in changes:
    if text.count(old) != 1:
        raise SystemExit("Nothing changed. Could not find: " + old)
    text = text.replace(old, new)

path.write_text(text, encoding="utf-8")
print("updated:", path)
