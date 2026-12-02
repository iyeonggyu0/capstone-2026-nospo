import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { ReadingPositionDialog } from './ReadingPositionDialog'

it('전체 회차를 알 때는 상한을 표시하고 모를 때는 정보가 없다고 표시한다', () => {
  const props = {
    title: '작품',
    unit: '화',
    value: '10',
    onChange: () => {},
    onSubmit: () => {},
    onCancel: () => {},
    submitText: '저장',
  }
  const known = renderToStaticMarkup(<ReadingPositionDialog {...props} maximum={487} />)
  expect(known).toContain('전체 487화')
  expect(known).toContain('max="487"')
  const unknown = renderToStaticMarkup(<ReadingPositionDialog {...props} />)
  expect(unknown).toContain('전체 회차 정보가 없어요.')
  expect(unknown).not.toContain('max=')
})
