#!/usr/bin/env python3
"""Conform numbered lossless frames, encode one or two takes, verify displayed PTS."""
import argparse
import base64
from urllib.parse import quote
from fractions import Fraction
import json
import math
from pathlib import Path
import re
import shutil
import struct
import subprocess
import sys
import wave

from mv import digest, interval, project, require, sample_at, save_json, table, write_rows


def frame(folder, n):
    return folder / f'{n:04d}.png'


def dimensions(path):
    with path.open('rb') as fh:
        head = fh.read(24)
    require(head[:8] == b'\x89PNG\r\n\x1a\n' and head[12:16] == b'IHDR', f'Invalid PNG header in {path}')
    return struct.unpack('>II', head[16:24])


def span(value, total):
    if not value:
        return 0, total
    a,b = map(int,value.split(':'))
    require(0 <= a < b <= total, 'Span must be a nonempty, end-exclusive interval within the project.')
    return a,b


def sequence(folder, a, b):
    expected = dimensions(frame(folder,a))
    for n in range(a, b):
        p = frame(folder,n)
        require(p.resolve().parent == folder.resolve() and p.is_file(), f'Missing or linked frame F{n}.')
        require(dimensions(p)==expected, f'Frame size changes at F{n}.')
    return expected


def conform(args, total):
    """A decision list explicitly names every retained interval, with no handles."""
    require(not args.out.exists(), 'Select a new output directory.')
    rows = table(args.edl)
    expected, last = None, 0
    schedule = []
    for row in rows:
        take = row['take']
        require(re.fullmatch(r'[A-Za-z0-9_-]+',take), 'Use a simple take ID.')
        folder = (args.takes/take/'frames').resolve()
        require(folder.is_relative_to(args.takes.resolve()), 'Keep all takes under the takes directory.')
        start,end = interval(row, total)
        require(start==last, f'Missing or overlapping range at F{last}.')
        size = sequence(folder,start,end)
        require(not expected or size==expected,'Takes have different dimensions.')
        last,expected = end,size
        schedule.extend((n,take,frame(folder,n)) for n in range(start,end))
    require(last==total, 'Decision list does not cover the whole project.')
    out = args.out/'frames'
    out.mkdir(parents=True,exist_ok=False)
    audit = []
    for n,take,src in schedule:
        dest = frame(out,n)
        source_hash = digest(src)
        shutil.copyfile(src,dest)
        require(digest(dest)==source_hash, f'Copy differs at F{n}.')
        audit.append([n,take,source_hash])
    write_rows(args.out/'conform.csv',['frame','take','sha256'],audit)
    print('Conformed and checked',len(audit),'frames.')


def probe(path,*details):
    p = subprocess.run(['ffprobe','-v','error',*details,'-of','json',str(path)],
                       check=True,stdout=subprocess.PIPE)
    return json.loads(p.stdout)


def run_ff(args):
    subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-n',*map(str,args)], check=True)


def has_signal(movie):
    # Check the decoded stream without keeping a second audio file.
    cmd = ['ffmpeg','-nostdin','-v','error','-xerror','-i',str(movie),
           '-map','0:a:0','-c:a','pcm_s16le','-f','s16le','pipe:1']
    audible = False
    with subprocess.Popen(cmd,stdout=subprocess.PIPE) as p:
        while buf := p.stdout.read(256*1024):
            if not audible:
                audible = buf.count(0) < len(buf)
        require(p.wait()==0,'Audio decode failed.')
    return audible


def verify(movie, fps, a, b, audio, expected=None):
    meta = probe(movie,'-show_streams')
    videos = [s for s in meta['streams'] if s['codec_type']=='video']
    tracks = [s for s in meta['streams'] if s['codec_type']=='audio']
    require(len(videos)==1 and len(tracks)==int(audio is not None),'Unexpected video or audio stream count.')
    video = videos[0]
    size = video['width'],video['height']
    require(not expected or size==expected, 'Wrong output dimensions.')
    base = Fraction(video['time_base'])
    frames = probe(movie,'-select_streams','v:0','-show_frames',
                   '-show_entries','frame=best_effort_timestamp')['frames']
    require(len(frames)==b-a,'Decoded frame count mismatch.')
    require(Fraction(video['avg_frame_rate'])==fps, 'Wrong frame rate.')
    for i, record in enumerate(frames):
        t = int(record['best_effort_timestamp']) * base
        require(abs(t - i/fps) <= base/2, f'Unexpected display time for F{a+i}.')
    require(abs(int(video['duration_ts'])*base-(b-a)/fps)<=base, 'Video duration mismatch.')
    run_ff(['-i',movie,'-map','0:v:0','-f','null','-'])
    result = {'size':size, 'frames':len(frames),'global_span':[a,b], 'fps':str(fps),
              'video_seconds':float((b-a)/fps), 'display_pts_checked':len(frames),
              'codec':video['codec_name'],'pixel_format':video['pix_fmt'],'audio':None,
              'sha256':digest(movie)}
    if audio:
        stream = tracks[0]
        rate = audio['rate']
        lo,hi = sample_at(a,fps,audio),sample_at(b,fps,audio)
        require(int(stream['sample_rate'])==rate and stream['channels']==audio['channels'],
                'Audio sample rate or channel count mismatch.')
        audio_base = Fraction(stream['time_base'])
        reported = round(int(stream['duration_ts'])*audio_base*rate)
        start = int(stream['start_pts'])*audio_base
        require(abs(start) <= 1/Fraction(rate), 'Audio PTS does not start at zero.')
        require(abs(reported-(hi-lo)) <= max(1,math.ceil(rate/1000)), 'Audio duration differs by more than 1 ms.')
        result['audio'] = dict(sample_span=[lo,hi],rate=rate, reported_samples=reported,
            codec=stream['codec_name'], start_s=float(start), decoded_nonzero=has_signal(movie))
        if not result['audio']['decoded_nonzero']:
            print('Warning: decoded audio is digital silence. Check whether this interval is intentional.', file=sys.stderr)
    return result


