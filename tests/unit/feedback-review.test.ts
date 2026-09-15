import { describe, expect, it } from 'vitest'
import { reviewStateFor } from '@/lib/domain/feedback-cycle'

describe('review identity after feedback replacement', () => {
  it('does not show a completed old review for new answers', () => {
    expect(reviewStateFor({ id: 'old-revision', status: 'concluído' }, 'new-revision')).toEqual({
      status: 'recebido', taskId: undefined, stale: true,
    })
  })

  it('does not allow a new task to complete old answers from a mixed snapshot', () => {
    expect(reviewStateFor({ id: 'new-revision', status: 'recebido' }, 'old-revision')).toEqual({
      status: 'recebido', taskId: undefined, stale: true,
    })
  })

  it('preserves completion only for the matching feedback revision', () => {
    expect(reviewStateFor({ id: 'current-revision', status: 'concluído' }, 'current-revision')).toEqual({
      status: 'concluído', taskId: 'current-revision', stale: false,
    })
    expect(reviewStateFor(undefined, undefined)).toEqual({ status: 'pendente', taskId: undefined, stale: false })
  })

  it('keeps an explicit pending task without answers pending', () => {
    expect(reviewStateFor({ id: 'pending-task', status: 'pendente' }, undefined)).toEqual({
      status: 'pendente', taskId: undefined, stale: false,
    })
  })
})
