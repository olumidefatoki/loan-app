import { useRoutes } from 'react-router'
import { SessionEndRedirect } from '../features/authentication/components/SessionEndRedirect'
import { appRoutes } from './routeTable'

export function AppRoutes() {
  return (
    <>
      <SessionEndRedirect />
      {useRoutes(appRoutes)}
    </>
  )
}
