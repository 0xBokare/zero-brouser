#!/usr/bin/env python3
"""Internal 0xOwl protocol fixture, not a released SDK."""
import argparse
import getpass
import json
import re
import socket
import sys
import uuid
import warnings
import time

MAX = 262144

class RemoteError(Exception):
    def __init__(self, code):
        super().__init__(code)
        self.code = code

class Client:
    def __init__(self, path, instance):
        self.sock = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        self.sock.settimeout(65)
        self.sock.connect(path)
        self.stream = self.sock.makefile("rb")
        self.instance = instance
        self.session = None
        self.token = None
        self.events = []
        self.last_sequence = 0
        self.closed = False

    def exchange(self, message):
        try:
            return self._exchange(message)
        except RemoteError as exc:
            if exc.code in ('INVALID_RESPONSE', 'CONNECTION_CLOSED'):
                self.invalidate()
            raise
        except OSError:
            self.invalidate()
            raise RemoteError('CONNECTION_CLOSED') from None

    def invalidate(self):
        if not self.closed:
            self.closed = True
            self.token = None
            self.stream.close()
            self.sock.close()

    def _exchange(self, message):
        if self.closed:
            raise RemoteError('CONNECTION_CLOSED')
        self.sock.sendall((json.dumps(message, separators=(",", ":")) + "\n").encode())
        deadline = time.monotonic() + 65
        while True:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                self.invalidate()
                raise RemoteError('CLIENT_TIMEOUT')
            self.sock.settimeout(remaining)
            line = self.stream.readline(MAX + 1)
            if not line or len(line) > MAX or not line.endswith(b"\n"):
                raise RemoteError("CONNECTION_CLOSED")
            try:
                value = json.loads(line)
            except (ValueError, UnicodeError):
                raise RemoteError("INVALID_RESPONSE") from None
            if not isinstance(value, dict) or type(value.get("version")) is not int or value["version"] != 1:
                raise RemoteError("INVALID_RESPONSE")
            if isinstance(value.get("event"), str):
                if set(value) != {'version', 'event', 'sequence', 'data'} or type(value.get('sequence')) is not int or value['sequence'] <= self.last_sequence or not isinstance(value.get('data'), dict):
                    raise RemoteError("INVALID_RESPONSE")
                self.last_sequence = value['sequence']
                self.events.append(value)
                self.events = self.events[-100:]
                continue
            if value.get('id') != message['id'] or set(value) not in ({'version', 'id', 'result'}, {'version', 'id', 'error'}):
                raise RemoteError("INVALID_RESPONSE")
            if "error" in value:
                error = value['error']
                if not isinstance(error, dict) or set(error) != {'code', 'message'} or not isinstance(error['code'], str) or not re.fullmatch(r'[A-Z_]{1,64}', error['code']) or not isinstance(error['message'], str) or len(error['message']) > 256:
                    raise RemoteError('INVALID_RESPONSE')
                raise RemoteError(error['code'])
            return value["result"]

    def connect(self, pair, label, capabilities):
        result = self.exchange({"version": 1, "id": str(uuid.uuid4()), "method": "session.connect",
                                "params": {"instance": self.instance, "pair": pair, "label": label, "capabilities": capabilities}})
        if not isinstance(result, dict) or result.get("instance") != self.instance or not isinstance(result.get("session"), str) or not re.fullmatch(r"[a-f0-9]{64}", result.get("token", "")):
            raise RemoteError("INVALID_RESPONSE")
        if result.get('id') != result['session'] or not isinstance(result.get('target'), dict) or not isinstance(result.get('quota'), dict) or result.get('capabilities') != capabilities:
            raise RemoteError('INVALID_RESPONSE')
        self.session, self.token = result["session"], result["token"]
        return result["target"]

    def request(self, method, params=None):
        if not self.session:
            raise RemoteError("AUTHENTICATION_REQUIRED")
        return self.exchange({"version": 1, "id": str(uuid.uuid4()), "instance": self.instance,
                              "session": self.session, "token": self.token, "method": method,
                              "params": {} if params is None else params})

    def close(self):
        if self.closed:
            return
        try:
            if self.session:
                self.request("session.disconnect")
        except (RemoteError, OSError):
            pass
        finally:
            self.invalidate()

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.close()

def main():
    parser = argparse.ArgumentParser(description="Internal 0xOwl qualification fixture")
    parser.add_argument("socket")
    parser.add_argument("instance")
    parser.add_argument("--fixture", action="store_true")
    args = parser.parse_args()
    with warnings.catch_warnings():
        warnings.simplefilter("error", getpass.GetPassWarning)
        pair = getpass.getpass("One-use pairing code (hidden): ") if sys.stdin.isatty() else sys.stdin.readline(66).strip()
    if not re.fullmatch(r"[a-f0-9]{64}", pair):
        raise RemoteError("AUTHENTICATION_FAILED")
    with Client(args.socket, args.instance) as client:
        caps = ["metadata", "discover", "extract", "interact", "events"] if args.fixture else ["metadata"]
        target = client.connect(pair, "Internal Python fixture", caps)
        pair = None
        print("PYTHON_TITLE", json.dumps(client.request("page.title")), flush=True)
        if args.fixture:
            if not re.fullmatch(r"http://127\.0\.0\.1:\d+", target["origin"]):
                raise RemoteError("TARGET_NOT_AUTHORIZED")
            client.request("events.subscribe")
            scan = client.request("page.scan", {"limit": 50})
            print("PYTHON_DISCOVERY", len(scan["elements"]), flush=True)
            field = next(e for e in scan["elements"] if e["name"] == "Search fixture" and e["role"] == "textbox")
            button = next(e for e in scan["elements"] if e["name"] == "Run fixture" and e["role"] == "button")
            for value in ("one", "two"):
                client.request("element.fill", {"ref": field["ref"], "value": value})
                client.request("element.click", {"ref": button["ref"]})
                client.request("wait.text", {"text": "Result " + value, "timeoutMs": 3000})
            table = client.request("data.extractTable")
            processed = [row[0] for tab in table for row in tab if len(row) >= 2 and row[1] == 'Processed']
            print('PYTHON_PROCESSED', json.dumps(processed), flush=True)
            print("PYTHON_TABLE", json.dumps(table), flush=True)
            if "two" not in json.dumps(table):
                raise RemoteError("FIXTURE_RESULT_MISSING")
            print("PYTHON_FIXTURE_PASS", flush=True)
        print("PYTHON_CLIENT_PASS", flush=True)

if __name__ == "__main__":
    try:
        main()
    except (RemoteError, OSError, ValueError, StopIteration, getpass.GetPassWarning) as exc:
        print("PYTHON_CLIENT_ERROR", getattr(exc, "code", "FAILED"), file=sys.stderr)
        sys.exit(1)
