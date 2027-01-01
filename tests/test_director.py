"""Offline regression tests. Run from the repository with python -B tests/test_director.py."""
import csv
import hashlib
import json
from pathlib import Path
import shutil
import struct
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
import wave
import zlib

SKILL = Path(__file__).resolve().parents[1]/'skills'/'lyric-motion-director'
HAVE_FF = bool(shutil.which('ffmpeg') and shutil.which('ffprobe'))


def run(name, *args, fails=False):
    cmd = [sys.executable, '-B','-X','utf8',str(SKILL/'scripts'/name),*map(str,args)]
    ret = subprocess.run(cmd, capture_output=True, encoding='utf8')
    if (ret.returncode != 0) != fails:
        raise AssertionError(ret.stderr or ret.stdout)
    return ret.stderr.strip() if fails else ret.stdout.strip()


def pcm(path, samples=44100, pulse=0):
    # One impulse exercises the stream checks. There is no musical fixture.
    data = bytearray(2*samples)
    if pulse is not None:
        struct.pack_into('<h', data, pulse*2, 16000)
    with wave.open(str(path),'wb') as out:
        out.setparams((1,2,44100,0,'NONE',''))
        out.writeframes(data)


def swatch(p, value):
    def chunk(k,b):
        return struct.pack('!I',len(b))+k+b+struct.pack('!I',zlib.crc32(k+b))
    header = struct.pack('!2I5B',32,32,8,2,0,0,0)
    rgb = bytes([value,61,132])
    pixels = (b'\0'+rgb*32)*32
    p.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',header)+
                  chunk(b'IDAT',zlib.compress(pixels))+chunk(b'IEND',b''))


