// Listens to a copy of the video's sound. The page keeps playing the original
// itself, so nothing here can interrupt or alter what you hear.
globalThis.beatLyricsEars = () => {
  let context, video, stream, track, source, low, full;
  const samples = new Float32Array(1024);
  const loudness = node => {
    node.getFloatTimeDomainData(samples);
    let sum = 0;
    for (const v of samples) sum += v * v;
    return Math.min(1, Math.sqrt(sum / samples.length) * 2.5);
  };
  return {
    read(element) {
      if (!element) return { low: 0, full: 0 };
      try {
        if (!context) {
          context = new AudioContext({ latencyHint: 'playback' });
          const lowpass = new BiquadFilterNode(context, { type: 'lowpass', frequency: 160 });
          const highpass = new BiquadFilterNode(context, { type: 'highpass', frequency: 40 });
          low = new AnalyserNode(context, { fftSize: 1024 });
          full = new AnalyserNode(context, { fftSize: 1024 });
          highpass.connect(lowpass).connect(low);
          context.input = highpass;
        }
        if (context.state !== 'running') context.resume().catch(() => {});
        if (element !== video) { video = element; stream = element.captureStream(); track = null; }
        // A new song replaces the audio track, so follow whichever one is live.
        const live = stream.getAudioTracks().filter(t => t.readyState === 'live').at(-1);
        if (live && live !== track) {
          source?.disconnect();
          track = live;
          source = context.createMediaStreamSource(new MediaStream([live]));
          source.connect(context.input);
          source.connect(full);
        }
        if (context.state !== 'running') return { low: 0, full: 0, problem: 'Click once on the YouTube page to start the beat effects.' };
        return { low: loudness(low), full: loudness(full) };
      } catch (error) {
        return { low: 0, full: 0, problem: `Beat effects can't read this video (${error.name}).` };
      }
    },
    close() { context?.close(); context = video = source = track = null; }
  };
};
