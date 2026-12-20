import { useEffect, useState } from 'react'
import { api, ApiError, type ContactMessage } from '../../lib/api'
import { Seo } from '../../lib/Seo'
import { formatDate } from '../../lib/format'
import { useToast } from '../../lib/toast'
import { StatusBadge } from '../../components/UI'

interface Subscriber {
  id: number
  email: string
  source: string
  created_at: string
}

export function AdminMessages() {
  const [tab, setTab] = useState<'messages' | 'subscribers'>('messages')
  const [messages, setMessages] = useState<ContactMessage[]>([])
  const [subscribers, setSubscribers] = useState<Subscriber[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)
  const { notify } = useToast()

  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([api.admin.messages(), api.admin.subscribers()])
      .then(([messageResult, subscriberResult]) => {
        if (!active) return
        setMessages(messageResult.messages)
        setSubscribers(subscriberResult.subscribers)
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError instanceof ApiError
              ? requestError.message
              : 'We could not load messages.',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function setStatus(message: ContactMessage, status: 'new' | 'handled') {
    setBusyId(message.id)
    try {
      await api.admin.updateMessage(message.id, status)
      setMessages((current) =>
        current.map((item) => (item.id === message.id ? { ...item, status } : item)),
      )
      notify(status === 'handled' ? 'Marked as handled.' : 'Moved back to new.')
    } catch (requestError) {
      notify(
        requestError instanceof ApiError ? requestError.message : 'We could not update the message.',
        'error',
      )
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <Seo title="Messages" description="Guest enquiries and newsletter subscribers." path="/admin/messages" noIndex />
      <div className="admin-topbar">
        <div>
          <h1>Messages &amp; letters</h1>
          <p>Enquiries from the contact form, and the guests who asked to hear from us.</p>
        </div>
        <div className="admin-topbar__actions">
          <span className="admin-note">
            {messages.filter((message) => message.status === 'new').length} unread ·{' '}
            {subscribers.length} subscribers
          </span>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Messages and subscribers">
        <button
          type="button"
          className="tab"
          role="tab"
          aria-selected={tab === 'messages'}
          onClick={() => setTab('messages')}
        >
          Enquiries ({messages.length})
        </button>
        <button
          type="button"
          className="tab"
          role="tab"
          aria-selected={tab === 'subscribers'}
          onClick={() => setTab('subscribers')}
        >
          Newsletter ({subscribers.length})
        </button>
      </div>

      {error ? <p className="form-error">{error}</p> : null}

      {loading ? (
        <p className="admin-loading">Loading messages</p>
      ) : tab === 'messages' ? (
        messages.length === 0 ? (
          <p className="admin-empty">No enquiries yet.</p>
        ) : (
          messages.map((message) => (
            <article className="admin-message" key={message.id}>
              <div className="admin-message__head">
                <div>
                  <h3>{message.subject}</h3>
                  <p className="admin-message__meta">
                    {message.name} · {message.email}
                    {message.phone ? ` · ${message.phone}` : ''} ·{' '}
                    {formatDate(message.createdAt.slice(0, 10))}
                  </p>
                </div>
                <StatusBadge status={message.status} />
              </div>
              <p className="admin-message__body">{message.message}</p>
              <div className="admin-message__actions">
                <a href={`mailto:${message.email}?subject=Re: ${encodeURIComponent(message.subject)}`} className="btn btn--outline btn--sm">
                  Reply by email
                </a>
                <button
                  type="button"
                  className="btn btn--text"
                  disabled={busyId === message.id}
                  onClick={() =>
                    setStatus(message, message.status === 'handled' ? 'new' : 'handled')
                  }
                >
                  {message.status === 'handled' ? 'Mark as new' : 'Mark as handled'}
                </button>
              </div>
            </article>
          ))
        )
      ) : subscribers.length === 0 ? (
        <p className="admin-empty">No newsletter subscribers yet.</p>
      ) : (
        <section className="admin-panel">
          <div className="admin-panel__head">
            <h2>Newsletter subscribers</h2>
          </div>
          <div className="admin-panel__body admin-panel__body--flush">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Email</th>
                    <th>Source</th>
                    <th>Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {subscribers.map((subscriber) => (
                    <tr key={subscriber.id}>
                      <td>
                        <a href={`mailto:${subscriber.email}`}>{subscriber.email}</a>
                      </td>
                      <td>{subscriber.source || 'website'}</td>
                      <td>{formatDate(subscriber.created_at.slice(0, 10))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </>
  )
}
