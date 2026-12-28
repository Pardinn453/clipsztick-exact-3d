#!/usr/bin/env python3
"""
Synthesizes synced fast masculine PT-BR 2nd-person narration (pt-BR-AntonioNeural)
matching the exact 52s (1560-frame) @clipsztick shot-for-shot timeline,
plus 12 crisp diegetic SFX WAVs and clean timed subtitle chunks.
"""
import asyncio
import json
import math
import os
import random
import struct
import subprocess
import wave

import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO_DIR = os.path.join(ROOT, "public", "audio")
DATA_DIR = os.path.join(ROOT, "src", "data")
TMP_DIR = os.path.join(ROOT, ".tmp_audio")
os.makedirs(AUDIO_DIR, exist_ok=True)
os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(TMP_DIR, exist_ok=True)

VOICE = "pt-BR-AntonioNeural"
TOTAL_DURATION = 52.0

# (id, start_sec, max_dur_sec, text)
LINES = [
    ("l01", 0.25, 4.5, "Você só queria atravessar o corredor em paz, sem chamar a atenção de ninguém."),
    ("l02", 5.15, 3.7, "Mas um cara te agarra pela mochila e te joga com tudo contra os armários."),
    ("l03", 9.10, 3.3, "Ei, tampinha! Não viu que eu estava passando? Mas ele veio por trás de você."),
    ("l04", 12.65, 2.75, "O capitão do time. E os amigos dele já chegam cercando você."),
    ("l05", 15.65, 3.2, "Ele agarra seu moletom. Sua mão fecha devagar, tremendo pra segurar a força."),
    ("l06", 19.15, 3.2, "Mas você vê o celular laranja gravando tudo, refletido bem nos seus olhos."),
    ("l07", 22.65, 3.2, "Eles pisam no seu caderno, deixam a marca quarenta e seis, e você engole em seco."),
    ("l08", 26.25, 5.0, "No banheiro, você lava o rosto roxo. Até ver a porta abrindo pelo espelho."),
    ("l09", 31.70, 3.6, "Quando te soltam, já estão revendo o vídeo e rindo. E você fica ali, sozinho."),
    ("l10", 35.65, 3.5, "A sua mão continua fechada na barra de aço — ou no que sobrou dela."),
    ("l11", 39.40, 3.5, "Você endireita a barra com uma mão, alisa as marcas com o polegar e confere se ficou reto."),
    ("l12", 43.35, 3.2, "Você sai do banheiro. E, ainda um pouquinho irritado, bate a porta..."),
    ("l13", 48.60, 2.9, "e metade dela cai no corredor."),
]


def ffprobe_duration(path: str) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            path,
        ],
        text=True,
    ).strip()
    return float(out)


async def synth_narration():
    segments = []
    subtitles = []

    for lid, start, max_dur, text in LINES:
        raw_mp3 = os.path.join(TMP_DIR, f"{lid}_raw.mp3")
        fit_wav = os.path.join(TMP_DIR, f"{lid}_fit.wav")

        comm = edge_tts.Communicate(text, VOICE, rate="+14%", pitch="-1Hz")
        await comm.save(raw_mp3)
        dur = ffprobe_duration(raw_mp3)

        tempo = 1.0
        if dur > max_dur - 0.08:
            tempo = min(1.42, dur / (max_dur - 0.12))

        af = f"atempo={tempo:.4f}" if tempo > 1.01 else "anull"
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-i",
                raw_mp3,
                "-af",
                f"{af},loudnorm=I=-16:TP=-1.5:LRA=11",
                "-ar",
                "44100",
                "-ac",
                "1",
                fit_wav,
            ],
            check=True,
        )
        final_dur = ffprobe_duration(fit_wav)
        segments.append((lid, start, fit_wav, final_dur))

        # Split into crisp 3-5 word cinematic subtitle lines at bottom edge!
        words = text.split()
        chunk_size = 5
        chunks = [" ".join(words[i : i + chunk_size]) for i in range(0, len(words), chunk_size)]
        total_chars = sum(len(c) for c in chunks)
        cur = start
        for c in chunks:
            cdur = final_dur * (len(c) / max(1, total_chars))
            subtitles.append({"start": round(cur, 3), "end": round(cur + cdur, 3), "text": c})
            cur += cdur

    # Mix all narration lines onto exact 52.0s timeline
    inputs = ["-f", "lavfi", "-t", f"{TOTAL_DURATION}", "-i", "anullsrc=r=44100:cl=mono"]
    filters = []
    mix_labels = ["[0:a]"]
    for idx, (_lid, start, wav_path, _fdur) in enumerate(segments, start=1):
        inputs += ["-i", wav_path]
        ms = int(round(start * 1000))
        filters.append(f"[{idx}:a]adelay={ms}|{ms}[a{idx}]")
        mix_labels.append(f"[a{idx}]")

    filter_complex = ";".join(filters) + f";{''.join(mix_labels)}amix=inputs={len(mix_labels)}:normalize=0:duration=first,alimiter=limit=0.95[out]"
    out_mp3 = os.path.join(AUDIO_DIR, "narration.mp3")
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", filter_complex, "-map", "[out]", "-b:a", "192k", out_mp3],
        check=True,
    )

    sub_path = os.path.join(DATA_DIR, "subtitles.json")
    with open(sub_path, "w", encoding="utf-8") as f:
        json.dump(subtitles, f, ensure_ascii=False, indent=2)
    print(f"[audio] Narration ready: {out_mp3} ({ffprobe_duration(out_mp3):.2f}s), {len(subtitles)} subtitle chunks")


