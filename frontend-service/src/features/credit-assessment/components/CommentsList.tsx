import { Card, CardContent, Stack, Typography } from '@mui/material'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { formatWhen, textOr } from '../display'
import type { AssessmentComment } from '../types'

type CommentsListProps = {
  comments: AssessmentComment[] | null | undefined
}

export function CommentsList({ comments }: CommentsListProps) {
  const items = comments ?? []
  if (items.length === 0) {
    return <EmptyState title="No comments" description="Analyst comments recorded on this assessment will stay here." />
  }
  return (
    <Stack spacing={1.5} component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {items.map((comment, index) => (
        <Card key={comment.id ?? `comment-${index}`} component="li">
          <CardContent>
            <Stack spacing={0.75}>
              <Typography variant="body2" color="text.secondary">
                {formatWhen(comment.createdAt)}
                {comment.authorId ? ` · ${comment.authorId}` : ''}
              </Typography>
              <Typography sx={{ whiteSpace: 'pre-wrap' }}>{textOr(comment.comment, 'Empty comment')}</Typography>
            </Stack>
          </CardContent>
        </Card>
      ))}
    </Stack>
  )
}
