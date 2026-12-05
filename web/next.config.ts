import type { NextConfig } from "next";
import macros from "unplugin-parcel-macros";

// One plugin instance shared by the server and client builds (Spectrum S2 style macros; webpack only, not Turbopack).
const plugin = macros.webpack();

const nextConfig: NextConfig = {
  outputFileTracingRoot: import.meta.dirname,
  webpack(config) {
    config.plugins.push(plugin);
    // Atomic S2 CSS overlaps heavily, so one shared bundle is smaller than per-page splits.
    config.optimization.splitChunks ||= {};
    config.optimization.splitChunks.cacheGroups ||= {};
    config.optimization.splitChunks.cacheGroups.s2 = {
      name: "s2-styles",
      test(module: { type: string; identifier(): string }) {
        return (module.type === "css/mini-extract" && module.identifier().includes("@react-spectrum/s2")) || /macro-(.*?)\.css/.test(module.identifier());
      },
      chunks: "all",
      enforce: true,
    };
    return config;
  },
};

export default nextConfig;
