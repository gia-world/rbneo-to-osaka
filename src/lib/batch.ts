/**
 * 하나씩 들어오는 요청을 잠깐 모아 한 번에 처리한다.
 * 사진 주소를 한 장씩 캐시하면서도 서명 요청은 한 번에 보내려고 쓴다.
 */
export function createBatcher<K, V>(
  run: (keys: K[]) => Promise<Map<K, V>>,
  waitMs = 5,
): (key: K) => Promise<V | undefined> {
  let queue: { key: K; resolve: (v: V | undefined) => void; reject: (e: unknown) => void }[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;

  function flush() {
    const items = queue;
    queue = [];
    timer = null;
    const keys = [...new Set(items.map((i) => i.key))];
    run(keys).then(
      (result) => items.forEach((i) => i.resolve(result.get(i.key))),
      (error) => items.forEach((i) => i.reject(error)),
    );
  }

  return (key) =>
    new Promise((resolve, reject) => {
      queue.push({ key, resolve, reject });
      timer ??= setTimeout(flush, waitMs);
    });
}
