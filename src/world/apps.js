/** Is this the browser inside an app, such as LinkedIn, Instagram, Facebook or X? These often ignore links that want a new tab. */
export const insideApp = /LinkedInApp|Instagram|FBA[NV]|Twitter/.test(navigator.userAgent);
