#!/usr/bin/env python3
"""Local project and timing tools. Standard library only, zero-based [in_f, out_f)."""
import argparse
import csv
from fractions import Fraction
import hashlib
import json
import math
from pathlib import Path
import re
import shutil
import sys
import wave

TEMPLATE = Path(__file__).resolve().parents[1] / 'assets' / 'share'
TABLES = ('lines', 'words', 'shots', 'events', 'locks', 'review')


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def save_json(path, data):
    with path.open('x', encoding='utf-8', newline='\n') as stream:
        json.dump(data, stream, ensure_ascii=False, indent=2)
        stream.write('\n')


def table(path):
    with path.open(encoding='utf-8-sig', newline='') as stream:
        fields = csv.DictReader(stream)
        rows = list(fields)
    require(fields.fieldnames and len(set(fields.fieldnames)) == len(fields.fieldnames),
            f'{path.name} needs a unique header')
    for i, r in enumerate(rows, 2):
        require(None not in r and None not in r.values(), f'{path.name} row {i} has missing or unquoted fields')
    return rows


def write_rows(path, headers, rows):
    with path.open('x', encoding='utf-8-sig', newline='') as stream:
        w = csv.writer(stream)
        w.writerow(headers)
        w.writerows(rows)


def audio_info(path):
    """Reject empty or digital silence. Sound quality still requires listening."""
    with wave.open(str(path), 'rb') as w:
        rate, channels, width, samples = w.getframerate(), w.getnchannels(), w.getsampwidth(), w.getnframes()
        require(w.getcomptype() == 'NONE' and 1 <= width <= 4, 'Use an integer PCM WAV.')
        require(channels in (1, 2), 'Choose a mono or stereo PCM master for this helper.')
        silent = b'\x80' if width == 1 else b'\x00'
        size = 0
        active = False
        while buf := w.readframes(65536):
            size += len(buf)
            if not active:
                active = buf.count(silent) < len(buf)
        require(active and size == samples * channels * width, 'Master is empty, truncated or digital silence.')
    return dict(rate=rate, channels=channels, samples=samples, bits=width*8, sha256=digest(path))


def rate_of(data):
    rate = Fraction(str(data['fps']))
    require(0 < rate <= 240 and type(data['frames']) is int and data['frames'] > 0,
            'Check fps and frames.')
    return rate


def sample_at(frame, fps, audio):
    # Round each absolute boundary once. Never repeatedly add a rounded frame duration.
    return min(audio['samples'], round(frame * audio['rate'] / fps))


def project(folder):
    data = read_json(folder/'project.json')
    fps = rate_of(data)
    audio = data['audio']
    if audio is not None:
        require(audio == audio_info(folder/'source'/'master.wav'), 'PCM master differs from project.json.')
        require(math.ceil(audio['samples'] * fps / audio['rate']) == data['frames'],
                'Full WAV length and frame count disagree.')
    return data, fps, audio


def draft_from_srt(path, fps, count):
    """Keep supplied line windows and spelling. Equal internal spacing is a draft only."""
    text = path.read_text('utf-8-sig').strip()
    lines, words, lane_ends = [], [], []
    def stamp(s):
        m = re.fullmatch(r'(\d+):([0-5]\d):([0-5]\d)[,.](\d{3})',s.strip())
        require(m, 'Use standard SRT timestamps HH:MM:SS,mmm.')
        hours,minutes,seconds,ms = map(int,m.groups())
        return round(((hours*60+minutes)*60*1000+seconds*1000+ms)*fps/1000)
    for i, block in enumerate(re.split(r'\n[ \t]*\n+',text),1):
        parts = block.splitlines()
        if parts and parts[0].strip().isdigit():
            parts.pop(0)
        require(len(parts)>=2 and '-->' in parts[0], f'Invalid SRT block {i}.')
        start,end = map(stamp,parts[0].split('-->'))
        require(0<=start<end<=count, f'Check boundaries of SRT block {i}.')
        require(not lines or start>=lines[-1][2], f'Order SRT blocks by start time at {i}.')
        sentence = '\n'.join(parts[1:]).strip()
        require(sentence and '<' not in sentence and '{\\' not in sentence,
                f'Use plain SRT text in block {i}.')
        lane = next((j for j,t in enumerate(lane_ends) if start>=t), len(lane_ends))
        if lane == len(lane_ends):
            lane_ends.append(end)
        lane_ends[lane] = end
        key = f'L{i:03d}'
        lines.append((key, 'main' if lane==0 else f'lane{lane+1}',start,end,sentence))
        toks = []
        for t in re.findall(r"[A-Za-z0-9]+(?:['’\-][A-Za-z0-9]+)*|[^\s]",sentence):
            if toks and t in '，。！？、…,.?!。：;:」”)]）':
                toks[-1] += t
            else:
                toks.append(t)
        require(toks and len(toks)<=end-start,
                f'SRT block {i} needs fewer token groups or a longer reading window.')
        boundaries = [start+round(Fraction(j*(end-start),len(toks))) for j in range(len(toks)+1)]
        for j,token in enumerate(toks):
            words.append((f'W{len(words)+1:04d}',key,token,'',boundaries[j],boundaries[j+1],0))
    return {'lines':lines,'words':words}


