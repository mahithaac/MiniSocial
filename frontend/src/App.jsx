import { useCallback, useEffect, useState } from 'react';
import { apiRequest, getToken, setToken } from './api/client';
import AuthForm from './components/AuthForm';
import PostComposer from './components/PostComposer';
import FeedList from './components/FeedList';
import './App.css';

const PAGE_LIMIT = 2;

export default function App() {
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [error, setError] = useState('');

  const loadFeed = useCallback(async (targetPage = 1) => {
    setLoadingFeed(true);
    setError('');
    try {
      const data = await apiRequest(`/posts?page=${targetPage}&limit=${PAGE_LIMIT}`);
      setPosts(Array.isArray(data) ? data : data.posts || []);
      setPage(data.page || targetPage);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingFeed(false);
    }
  }, []);

  useEffect(() => {
    loadFeed(page);
  }, [page, loadFeed]);

  useEffect(() => {
    if (getToken()) {
      apiRequest('/auth/me')
        .then((data) => setUser(data.user || data))
        .catch(() => setToken(null));
    }
  }, []);

  async function handleLike(postId) {
    setError('');
    try {
      const updated = await apiRequest(`/posts/${postId}/like`, { method: 'POST' });
      const nextPost = updated.post || updated;
      setPosts((prev) =>
        prev.map((p) => ((p._id || p.id) === postId ? { ...p, ...nextPost } : p))
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(postId) {
    setError('');
    try {
      await apiRequest(`/posts/${postId}`, { method: 'DELETE' });
      setPosts((prev) => prev.filter((p) => (p._id || p.id) !== postId));
      loadFeed(page);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleComment(postId, text) {
    setError('');
    try {
      const updated = await apiRequest(`/posts/${postId}/comments`, {
        method: 'POST',
        body: { text },
      });
      const nextPost = updated.post || updated;
      setPosts((prev) =>
        prev.map((p) => ((p._id || p.id) === postId ? { ...p, ...nextPost } : p))
      );
    } catch (err) {
      setError(err.message);
    }
  }

  function handleLogout() {
    setToken(null);
    setUser(null);
  }

  return (
    <main className="container">
      <header className="topbar">
        <h1>MiniSocial</h1>
        {user ? (
          <div className="row">
            <span>{user.name || user.email}</span>
            <button type="button" onClick={handleLogout}>
              Log out
            </button>
          </div>
        ) : null}
      </header>

      {!user && !getToken() && (
        <AuthForm
          onAuthSuccess={(loggedInUser) => {
            setUser(loggedInUser || { email: 'Signed in' });
            if (page === 1) loadFeed(1);
            else setPage(1);
          }}
        />
      )}

      {(user || getToken()) && (
        <PostComposer
          onPostCreated={() => {
            setError('');
            if (page === 1) loadFeed(1);
            else setPage(1);
          }}
        />
      )}

      {error && <p className="error">{error}</p>}
      {loadingFeed ? (
        <p className="muted">Loading feed...</p>
      ) : (
        <>
          <FeedList
            posts={posts}
            currentUser={user}
            onLike={handleLike}
            onDelete={handleDelete}
            onComment={handleComment}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
              >
                Previous
              </button>
              <span className="muted">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
