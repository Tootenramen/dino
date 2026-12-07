import json, os, subprocess, sys
A = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'audio')
jobs = {j['key'] for j in json.load(open(os.path.join(A, 'jobs.json')))}
out = {}
for root, _, files in os.walk(A):
    for f in files:
        if f.endswith('.mp3'):
            key = os.path.relpath(os.path.join(root, f), A)[:-4].replace(os.sep, '/')
            if key in jobs: out[key] = round(os.path.getsize(os.path.join(root, f)) / 5000, 2)  # about seconds at 40 kbps
json.dump(out, open(os.path.join(A, 'manifest.json'), 'w'))
print('clips', len(out), 'of', len(jobs))
