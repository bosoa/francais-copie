const synth = window.speechSynthesis;
let voices = [];
const load = () => { voices = synth.getVoices().filter(v => v.lang.replace('_', '-').toLowerCase().startsWith('fr')); };
if (synth) { load(); synth.addEventListener?.('voiceschanged', load); }

export function speak(sentences, rate) {
  if (!synth) return false;
  synth.cancel();
  if (!voices.length) load();
  const voice = voices.find(v => v.lang.replace('_', '-') === 'fr-FR') || voices[0];
  for (const text of sentences) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice?.lang || 'fr-FR';
    if (voice) u.voice = voice;
    u.rate = rate;
    synth.speak(u);
  }
  return true;
}

export const stop = () => synth?.cancel();
