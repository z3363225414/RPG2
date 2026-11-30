#!/usr/bin/env python3
"""EP09 交付前自检清单 S1–S13 自动化实测验证脚本（输出逐条证据）。"""
import json
import os
import subprocess
import sys
import tempfile
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EP = "ep09-rpgcraft"
EPDIR = os.path.join(ROOT, EP)
OUT = os.path.join(EPDIR, "out")
DEST = r"D:\我的世界素材\rpg2"
NAME = f"{EP}-1080p120"
FPS = 120

FFMPEG = r"C:\ffmpeg\ffmpeg-master-latest-win64-gpl\bin\ffmpeg.exe"
FFPROBE = r"C:\ffmpeg\ffmpeg-master-latest-win64-gpl\bin\ffprobe.exe"
NODE = r"C:\Users\Administrator\AppData\Local\Programs\nodejs\node.exe"
VPY = r"D:\RPG2_env\venv-tts\Scripts\python.exe"

ENV = os.environ.copy()
ENV["PATH"] = f"{os.path.dirname(FFMPEG)};{os.path.dirname(NODE)};" + ENV.get("PATH", "")
ENV["USE_GPU"] = "1"


def laplacian_var(img_path):
    arr = np.asarray(Image.open(img_path).convert("L"), dtype=np.float64)
    h, w = arr.shape
    y0, x0 = (h - 540) // 2, (w - 960) // 2
    crop = arr[y0:y0 + 540, x0:x0 + 960]
    lap = (
        crop[:-2, 1:-1] + crop[2:, 1:-1] + crop[1:-1, :-2] + crop[1:-1, 2:]
        - 4.0 * crop[1:-1, 1:-1]
    )
    return float(np.var(lap))


