// iOS Safari zooms in when a focused field has a font-size under 16px and
// never zooms back out. The fields are 16px now, but a visitor may still
// pinch-zoom: there is no zoom API, so the only reliable reset is to clamp
// the viewport meta for one frame and release it.
export const resetViewportZoom = (): void => {
  const meta = document.querySelector('meta[name="viewport"]');
  if (!meta) return;
  const original = meta.getAttribute('content') ?? 'width=device-width, initial-scale=1';
  meta.setAttribute('content', `${original}, maximum-scale=1`);
  window.setTimeout(() => meta.setAttribute('content', original), 300);
};
