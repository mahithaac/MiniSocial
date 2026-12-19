// frontend/src/components/PostComposer.jsx
import { useState } from 'react';
import { apiRequest } from '../api/client';

export default function PostComposer({ onPostCreated }) {
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmedText = content.trim();
    const trimmedUrl = imageUrl.trim();

    if (!trimmedText && !trimmedUrl) {
      setError('Add text, an image URL, or both to post.');
      return;
    }

    if (trimmedUrl && !/^https?:\/\/.+/i.test(trimmedUrl)) {
      setError('Image URL must start with http:// or https://.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const created = await apiRequest('/posts', {
        method: 'POST',
        body: { text: trimmedText, imageUrl: trimmedUrl },
      });
      setContent('');
      setImageUrl('');
      onPostCreated(created.post || created);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card stack">
      <textarea
        rows={3}
        placeholder="Share a task update with MiniSocial..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <input
        type="url"
        placeholder="Optional image URL (https://...)"
        value={imageUrl}
        onChange={(e) => setImageUrl(e.target.value)}
      />
      {error && <p className="error">{error}</p>}
      <button type="submit" disabled={submitting || (!content.trim() && !imageUrl.trim())}>
        {submitting ? 'Posting...' : 'Post update'}
      </button>
    </form>
  );
}
