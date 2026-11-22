import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import PostForm from '../components/PostForm.jsx'

function EditPostPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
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

  async function handleSubmit(e) {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.currentTarget))
    setSubmitting(true)
    setError(null)

    try {
      const response = await fetch(postUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      const result = await response.json()
      if (!response.ok) {
        setError(result.error || 'Could not save the post.')
        return
      }
      navigate(`/posts/${result._id}`)
    } catch {
      setError('Could not save the post.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <p className="status-msg">Loading…</p>
  if (!post) return <p className="status-msg error">{error}</p>

  return (
    <div>
      <h1 className="page-title">Edit post</h1>
      {error && <p className="status-msg error">{error}</p>}
      <PostForm
        key={post._id}
        initialData={post}
        onSubmit={handleSubmit}
        submitting={submitting}
      />
    </div>
  )
}

export default EditPostPage
