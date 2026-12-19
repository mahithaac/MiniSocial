import { useState } from 'react';

function PostCard({ post, currentUser, onLike, onDelete, onComment }) {
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [imageBroken, setImageBroken] = useState(false);

  const postId = post._id || post.id;
  const authorName = post.author?.name || post.authorName || 'Member';
  const likesCount = Array.isArray(post.likes) ? post.likes.length : post.likesCount || 0;
  const comments = Array.isArray(post.comments) ? post.comments : [];

  const currentUserId = currentUser?._id || currentUser?.id;
  const isOwner =
    Boolean(currentUserId) &&
    (post.authorId === currentUserId ||
      post.author?._id === currentUserId ||
      post.author === currentUserId);

  const isLikedByMe =
    Boolean(currentUserId) &&
    Array.isArray(post.likes) &&
    post.likes.some((l) => (l.userId || l._id || l) === currentUserId);

  async function handleCommentSubmit(e) {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed || !onComment) return;

    setSubmitting(true);
    try {
      await onComment(postId, trimmed);
      setCommentText('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <article className="card post-card">
      <div className="post-header">
        <strong>{authorName}</strong>
        {post.createdAt && (
          <span className="muted">{new Date(post.createdAt).toLocaleString()}</span>
        )}
      </div>

      {post.text || post.content ? (
        <p className="post-body">{post.text || post.content}</p>
      ) : null}

      {post.imageUrl && !imageBroken && (
        <img
          src={post.imageUrl}
          alt={post.text || post.content || 'Post attachment'}
          className="post-image"
          loading="lazy"
          onError={() => setImageBroken(true)}
          style={{
            width: '100%',
            borderRadius: '14px',
            marginBottom: '12px',
            objectFit: 'cover',
            maxHeight: '380px',
          }}
        />
      )}

      <div className="post-actions">
        <button
          type="button"
          onClick={() => onLike(postId)}
          style={
            isLikedByMe
              ? {
                  background: 'rgba(108, 140, 255, 0.28)',
                  borderColor: 'rgba(108, 140, 255, 0.55)',
                }
              : undefined
          }
        >
          {isLikedByMe ? 'Liked' : 'Like'} ({likesCount})
        </button>

        {isOwner && (
          <button
            type="button"
            onClick={() => onDelete(postId)}
            style={{ color: '#ffb3c1' }}
          >
            Delete
          </button>
        )}
      </div>

      {(comments.length > 0 || currentUser) && (
        <div className="comments-section">
          <div className="comments-header">
            <span className="muted">Comments ({comments.length})</span>
          </div>

          {comments.length > 0 && (
            <div className="comments-list">
              {comments.map((c, idx) => (
                <div key={c._id || idx} className="comment-item">
                  <strong>{c.username || 'Member'}</strong>{' '}
                  <span>{c.text}</span>
                </div>
              ))}
            </div>
          )}

          {currentUser && (
            <form className="comment-form" onSubmit={handleCommentSubmit}>
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment..."
                maxLength={500}
                disabled={submitting}
              />
              <button type="submit" disabled={submitting || !commentText.trim()}>
                {submitting ? 'Sending...' : 'Reply'}
              </button>
            </form>
          )}
        </div>
      )}
    </article>
  );
}

export default function FeedList({ posts, currentUser, onLike, onDelete, onComment }) {
  if (!posts.length) {
    return <p className="muted">No posts yet. Share the first update above.</p>;
  }

  return (
    <div className="stack feed">
      {posts.map((post) => (
        <PostCard
          key={post._id || post.id}
          post={post}
          currentUser={currentUser}
          onLike={onLike}
          onDelete={onDelete}
          onComment={onComment}
        />
      ))}
    </div>
  );
}
