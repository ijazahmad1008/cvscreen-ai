import path from 'path';
import { fileURLToPath } from 'url';

if (!process.env.TZ) {
  process.env.TZ = 'Asia/Karachi';
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: __dirname,
  // Loaded dynamically at runtime for CV parsing & Firebase Admin; keep them out of the bundler.
  serverExternalPackages: ['pdf-parse', 'mammoth', 'firebase-admin'],
  webpack: (config, { dev }) => {
    if (dev) {
      config.watchOptions = {
        ...(config.watchOptions || {}),
        ignored: ['**/node_modules/**', '**/.git/**', '**/storage/**'],
      };
    }
    return config;
  },
};

export default nextConfig;
