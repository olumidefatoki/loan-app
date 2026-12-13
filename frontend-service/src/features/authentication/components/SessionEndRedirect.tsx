import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { consumeSessionEnd, peekSessionEnd } from '../../../store/sessionStore'
import { useAuth } from '../hooks/useAuth'

export function SessionEndRedirect() {
  const { status } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (status !== 'anonymous' || location.pathname === '/session-expired') {
      return
    }
    const end = peekSessionEnd()
    if (end?.reason !== 'expired') {
      return
    }
    consumeSessionEnd()
    navigate('/session-expired', { replace: true, state: { principal: end.principal } })
  }, [status, location.pathname, navigate])

  return null
}
