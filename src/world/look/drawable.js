// What this graphics card can draw into. Light that is brighter than white needs half floats, and not every phone can draw into those, or take 4 samples of them.
import * as T from 'three';

const mostSamples = (gl, format) => Math.max(0, ...gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES) ?? []);

/** Options for a picture that something is drawn into: half floats if the card can do that, and `samples` per pixel, or as many as it takes. */
export function drawable(renderer, samples = 0) {
  const gl = renderer.getContext(), half = ['EXT_color_buffer_float', 'EXT_color_buffer_half_float'].some(name => gl.getExtension(name));
  return { type: half ? T.HalfFloatType : T.UnsignedByteType, samples: samples && Math.min(samples, mostSamples(gl, half ? gl.RGBA16F : gl.RGBA8)) };
}

/**
 * The same in half the memory, with 32 bits for each color. These colors are a little less exact, never negative, and have no alpha.
 * Returns nothing if the card cannot take so many samples of them, together with depth. A small picture shows that, because what a card says is not always true.
 */
export function smaller(renderer, samples) {
  const gl = renderer.getContext(), options = { type: T.UnsignedInt101111Type, format: T.RGBFormat, samples };
  if (!gl.getExtension('EXT_color_buffer_float') || mostSamples(gl, gl.R11F_G11F_B10F) < samples) return null;
  const trial = new T.WebGLRenderTarget(8, 8, { ...options, depthBuffer: true });
  renderer.initRenderTarget(trial);
  const { __webglFramebuffer: plain, __webglMultisampledFramebuffer: sampled = plain } = renderer.properties.get(trial);
  const complete = [plain, sampled].every(frame => {
    renderer.state.bindFramebuffer(gl.FRAMEBUFFER, frame);
    return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  });
  renderer.state.bindFramebuffer(gl.FRAMEBUFFER, null);
  trial.dispose();
  return complete ? options : null;
}
