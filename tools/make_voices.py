"""Record every clip in audio/jobs.json with Kokoro (open source, runs offline).
Usage: python make_voices.py <model.onnx> <voices.bin> [limit]
Writes audio/<voice>/<name>.mp3 and audio/manifest.json (needs ffmpeg on PATH)."""
import json, os, subprocess, sys, tempfile, wave
import numpy as np
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
AUDIO = os.path.join(ROOT, 'audio')
VOICES = {  # dinosaur -> (kokoro voice, speed)
    'dino': ('af_heart', 0.95), 'rexi': ('am_liam', 0.95), 'tri': ('af_nova', 0.95),
    'ptera': ('bf_lily', 0.95), 'stego': ('am_michael', 0.92), 'bronto': ('bm_fable', 0.92),
}

def main():
    model, voices = sys.argv[1], sys.argv[2]
    limit = int(sys.argv[3]) if len(sys.argv) > 3 and sys.argv[3].isdigit() else None
    part = sys.argv[4] if len(sys.argv) > 4 else '0/1'   # worker i of n, so several run side by side
    wi, wn = (int(x) for x in part.split('/'))
    jobs = json.load(open(os.path.join(AUDIO, 'jobs.json')))
    if limit: jobs = jobs[:limit]
    jobs = [j for n, j in enumerate(jobs) if n % wn == wi]
    k = Kokoro(model, voices)
    manifest = {}
    mp = os.path.join(AUDIO, f'manifest.part{wi}.json')
    done = 0
    for j in jobs:
        v, speed = VOICES[j['voice']]
        rel = j['key'] + '.mp3'
        out = os.path.join(AUDIO, rel)
        if os.path.exists(out): continue
        os.makedirs(os.path.dirname(out), exist_ok=True)
        samples, sr = k.create(j['text'], voice=v, speed=speed, lang='en-us')
        pcm = (np.clip(samples, -1, 1) * 32767).astype('<i2')
        with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as t:
            wp = t.name
        with wave.open(wp, 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes())
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wp, '-af',
                        'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-18:TP=-2',
                        '-ac', '1', '-ar', '24000', '-b:a', '40k', out], check=True)
        os.remove(wp)
        manifest[j['key']] = round(len(samples) / sr, 2)
        done += 1
        if done % 50 == 0:
            json.dump(manifest, open(mp, 'w')); print(done, len(jobs), flush=True)
    json.dump(manifest, open(mp, 'w'))
    print('finished', len(manifest))


main()
