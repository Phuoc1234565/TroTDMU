import type { NextConfig } from "next";

const config: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  logging: { incomingRequests: { ignore: [/\/auth\/callback/] } },
};
export default config;
