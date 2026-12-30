// Uncut screen recording of the page (canvas and interface together) through Chrome's screencast, encoded by ffmpeg at a steady 30 fps.
import { spawn } from 'node:child_process'; import { mkdirSync } from 'node:fs'; import { dirname } from 'node:path';
export async function record(page, file, { fps = 30, width = 1280, height = 720, crf = 20 } = {}) {
  mkdirSync(dirname(file), { recursive: true });
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=${width}:${height}`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const cdp = await page.context().newCDPSession(page); let last = null, t0 = 0, sent = 0, got = 0, on = true; ff.stdin.on('error', () => {});
  const flush = (now) => { if (!last) return; const want = Math.floor((now - t0) * fps); while (sent < want) { ff.stdin.write(last); sent++; } };
  cdp.on('Page.screencastFrame', (f) => { cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); if (!on) return; const now = f.metadata.timestamp; if (!last) t0 = now; flush(now); last = Buffer.from(f.data, 'base64'); got++; });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: width, maxHeight: height, everyNthFrame: 1 });
  return { async stop() { on = false; await cdp.send('Page.stopScreencast').catch(() => {}); if (last) ff.stdin.write(last); ff.stdin.end(); await new Promise((r) => ff.on('close', r)); return { file, seconds: +(sent / fps).toFixed(1), captured: got, written: sent }; } };
}
