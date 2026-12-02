import { Navigate, useLocation, useParams } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'

/** 관계도 주소로 직접 접근해도 위키의 관계도 탭을 연다. */
const WikiRelationshipPage = () => {
  const { wikiId } = useParams()
  const { search, state } = useLocation()
  return (
    <Navigate
      to={`${ROUTES.WIKI_DETAIL.replace(':wikiId', wikiId)}${search}`}
      state={{ ...state, initialTab: 'relations' }}
      replace
    />
  )
}

export default WikiRelationshipPage
