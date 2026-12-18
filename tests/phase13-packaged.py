#!/usr/bin/env python3
"""Exercise the real packaged UI via Linux accessibility, X11 and the public protocol.
No debugging port, test IPC, browser credentials in argv, or privileged browser process."""
import concurrent.futures
import contextlib
import http.server
import importlib.util
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time

import pyatspi

ROOT = Path(__file__).resolve().parent.parent
DIAG = ROOT / "test-diagnostics"
DIAG.mkdir(exist_ok=True)
LABEL = sys.argv[2]
BINARY = Path(sys.argv[1]).resolve()
MAX_WAIT = 18

def run(*args, **kwargs):
    return subprocess.run(args, check=True, timeout=8, **kwargs)

def until(fn, label, seconds=MAX_WAIT):
    end = time.monotonic() + seconds
    while time.monotonic() < end:
        try:
            value = fn()
            if value:
                return value
        except Exception:
            pass
        time.sleep(.15)
    raise RuntimeError("Packaged automation timeout: " + label)

def walk():
    stack = [pyatspi.Registry.getDesktop(0)]
    visited = 0
    while stack and visited < 5000:
        item = stack.pop()
        visited += 1
        try:
            yield item
            for index in reversed(range(min(item.childCount, 500))):
                child = item.getChildAtIndex(index)
                if child:
                    stack.append(child)
        except Exception:
            pass

def button(name):
    for item in walk():
        try:
            if item.name == name and item.getRoleName() in ("push button", "button", "toggle button"):
                if item.getState().contains(pyatspi.STATE_ENABLED):
                    return item
        except Exception:
            pass
    return None

def click(name):
    item = until(lambda: button(name), name)
    try:
        item.queryComponent().grabFocus()
    except Exception:
        pass
    if not item.queryAction().doAction(0):
        raise RuntimeError("Accessible action refused: " + name)
    time.sleep(.2)

def screenshot(name):
    run("scrot", "-o", str(DIAG / (LABEL + "-" + name + ".png")))

def clipboard():
    return subprocess.check_output(["xclip", "-selection", "clipboard", "-o"], timeout=3).decode().strip()

def clear_clipboard():
    with contextlib.suppress(Exception):
        subprocess.run(["xclip", "-selection", "clipboard", "-i"], input=b"", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=3)

def copy_from(button_name, accept, label):
    clear_clipboard()
    click(button_name)
    try:
        return until(lambda: (value if accept(value := clipboard()) else None), label)
    finally:
        clear_clipboard()

def details():
    data = json.loads(copy_from("Copy connection details", lambda value: value.startswith("{") and "socketPath" in value, "connection details"))
    sock, instance = data["socketPath"], data["instance"]
    assert re.fullmatch(r"/tmp/0xowl-[A-Za-z0-9]+/automation\.sock", sock)
    assert re.fullmatch(r"[a-f0-9-]{36}", instance)
    assert Path(sock).is_socket()
    assert Path(sock).stat().st_mode & 0o777 == 0o600
    assert Path(sock).parent.stat().st_mode & 0o777 == 0o700
    return sock, instance

def pair():
    click("Connect Application")
    return copy_from("Copy one-use code", lambda value: re.fullmatch(r"[a-f0-9]{64}", value) is not None, "private pairing code")

def allow_dialog(name=""):
    args = ["node", str(ROOT / "tests/native-browser-dialog.cjs"), "Bowl external automation", "allow", "", LABEL + "-" + name if name else ""]
    p = subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    return p

def approve():
    until(lambda: button("Approve client"), "pending client")
    screenshot("pending")
    click("Approve client")

