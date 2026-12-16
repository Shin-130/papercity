#!/usr/bin/env python3
"""Render a film to mp4, or look at stills first.

  python3 tools/render.py examples/barcelona stills 1 4 8      -> out/still_*.jpg and out/sheet.jpg
  python3 tools/render.py examples/barcelona video             -> out/film.mp4
  python3 tools/render.py examples/barcelona video --sound     -> with music and sound effects made from the film (needs numpy)
  python3 tools/render.py examples/barcelona video --audio voice.mp3
  python3 tools/render.py examples/barcelona sound             -> redo the sound only, keep the rendered picture

Needs: pip install playwright pillow (then: playwright install chromium) and ffmpeg.
"""
import argparse, base64, functools, http.server, io, os, pathlib, shutil, subprocess, threading

def main():
    a = argparse.ArgumentParser(); a.add_argument('film'); a.add_argument('mode', choices=['stills', 'video', 'sound']); a.add_argument('times', nargs='*', type=float); a.add_argument('--audio'); a.add_argument('--sound', action='store_true'); a.add_argument('--out')
    o = a.parse_args(); film = pathlib.Path(o.film).resolve(); root = pathlib.Path(__file__).resolve().parent.parent
    if root not in film.parents: raise SystemExit(f'Put the film folder inside {root} (for example examples/my-street).')
    out = pathlib.Path(o.out or film / 'out'); out.mkdir(parents=True, exist_ok=True)
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *_): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{srv.server_port}/{film.relative_to(root).as_posix()}/index.html?still'
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        try: b = p.chromium.launch()
        except Exception: b = p.chromium.launch(channel='chrome')
        page = b.new_page(); errs = []; page.on('pageerror', lambda e: errs.append(str(e))); page.goto(url); page.wait_for_timeout(300)
        if errs: raise SystemExit('The page has an error: ' + errs[0])
        page.evaluate('document.fonts.ready'); m = page.evaluate('window.META'); shot = lambda i: base64.b64decode(page.evaluate('i=>window.frame(i)', i))
        if o.sound or o.mode == 'sound':
            import sys; sys.path.insert(0, str(root / 'tools')); import sound
            sound.write(out / 'sound.wav', page.evaluate('window.soundEvents()'), seed=sum(map(ord, film.name))); o.audio = str(out / 'sound.wav'); print(o.audio)
        if o.mode == 'sound':
            if not (out / 'film.mp4').exists(): raise SystemExit('Render the picture first: video --sound')
            subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(out / 'film.mp4'), '-i', o.audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', str(out / 'film_.mp4')], check=True); (out / 'film_.mp4').replace(out / 'film.mp4'); print(out / 'film.mp4')
        elif o.mode == 'stills':
            from PIL import Image
            times = o.times or [m['frames'] / m['fps'] * k / 9 for k in range(9)]; ims = []
            for t in times:
                d = shot(min(m['frames'] - 1, round(t * m['fps']))); (out / f'still_{t:06.2f}.jpg').write_bytes(d); ims.append(Image.open(io.BytesIO(d)).convert('RGB'))
            w, h = 600, round(600 * m['height'] / m['width']); n = min(3, len(ims)); s = Image.new('RGB', (w * n, h * -(-len(ims) // n)), '#222')
            for k, im in enumerate(ims): s.paste(im.resize((w, h)), (k % n * w, k // n * h))
            s.save(out / 'sheet.jpg', quality=90); print(out / 'sheet.jpg')
        else:
            if not shutil.which('ffmpeg'): raise SystemExit('ffmpeg is missing.')
            cmd = ['ffmpeg', '-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', str(m['fps']), '-i', '-'] + (['-i', o.audio] if o.audio else []) + ['-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_trc', 'bt709', '-color_primaries', 'bt709', '-movflags', '+faststart'] + (['-c:a', 'aac', '-b:a', '192k', '-shortest'] if o.audio else []) + [str(out / 'film.mp4')]
            f = subprocess.Popen(cmd, stdin=subprocess.PIPE)
            for i in range(m['frames']):
                f.stdin.write(shot(i))
                if i % 60 == 0: print(f"{i}/{m['frames']}", flush=True)
            f.stdin.close(); f.wait(); print(out / 'film.mp4')
        for w in page.evaluate('window.META.warnings'): print('check:', w)
        b.close()

if __name__ == '__main__': main()
