import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { wikiAssetPath } from '../api/wikiAsset'

/** 인증이 필요한 위키 이미지 경로만 공통 API 클라이언트로 불러온다. */
export const WikiImage = ({ src, className = '', alt = '', fallback = null }) => {
  const path = wikiAssetPath(src)
  const query = useQuery({
    queryKey: ['wiki', 'image', path],
    queryFn: async ({ signal }) =>
      (await apiClient.get(path, { signal, responseType: 'blob' })).data,
    enabled: !!path,
    retry: false,
  })
  const [object, setObject] = useState(null)
  const [failed, setFailed] = useState(null)
  useEffect(() => {
    if (!path || !query.data) return
    let url
    let cancelled = false
    Promise.resolve().then(() => {
      if (cancelled) return
      url = URL.createObjectURL(query.data)
      setObject({ path, url })
    })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [path, query.data])
  const image = path ? (object?.path === path ? object.url : '') : src
  return image && failed !== image ? (
    <img src={image} alt={alt} className={className} onError={() => setFailed(image)} />
  ) : (
    fallback
  )
}
