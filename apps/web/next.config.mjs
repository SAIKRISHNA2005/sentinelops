/** @type {import('next').NextConfig} */
// Canonical container target: output: 'standalone'
const isWindowsHost = process.platform === 'win32' && !process.env.DOCKER_BUILD;

const nextConfig = {
  // Use standalone output for Docker Linux builds.
  // On local Windows host NTFS filesystem without symlink rights, omit standalone to bypass EPERM.
  output: isWindowsHost ? undefined : 'standalone',
  reactStrictMode: true,
  poweredByHeader: false,
};

export default nextConfig;
