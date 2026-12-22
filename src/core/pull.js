// 당겨서 새로고침 판정. 맨 위에서 시작한 세로 방향의 아래 당김만 인정한다.
export const THRESHOLD = 120;

export function createPull() {
  let origin = null;
  let distance = 0;
  const cancel = () => { origin = null; distance = 0; };
  return {
    cancel,
    start(x, y, atTop) { cancel(); if (atTop) origin = { x, y }; },
    move(x, y) {
      if (!origin) return 0;
      const dx = Math.abs(x - origin.x), dy = y - origin.y;
      distance = dy > dx ? dy : 0;
      return distance;
    },
    end() { const hit = distance >= THRESHOLD; cancel(); return hit; },
  };
}
