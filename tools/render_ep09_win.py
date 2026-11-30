#!/usr/bin/env python3
"""Windows 原生 EP09 1080p 120 帧断点续做渲染、分段两遍编码、无缝音轨与交付打包管线。
用法：python tools/render_ep09_win.py [--workers 4] [--seg 10] [--skip-render]
"""
import argparse
import json
import math
import os
import shutil
import subprocess
import sys
import tempfile
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EP = "ep09-rpgcraft"
EPDIR = os.path.join(ROOT, EP)
OUT = os.path.join(EPDIR, "out")
PARTS_DIR = os.path.join(OUT, "parts")
FRAMES_DIR = os.path.join(OUT, "frames")
NAME = f"{EP}-1080p120"
FPS = 120
TARGET_MB = 85

FFMPEG = r"C:\ffmpeg\ffmpeg-master-latest-win64-gpl\bin\ffmpeg.exe"
FFPROBE = r"C:\ffmpeg\ffmpeg-master-latest-win64-gpl\bin\ffprobe.exe"
NODE = r"C:\Users\Administrator\AppData\Local\Programs\nodejs\node.exe"
VPY = r"D:\RPG2_env\venv-tts\Scripts\python.exe"


def run(cmd, env=None, check=True):
    e = os.environ.copy()
    e["PATH"] = f"{os.path.dirname(FFMPEG)};{os.path.dirname(NODE)};" + e.get("PATH", "")
    if env:
        e.update(env)
    return subprocess.run(cmd, cwd=ROOT, env=e, check=check)


def ffprobe_val(path, stream_sel, entry):
    out = subprocess.check_output([
        FFPROBE, "-v", "error", "-select_streams", stream_sel,
        "-show_entries", entry, "-of", "csv=p=0", path
    ]).decode("utf-8").strip()
    return out


def render_parts(workers=4, seg=10):
    tl = json.load(open(os.path.join(EPDIR, "data", "timeline.json"), encoding="utf-8"))
    dur = float(tl["duration"])
    total_frames = round(dur * FPS)
    n_parts = math.ceil(dur / seg)
    os.makedirs(PARTS_DIR, exist_ok=True)
    t_start = time.time()
    print(f"=== RENDERING {n_parts} PARTS ({dur:.3f}s = {total_frames} frames @ {FPS}fps, workers={workers}) ===", flush=True)

    for i in range(n_parts):
        part = os.path.join(PARTS_DIR, f"part{i:03d}.mp4")
        f0 = i * seg * FPS
        f1 = min(total_frames, (i + 1) * seg * FPS)
        expected_n = f1 - f0
        if os.path.exists(part):
            try:
                got = int(ffprobe_val(part, "v:0", "stream=nb_frames"))
                if got == expected_n:
                    print(f"  [skip] part{i:03d}.mp4 ({got} frames OK)", flush=True)
                    continue
            except Exception:
                pass
            os.remove(part)

        a = f0 / FPS
        b = f1 / FPS
        if os.path.exists(FRAMES_DIR):
            shutil.rmtree(FRAMES_DIR)
        t0 = time.time()
        run([
            NODE, "tools/render.mjs", EP, "frames",
            "--fps", str(FPS), "--workers", str(workers),
            "--from", f"{a:.6f}", "--to", f"{b:.6f}"
        ], env={"USE_GPU": "1"})

        # 中间段用 fast + crf 16（视觉无损、编码极快，保留最锐细节供最终两遍编码）
        tmp_mp4 = part + ".tmp.mp4"
        run([
            FFMPEG, "-hide_banner", "-loglevel", "error", "-y",
            "-framerate", str(FPS), "-start_number", str(f0),
            "-i", os.path.join(FRAMES_DIR, "%06d.jpg"),
            "-frames:v", str(expected_n),
            "-c:v", "libx264", "-preset", "fast", "-crf", "16",
            "-pix_fmt", "yuv420p", "-r", str(FPS),
            tmp_mp4
        ])
        os.replace(tmp_mp4, part)
        shutil.rmtree(FRAMES_DIR, ignore_errors=True)
        got = int(ffprobe_val(part, "v:0", "stream=nb_frames"))
        assert got == expected_n, f"part{i:03d} frame mismatch: {got} != {expected_n}"
        dt = time.time() - t0
        elapsed = (time.time() - t_start) / 60.0
        rem = ((n_parts - i - 1) * dt) / 60.0
        print(f"  [done] part{i:03d}/{n_parts - 1} ({a:.1f}-{b:.1f}s, {got}f) in {dt:.1f}s | elapsed {elapsed:.1f}m, eta ~{rem:.1f}m", flush=True)

    # 无损拼接为整条纯画面 full-video.mp4
    list_txt = os.path.join(PARTS_DIR, "list.txt")
    with open(list_txt, "w", encoding="utf-8") as fh:
        for i in range(n_parts):
            fh.write(f"file 'part{i:03d}.mp4'\n")
    full_v = os.path.join(PARTS_DIR, "full-video.mp4")
    run([
        FFMPEG, "-hide_banner", "-loglevel", "error", "-y",
        "-f", "concat", "-safe", "0", "-i", list_txt,
        "-c:v", "copy", full_v
    ])
    full_frames = int(ffprobe_val(full_v, "v:0", "stream=nb_frames"))
    assert full_frames == total_frames, f"full-video frame mismatch: {full_frames} != {total_frames}"
    print(f"=== FULL VIDEO ASSEMBLED: {full_v} ({full_frames} frames) ===", flush=True)
    return full_v, dur, total_frames


