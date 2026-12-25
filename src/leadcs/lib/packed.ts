/** A file from public/assets that is kept squeezed (.pack) beside its plain copy (.bin), which older browsers get. */
export async function packed(path: string, priority: RequestPriority = 'low') {
  const small = 'DecompressionStream' in window;
  const get = async () => {
    const r = await fetch(`${path}.${small ? 'pack' : 'bin'}`, { priority });
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    return small ? new Response(r.body!.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer() : r.arrayBuffer();
  };
  return get().catch(get); // a second try on a shaky connection
}
