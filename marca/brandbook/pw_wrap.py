import sys, runpy
from playwright.sync_api._generated import BrowserType
_orig = BrowserType.launch
def launch(self, *a, **k):
    k.setdefault("executable_path", "/opt/pw-browsers/chromium")
    return _orig(self, *a, **k)
BrowserType.launch = launch
script = sys.argv.pop(1)
sys.argv[0] = script
runpy.run_path(script, run_name="__main__")
