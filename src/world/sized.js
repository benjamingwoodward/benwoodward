/** How large the island is, for shaders: meters from one edge of the map to the other. Every piece of shader code that needs it begins with this, and only the first one counts. */
export const SIZED = `
#ifndef SIZED
#define SIZED
uniform float uIsland;
#endif
`;
