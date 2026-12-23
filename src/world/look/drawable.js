// What this graphics card can draw into. Light that is brighter than white needs half floats, and not every phone can draw into those, or take 4 samples of them.
import * as T from 'three';

/** Options for a picture that something is drawn into: half floats if the card can do that, and `samples` per pixel, or as many as it takes. */
export function drawable(renderer, samples = 0) {
  const gl = renderer.getContext(), half = ['EXT_color_buffer_float', 'EXT_color_buffer_half_float'].some(name => gl.getExtension(name));
  const most = Math.max(0, ...gl.getInternalformatParameter(gl.RENDERBUFFER, half ? gl.RGBA16F : gl.RGBA8, gl.SAMPLES) ?? []);
  return { type: half ? T.HalfFloatType : T.UnsignedByteType, samples: Math.min(samples, most) };
}
