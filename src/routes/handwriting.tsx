import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/handwriting')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/handwriting"!</div>
}