def make_project(args):
    folder = args.folder
    require(not folder.exists(), 'Choose a new project folder.')
    if args.action == 'demo':
        shutil.copytree(TEMPLATE, folder)
        print('Silent SHARE study:', folder)
        return
    fps = Fraction(args.fps)
    require(0 < fps <= 240, 'Invalid rate.')
    size = [int(x) for x in args.size.lower().split('x')]
    require(len(size) == 2 and all(n > 0 and n % 2 == 0 for n in size), 'Use even dimensions WxH.')
    audio = audio_info(args.wav) if args.wav else None
    count = math.ceil(audio['samples'] * fps / audio['rate']) if audio else args.frames
    require(count > 0, 'At least one frame is required.')
    draft = draft_from_srt(args.srt, fps, count) if args.srt else {}
    folder.mkdir(parents=True, exist_ok=False)
    (folder/'.gitignore').write_text('*\n', encoding='ascii')
    if audio:
        (folder/'source').mkdir()
        shutil.copyfile(TEMPLATE.parent/'listen.html', folder/'listen.html')
        target = folder/'source/master.wav'
        shutil.copyfile(args.wav, target)
        require(digest(target) == audio['sha256'], 'Master copy mismatch.')
    save_json(folder/'project.json', dict(title=args.title, fps=str(fps), frames=count, size=size, audio=audio))
    for name in TABLES:
        header = (TEMPLATE/(name+'.csv')).read_text('utf-8-sig').splitlines()[0].split(',')
        write_rows(folder/(name+'.csv'), header, draft.get(name, []))
    if draft:
        print('Draft only. Every token needs listening confirmation.')
    print('Created', count, 'frames at', str(fps), 'fps. Fill in lines, words, shots and events.')


def key_rows(data, field):
    ids = [r[field] for r in data]
    require(len(set(ids)) == len(ids) and all(re.fullmatch(r'[\w.-]+', v) for v in ids),
            f'Use distinct, non-empty IDs in {field}.')
    return dict(zip(ids, data))


def interval(r, total):
    a, b = int(r['in_f']), int(r['out_f'])
    require(0 <= a < b <= total, f'Outside timeline [{a},{b})')
    return a, b


def srt_text(lines, fps):
    def timestamp(frame):
        ms = round(frame * 1000 / fps)
        hours, ms = divmod(ms, 3600000)
        minutes, ms = divmod(ms, 60000)
        secs, ms = divmod(ms, 1000)
        return f'{hours:02}:{minutes:02}:{secs:02},{ms:03}'
    edges = sorted({int(l[k]) for l in lines for k in ('in_f', 'out_f')})
    chunks = []
    for a, b in zip(edges, edges[1:]):
        texts = [l['text'] for l in lines if int(l['in_f']) <= a < int(l['out_f'])]
        if texts:
            chunks.append(f'{len(chunks)+1}\n{timestamp(a)} --> {timestamp(b)}\n' + '\n'.join(texts))
    return '\n\n'.join(chunks) + '\n'


def visible_check(log, lines, words, total):
    require([int(r['frame']) for r in log] == list(range(total)), 'Drawing log needs one row per frame.')
    for f, row in enumerate(log):
        visible = {i for i, w in words.items() if int(lines[w['line_id']]['in_f']) <= f <
                   int(lines[w['line_id']]['out_f'])}
        ink = {i for i in visible if int(words[i]['ink_f']) <= f}
        for field, expected in [('visible_words',visible), ('ink_words',ink)]:
            actual = row[field].split()
            require(set(actual) == expected and len(actual) == len(expected),
                    f'F{f} {field} disagrees with the timing table. Expected {sorted(expected)}.')


