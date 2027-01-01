import path from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  turbopack: { root: path.join(__dirname, "../..") },
  devIndicators: false,
};

export default config;
