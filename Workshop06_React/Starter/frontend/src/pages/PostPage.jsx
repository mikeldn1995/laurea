import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'

function PostPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const postUrl = `/api/posts/${encodeURIComponent(id)}`

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setPost(null)
    setError(null)

    async function loadPost() {
      try {
        const response = await fetch(postUrl, { signal: controller.signal })
        if (!response.ok) {
          throw new Error(response.status === 404 ? 'Post not found.' : 'Could not load the post.')
        }
        setPost(await response.json())
      } catch (error) {
        if (!controller.signal.aborted) setError(error.message)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadPost()
    return () => controller.abort()
  }, [postUrl])

  async function handleDelete() {
    setDeleting(true)
    setError(null)

    try {
      const response = await fetch(postUrl, { method: 'DELETE' })
      if (!response.ok) {
        const result = await response.json()
        setError(result.error || 'Could not delete the post.')
        return
      }
      navigate('/blog')
    } catch {
      setError('Could not delete the post.')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) return <p className="status-msg">Loading…</p>
  if (!post) return <p className="status-msg error">{error}</p>

  const date = post.createdAt
    ? new Date(post.createdAt).toLocaleDateString('fi-FI', { year: 'numeric', month: 'long', day: 'numeric' })
    : 'Date missing'

  return (
    <article className="post-detail">
      <div className="post-detail-meta">
        <span className="author">{post.author}</span>
        <time>{date}</time>
      </div>

      <h1 className="post-detail-title">{post.title}</h1>

      <p className="post-detail-content">{post.content}</p>

      {error && <p className="status-msg error">{error}</p>}
      <div className="post-detail-actions">
        <Link to={`/posts/${id}/edit`} className="btn btn-secondary">
          Edit
        </Link>
        <button
          className="btn btn-danger"
          onClick={handleDelete}
          disabled={deleting}
        >
          {deleting ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </article>
  )
}

export default PostPage
