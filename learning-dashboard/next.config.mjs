/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['lowdb', 'playwright-core', 'msedge-tts', 'ffmpeg-static'],
};
export default nextConfig;
