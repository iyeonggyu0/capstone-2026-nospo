/** 서버가 반환한 내부 위키 자산 경로만 인증된 요청에 사용한다. */
export const wikiAssetPath = (src) =>
  typeof src === 'string' && /^\/api\/v1\/wiki\/assets\/[a-zA-Z0-9-]+(?:\?[^#]*)?$/.test(src)
    ? src.slice(4)
    : null
