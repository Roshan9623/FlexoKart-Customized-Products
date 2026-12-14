/** @type {import('next').NextConfig} */
const nextConfig = {
  // Disables Next.js's own floating dev-mode indicator (the small circular
  // badge shown at the bottom of the screen while running `next dev`). It
  // is a framework debugging tool, not part of this site, and disappears
  // entirely in a real production deployment - this just also hides it
  // during local development so it doesn't get mistaken for a site bug.
  devIndicators: false,
};

export default nextConfig;
