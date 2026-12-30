// Renders the sample bank off the main thread.
import { SR, renderSample } from './synth.js';
import { renderCry } from './cry.js';
onmessage = ({ data: { keys, voices } }) => {
  const send = (key, { data, rate }) => postMessage({ key, data, rate }, [data.buffer]);
  for (const k of keys) send(k, renderSample(k)); for (const v of voices) send('cry:' + v.id, { data: renderCry(v), rate: SR });
  postMessage(null);
};
