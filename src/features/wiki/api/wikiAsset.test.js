import { expect, it } from 'vitest'
import { wikiAssetPath } from './wikiAsset'
it('인증이 필요한 내부 자산 경로만 추출하고 진도 조건을 보존한다', () => {
  expect(wikiAssetPath('/api/v1/wiki/assets/abc-123?positionValue=77')).toBe(
    '/v1/wiki/assets/abc-123?positionValue=77',
  )
  expect(wikiAssetPath('https://example.com/api/v1/wiki/assets/abc')).toBeNull()
  expect(wikiAssetPath('/api/v1/wiki/assets/../other')).toBeNull()
})
