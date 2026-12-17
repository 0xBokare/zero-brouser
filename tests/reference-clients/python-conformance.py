#!/usr/bin/env python3
"""Standard-library test of malformed peer responses; no real browser credentials."""
import importlib.util
import json
import os
import socket
import tempfile
import threading
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location("owl_reference", Path(__file__).with_name("python.py"))
ref = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ref)

class Conformance(unittest.TestCase):
    def test_peer(self):
        cases = [
            (lambda m: b'{invalid}\n', 'INVALID_RESPONSE'),
            (lambda m: json.dumps({'version':1,'id':'wrong','result':{}}).encode()+b'\n', 'INVALID_RESPONSE'),
            (lambda m: json.dumps({'version':1,'event':'operation.completed','sequence':0,'data':{'id':'x'}}).encode()+b'\n', 'INVALID_RESPONSE'),
            (lambda m: json.dumps({'version':1,'id':m['id'],'error':{'code':'CAPABILITY_DENIED','message':'secret test marker'}}).encode()+b'\n', 'CAPABILITY_DENIED'),
            (lambda m: b'', 'CONNECTION_CLOSED'),
        ]
        for reply, expected in cases:
            with self.subTest(expected=expected), tempfile.TemporaryDirectory() as temp:
                path = os.path.join(temp, 'peer.sock')
                listener = socket.socket(socket.AF_UNIX)
                listener.bind(path)
                listener.listen(1)
                def worker():
                    conn, _ = listener.accept()
                    with conn, conn.makefile('rb') as reader:
                        message = json.loads(reader.readline(32769))
                        payload = reply(message)
                        if payload:
                            conn.sendall(payload)
                thread = threading.Thread(target=worker, daemon=True)
                thread.start()
                client = ref.Client(path, 'fake-instance')
                client.session, client.token = 'fake-session', '0'*64
                try:
                    with self.assertRaises(ref.RemoteError) as caught:
                        client.request('page.title')
                    self.assertEqual(caught.exception.code, expected)
                    self.assertNotIn('secret test marker', str(caught.exception))
                    if expected != 'CAPABILITY_DENIED':
                        self.assertTrue(client.closed)
                        self.assertIsNone(client.token)
                finally:
                    client.invalidate()
                    thread.join(timeout=3)
                    listener.close()
                    self.assertFalse(thread.is_alive())

if __name__ == '__main__':
    unittest.main()
