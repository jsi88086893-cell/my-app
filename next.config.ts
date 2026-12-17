import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Vercel 배포 때 챗봇 서버 코드가 매장 정보 문서를 읽을 수 있도록 함께 포함한다.
  outputFileTracingIncludes: {
    "/api/chat": ["./data/store-info.md"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
