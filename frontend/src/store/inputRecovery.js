import useUiStore, { normalizeQuickDraft } from './uiStore';

const key = 'nju:pending-input:v1';
const inlineImage = (value) => typeof value === 'string' && /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(value);

export function forgetInputs() {
  try { sessionStorage.removeItem(key); } catch { /* Private storage may be disabled. */ }
}

function restore(account) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (!saved) return;
    if (saved.account !== account) return forgetInputs();
    const quickDraft = normalizeQuickDraft(saved.quickDraft);
    quickDraft.tags = quickDraft.tags.filter((tag) => typeof tag === 'string');
    quickDraft.images = quickDraft.images.filter(inlineImage);
    const responseDrafts = {};
    for (const [id, draft] of Object.entries(saved.responseDrafts)) {
      if (!/^(comment|reply)-/.test(id) || typeof draft?.text !== 'string') continue;
      responseDrafts[id] = { text: draft.text, image: inlineImage(draft.image) ? draft.image : '' };
    }
    useUiStore.setState({
      quickDraft, responseDrafts,
      quickTagInput: typeof saved.quickTagInput === 'string' ? saved.quickTagInput : '',
    });
    if (saved.missingImages) useUiStore.getState().showToast('图片未能恢复，请重新添加');
  } catch {
    forgetInputs();
  }
}

// Keep unpublished input in this tab only. Flush before a refresh even if the debounce hasn't fired.
export function connectInputRecovery(account) {
  restore(account);
  let timer;
  const save = () => {
    clearTimeout(timer);
    const { quickDraft, quickTagInput, responseDrafts } = useUiStore.getState();
    const responses = Object.fromEntries(Object.entries(responseDrafts).filter(([, d]) => d.text || d.image));
    if (!quickDraft.content && !quickDraft.title && !quickDraft.tags.length && !quickDraft.images.length
      && !quickTagInput && !Object.keys(responses).length) return forgetInputs();
    const snapshot = { account, quickDraft, quickTagInput, responseDrafts: responses };
    try {
      sessionStorage.setItem(key, JSON.stringify(snapshot));
    } catch {
      // A large image can exceed the tab quota. Keep the text and discard stale snapshots.
      forgetInputs();
      try {
        sessionStorage.setItem(key, JSON.stringify({ ...snapshot, missingImages: true },
          (name, value) => name === 'images' ? [] : name === 'image' ? '' : value));
      } catch { /* The in-memory drafts still work without storage. */ }
    }
  };
  const unsubscribe = useUiStore.subscribe((state, previous) => {
    if (state.quickDraft === previous.quickDraft && state.responseDrafts === previous.responseDrafts
      && state.quickTagInput === previous.quickTagInput) return;
    clearTimeout(timer);
    timer = setTimeout(save, 300);
  });
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') save();
  };
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    unsubscribe();
    clearTimeout(timer);
    window.removeEventListener('pagehide', save);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
