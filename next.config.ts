import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // 화면 사이를 오갈 때 방금 받은 화면을 잠깐 다시 쓴다 (초).
    // dynamic: 한 번 연 화면. static: 아래 탭처럼 미리 받아 둔 화면.
    // 내가 쓰면 router.refresh()로 바로 새로 읽으니, 다른 사람의 새 기록만 이만큼 늦게 보일 수 있다.
    staleTimes: { dynamic: 30, static: 60 },
  },
};

export default nextConfig;