class DirectorTests(unittest.TestCase):
    def setUp(self):
        self.work = TemporaryDirectory()
        self.addCleanup(self.work.cleanup)
        self.root = Path(self.work.name)
        self.folder = self.root/'练习 project'

    def demo(self):
        run('mv.py','demo',self.folder)

    def edit(self, file, before, after):
        path = self.folder/file
        s = path.read_text('utf-8-sig')
        self.assertIn(before,s)
        path.write_text(s.replace(before,after),encoding='utf8')

    def check(self,*args, fails=False):
        return run('mv.py','check',self.folder,self.root/'reports',*args,fails=fails)

    def test_silent_exercise_and_fresh_outputs(self):
        self.demo()
        r = json.loads(self.check())
        self.assertEqual((r['lines'],r['words'],r['frames']),(3,5,240))
        self.assertFalse(r['scene_log_checked'])
        srt = (self.root/'reports/lines.srt').read_text(encoding='utf8')
        self.assertIn('00:00:03,133 --> 00:00:04,000',srt)
        self.check(fails=True)
        run('mv.py','demo',self.folder,fails=True)

    def test_overlap_across_lanes_not_within_lane(self):
        self.demo()
        self.edit('lines.csv','L02,main,108','L02,main,99')
        self.assertIn('overlaps',self.check(fails=True))
        self.edit('lines.csv','L02,main,99','L02,echo,99')
        self.check()
        srt = (self.root/'reports/lines.srt').read_text(encoding='utf8')
        self.assertIn('ONE EACH\nYOUR TURN',srt)

    def test_missing_repeated_word_or_shot_break(self):
        self.demo()
        self.edit('lines.csv','YOUR TURN','YOUR YOUR TURN')
        self.assertIn('coverage',self.check(fails=True))
        self.edit('lines.csv','YOUR YOUR TURN','YOUR TURN')
        self.edit('shots.csv','S3,188','S3,189')
        self.assertIn('F188',self.check(fails=True))

    def test_draw_log_missed_onset(self):
        self.demo()
        p = self.root/'draw.csv'
        with p.open('w',encoding='utf8',newline='') as h:
            w = csv.writer(h)
            w.writerow(['frame','visible_words','ink_words'])
            for f in range(240):
                if f < 108:
                    ids,ink = 'W01 W02','W01' if f<32 else 'W01 W02'
                elif f < 188:
                    ids,ink = 'W03 W04','' if f<117 else 'W03' if f<=124 else 'W03 W04'
                else:
                    ids=ink='W05'
                w.writerow([f,ids,ink])
        self.assertIn('F124',self.check('--drawn',p,fails=True))

    def test_bilingual_srt_keeps_repeats_and_marks_a_draft(self):
        wav = self.root/'short.wav'
        pcm(wav)
        src = self.root/'words.srt'
        src.write_text('1\n00:00:00,000 --> 00:00:00,500\n先，一步。\n\n'
                       '2\n00:00:00,400 --> 00:00:01,000\nGo, go!\n', encoding='utf-8-sig')
        run('mv.py','new',self.folder,'--fps','60','--size','540x540','--wav',wav,'--srt',src)
        def rows(name):
            with (self.folder/name).open(encoding='utf-8-sig',newline='') as h:
                return list(csv.DictReader(h))
        self.assertEqual([v['lane'] for v in rows('lines.csv')],['main','lane2'])
        tokens = rows('words.csv')
        self.assertEqual([v['token'] for v in tokens],['先，','一','步。','Go,','go!'])
        self.assertEqual(len(set(v['word_id'] for v in tokens)),5)
        self.assertTrue(all(v['start_sample']=='' for v in tokens))
        self.assertEqual((self.folder/'listen.html').read_bytes(),(SKILL/'assets/listen.html').read_bytes())

    def test_silent_wav_and_master_change(self):
        raw = self.root/'test.wav'
        cmd = ['new',self.folder,'--wav',raw,'--fps','60','--size','32x32']
        pcm(raw,pulse=None)
        self.assertIn('silence',run('mv.py',*cmd,fails=True))
        self.assertFalse(self.folder.exists())
        pcm(raw,pulse=12)
        run('mv.py',*cmd)
        pcm(self.folder/'source/master.wav',pulse=48)
        self.assertIn('differs',self.check(fails=True))

    def test_subframe_onset_and_intentional_offset(self):
        self.demo()
        audio = self.root/'in.wav'
        pcm(audio,samples=176400,pulse=90000)
        other = self.root/'with audio'
        run('mv.py','new',other,'--wav',audio,'--fps',60,'--size','32x32')
        for name in ['project.json','source/master.wav']:
            (self.folder/name).parent.mkdir(exist_ok=True)
            shutil.copyfile(other/name,self.folder/name)
        self.edit('words.csv','TURN,,124,188,0','TURN,90405,124,188,0')
        self.assertIn('F123',self.check(fails=True))
        self.edit('words.csv','TURN,90405,124,188,0','TURN,90405,124,188,1')
        result=json.loads(self.check())
        self.assertEqual(len(result['missing_onsets']),4)
        self.assertNotIn('W04',result['missing_onsets'])

    def test_conform_and_refuse_gap(self):
        run('mv.py','new',self.folder,'--frames',3,'--fps',24,'--size','32x32')
        for take in ('A','B'):
            d = self.root/take/'frames'
            d.mkdir(parents=True)
            for i in range(3):
                swatch(d/f'{i:04d}.png',10*i+(take=='B'))
        edl = self.root/'edit.csv'
        target = self.root/'assembly'
        args = ['conform',self.folder,self.root,edl,target]
        edl.write_text('take,in_f,out_f\nA,0,1\nB,2,3\n')
        self.assertIn('F1',run('film.py',*args,fails=True))
        edl.write_text('take,in_f,out_f\nA,0,1\nB,1,3\n')
        run('film.py',*args)
        for i in range(3):
            path = f'frames/{i:04d}.png'
            src = self.root/('B' if i else 'A')/path
            self.assertEqual(src.read_bytes(),(target/path).read_bytes())
        run('film.py',*args,fails=True)

    @unittest.skipUnless(HAVE_FF, 'FFmpeg and ffprobe required for encoding tests')
    def test_fractional_clock_partial_sound_and_separate_views(self):
        wav = self.root/'in.wav'
        pcm(wav,pulse=19940)
        sha = hashlib.sha256(wav.read_bytes()).digest()
        run('mv.py','new',self.folder,'--wav',wav,'--fps','30000/1001','--size','32x32')
        take = self.root/'frames'
        take.mkdir()
        for n in range(30):
            swatch(take/f'{n:04d}.png',n*7)
        movie = self.root/'two.mp4'
        r = json.loads(run('film.py','build',self.folder,take,movie,'--against',take,'--span','5:26'))
        self.assertEqual(r['size'],[64,32])
        self.assertEqual(r['audio']['sample_span'],[7357,38258])
        self.assertEqual(r['display_pts_checked'],21)
        self.assertTrue(r['audio']['decoded_nonzero'])
        r = json.loads(run('film.py','build',self.folder,take,self.root/'all.mp4'))
        self.assertEqual(r['audio']['sample_span'],[0,44100])
        self.assertEqual(hashlib.sha256(wav.read_bytes()).digest(),sha)
        run('film.py','inspect',self.folder,movie,'--span','5:27',fails=True)


if __name__ == '__main__':
    unittest.main(verbosity=2)