def main():
    tl = json.load(open(os.path.join(EPDIR, "data", "timeline.json"), encoding="utf-8"))
    sc = json.load(open(os.path.join(EPDIR, "script.json"), encoding="utf-8"))
    dur = float(tl["duration"])
    expected_frames = round(dur * FPS)
    merged = os.path.join(DEST, f"{NAME}-完整.mp4")
    preview = os.path.join(DEST, f"{EP}-60fps-preview.mp4")
    assert os.path.exists(merged), f"Missing {merged}"

    # ---- S1: 清晰度（抽 5 个时刻，含 Boss 重特效段：成片中心 960x540 拉普拉斯方差 / 渲染原图 > 0.5）
    print("=== S1: SHARPNESS (LAPLACIAN VARIANCE RATIO > 0.5) ===")
    scenes = {s["id"]: s for s in tl["scenes"]}
    s1_ids = ["open", "npc", "weapon", "loop", "boss2"]
    s1_times = [round((scenes[sid]["start"] + scenes[sid]["end"]) * 0.5, 2) for sid in s1_ids]
    subprocess.run([NODE, "tools/render.mjs", EP, "stills", ",".join(map(str, s1_times))], cwd=ROOT, env=ENV, check=True)
    tmp = tempfile.mkdtemp(prefix="ep09_s1_")
    s1_min = 999.0
    for sid, t in zip(s1_ids, s1_times):
        raw_png = os.path.join(OUT, "stills", f"t{t:07.2f}.png")
        enc_png = os.path.join(tmp, f"enc_{sid}.png")
        subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", "-y", "-ss", f"{t:.3f}", "-i", merged, "-frames:v", "1", enc_png], check=True)
        vr, ve = laplacian_var(raw_png), laplacian_var(enc_png)
        ratio = ve / max(vr, 1e-6)
        s1_min = min(s1_min, ratio)
        print(f"  {sid:8s} @ {t:6.2f}s: enc={ve:8.1f} raw={vr:8.1f} ratio={ratio:.3f} {'OK' if ratio > 0.5 else 'FAIL'}")
    assert s1_min > 0.5, f"S1 FAILED: min ratio {s1_min:.3f}"

    # ---- S2 & S11: 分段帧数、文件大小 <= 85 MiB、接缝 0 ms、精确帧率与总帧数
    print("\n=== S2 & S11: CHAPTER SIZES, FRAME COUNT, GAPLESS AUDIO CHECK ===")
    n_ch = len(sc["chapters"]) + 1
    ch_frames = 0
    max_mb = 0.0
    for i in range(1, n_ch + 1):
        p = os.path.join(OUT, f"{NAME}-第{i}段.mp4")
        mb = os.path.getsize(p) / (1024 * 1024)
        nf = int(subprocess.check_output([FFPROBE, "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=nb_frames", "-of", "csv=p=0", p]).decode().strip().rstrip(","))
        ch_frames += nf
        max_mb = max(max_mb, mb)
        print(f"  ch {i:2d}: {nf:5d} frames, {mb:5.2f} MiB {'OK' if mb <= 85 else 'FAIL'}")
        assert mb <= 85.0
    m_frames = int(subprocess.check_output([FFPROBE, "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=nb_frames", "-of", "csv=p=0", merged]).decode().strip().rstrip(","))
    m_fps = subprocess.check_output([FFPROBE, "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=avg_frame_rate", "-of", "csv=p=0", merged]).decode().strip().rstrip(",")
    print(f"  Chapter sum={ch_frames}, Merged={m_frames}, Expected={expected_frames}, avg_fps={m_fps}")
    assert ch_frames == expected_frames and m_frames == expected_frames and m_fps == "120/1"
    subprocess.run([VPY, "tools/chapter_audio.py", EP, "--check"], cwd=ROOT, env=ENV, check=True)

    # ---- S2 extra: verify merged audio vs master mix.m4a across all chapter seams
    mix = os.path.join(EPDIR, "assets", "audio", "mix.m4a")
    def pcm16(path):
        raw = subprocess.check_output([FFMPEG, "-v", "error", "-i", path, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"])
        return np.frombuffer(raw, dtype=np.float32)
    j_pcm, ref_pcm = pcm16(merged), pcm16(mix)
    worst_ms = 0.0
    for cid in sc["chapters"]:
        at = scenes[cid]["start"]
        if at + 9 >= dur:
            continue
        seg = ref_pcm[int((at + 2) * 16000):int((at + 7) * 16000)]
        win = j_pcm[int((at + 0.5) * 16000):int((at + 8.5) * 16000)]
        c = np.correlate(win, seg, "valid")
        off = ((at + 0.5) + int(np.argmax(c)) / 16000 - (at + 2)) * 1000.0
        worst_ms = max(worst_ms, abs(off))
        print(f"  merged seam {cid:10s} @ {at:6.2f}s: {off:+.2f} ms")
    print(f"  Worst merged seam offset vs mix.m4a: {worst_ms:.2f} ms")
    assert worst_ms <= 2.0

    # ---- S3: 字幕位于黑边上方 (抽开场、loop、片尾字幕帧检查底部 138px 黑边内全黑无字幕像素)
    print("\n=== S3: SUBTITLES ABOVE LETTERBOX (BOTTOM 138PX PURE BLACK) ===")
    for sid, lid in [("open", "O01"), ("loop", "P04"), ("ending", "E04")]:
        ln = [l for l in tl["lines"] if l["id"] == lid][0]
        mid = (ln["start"] + ln["end"]) / 2.0
        png = os.path.join(tmp, f"s3_{sid}.png")
        subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", "-y", "-ss", f"{mid:.3f}", "-i", merged, "-frames:v", "1", png], check=True)
        arr = np.asarray(Image.open(png).convert("RGB"))
        bar_max = int(arr[1080 - 134:, :, :].max())
        sub_band_max = int(arr[800:935, 300:1620, :].max())
        print(f"  {sid:8s} ({lid} @ {mid:.2f}s): bottom_bar_max={bar_max}, above_bar_sub_max={sub_band_max}")
        assert bar_max <= 12, f"S3 FAILED: pixels found inside bottom letterbox of {sid} (max={bar_max})"
        assert sub_band_max >= 200, f"S3 FAILED: subtitle not visible above bar in {sid}"

    # ---- S12: 预览版 60fps & ~8 Mbps
    print("\n=== S12: PREVIEW 60FPS 8MBPS ===")
    p_fps = subprocess.check_output([FFPROBE, "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=avg_frame_rate", "-of", "csv=p=0", preview]).decode().strip().rstrip(",")
    p_br = int(subprocess.check_output([FFPROBE, "-v", "error", "-show_entries", "format=bit_rate", "-of", "csv=p=0", preview]).decode().strip().rstrip(",")) // 1000
    print(f"  Preview: avg_fps={p_fps}, bitrate={p_br} kbps")
    assert p_fps == "60/1" and p_br >= 6500

    # ---- S13 & S7 & S8: leveltest + smoothtest + cmdcheck
    print("\n=== S7 / S13: LEVELTEST + SMOOTHTEST + CMDCHECK ===")
    subprocess.run([NODE, "tools/leveltest.mjs", EP], cwd=ROOT, env=ENV, check=True)
    subprocess.run([NODE, "tools/smoothtest.mjs", EP], cwd=ROOT, env=ENV, check=True)
    subprocess.run([VPY, "tools/lintscript.py", EP], cwd=ROOT, env=ENV, check=True)
    print("\n=== ALL AUTOMATED S1-S13 GATES PASSED! ===")


if __name__ == "__main__":
    main()
