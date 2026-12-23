import { afterEach, expect, it, vi } from 'vitest';
import useUiStore from './uiStore';
import { connectInputRecovery, forgetInputs } from './inputRecovery';

let disconnect;
function openTab(account) {
  disconnect?.();
  useUiStore.setState(useUiStore.getInitialState(), true);
  disconnect = connectInputRecovery(account);
}
afterEach(() => {
  disconnect?.();
  vi.restoreAllMocks();
  forgetInputs();
});

it('recovers unsent input on immediate reload and drops sent drafts independently', () => {
  openTab('one');
  const image = 'data:image/png;base64,AA==';
  const quickDraft = { title: '标题', content: '内容', tags: ['求助'], images: [image] };
  useUiStore.getState().updateQuickDraft(quickDraft);
  useUiStore.setState({ responseDrafts: {
    'comment-a': { text: '评论', image: '' },
    'reply-b': { text: '回复', image },
  } });
  window.dispatchEvent(new Event('pagehide'));
  openTab('one');
  expect(useUiStore.getState().quickDraft).toEqual(quickDraft);
  expect(useUiStore.getState().responseDrafts['comment-a'].text).toBe('评论');
  useUiStore.getState().resetQuickDraft();
  useUiStore.setState({ responseDrafts: { ...useUiStore.getState().responseDrafts, 'comment-a': { text: '', image: '' } } });
  window.dispatchEvent(new Event('pagehide'));
  openTab('one');
  expect(useUiStore.getState().quickDraft.content).toBe('');
  expect(useUiStore.getState().responseDrafts).toEqual({ 'reply-b': { text: '回复', image } });
});

it('does not expose a previous account’s draft or bring it back after switching', () => {
  openTab('one');
  useUiStore.getState().updateQuickDraft({ content: '仅当前账号' });
  window.dispatchEvent(new Event('pagehide'));
  openTab('two');
  expect(useUiStore.getState().quickDraft.content).toBe('');
  openTab('one');
  expect(useUiStore.getState().quickDraft.content).toBe('');
});

it('keeps the latest text when the image exceeds storage quota', () => {
  const original = Storage.prototype.setItem;
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (key, value) {
    if (value.includes('data:image/')) throw new Error('quota');
    original.call(this, key, value);
  });
  openTab('one');
  useUiStore.getState().updateQuickDraft({ content: '保留文字', images: ['data:image/png;base64,AA=='] });
  window.dispatchEvent(new Event('pagehide'));
  openTab('one');
  expect(useUiStore.getState().quickDraft).toMatchObject({ content: '保留文字', images: [] });
  expect(useUiStore.getState().toast).toContain('重新添加');
});