def write_wav(path: str, samples, sr=44100):
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        frames = bytearray()
        for s in samples:
            v = max(-1.0, min(1.0, s))
            frames += struct.pack("<h", int(v * 32767))
        w.writeframes(frames)


def synth_sfx():
    sr = 44100
    rng = random.Random(42)

    # 1. Soft school corridor sneaker footsteps (4.5s)
    n = int(sr * 4.5)
    s = [0.0] * n
    for k in range(11):
        t0 = int((0.15 + k * 0.39) * sr)
        for i in range(int(sr * 0.12)):
            if t0 + i < n:
                t = i / sr
                env = math.exp(-t * 32)
                s[t0 + i] += env * (0.35 * math.sin(2 * math.pi * 135 * t) + 0.25 * (rng.random() * 2 - 1)) * 0.45
    write_wav(os.path.join(AUDIO_DIR, "sfx_footsteps.wav"), s, sr)

    # 2. Heavy metallic locker slam + rustling notebook pages (1.1s)
    n = int(sr * 1.1)
    s = []
    for i in range(n):
        t = i / sr
        thud = math.exp(-t * 14) * math.sin(2 * math.pi * (82 + 40 * math.exp(-t * 30)) * t)
        clang = math.exp(-t * 9) * (0.4 * math.sin(2 * math.pi * 318 * t) + 0.28 * math.sin(2 * math.pi * 511 * t))
        paper = math.exp(-max(0, t - 0.12) * 5) * (rng.random() * 2 - 1) * (0.28 if t > 0.1 else 0.0)
        s.append((thud * 0.65 + clang * 0.35 + paper * 0.3) * 0.85)
    write_wav(os.path.join(AUDIO_DIR, "sfx_locker_slam.wav"), s, sr)

    # 3. Tense fist clench leather/cloth creak + low sub hum (1.3s)
    n = int(sr * 1.3)
    s = []
    for i in range(n):
        t = i / sr
        env = math.sin(min(1.0, t / 0.25) * math.pi * 0.5) * math.exp(-max(0, t - 0.7) * 3.5)
        sub = math.sin(2 * math.pi * (58 + t * 18) * t) * 0.45
        creak = math.sin(2 * math.pi * (240 + math.sin(t * 24) * 30) * t) * 0.15
        s.append(env * (sub + creak) * 0.75)
    write_wav(os.path.join(AUDIO_DIR, "sfx_fist_clench.wav"), s, sr)

    # 4. Crisp smartphone recording chime / lens glint (0.55s)
    n = int(sr * 0.55)
    s = [math.exp(-(i / sr) * 8) * (0.5 * math.sin(2 * math.pi * 1180 * (i / sr)) + 0.35 * math.sin(2 * math.pi * 1760 * (i / sr))) * 0.55 for i in range(n)]
    write_wav(os.path.join(AUDIO_DIR, "sfx_phone_glint.wav"), s, sr)

    # 5. Heavy sneaker stomp on paper (0.45s)
    n = int(sr * 0.45)
    s = [math.exp(-(i / sr) * 22) * (0.65 * math.sin(2 * math.pi * 92 * (i / sr)) + 0.45 * (rng.random() * 2 - 1)) * 0.75 for i in range(n)]
    write_wav(os.path.join(AUDIO_DIR, "sfx_paper_stomp.wav"), s, sr)

    # 6. Running bathroom sink water & face splash (2.4s)
    n = int(sr * 2.4)
    s = []
    lp = 0.0
    for i in range(n):
        t = i / sr
        env = min(1.0, t / 0.2) * min(1.0, (2.4 - t) / 0.4)
        splash = 1.0 + 0.65 * math.sin(t * 7.5) ** 2
        white = rng.random() * 2 - 1
        lp = lp * 0.82 + white * 0.18
        s.append(env * splash * lp * 0.42)
    write_wav(os.path.join(AUDIO_DIR, "sfx_water_splash.wav"), s, sr)

    # 7. Bathroom door creaking open (0.85s)
    n = int(sr * 0.85)
    s = []
    for i in range(n):
        t = i / sr
        env = math.sin((t / 0.85) * math.pi)
        f = 340 + 180 * math.sin(t * 9)
        s.append(env * (0.4 * math.sin(2 * math.pi * f * t) + 0.2 * math.sin(2 * math.pi * f * 2.02 * t)) * 0.45)
    write_wav(os.path.join(AUDIO_DIR, "sfx_door_creak.wav"), s, sr)

    # 8. Jaw-dropping 3D steel handrail crushing & twisting metallic groan! (2.6s)
    n = int(sr * 2.6)
    s = []
    for i in range(n):
        t = i / sr
        env = min(1.0, t / 0.18) * math.exp(-max(0, t - 2.0) * 3.5)
        f1 = 165 + 75 * math.sin(t * 4.2)
        f2 = 412 + 120 * math.sin(t * 7.5 + 1.1)
        f3 = 890 + 190 * math.cos(t * 11.0)
        grit = (rng.random() * 2 - 1) * 0.18 * (0.5 + 0.5 * math.sin(t * 19))
        s.append(env * (0.42 * math.sin(2 * math.pi * f1 * t) + 0.28 * math.sin(2 * math.pi * f2 * t) + 0.16 * math.sin(2 * math.pi * f3 * t) + grit) * 0.82)
    write_wav(os.path.join(AUDIO_DIR, "sfx_metal_crush.wav"), s, sr)

    # 9. Smooth metallic bar straighten + bright sparkle ping! (1.5s)
    n = int(sr * 1.5)
    s = []
    for i in range(n):
        t = i / sr
        slide = math.sin(min(1.0, t / 0.9) * math.pi) * math.sin(2 * math.pi * (380 + t * 280) * t) * 0.22
        ping = math.exp(-max(0, t - 0.92) * 8) * (math.sin(2 * math.pi * 1560 * t) + 0.5 * math.sin(2 * math.pi * 2340 * t)) * (0.45 if t > 0.9 else 0.0)
        s.append((slide + ping) * 0.72)
    write_wav(os.path.join(AUDIO_DIR, "sfx_metal_straight.wav"), s, sr)

    # 10. Heavy wooden door slam + dramatic oak CRACK IN HALF & clatter! (1.5s)
    n = int(sr * 1.5)
    s = []
    for i in range(n):
        t = i / sr
        # Initial door slam at t=0.05s
        slam = math.exp(-max(0, t - 0.04) * 20) * (0.7 * math.sin(2 * math.pi * 95 * t) + 0.4 * (rng.random() * 2 - 1)) if t >= 0.04 else 0.0
        # Dramatic diagonal wood CRACK at t=0.38s
        crack = math.exp(-max(0, t - 0.38) * 16) * (0.85 * (rng.random() * 2 - 1) + 0.55 * math.sin(2 * math.pi * 210 * t)) if t >= 0.38 else 0.0
        # Upper half of door hitting hallway floor at t=0.92s
        thud = math.exp(-max(0, t - 0.92) * 14) * (0.75 * math.sin(2 * math.pi * 78 * t) + 0.35 * (rng.random() * 2 - 1)) if t >= 0.92 else 0.0
        s.append((slam * 0.75 + crack * 0.95 + thud * 0.8) * 0.85)
    write_wav(os.path.join(AUDIO_DIR, "sfx_door_crack.wav"), s, sr)

    print("[audio] 10 diegetic SFX WAVs ready!")


if __name__ == "__main__":
    asyncio.run(synth_narration())
    synth_sfx()
