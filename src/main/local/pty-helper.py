"""Linux-only controlling PTY. Private stdin/stdout framing; never a server."""
import base64
import errno
import fcntl
import json
import os
import pty
import select
import signal
import struct
import sys
import termios
import time

def emit(value):
    sys.stdout.buffer.write(json.dumps(value, ensure_ascii=True).encode() + b"\n")
    sys.stdout.buffer.flush()

def resize(fd, cols, rows):
    fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", rows, cols, 0, 0))

def members(session):
    # Shell job-control processes have different groups within the same session.
    for name in os.listdir("/proc"):
        if name.isdecimal():
            pid = int(name)
            try:
                if os.getsid(pid) == session:
                    yield pid
            except (ProcessLookupError, PermissionError):
                pass

def process_snapshot():
    # Read identity and ancestry, not command lines or environments.
    result = {}
    for name in os.listdir("/proc"):
        if not name.isdecimal():
            continue
        try:
            with open("/proc/" + name + "/stat", encoding="utf-8") as stream:
                fields = stream.read().rsplit(")", 1)[1].split()
            result[int(name)] = (fields[0], int(fields[1]), int(fields[3]), fields[19])
        except (OSError, ValueError, IndexError, UnicodeError):
            continue
    return result

def observed_descendants(session):
    records = process_snapshot()
    ids = {session}
    while True:
        additions = {pid for pid, record in records.items()
                     if record[1] in ids or record[2] == session} - ids
        if not additions:
            break
        ids.update(additions)
    return {pid: records[pid][3] for pid in ids if pid in records and pid != session}

def still_alive(observed, session):
    records = process_snapshot()
    return any(record[0] not in ("Z", "X") and
               ((pid in observed and observed[pid] == record[3]) or record[2] == session)
               for pid, record in records.items() if pid != session)

def signal_session(session, sig):
    for pid in members(session):
        try:
            os.kill(pid, sig)
        except (ProcessLookupError, PermissionError):
            pass

def main():
    if sys.platform != "linux" or len(sys.argv) < 3:
        raise RuntimeError("Linux PTY backend unavailable")
    cwd, executable, *args = sys.argv[1:]
    if not os.path.isabs(executable) or not os.path.isabs(cwd):
        raise RuntimeError("Absolute executable and working directory required")
    stopping = False
    def stop(_sig, _frame):
        nonlocal stopping
        stopping = True
    signal.signal(signal.SIGTERM, stop)
    signal.signal(signal.SIGINT, stop)
    pid, master = pty.fork()
    if pid == 0:
        try:
            signal.signal(signal.SIGTERM, signal.SIG_DFL)
            signal.signal(signal.SIGINT, signal.SIG_DFL)
            os.chdir(cwd)
            os.execve(executable, [executable, *args], os.environ)
        except Exception as err:
            os.write(2, ("Unable to start interpreter: " + str(err) + "\r\n").encode(errors="replace"))
            os._exit(127)
    resize(master, 80, 24)
    os.set_blocking(master, False)
    os.set_blocking(0, False)
    emit({"kind": "ready", "pid": pid})
    pending = bytearray()
    incoming = bytearray()
    status = None
    eof = False
    try:
        while not stopping and not eof:
            read, write, _ = select.select([master, 0] if len(pending) < 65536 else [master], [master] if pending else [], [], .1)
            if 0 in read:
                block = os.read(0, 65536)
                if not block:
                    stopping = True
                    break
                incoming.extend(block)
                if len(incoming) > 131072:
                    raise RuntimeError("Input framing limit")
                while b"\n" in incoming:
                    line, _, remainder = incoming.partition(b"\n")
                    incoming = bytearray(remainder)
                    message = json.loads(line)
                    kind = message.get("kind")
                    if kind == "input":
                        data = base64.b64decode(message["data"], validate=True)
                        if len(data) > 16384 or len(pending) + len(data) > 131072:
                            raise RuntimeError("Input queue limit")
                        pending.extend(data)
                    elif kind == "resize":
                        cols, rows = message["cols"], message["rows"]
                        if not (isinstance(cols, int) and isinstance(rows, int) and 2 <= cols <= 400 and 2 <= rows <= 200):
                            raise RuntimeError("Invalid terminal size")
                        resize(master, cols, rows)
                    elif kind == "close":
                        stopping = True
                        break
                    else:
                        raise RuntimeError("Invalid PTY operation")
            if master in write and pending:
                try:
                    sent = os.write(master, pending)
                    del pending[:sent]
                except BlockingIOError:
                    pass
            if master in read:
                try:
                    data = os.read(master, 16384)
                except OSError as err:
                    if err.errno != errno.EIO:
                        raise
                    data = b""
                if data:
                    emit({"kind": "output", "data": base64.b64encode(data).decode("ascii")})
                else:
                    eof = True
            # Keep leader unreaped until cleanup so its session ID cannot be reused.
            # If the shell exits while a background child retains the TTY, end the session.
            if os.waitid(os.P_PID, pid, os.WEXITED | os.WNOHANG | os.WNOWAIT) is not None:
                if master not in read:
                    eof = True
    finally:
        observed = observed_descendants(pid)
        try:
            for sig, wait in [(signal.SIGHUP, .15), (signal.SIGTERM, .25), (signal.SIGKILL, .05)]:
                signal_session(pid, sig)
                time.sleep(wait)
            os.close(master)
        finally:
            try:
                deadline = time.monotonic() + 1.0
                while time.monotonic() < deadline:
                    reaped, value = os.waitpid(pid, os.WNOHANG)
                    if reaped:
                        status = value
                        break
                    time.sleep(.05)
            except ChildProcessError:
                status = None
        # Hangup may stop an elevated foreground process, but an ordinary
        # user cannot guarantee signals to another UID or separate OS session.
        for _ in range(10):
            if not still_alive(observed, pid):
                break
            time.sleep(.05)
        cleanup = "unconfirmed" if status is None or still_alive(observed, pid) else "confirmed"
        code = os.waitstatus_to_exitcode(status) if status is not None else -1
        try:
            emit({"kind": "exit", "code": code, "cleanup": cleanup})
        except BrokenPipeError:
            pass

if __name__ == "__main__":
    try:
        main()
    except Exception as err:
        try:
            emit({"kind": "error", "message": str(err)[:300]})
        except BrokenPipeError:
            pass
        sys.exit(1)
