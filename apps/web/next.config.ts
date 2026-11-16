import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/config/i18n/request.ts");

const nextConfig: NextConfig = {
  agentRules: false,
  // 測試 LINE 整合時透過 ngrok 開啟；開發伺服器預設會擋下其他來源的資源請求。
  allowedDevOrigins: ["*.ngrok-free.dev", "*.ngrok-free.app"],
  async rewrites() {
    if (process.env.NODE_ENV !== "development") {
      return [];
    }

    const target = (process.env.API_PROXY_TARGET ?? "http://localhost:9995").replace(
      /\/+$/u,
      "",
    );

    return [
      {
        source: "/api/:path*",
        destination: `${target}/api/:path*`,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
