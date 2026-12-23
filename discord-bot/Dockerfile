# Capades Discord bot + backup facilitator, for Jason's PC.
# Why a PC: Discord voice is UDP; the agent VM's proxy blocks it, a
# home PC with Docker does not. Outbound only — no ports published.
#
# Build via docker-compose.yml (it supplies the steward-livekit
# session core as an additional build context). A plain
# `docker build .` fails on COPY --from=steward — use compose, or
# pass --build-context steward=../steward-livekit.
#
# Voice, all local (no key/cloud/spend at runtime):
#   TTS  Kokoro-82M, two voices (facilitator af_heart female,
#        Steward af_sarah clear/brisk female), fp32 daemon.
#   STT  whisper.cpp base.en q5_1, persistent whisper-server
#        (model stays loaded; CLI is fallback only).
# First build downloads ~420 MB of models; later rebuilds cache.

# --- whisper.cpp build stage ---
FROM debian:bookworm-slim AS whisper-build
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      git cmake g++ make ca-certificates \
 && rm -rf /var/lib/apt/lists/*
RUN git clone --depth 1 --branch v1.7.4 \
      https://github.com/ggml-org/whisper.cpp /src \
 && cmake -S /src -B /src/build \
      -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=OFF \
      -DWHISPER_BUILD_TESTS=OFF -DWHISPER_BUILD_EXAMPLES=ON \
 && cmake --build /src/build -j"$(nproc)" \
      --target whisper-cli whisper-server \
 && test -x /src/build/bin/whisper-cli \
 && test -x /src/build/bin/whisper-server

FROM node:22-bookworm-slim

# ffmpeg: @discordjs/voice/prism-media transcodes TTS wav to Opus.
# python3+venv: Kokoro daemon. espeak-ng: Kokoro phonemizer +
# emergency TTS fallback.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      ffmpeg espeak-ng ca-certificates curl python3 python3-venv \
 && rm -rf /var/lib/apt/lists/*

# Kokoro model + voices + runtime (pinned package; model files
# from the kokoro-onnx v1.0 release).
RUN python3 -m venv /opt/kokoro-venv \
 && /opt/kokoro-venv/bin/pip install --no-cache-dir \
      "kokoro-onnx==0.5.0" "soundfile>=0.12" \
 && mkdir -p /opt/kokoro \
 && curl -fL -o /opt/kokoro/kokoro-v1.0.onnx \
      "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx" \
 && curl -fL -o /opt/kokoro/voices-v1.0.bin \
      "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin" \
 && test -s /opt/kokoro/kokoro-v1.0.onnx \
 && test -s /opt/kokoro/voices-v1.0.bin

# Whisper binary + base.en q5_1 model (~60 MB; small.en
# was ~3x slower per utterance in local timing — latency wins,
# CAPADES_WHISPER_MODEL can point at a bigger model).
COPY --from=whisper-build /src/build/bin/whisper-cli /opt/whisper/whisper-cli
COPY --from=whisper-build /src/build/bin/whisper-server /opt/whisper/whisper-server
RUN curl -fL -o /opt/whisper/ggml-base.en-q5_1.bin \
      "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en-q5_1.bin" \
 && test -s /opt/whisper/ggml-base.en-q5_1.bin \
 && /opt/whisper/whisper-cli --help >/dev/null 2>&1 || true

WORKDIR /app/discord-bot
COPY package.json ./
# Exact pins in package.json (incl. @snazzah/davey, the
# DAVE receive path): no lockfile, so floating ranges
# could silently change the voice library between
# rebuilds. libsodium-wrappers +
# opusscript (package.json) are the voice encryption/Opus codec
# @discordjs/voice needs to play and receive audio.
RUN npm install --omit=dev --no-audit --no-fund \
 && npm cache clean --force

COPY src ./src
COPY scripts ./scripts
# Steward session core (session.js/providers.js/mcp-client.js only
# are loaded; the LiveKit adapter/SDK never enters this image).
COPY --from=steward src /app/steward-livekit/src

# Build-time smoke: Kokoro synthesizes a real line or build fails.
RUN /opt/kokoro-venv/bin/python -c "\
from kokoro_onnx import Kokoro; import soundfile as sf; \
k = Kokoro('/opt/kokoro/kokoro-v1.0.onnx', '/opt/kokoro/voices-v1.0.bin'); \
a, r = k.create('Voice smoke test.', voice='af_heart', lang='en-us'); \
b, r2 = k.create('Steward here.', voice='af_sarah', speed=1.15, lang='en-us'); \
assert len(b) > r2 // 2, 'kokoro steward voice smoke failed'; \
assert all(len(k.create('Ready.', voice=v, lang='en-us')[0]) > 1000 for v in ['af_bella','af_kore','af_sarah','af_aoede']), 'kokoro picker voice smoke failed'; \
assert len(a) > r // 2, 'kokoro smoke: no real audio'; \
sf.write('/tmp/kokoro-smoke.wav', a, r); print('kokoro smoke ok', len(a), r)" \
 && rm -f /tmp/kokoro-smoke.wav

ENV NODE_ENV=production \
    CAPADES_TTS_CMD="node scripts/tts-adapter.mjs"
# Profiles/recordings land here; compose mounts ./data over it.
RUN mkdir -p data && chown -R node:node /app
USER node
CMD ["node", "src/bot.js"]
