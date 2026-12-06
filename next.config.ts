import type { NextConfig } from "next";

const config: NextConfig = {
  logging: { incomingRequests: { ignore: [/\/auth\/callback/] } },
};
export default config;
