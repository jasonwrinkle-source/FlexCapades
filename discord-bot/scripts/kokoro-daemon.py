#!/usr/bin/env python3
"""Persistent local Kokoro TTS daemon (Unix socket, JSON lines).

Kokoro-82M af_heart is a warm American female voice and far more
natural than Piper Amy/espeak. Loading the 326 MB fp32 model takes
seconds, so this daemon loads once; scripts/tts-adapter.mjs starts
it on demand and sends one line per request. No cloud/key/spend.
Env: CAPADES_KOKORO_MODEL, CAPADES_KOKORO_VOICES,
CAPADES_KOKORO_VOICE (default af_heart), CAPADES_KOKORO_SPEED,
CAPADES_KOKORO_SOCKET.
"""
import json
import os
import socket
import sys
import tempfile
import threading
import queue
import time

SOCK = os.environ.get("CAPADES_KOKORO_SOCKET", "/tmp/capades-kokoro.sock")
MODEL = os.environ.get("CAPADES_KOKORO_MODEL", "/opt/kokoro/kokoro-v1.0.onnx")
VOICES = os.environ.get("CAPADES_KOKORO_VOICES", "/opt/kokoro/voices-v1.0.bin")
VOICE = os.environ.get("CAPADES_KOKORO_VOICE", "af_heart")
# Both room voices warmed at startup so the first Steward line
# does not pay a cold voice-style load mid-conversation.
WARM_VOICES = [v.strip() for v in os.environ.get(
    "CAPADES_KOKORO_WARM_VOICES", "af_heart,af_sarah").split(",")
    if v.strip()]
SPEED = float(os.environ.get("CAPADES_KOKORO_SPEED", "0.95"))


def main():
    from kokoro_onnx import Kokoro
    import soundfile as sf

    tts = Kokoro(MODEL, VOICES)
    # Warm + prove both voices before accepting work.
    for warm in dict.fromkeys([VOICE, *WARM_VOICES]):
        audio, rate = tts.create("Ready.", voice=warm,
                                 speed=SPEED, lang="en-us")
        if len(audio) < rate // 4:
            raise RuntimeError(
                f"kokoro warmup produced no real audio ({warm})")
    # Singleton: never unlink a live daemon's socket.
    # Probe first; a live socket means another daemon is
    # serving — exit instead of stealing its path.
    if os.path.exists(SOCK):
        probe = socket.socket(socket.AF_UNIX,
                              socket.SOCK_STREAM)
        probe.settimeout(1)
        try:
            probe.connect(SOCK)
            print("kokoro daemon already serving; exiting",
                  flush=True)
            return
        except OSError:
            os.unlink(SOCK)  # stale socket, reclaim
        finally:
            probe.close()
    server = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
    server.bind(SOCK)
    server.listen(4)
    started = time.time()
    print(f"kokoro ready pid:{os.getpid()} voices:{VOICE},{chr(44).join(WARM_VOICES)} socket:{SOCK}", flush=True)
    # Interrupt lag: synthesis is serial (one model), but a
    # queued request whose client was killed on interrupt must
    # not synthesize ahead of the interrupting reply. Accept
    # threaded, queue work, skip disconnected clients.
    work = queue.Queue()
    def client_gone(conn):
        try:
            conn.setblocking(False)
            try:
                return conn.recv(1, socket.MSG_PEEK) == b""
            except BlockingIOError:
                return False
            finally:
                conn.setblocking(True)
        except OSError:
            return True
    def worker():
        while True:
            conn, req, queued_at = work.get()
            try:
                if req.get("ping"):
                    reply = {"ok": True, "pong": True,
                             "pid": os.getpid(),
                             "uptime_ms": int(
                                 (time.time() - started) * 1000),
                             "model_loaded": True}
                    conn.sendall((json.dumps(reply) + "\n")
                                 .encode("utf-8"))
                    conn.close()
                    continue
                # Clients write (never half-close) then wait
                # for the reply, so a FIN here really means
                # cancelled. (Half-closing clients made this
                # skip EVERY synth live 23:38: 5s+5s+adapter
                # timeouts, synth_ms 10-13s, fallback voice.)
                if client_gone(conn):
                    print("kokoro skipped cancelled synth", flush=True)
                    conn.close()
                    continue
                text = str(req["text"]).strip()
                if not text:
                    raise ValueError("empty text")
                speed = float(req.get("speed") or SPEED)
                synth_t0 = time.time()
                audio, rate = tts.create(
                    text, voice=req.get("voice") or VOICE,
                    speed=speed, lang="en-us")
                fd, path = tempfile.mkstemp(
                    prefix="capades-tts-", suffix=".wav", dir="/tmp")
                os.close(fd)
                sf.write(path, audio, rate, subtype="PCM_16")
                synth_ms = int((time.time() - synth_t0) * 1000)
                print(f"kokoro synth pid:{os.getpid()} "
                      f"chars:{len(text)} synth_ms:{synth_ms} "
                      f"queue_ms:{int((synth_t0-queued_at)*1000)}",
                      flush=True)
                reply = {"ok": True, "file": path,
                         "voice": req.get("voice") or VOICE,
                         "speed": speed,
                         "pid": os.getpid(),
                         "uptime_ms": int(
                             (time.time() - started) * 1000),
                         "synth_ms": synth_ms,
                         "queue_ms": int(
                             (synth_t0 - queued_at) * 1000),
                         "sample_rate": rate,
                         "duration_ms": int(len(audio) * 1000 / rate)}
            except Exception as exc:  # adapter falls back loudly
                reply = {"ok": False, "error": str(exc)}
            try:
                conn.sendall((json.dumps(reply) + "\n").encode("utf-8"))
            except OSError:
                pass
            finally:
                conn.close()
    threading.Thread(target=worker, daemon=True).start()
    while True:
        conn, _ = server.accept()
        def handle(c=conn):
            data = b""
            try:
                while not data.endswith(b"\n"):
                    chunk = c.recv(65536)
                    if not chunk:
                        break
                    data += chunk
                work.put((c, json.loads(data.decode("utf-8")), time.time()))
            except Exception:
                c.close()
        threading.Thread(target=handle, daemon=True).start()


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"kokoro daemon failed: {exc}", file=sys.stderr, flush=True)
        raise
