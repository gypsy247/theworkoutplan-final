import { describe, it, expect, vi } from 'vitest';
import { publishRepository, connectRepository, encodeUtf8, extractInlineImages, isReleaseLive, rawImageUrl, repositoryRequest } from '@/lib/netlify-publish';
import { createEditorDraft } from '@/lib/admin-content';
describe('GitHub publishing', () => {
  it('blocks stale deployed content from overwriting newer GitHub data', async () => {
    const request = vi.fn().mockResolvedValueOnce({ object: { sha: 'new-head' } }).mockResolvedValueOnce({ content: encodeUtf8(JSON.stringify({ newer: true })) });
    await expect(connectRepository(request, createEditorDraft())).rejects.toThrow('newer content');
    expect(request.mock.calls[1]?.[0]).toBe('/contents/src/data/siteContent.json?ref=new-head');
  });
  it('commits both exact JSON files atomically without forcing the branch', async () => {
    const request = vi.fn().mockResolvedValueOnce({ object: { sha: 'parent' } }).mockResolvedValueOnce({ tree: { sha: 'old-tree' } }).mockResolvedValueOnce({ sha: 'new-tree' }).mockResolvedValueOnce({ sha: 'new-commit' }).mockResolvedValueOnce({});
    const draft = createEditorDraft();
    await publishRepository(request, draft, 'parent', [], 'release-1');
    const body = request.mock.calls[2]?.[2];
    expect(body.tree.map((file: { path: string }) => file.path)).toEqual(['src/data/siteContent.json', 'src/data/articles.json', 'public/studio-version.json']);
    expect(JSON.parse(body.tree[0].content)).toEqual(draft.site);
    expect(JSON.parse(body.tree[1].content)).toEqual(draft.blog);
    expect(request.mock.calls[4]?.[2]).toEqual({ sha: 'new-commit', force: false });
  });
  it('refuses writes when the branch changed', async () => {
    const request = vi.fn().mockResolvedValue({ object: { sha: 'different' } });
    await expect(publishRepository(request, createEditorDraft(), 'parent', [], 'release-1')).rejects.toThrow('repository changed');
    expect(request).toHaveBeenCalledTimes(1);
  });
  it('does not report live until the published site serves the exact release', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ releaseId: 'old' }) }).mockResolvedValueOnce({ ok: true, json: async () => ({ releaseId: 'release-1' }) }));
    expect(await isReleaseLive('release-1')).toBe(false);
    expect(await isReleaseLive('release-1')).toBe(true);
    vi.unstubAllGlobals();
  });
  it('encodes Unicode JSON without corrupting quotes and accents', () => {
    const text = '“Strength” — café 🌱';
    expect(new TextDecoder().decode(Uint8Array.from(atob(encodeUtf8(text)), character => character.charCodeAt(0)))).toBe(text);
  });
  it('includes uploaded images in the same main-branch commit', async () => {
    const request = vi.fn().mockResolvedValueOnce({ object: { sha: 'parent' } }).mockResolvedValueOnce({ tree: { sha: 'old-tree' } }).mockResolvedValueOnce({ sha: 'photo-blob' }).mockResolvedValueOnce({ sha: 'new-tree' }).mockResolvedValueOnce({ sha: 'new-commit' }).mockResolvedValueOnce({});
    await publishRepository(request, createEditorDraft(), 'parent', [{ path: 'public/images/new-photo.jpg', content: 'aGVsbG8=' }], 'release-1');
    expect(request.mock.calls[2]).toEqual(['/git/blobs', 'POST', { content: 'aGVsbG8=', encoding: 'base64' }]);
    expect(request.mock.calls[3]?.[2].tree).toContainEqual({ path: 'public/images/new-photo.jpg', mode: '100644', type: 'blob', sha: 'photo-blob' });
    expect(request.mock.calls[5]).toEqual(['/git/refs/heads/main', 'PATCH', { sha: 'new-commit', force: false }]);
  });
  it('sends Netlify credentials only to the same-origin Git Gateway', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ object: { sha: 'parent' } }) });
    vi.stubGlobal('fetch', fetcher);
    await repositoryRequest({ kind: 'netlify', token: async () => 'test-token' })('/git/ref/heads/main');
    expect(fetcher.mock.calls[0]?.[0]).toBe('/.netlify/git/github/git/ref/heads/main');
    expect(fetcher.mock.calls[0]?.[1].headers.Authorization).toBe('Bearer test-token');
    vi.unstubAllGlobals();
  });
  it('moves uploaded data-URL photos out of the JSON into image files', () => {
    const draft = createEditorDraft();
    const before = JSON.stringify(draft);
    draft.site.facilityImage = 'data:image/jpeg;base64,AAAA';
    draft.site.studioPhotos[0]!.image = 'data:image/jpeg;base64,AAAA';
    draft.site.trainers[0]!.image = 'data:image/png;base64,BBBB';
    draft.site.trainingVideoUrl = 'data:video/mp4;base64,CCCC';
    let id = 0;
    const result = extractInlineImages(draft, () => `id${++id}`);
    expect(result.images).toEqual([
      { path: 'public/images/photo-id1.jpg', content: 'AAAA' },
      { path: 'public/images/photo-id2.png', content: 'BBBB' },
    ]);
    expect(result.draft.site.facilityImage).toBe(rawImageUrl('public/images/photo-id1.jpg'));
    expect(result.draft.site.studioPhotos[0]!.image).toBe(rawImageUrl('public/images/photo-id1.jpg'));
    expect(result.draft.site.trainers[0]!.image).toBe(rawImageUrl('public/images/photo-id2.png'));
    expect(result.draft.site.trainingVideoUrl).toBe('data:video/mp4;base64,CCCC');
    expect(JSON.stringify(result.draft)).not.toContain('data:image/');
    expect(draft.site.facilityImage).toBe('data:image/jpeg;base64,AAAA');
    expect(extractInlineImages(JSON.parse(before)).images).toEqual([]);
  });
});
