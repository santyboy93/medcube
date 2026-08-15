import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';

export default function BlogDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api.get(`/api/blogs/${id}`)
      .then((r) => { setBlog(r.data); setError(''); })
      .catch(() => setError('Blog not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-8">
      <div className="h-5 bg-surface-container rounded w-2/3 mb-4 animate-pulse" />
      <div className="space-y-2">
        {[...Array(8)].map((_, i) => <div key={i} className="h-3 bg-surface-container rounded animate-pulse" />)}
      </div>
    </div>
  );

  if (error || !blog) return (
    <div className="flex-grow w-full max-w-app mx-auto px-4 md:px-12 py-12 text-center text-on-surface-variant">
      <span className="material-symbols-outlined text-6xl mb-3">error</span>
      <p className="font-semibold">{error || 'Blog not found.'}</p>
      <button onClick={() => navigate('/')} className="mt-4 text-primary font-semibold hover:underline">
        ← Back to home
      </button>
    </div>
  );

  return (
    <div className="flex-grow w-full max-w-3xl mx-auto px-4 md:px-12 py-6">
      <button onClick={() => navigate(-1)} className="mb-6 flex items-center gap-1 text-sm text-on-surface-variant hover:text-primary transition-colors">
        <span className="material-symbols-outlined text-base">arrow_back</span> Back
      </button>

      <article className="text-on-surface">
        {blog.image_url && (
          <img src={blog.image_url} alt={blog.title} className="w-full h-64 md:h-80 object-cover rounded-2xl mb-6 shadow-level-1" />
        )}
        <div className="flex items-center gap-3 mb-4">
          <span className="bg-primary-container text-on-primary-container px-3 py-1 rounded-full text-xs font-bold">{blog.category}</span>
          <span className="text-sm text-on-surface-variant flex items-center gap-1">
            <span className="material-symbols-outlined text-base">schedule</span>{blog.read_time_mins} min read
          </span>
        </div>
        <h1 className="text-3xl md:text-4xl font-bold text-on-surface leading-tight mb-3">{blog.title}</h1>
        {blog.excerpt && <p className="text-lg text-on-surface-variant leading-relaxed mb-6">{blog.excerpt}</p>}
        <div className="border-t border-outline-variant/30 pt-6">
          <div
            className="prose prose-lg prose-slate max-w-none text-on-surface/90 leading-relaxed
              [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-on-surface [&_h2]:mt-8 [&_h2]:mb-4
              [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-on-surface [&_h3]:mt-6 [&_h3]:mb-3
              [&_p]:mb-4 [&_p]:leading-relaxed
              [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ul]:space-y-1
              [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4 [&_ol]:space-y-1
              [&_li]:text-on-surface/80
              [&_strong]:text-on-surface [&_strong]:font-bold
              [&_a]:text-primary [&_a]:underline [&_a]:hover:text-primary-container"
            dangerouslySetInnerHTML={{ __html: blog.content || (blog.excerpt ? `<p>${blog.excerpt}</p>` : '') }}
          />
        </div>
        <div className="mt-8 pt-6 border-t border-outline-variant/30 flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors">
            <span className="material-symbols-outlined text-base">arrow_back</span>Back to articles
          </button>
        </div>
      </article>
    </div>
  );
}