def fixture_client(exe, file, prefix, endpoint):
    code = pair()
    child = subprocess.Popen([exe, str(ROOT / "tests/reference-clients" / file), *endpoint, "--fixture"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    try:
        child.stdin.write(code + "\n")
        child.stdin.close()
        child.stdin = None
        del code
        dialog = allow_dialog(prefix.lower() + "-review")
        approve()
        if dialog.wait(timeout=15) != 0:
            raise RuntimeError("Packaged native review not observed")
        for _ in range(3):
            dialog = allow_dialog()
            if dialog.wait(timeout=15) != 0:
                raise RuntimeError("Packaged subsequent review not observed")
        output, _ = child.communicate(timeout=30)
        assert child.returncode == 0 and prefix + "_CLIENT_PASS" in output, "Reference client failed"
        assert prefix + "_FIXTURE_PASS" in output, "Fixture result missing"
        line = next(row for row in output.splitlines() if row.startswith(prefix + "_TABLE "))
        table = json.loads(line.split(" ", 1)[1])
        expected = "two" if prefix == "PYTHON" else "beta"
        assert any(expected in row for tab in table for row in tab), "No actual table result"
        screenshot(prefix.lower() + "-complete")
        print("PHASE13_PACKAGED_CLIENT_PASS", LABEL, prefix, flush=True)
    finally:
        if child.poll() is None:
            child.kill()
            child.wait(timeout=5)

def connect_readonly(endpoint):
    spec = importlib.util.spec_from_file_location("reference_client", ROOT / "tests/reference-clients/python.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    client = module.Client(*endpoint)
    code = pair()
    with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool:
        pending = pool.submit(client.connect, code, "Packaged read-only fixture", ["metadata", "events"])
        del code
        approve()
        pending.result(timeout=20)
    assert client.request("page.title")["title"] == "Bowl protocol fixture"
    return client

def main():
    assert os.getuid() != 0
    html = (ROOT / "tests/fixtures/automation.html").read_bytes()

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.end_headers()
            self.wfile.write(html)
        def log_message(self, *_):
            pass

    web = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=web.serve_forever, daemon=True).start()
    profile = tempfile.mkdtemp(prefix="owl13-package-")
    app = None
    client = None
    try:
        with open(DIAG / (LABEL + ".log"), "wb") as log:
            app = subprocess.Popen([str(BINARY), "--user-data-dir=" + profile, "--force-renderer-accessibility"], stdout=log, stderr=subprocess.STDOUT)
            def find_window():
                for line in subprocess.check_output(["wmctrl", "-lp"], timeout=3).decode().splitlines():
                    fields = line.split(None, 4)
                    if len(fields) >= 5 and fields[2] == str(app.pid) and "Bowl" in fields[4]:
                        return fields[0]
                return None
            window = until(find_window, "packaged main window")
            assert b"--no-sandbox" not in Path("/proc/%d/cmdline" % app.pid).read_bytes().split(b"\0")
            run("wmctrl", "-ir", window, "-e", "0,30,30,1450,900")
            run("wmctrl", "-ia", window)
            time.sleep(1)
            run("xdotool", "key", "ctrl+l")
            run("xdotool", "type", "--clearmodifiers", "http://127.0.0.1:%d/" % web.server_port)
            run("xdotool", "key", "Return")
            time.sleep(1)
            click("Automation Server settings")
            until(lambda: button("Enable Automation Server"), "default disabled")
            screenshot("disabled")
            click("Enable Automation Server")
            endpoint = details()
            screenshot("enabled")
            fixture_client("/usr/bin/python3", "python.py", "PYTHON", endpoint)
            fixture_client(shutil.which("node"), "node.cjs", "NODE", endpoint)
            client = connect_readonly(endpoint)
            click("Revoke client")
            try:
                client.request("page.title")
            except (OSError, Exception) as exc:
                # Require a structured closure or a real disconnected socket.
                assert isinstance(exc, OSError) or getattr(exc, "code", None) == "CONNECTION_CLOSED"
            else:
                raise AssertionError("Revoked client still has page access")
            client.close()
            client = None
            click("Disable Automation Server")
            until(lambda: not Path(endpoint[0]).exists(), "socket removed on disable")
            click("Enable Automation Server")
            endpoint = details()
            client = connect_readonly(endpoint)
            run("wmctrl", "-ic", window)
            assert app.wait(timeout=25) == 0
            until(lambda: not Path(endpoint[0]).exists(), "socket removed on browser shutdown")
            assert not Path(endpoint[0]).parent.exists()
            print("PHASE13_PACKAGED_PROTOCOL_PASS", LABEL, flush=True)
    except BaseException:
        with contextlib.suppress(Exception):
            screenshot("failure")
            # Diagnostic names exclude editable/password fields and clipboard values.
            print("Accessible controls:", [item.name for item in walk() if item.getRoleName() in ("push button", "button")][:80], file=sys.stderr)
        raise
    finally:
        clear_clipboard()
        if client:
            with contextlib.suppress(Exception):
                client.stream.close()
                client.sock.close()
        if app and app.poll() is None:
            app.terminate()
            with contextlib.suppress(subprocess.TimeoutExpired):
                app.wait(timeout=5)
            if app.poll() is None:
                app.kill()
                app.wait()
        web.shutdown()
        web.server_close()
        shutil.rmtree(profile, ignore_errors=True)

if __name__ == "__main__":
    if sys.argv[3:] == ["--wait-for-tab"]:
        until(lambda: button("New tab (Ctrl+T)") and any((item.name or "").startswith("Close tab ") for item in walk()), "first rendered tab")
    else:
        main()