def split_and_package(full_v):
    tl = json.load(open(os.path.join(EPDIR, "data", "timeline.json"), encoding="utf-8"))
    sc = json.load(open(os.path.join(EPDIR, "script.json"), encoding="utf-8"))
    dur = float(tl["duration"])
    starts = {x["id"]: float(x["start"]) for x in tl["scenes"]}
    ch_ids = sc.get("chapters", [])
    bounds = [0.0] + [round(round(starts[cid] * FPS) / FPS, 6) for cid in ch_ids] + [dur]
    mix = os.path.join(EPDIR, "assets", "audio", "mix.m4a")
    assert os.path.exists(mix), f"Missing master audio: {mix}"

    os.makedirs(OUT, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix="ep09_split_")
    chapters = []
    print(f"=== 2-PASS SPLITTING INTO {len(bounds) - 1} CHAPTERS (<= {TARGET_MB} MiB each) ===", flush=True)
    for i in range(len(bounds) - 1):
        a, b = bounds[i], bounds[i + 1]
        n = i + 1
        f0, f1 = round(a * FPS), round(b * FPS)
        n_frames = f1 - f0
        length = n_frames / FPS
        # 两遍目标码率（≤ 85 MiB，上限 25 Mbps；留 5% 封装与音轨余量保证严格 ≤ 85 MiB）
        kbps = min(25000, int(TARGET_MB * 8 * 1024 / length * 0.94 - 192))
        out_ch = os.path.join(OUT, f"{NAME}-第{n}段.mp4")
        v_tmp = os.path.join(tmp, f"v{n}.mp4")
        a_tmp = os.path.join(tmp, f"a{n}.m4a")
        plog = os.path.join(tmp, f"pass{n}")
        seek = f"{f0 / FPS:.6f}"
        x264 = [
            "-c:v", "libx264", "-preset", "slow",
            "-b:v", f"{kbps}k", "-maxrate", f"{kbps * 2}k", "-bufsize", f"{kbps * 4}k",
            "-profile:v", "high", "-pix_fmt", "yuv420p", "-r", str(FPS),
            "-g", str(FPS * 2), "-x264-params", f"keyint={FPS * 2}:min-keyint={FPS}:scenecut=0",
        ]
        print(f"  ch {n:2d}/{len(bounds)-1}: {a:6.2f}s-{b:6.2f}s ({n_frames}f, {length:.2f}s) @ {kbps} kbps", flush=True)
        run([
            FFMPEG, "-hide_banner", "-loglevel", "error", "-y",
            "-ss", seek, "-i", full_v, "-frames:v", str(n_frames),
            "-vf", f"setpts=N/({FPS}*TB)", "-an", *x264,
            "-pass", "1", "-passlogfile", plog, "-f", "mp4", "NUL"
        ])
        run([
            FFMPEG, "-hide_banner", "-loglevel", "error", "-y",
            "-ss", seek, "-i", full_v, "-frames:v", str(n_frames),
            "-vf", f"setpts=N/({FPS}*TB)", "-an", *x264,
            "-pass", "2", "-passlogfile", plog, v_tmp
        ])
        run([
            FFMPEG, "-hide_banner", "-loglevel", "error", "-y",
            "-i", mix, "-af", f"atrim=start={a}:end={b},asetpts=N/SR/TB",
            "-c:a", "aac", "-b:a", "192k", a_tmp
        ])
        run([
            FFMPEG, "-hide_banner", "-loglevel", "error", "-y",
            "-i", v_tmp, "-i", a_tmp, "-map", "0:v", "-map", "1:a",
            "-c", "copy", "-movflags", "+faststart", out_ch
        ])
        mb = os.path.getsize(out_ch) / (1024 * 1024)
        print(f"    -> {os.path.basename(out_ch)}: {mb:.2f} MiB", flush=True)
        assert mb <= TARGET_MB, f"Chapter {n} exceeded {TARGET_MB} MiB: {mb:.2f} MiB"
        chapters.append(out_ch)

    shutil.rmtree(tmp, ignore_errors=True)

    # 换入无缝拷贝音轨 + 每段独立字幕 + 整条字幕（S2）
    print("=== RUNNING chapter_audio.py FOR GAPLESS AUDIO & SUBTITLES ===", flush=True)
    run([VPY, "tools/chapter_audio.py", EP])

    # 生成 Windows .bat & Mac .command 双击合并助手
    write_join_helpers(len(chapters))

    # 两步无损合并整条 1080p120 交付成片（保存到 D:\我的世界素材\rpg2）
    dest_dir = r"D:\我的世界素材\rpg2"
    os.makedirs(dest_dir, exist_ok=True)
    tmp_j = tempfile.mkdtemp(prefix="ep09_join_")
    v_only_list = os.path.join(tmp_j, "vlist.txt")
    with open(v_only_list, "w", encoding="utf-8") as fh:
        for idx, ch in enumerate(chapters, 1):
            vo = os.path.join(tmp_j, f"vo_{idx}.mp4")
            run([FFMPEG, "-hide_banner", "-loglevel", "error", "-y", "-i", ch, "-map", "0:v", "-c:v", "copy", "-an", vo])
            fh.write("file '" + vo.replace("\\", "/") + "'\n")
    joined_v = os.path.join(tmp_j, "joined_v.mp4")
    run([FFMPEG, "-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", v_only_list, "-c:v", "copy", joined_v])
    vd = ffprobe_val(joined_v, "v:0", "stream=duration")
    full_dest = os.path.join(dest_dir, f"{NAME}-完整.mp4")
    run([
        FFMPEG, "-hide_banner", "-loglevel", "error", "-y",
        "-i", joined_v, "-i", mix, "-map", "0:v", "-map", "1:a",
        "-c", "copy", "-t", vd, "-movflags", "+faststart", full_dest
    ])
    shutil.rmtree(tmp_j, ignore_errors=True)
    print(f"=== FULL LOSSLESS MERGED VIDEO -> {full_dest} ({os.path.getsize(full_dest)/(1024*1024):.1f} MiB) ===", flush=True)

    # S12：导出 60 帧 8 Mbps 预览版
    preview_dest = os.path.join(dest_dir, f"{EP}-60fps-preview.mp4")
    run([
        FFMPEG, "-hide_banner", "-loglevel", "error", "-y",
        "-i", full_dest, "-r", "60",
        "-c:v", "libx264", "-preset", "medium", "-b:v", "8000k", "-maxrate", "12000k", "-bufsize", "16000k",
        "-profile:v", "high", "-pix_fmt", "yuv420p",
        "-c:a", "copy", "-movflags", "+faststart", preview_dest
    ])
    print(f"=== 60FPS 8MBPS PREVIEW -> {preview_dest} ({os.path.getsize(preview_dest)/(1024*1024):.1f} MiB) ===", flush=True)

    # 复制两张封面与整条字幕到 D:\我的世界素材\rpg2
    for fn in ["cover.png", "cover-4x3.png", f"{NAME}-完整.srt"]:
        shutil.copy2(os.path.join(OUT, fn), os.path.join(dest_dir, fn))
        print(f"  Copied -> {os.path.join(dest_dir, fn)}", flush=True)


