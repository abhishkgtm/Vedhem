// Compare each script against the last shared version so unrelated edits can merge.
const scriptSync = (() => {
  const fingerprint = async doc => {
    const text = JSON.stringify(Object.keys(doc).sort().map(key => [key, doc[key]]));
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
  };

  async function index(docs) {
    return new Map(await Promise.all(docs.map(async doc => [doc.id, {doc, hash: await fingerprint(doc)}])));
  }

  const baseline = entries => Object.fromEntries([...entries].map(([id, entry]) => [id, entry.hash]));
  const same = (a, b) => a.size === b.size && [...a].every(([id, value]) => b.get(id)?.hash === value.hash);

  function merge(base, local, cloud) {
    const docs = new Map(), recovered = new Map();
    for (const id of new Set([...local.keys(), ...cloud.keys()])) {
      const device = local.get(id), remote = cloud.get(id);
      const previous = Object.hasOwn(base, id) ? base[id] : undefined;
      if (device?.hash === remote?.hash || remote?.hash === previous) {
        if (device) docs.set(id, device.doc);
      } else if (device?.hash === previous) {
        if (remote) docs.set(id, remote.doc);
      } else {
        if (remote) docs.set(id, remote.doc);
        if (device) {
          // A repeat after a lost response produces the same recovery copy.
          const copyId = 'recovered-' + device.hash;
          recovered.set(id, {...device.doc, id:copyId, planId:'',
            title:(device.doc.title || 'Untitled script').slice(0,148) + ' (recovered)'});
        }
      }
    }
    for (const doc of recovered.values()) if (!docs.has(doc.id)) docs.set(doc.id, doc);
    return {docs:[...docs.values()], recovered};
  }

  return {index, baseline, same, merge};
})();
