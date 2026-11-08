(() => {
  const video = document.querySelector('#firstPourVideo');
  if (!video) return;
  const manifestUrl = '/studio/media/vedhem-pitch/manifest.json';
  let objectUrl;
  const loadVideo = async () => {
    try {
      const manifest = await fetch(manifestUrl, { cache: 'force-cache' }).then(response => {
        if (!response.ok) throw new Error('Could not load video manifest');
        return response.json();
      });
      const buffers = await Promise.all(manifest.parts.map(path => fetch(path, { cache: 'force-cache' }).then(response => {
        if (!response.ok) throw new Error('Could not load video segment');
        return response.arrayBuffer();
      })));
      objectUrl = URL.createObjectURL(new Blob(buffers, { type: 'video/mp4' }));
      video.src = objectUrl;
      video.load();
    } catch (error) {
      console.error('Video unavailable:', error);
    }
  };
  window.addEventListener('pagehide', () => { if (objectUrl) URL.revokeObjectURL(objectUrl); }, { once: true });
  loadVideo();
})();
