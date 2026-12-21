import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // 한 번 연 화면을 30초 동안 다시 쓴다. 화면을 오갈 때 서버에서 다시 읽지 않아 빠르고 egress도 준다.
    // 내가 쓰면 router.refresh()로 바로 새로 읽으니, 다른 사람의 새 기록만 이만큼 늦게 보일 수 있다.
    // 탭을 미리 받아 두는 prefetch는 쓰지 않는다: 누르지 않은 화면까지 데이터를 읽어 egress가 늘어난다.
    staleTimes: { dynamic: 30 },
  },
};

export default nextConfig;
