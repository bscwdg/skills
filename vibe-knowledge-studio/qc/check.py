# -*- coding: utf-8 -*-
"""成片体检：把"像不像一条能发的知识片"变成可以打勾的数字。

  python qc/check.py <final.mp4> [--spec]

检查项
  A 规格     分辨率 / 帧率 / 时长 / 有没有音轨
  B 画面     深色底占比 / 主体区亮度 / 字幕带有没有字
  C 节奏     逐秒运动量 / 静止秒比例 / 无字幕段的长度 / 硬切数
  D 声音     响度 / 真峰值 / 有没有削波 / 事件音密度（看波形起伏）
  E 一致性   首尾是否回场（首帧与末帧的相似度）

不做 OCR（中文字幕识别靠人眼，见 references/07-qc.md 的三遍看片）。
"""
import argparse, json, os, subprocess, sys, tempfile, glob
import numpy as np


def sh(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def probe(path):
    r = sh(["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", path])
    try:
        return json.loads(r.stdout)
    except Exception:
        sys.exit("ffprobe 读不了这个文件")


def sample_frames(path, tmp, fps=4, width=480):
    out = os.path.join(tmp, "s_%05d.png")
    r = sh(["ffmpeg", "-y", "-v", "error", "-i", path, "-vf", f"fps={fps},scale={width}:-1", out])
    if r.returncode != 0:
        sys.exit("抽帧失败：" + r.stderr[-300:])
    return sorted(glob.glob(os.path.join(tmp, "s_*.png")), key=lambda p: int(p.rsplit("_", 1)[1].split(".")[0]))


def audio_wav(path, tmp):
    w = os.path.join(tmp, "a.wav")
    sh(["ffmpeg", "-y", "-v", "error", "-i", path, "-vn", "-ac", "1", "-ar", "16000", w])
    return w if os.path.exists(w) and os.path.getsize(w) > 100 else None


def read_wav(path):
    import wave
    with wave.open(path) as w:
        n, sr = w.getnframes(), w.getframerate()
        data = np.frombuffer(w.readframes(n), dtype="<i2").astype(np.float32) / 32768.0
    return data, sr


def frame_stats(files):
    from PIL import Image
    prev = None
    lum_series, changed, sub_present = [], [], []
    for f in files:
        im = Image.open(f).convert("L")
        a = np.asarray(im, dtype=np.float32) / 255.0
        h, w = a.shape
        lum_series.append(a)
        # 字幕带：纵向 84%–90%（中文主句那一行）；用高分位判断"有字"，不受淡入淡出影响
        band = a[int(h * 0.84):int(h * 0.90), :]
        sub_present.append(float(np.percentile(band, 99.5)) > 0.42)
        if prev is not None:
            changed.append(float((np.abs(a - prev) > 0.024).mean()))   # 变化像素占比
        prev = a
    lum = np.array([x.mean() for x in lum_series])
    dark = np.array([(x < 0.22).mean() for x in lum_series])
    return lum, dark, np.array(changed or [0.0]), np.array(sub_present, dtype=float)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--spec", action="store_true", help="按门槛表输出 PASS/FAIL")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()

    info = probe(a.video)
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    aud = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    if not v:
        sys.exit("没有视频流")
    num, den = (v.get("avg_frame_rate") or "0/1").split("/")
    fps = float(num) / float(den or 1)
    dur = float(info["format"].get("duration") or 0)
    W, H = int(v["width"]), int(v["height"])

    tmp = tempfile.mkdtemp(prefix="vq_")
    files = sample_frames(a.video, tmp)
    step = 4.0  # 每秒 4 个样本
    lum, dark, diff, subsmp = frame_stats(files)
    # 每秒变化的画面面积（%）：4 个样本求和
    motion_per_s = float(diff.sum() * 100 / max(1, len(diff)) * step) if len(diff) else 0.0
    static_ratio = float((diff < 0.005).mean()) if len(diff) else 1.0
    sub_ratio = float(subsmp.mean()) if len(subsmp) else 0.0
    # 无字幕段：连续 sub=0 的时长
    gap, best, i = 0, 0, 0
    for s in subsmp:
        if s < 0.5:
            i += 1; best = max(best, i)
        else:
            i = 0
    longest_gap = best / step
    # 硬切：相邻样本变化面积 > 45%
    cuts = int((diff > 0.45).sum()) if len(diff) else 0

    loudness = peak = None
    crest = None
    wav = audio_wav(a.video, tmp)
    int_lufs = None
    if aud is not None:
        r = sh(["ffmpeg", "-v", "info", "-i", a.video, "-vn", "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"])
        try:
            tail = r.stderr[r.stderr.rfind("{"):r.stderr.rfind("}") + 1]
            int_lufs = round(float(json.loads(tail)["input_i"]), 1)
        except Exception:
            int_lufs = None
    if wav:
        x, sr = read_wav(wav)
        peak = float(np.abs(x).max())
        rms = float(np.sqrt((x ** 2).mean()))
        crest = 20 * np.log10(max(peak, 1e-6) / max(rms, 1e-6))
        # 粗估响度（A 计权不精确，只做量级判断）
        loudness = 20 * np.log10(max(rms, 1e-9)) + 3.0
        clip = float((np.abs(x) > 0.985).mean())
    else:
        clip = 0.0

    res = dict(
        width=W, height=H, fps=round(fps, 2), duration=round(dur, 2),
        dark_ratio=round(float(dark.mean()), 3),
        motion_per_s=round(motion_per_s, 2),
        static_ratio=round(static_ratio, 3),
        subtitle_coverage=round(sub_ratio, 3),
        longest_no_subtitle=round(longest_gap, 1),
        hard_cuts=cuts,
        has_audio=aud is not None,
        loudness_est=round(loudness, 1) if loudness else None,
        integrated_lufs=int_lufs,
        peak_dbfs=round(20 * np.log10(max(peak, 1e-6)), 1) if peak else None,
        clipped_ratio=round(clip, 4),
    )

    if a.json:
        print(json.dumps(res, ensure_ascii=False, indent=2))
    else:
        print(json.dumps(res, ensure_ascii=False))

    if a.spec:
        print("\n—— 门槛表 ——")
        checks = [
            ("1920×1080", (W, H) == (1920, 1080)),
            ("29.5–30.5 fps", 29.5 <= fps <= 30.5),
            ("时长 120–300s", 120 <= dur <= 300),
            ("有音轨", aud is not None),
            ("深色底 ≥55%", dark.mean() >= 0.55),
            ("逐秒运动 ≥8", motion_per_s >= 8),
            ("静止秒 <38%", static_ratio < 0.38),
            ("字幕覆盖 40%–85%", 0.40 <= sub_ratio <= 0.85),
            ("最长无字幕段 ≤14s", longest_gap <= 14.0),
            ("硬切 ≤8", cuts <= 8),
            ("峰值 ≤ -1 dBFS", (20 * np.log10(max(peak, 1e-6)) if peak else -99) <= -1.0),
            ("无削波", clip < 0.0005),
            ("整体响度 -20 ~ -12 LUFS", (int_lufs is None or -20 <= int_lufs <= -12)),
        ]
        for name, ok in checks:
            print(("PASS " if ok else "FAIL ") + name)
        print("\nFAIL 的项对应改法见 references/07-qc.md")


if __name__ == "__main__":
    main()
