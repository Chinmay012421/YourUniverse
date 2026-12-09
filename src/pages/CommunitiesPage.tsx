import { useState } from 'react';
import { Flag, Heart, MessageSquare, Plus, Search, Users } from 'lucide-react';
import { EmptyState, SectionHeader } from '../components/StatePrimitives';
import { CommunityItem, CommunityPost } from '../types';
import { validateCommunityPost } from '../utils/validation';

interface CommunitiesPageProps {
  communities: CommunityItem[];
  posts: CommunityPost[];
  onToggleJoinCommunity: (communityId: string) => void;
  onCreatePost: (communityId: string, title: string, content: string) => void;
  onToggleLikePost: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onReportPost: (postId: string) => void;
}

export function CommunitiesPage({
  communities,
  posts,
  onToggleJoinCommunity,
  onCreatePost,
  onToggleLikePost,
  onAddComment,
  onReportPost,
}: CommunitiesPageProps) {
  const [search, setSearch] = useState('');
  const [activeCommunityId, setActiveCommunityId] = useState<string>('all');
  const [showComposer, setShowComposer] = useState(false);

  const [postCommunityId, setPostCommunityId] = useState(communities[0]?.id ?? '');
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postError, setPostError] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const filteredCommunities = communities.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q)
    );
  });

  const visiblePosts = posts.filter((p) =>
    activeCommunityId === 'all' ? true : p.communityId === activeCommunityId
  );

  const handlePublishPost = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateCommunityPost(postTitle, postContent);
    if (err) {
      setPostError(err);
      return;
    }
    onCreatePost(postCommunityId, postTitle.trim(), postContent.trim());
    setPostTitle('');
    setPostContent('');
    setPostError(null);
    setShowComposer(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Communities"
        subtitle="Join game hubs, publish discussions, react to posts, and keep spaces healthy with moderation reporting."
        isDemoNotice
        action={
          <button
            type="button"
            onClick={() => setShowComposer((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {showComposer ? 'Close Composer' : 'New Post'}
          </button>
        }
      />

      {showComposer && (
        <form
          onSubmit={handlePublishPost}
          className="rounded-xl border border-[#282E44] bg-[#101219] p-5 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#F4F5F8]">
            Create Community Discussion
          </h2>
          {postError && (
            <p role="alert" className="text-xs text-[#F87171]">
              {postError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="post-community" className="block text-xs font-medium text-[#9BA3B4] mb-1">
                Community
              </label>
              <select
                id="post-community"
                value={postCommunityId}
                onChange={(e) => setPostCommunityId(e.target.value)}
                className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
              >
                {communities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="post-title" className="block text-xs font-medium text-[#9BA3B4] mb-1">
                Discussion Title
              </label>
              <input
                id="post-title"
                type="text"
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                placeholder="e.g. Weekend scrim lineup notes"
                className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
              />
            </div>
          </div>
          <div>
            <label htmlFor="post-body" className="block text-xs font-medium text-[#9BA3B4] mb-1">
              Content
            </label>
            <textarea
              id="post-body"
              rows={3}
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              placeholder="Share strategy guides, patch observations, or squad coordination details..."
              className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowComposer(false)}
              className="rounded-lg border border-[#262B3D] px-4 py-2 text-sm text-[#9BA3B4]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9]"
            >
              Publish Post
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Communities Directory */}
        <div className="lg:col-span-5 space-y-4">
          <div className="relative">
            <label htmlFor="community-search" className="sr-only">
              Search communities
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7F889B]"
              aria-hidden="true"
            />
            <input
              id="community-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search communities or categories..."
              className="w-full rounded-lg border border-[#262B3D] bg-[#101219] pl-9 pr-3 py-2 text-sm text-[#F4F5F8] placeholder-[#6F788C] focus:border-[#7C3AED] focus:outline-none"
            />
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setActiveCommunityId('all')}
              className={`w-full text-left rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${
                activeCommunityId === 'all'
                  ? 'border-[#7C3AED] bg-[#141624] text-white'
                  : 'border-[#1E2230] bg-[#101219] text-[#9BA3B4] hover:text-white'
              }`}
            >
              All Communities Feed ({posts.length} posts)
            </button>

            {filteredCommunities.map((com) => {
              const selected = activeCommunityId === com.id;
              return (
                <div
                  key={com.id}
                  className={`rounded-xl border p-4 transition-colors ${
                    selected
                      ? 'border-[#7C3AED] bg-[#141624]'
                      : 'border-[#1E2230] bg-[#101219]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveCommunityId(com.id)}
                      className="text-left min-w-0"
                    >
                      <h2 className="font-display text-base font-semibold text-[#F4F5F8] hover:text-[#22D3EE] transition-colors">
                        {com.name}
                      </h2>
                      <p className="text-xs text-[#8A93A6] mt-0.5">
                        {com.category} · Mod {com.moderatorHandle}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleJoinCommunity(com.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        com.joined
                          ? 'border border-[#303750] bg-[#171B29] text-[#E5E7EB]'
                          : 'bg-[#7C3AED] text-white hover:bg-[#6D28D9]'
                      }`}
                    >
                      {com.joined ? 'Joined' : 'Join'}
                    </button>
                  </div>
                  <p className="mt-2.5 text-xs text-[#9BA3B4] leading-relaxed">{com.description}</p>
                  <div className="mt-3 flex items-center gap-1.5 text-xs text-[#8A93A6] font-mono tabular-nums">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{com.memberCount.toLocaleString()} members (Demo)</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Discussions Feed */}
        <div className="lg:col-span-7 space-y-4">
          {visiblePosts.length === 0 ? (
            <EmptyState
              title="No posts in this community yet"
              description="Publish the first tactical discussion or switch back to the full community feed."
              actionLabel="Write First Post"
              onAction={() => setShowComposer(true)}
            />
          ) : (
            visiblePosts.map((post) => {
              const draft = commentDrafts[post.id] ?? '';
              return (
                <article
                  key={post.id}
                  className="rounded-xl border border-[#1E2230] bg-[#101219] p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs text-[#9BA3B4]">
                      <span className="text-[#22D3EE] font-medium">{post.communityName}</span> · @
                      {post.authorUsername} ({post.authorRole}) · {post.createdAt}
                    </p>
                    <button
                      type="button"
                      onClick={() => onReportPost(post.id)}
                      aria-label={`Report post ${post.title}`}
                      className="p-1.5 rounded text-[#8A93A6] hover:text-[#F87171] hover:bg-[#1B1F2E] transition-colors"
                    >
                      <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <h3 className="font-display text-lg font-semibold text-[#F4F5F8]">{post.title}</h3>
                  <p className="text-sm text-[#D1D5DB] leading-relaxed">{post.content}</p>

                  <div className="pt-2 flex items-center gap-4 border-t border-[#1C202E]">
                    <button
                      type="button"
                      onClick={() => onToggleLikePost(post.id)}
                      className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                        post.likedByMe ? 'text-[#22D3EE]' : 'text-[#9BA3B4] hover:text-white'
                      }`}
                    >
                      <Heart
                        className={`h-4 w-4 ${post.likedByMe ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                      <span className="font-mono tabular-nums">{post.likes}</span>
                    </button>
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#9BA3B4]">
                      <MessageSquare className="h-4 w-4" aria-hidden="true" />
                      <span className="font-mono tabular-nums">{post.comments.length}</span>
                    </span>
                  </div>

                  {post.comments.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-[#191D29]">
                      {post.comments.map((cmt) => (
                        <div key={cmt.id} className="text-xs text-[#D1D5DB]">
                          <span className="font-semibold text-[#F4F5F8]">@{cmt.author}</span>{' '}
                          <span className="text-[#8A93A6]">· {cmt.createdAt}:</span> {cmt.text}
                        </div>
                      ))}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!draft.trim()) return;
                      onAddComment(post.id, draft.trim());
                      setCommentDrafts((prev) => ({ ...prev, [post.id]: '' }));
                    }}
                    className="flex gap-2 pt-1"
                  >
                    <label htmlFor={`comment-${post.id}`} className="sr-only">
                      Add a comment
                    </label>
                    <input
                      id={`comment-${post.id}`}
                      type="text"
                      value={draft}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                      placeholder="Write a reply..."
                      className="flex-1 rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-1.5 text-xs text-[#F4F5F8] placeholder-[#6F788C]"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[#1A1F2E] px-3 py-1.5 text-xs font-medium text-[#F4F5F8] hover:bg-[#7C3AED] transition-colors"
                    >
                      Reply
                    </button>
                  </form>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
