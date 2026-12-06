/* Fetch the gzip engine payload without requiring custom GitHub Pages headers. */
window.floodlineFetch = async function (file, uncompressedSize) {
  const current = new URL(file, document.baseURI);
  const engine = new URL('index.wasm', document.baseURI);
  if (current.origin !== engine.origin || current.pathname !== engine.pathname)
    return fetch(file);

  const packed = new URL('index.wasm.gz', document.baseURI);
  packed.search = current.search;
  const response = await fetch(packed);
  if (!response.ok || !response.body)
    throw new Error('Floodline could not load index.wasm.gz. Check that it was uploaded next to index.html.');

  // Normally Pages serves the gzip file as raw bytes, but accept transparent
  // decompression too if another static server sets Content-Encoding: gzip.
  const reader = response.body.getReader();
  const first = await reader.read();
  if (first.done || !first.value.length) throw new Error('The engine payload is empty.');
  const asReceived = new ReadableStream({
    start(controller) { controller.enqueue(first.value); },
    async pull(controller) {
      const part = await reader.read();
      if (part.done) controller.close();
      else controller.enqueue(part.value);
    },
    cancel(reason) { return reader.cancel(reason); }
  });
  let body = asReceived;
  if (first.value[0] === 0x1f) {
    if (typeof DecompressionStream === 'function') {
      body = asReceived.pipeThrough(new DecompressionStream('gzip'));
    } else {
      const bytes = new Uint8Array(await new Response(asReceived).arrayBuffer());
      body = window.fflate.gunzipSync(bytes);
    }
  } else if (first.value[0] !== 0) {
    throw new Error('The engine payload is invalid. Re-upload index.wasm.gz from the original ZIP.');
  }
  const headers = new Headers({'Content-Type':'application/wasm'});
  if (uncompressedSize > 0) headers.set('Content-Length', String(uncompressedSize));
  return new Response(body, {headers});
};