def build(args, data, fps, a, b, audio):
    folders = [args.frames] + ([args.against] if args.against else [])
    args.out = args.out.resolve()
    require(args.out.suffix.lower()=='.mp4' and not args.out.exists(),'Use a fresh .mp4 destination.')
    report = args.out.with_suffix('.json')
    page = args.out.with_suffix('.review.html')
    require(not report.exists() and not page.exists(), 'The output JSON or review page already exists.')
    template = (Path(__file__).resolve().parents[1]/'assets/review.html').read_text(encoding='utf8')
    prepared, chain = [], []
    size = sequence(folders[0],a,b)
    w,h = size
    tw,th = data['size']
    require(w*th==h*tw, 'Frame and project aspect ratios differ.')
    width = args.width if args.width else w
    require(0 < width <= w and width%2==0 and (width*h)%(w*2)==0,
            'Use even dimensions, with no upscaling or aspect change.')
    height = width*h//w
    for index,folder in enumerate(folders):
        if index:
            require(sequence(folder,a,b)==size,'Compare equal source sizes.')
        pattern = str(folder.resolve()).replace('%','%%') + '/%04d.png'
        prepared += ['-framerate',str(fps),'-start_number',a,'-i',pattern]
        chain.append(f'[{index}:v]trim=end_frame={b-a},setpts=PTS-STARTPTS,'
                     f'scale={width}:{height}:flags=lanczos:out_color_matrix=bt709,format=yuv420p[v{index}]')
    if len(folders)==2:
        chain.append('[v0][v1]hstack=inputs=2[out]')
    mapping = ['-map','[out]' if len(folders)==2 else '[v0]']
    scale = fps.numerator
    if audio:
        rate = audio['rate']
        lo,hi = sample_at(a,fps,audio),sample_at(b,fps,audio)
        require(lo < hi,'No PCM samples in the requested interval.')
        prepared += ['-i',args.folder/'source/master.wav']
        chain.append(f'[{len(folders)}:a]atrim=start_sample={lo}:end_sample={hi},asetpts=PTS-STARTPTS[mix]')
        mapping += ['-map','[mix]','-c:a','aac','-b:a','192k']
        scale = math.lcm(scale,rate)
    else:
        mapping += ['-an']
    require(scale < 2**31, 'Choose a conventional rational frame rate and PCM sample rate.')
    args.out.parent.mkdir(parents=True,exist_ok=True)
    run_ff([*prepared,'-filter_complex_threads',2,'-filter_complex',';'.join(chain),*mapping,
            '-map_metadata',-1,'-c:v','libx264','-crf',16,'-preset','medium','-threads',4,
            '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
            '-fps_mode','passthrough','-movflags','+faststart','-movie_timescale',scale,args.out])
    result = verify(args.out, fps, a, b, audio, (width*len(folders),height))
    require(result['codec']=='h264' and result['pixel_format']=='yuv420p','Unexpected output codec.')
    result['layout'] = 'left / right' if args.against else 'single'
    save_json(report,result)
    src = quote(args.out.name)
    if args.embed:
        src = 'data:video/mp4;base64,' + base64.b64encode(args.out.read_bytes()).decode('ascii')
    setup = dict(src=src, span=[a,b], fps=float(fps), audio=bool(audio),
                 pair=bool(args.against), loop=(b-a)/fps<5)
    with page.open('x',encoding='utf8',newline='\n') as f:
        f.write(template.replace('const setup = null;', 'const setup = '+json.dumps(setup)+';'))
    print(json.dumps(result,ensure_ascii=False))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='action',required=True)
    assemble = commands.add_parser('conform',help='Copy global ranges from takes/<id>/frames into a clean sequence')
    assemble.add_argument('folder',type=Path)
    assemble.add_argument('takes',type=Path)
    assemble.add_argument('edl',type=Path)
    assemble.add_argument('out',type=Path)
    encode = commands.add_parser('build',help='Encode numbered PNGs and verify the result')
    encode.add_argument('folder',type=Path)
    encode.add_argument('frames',type=Path)
    encode.add_argument('out',type=Path)
    encode.add_argument('--embed',action='store_true',help='Include a copy of this clip in its review page')
    encode.add_argument('--against',type=Path,help='Right-hand PNG directory for a synchronized comparison')
    encode.add_argument('--span',help='Half-open global frame range, for example 80:150')
    encode.add_argument('--width',type=int,help='Optional downscaled width per view')
    inspect = commands.add_parser('inspect',help='Check a full movie or a local clip starting at PTS zero')
    inspect.add_argument('folder',type=Path)
    inspect.add_argument('movie',type=Path)
    inspect.add_argument('--span')
    args = parser.parse_args()
    data,fps,audio = project(args.folder)
    if args.action=='conform':
        conform(args,data['frames'])
        return
    a,b = span(args.span,data['frames'])
    if args.action=='inspect':
        print(json.dumps(verify(args.movie,fps,a,b,audio),ensure_ascii=False))
    else:
        build(args,data,fps,a,b,audio)


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, KeyError, ZeroDivisionError, subprocess.CalledProcessError, wave.Error, EOFError) as exc:
        sys.exit('Check input or encoder: ' + str(exc))