def write_join_helpers(n):
    bat = [
        "@echo off",
        "chcp 65001 >nul",
        'cd /d "%~dp0"',
        'where ffmpeg >nul 2>nul || (echo 需要先装 ffmpeg 并加进 PATH，或把 ffmpeg.exe 放到本目录。& pause & exit /b 1)',
        "if exist _list.txt del _list.txt",
    ]
    for i in range(1, n + 1):
        bat.append(f'if not exist "{NAME}-第{i}段.mp4" (echo 缺少 {NAME}-第{i}段.mp4 & pause & exit /b 1)')
        bat.append(f"echo file '{NAME}-第{i}段.mp4'>>_list.txt")
    bat += [
        f'ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i _list.txt -c copy -movflags +faststart "{NAME}-完整.mp4"',
        "del _list.txt",
        f'echo 完成：{NAME}-完整.mp4（字幕用 {NAME}-完整.srt）',
        "pause",
    ]
    with open(os.path.join(OUT, "合并成整条.bat"), "w", encoding="utf-8", newline="\r\n") as fh:
        fh.write("\n".join(bat) + "\n")

    cmd = ["#!/bin/sh", 'cd "$(dirname "$0")" || exit 1', 'command -v ffmpeg >/dev/null || { echo "需要先装 ffmpeg"; exit 1; }', ": > _list.txt"]
    for i in range(1, n + 1):
        cmd.append(f"[ -f '{NAME}-第{i}段.mp4' ] || {{ echo '缺少 {NAME}-第{i}段.mp4'; exit 1; }}")
        cmd.append(f"echo \"file '{NAME}-第{i}段.mp4'\" >> _list.txt")
    cmd.append(f"ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i _list.txt -c copy -movflags +faststart '{NAME}-完整.mp4' && rm -f _list.txt && echo '完成：{NAME}-完整.mp4'")
    with open(os.path.join(OUT, "合并成整条.command"), "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(cmd) + "\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--seg", type=int, default=10)
    ap.add_argument("--skip-render", action="store_true")
    a = ap.parse_args()
    full_v = os.path.join(PARTS_DIR, "full-video.mp4")
    if not a.skip_render:
        full_v, _, _ = render_parts(workers=a.workers, seg=a.seg)
    split_and_package(full_v)
    print("ALL RENDER & PACKAGING COMPLETE!", flush=True)


if __name__ == "__main__":
    main()
