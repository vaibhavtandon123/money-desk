// Text follows the size chosen on the device. iPhone and iPad: Settings, Accessibility or Display, Text Size. Elsewhere: the browser's own text size.
// Kept between 90% and 135%, so amounts always fit on their line.
export function textSize() {
  const el = document.createElement('span'), apple = navigator.maxTouchPoints > 0 && window.CSS?.supports?.('font', '-apple-system-body');
  el.style.cssText = apple ? 'position:absolute;visibility:hidden;font:-apple-system-body' : 'position:absolute;visibility:hidden;font-size:medium';
  document.body.append(el); const px = parseFloat(getComputedStyle(el).fontSize) || 0; el.remove();
  const k = px ? Math.min(1.35, Math.max(.9, px / (apple ? 17 : 16))) : 1;
  document.documentElement.style.fontSize = `${(16 * k).toFixed(2)}px`;
}
