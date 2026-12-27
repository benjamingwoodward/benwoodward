// A script as one short text, see packedScripts in astro.config.mjs.
declare module "*?packed" {
  const code: string;
  export default code;
}