def check(folder, destination, drawn=None):
    data, fps, audio = project(folder)
    total = data['frames']
    rows = {n:table(folder/(n+'.csv')) for n in TABLES}
    lines = key_rows(rows['lines'], 'line_id')
    words = key_rows(rows['words'], 'word_id')
    shots = key_rows(rows['shots'], 'shot_id')
    events = key_rows(rows['events'], 'event_id')
    require(lines and words and shots, 'Add lines, words and a continuous shot plan.')
    lanes = {}
    for k, r in lines.items():
        a, b = interval(r, total)
        lane = r['lane'].strip()
        require(lane and a >= lanes.get(lane, 0), f'{k} overlaps or reverses a line in {lane}.')
        lanes[lane] = b
        require(r['text'].strip() and '\n\n' not in r['text'], f'Empty subtitle in {k}.')
        tokens = [w['token'] for w in words.values() if w['line_id']==k]
        compact = lambda s: ''.join(s.split())
        require(compact(''.join(tokens)) == compact(r['text']), f'{k} token coverage or order mismatch.')
    prior = {}
    timing = []
    uncertain = []
    for k, r in words.items():
        line = r['line_id']
        require(line in lines and r['token'].strip(), f'Check token or line ID for {k}.')
        a, b = interval(lines[line], total)
        start, end = int(r['ink_f']), int(r['off_f'])
        require(a <= start < end <= b and prior.get(line, a) <= start,
                f'{k} has an invalid or out-of-order ink window.')
        prior[line] = start
        bias = int(r['offset_f'] or 0)
        sample = r['start_sample'].strip()
        if sample:
            require(audio and 0 <= int(sample) < audio['samples'], f'Check sample for {k}.')
            onset_frame = round(int(sample) * fps / audio['rate'])
            require(start == onset_frame + bias, f'{k} expected ink F{onset_frame+bias} using offset_f.')
        else:
            require(not bias, f'{k} has an offset without an onset.')
            if audio:
                uncertain.append(k)
        timing.append((k, line, start, end, sample, sample_at(start, fps, audio) if audio else '', bias))
    end = 0
    for k, r in shots.items():
        a, b = interval(r, total)
        require(a == end, f'{k} needs to start at F{end}.')
        require(r['join'] in (['open'] if a == 0 else ['continuous', 'match', 'occlusion', 'beat']),
                f'Check join type of {k}.')
        require(all(r[v].strip() for v in ['before','after','focus','carrier','motive']),
                f'{k} is missing a direction field.')
        end = b
    require(end == total, f'Shot list ends at F{end} instead of F{total}.')
    for k, r in events.items():
        at = int(r['frame'])
        require(0 <= at < total, f'Event {k} falls outside the timeline.')
        if r['sample'].strip():
            s = int(r['sample'])
            require(audio and 0 <= s < audio['samples'] and round(s*fps/audio['rate']) == at,
                    f'{k} sample and event frame disagree.')
    for r in rows['locks']:
        interval(r, total)
    for r in rows['review']:
        require(r['event_id'] in events, 'Review entry has no matching event.')
        for k in ['physical_f','first_visible_f','readable_f']:
            require(not r[k] or 0 <= int(r[k]) < total, f'Review {k} outside timeline.')
    if drawn:
        visible_check(table(drawn), lines, words, total)
    report = dict(fps=str(fps), frames=total, seconds=str(total/fps), lines=len(lines), words=len(words),
                  shots=len(shots), events=len(events), missing_onsets=uncertain,
                  audio='PCM checked' if audio else 'silent', scene_log_checked=bool(drawn),
                  perceptual_review='requires listening and viewing')
    destination.mkdir(parents=True, exist_ok=False)
    (destination/'lines.srt').write_text(srt_text(list(lines.values()), fps), encoding='utf-8')
    write_rows(destination/'timing.csv', ['word_id','line_id','ink_f','off_f','start_sample','ink_sample','offset_f'],timing)
    save_json(destination/'check.json',report)
    print(json.dumps(report,ensure_ascii=False))
    return report

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='action', required=True)
    demo = commands.add_parser('demo', help='Copy the silent SHARE exercise to a new directory')
    demo.add_argument('folder', type=Path)
    new = commands.add_parser('new', help='Start a private project in a fresh directory')
    new.add_argument('folder', type=Path)
    src = new.add_mutually_exclusive_group(required=True)
    src.add_argument('--wav', type=Path, help='A local PCM WAV you may use. Start at sample zero.')
    src.add_argument('--frames', type=int, help='Length of a silent study')
    new.add_argument('--fps', required=True, help='For example 60 or 30000/1001')
    new.add_argument('--size', required=True, help='For example 1080x1080')
    new.add_argument('--srt', type=Path, help='Plain UTF-8 SRT with global times. Creates unconfirmed word slots.')
    new.add_argument('--title', default='Untitled')
    audit = commands.add_parser('check', help='Validate cue tables and write a fresh SRT and timing report')
    audit.add_argument('folder', type=Path)
    audit.add_argument('out', type=Path)
    audit.add_argument('--drawn', type=Path, help='Optional frame,visible_words,ink_words scene log')
    args = parser.parse_args()
    if args.action in ('new','demo'):
        make_project(args)
    else:
        check(args.folder, args.out, args.drawn)


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, KeyError, ZeroDivisionError, wave.Error, EOFError, csv.Error) as exc:
        sys.exit('Check input: ' + str(exc))
