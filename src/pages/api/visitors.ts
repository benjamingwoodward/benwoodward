import type { APIRoute } from "astro";
import { isBen, lookUp, PRIVATE } from "../../lib/known";
import { hasStore } from "../../lib/visits";

// While /visitors is open it asks here for the newest visits, see src/visitors/main.ts.
export const prerender = false;

const NEWEST = 60;

export const GET: APIRoute = async ({ cookies, request }) => {
  // Whoever has not given the password does not even learn that there is something.
  if (!(await isBen(cookies)) || !hasStore()) return new Response("Not found", { status: 404, headers: PRIVATE });
  try {
    return Response.json(await lookUp(NEWEST, request.headers), { headers: PRIVATE });
  } catch (error) {
    console.error("visitors:", error);
    return new Response("The store did not answer", { status: 503, headers: PRIVATE });
  }
};
