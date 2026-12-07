// Conecta navigation is independent of any interest or pass action.
export function boundedIndex(index, count) {
  if (!Number.isFinite(index) || count <= 0) return 0;
  return Math.max(0, Math.min(count - 1, Math.trunc(index)));
}
export function nextCardIndex(cards, id, current) {
  const found=cards.findIndex(card=>card.id===id);
  return boundedIndex((found < 0 ? current : found)+1,cards.length);
}
export function indexFromScroll(offset, height, count) {
  return boundedIndex(height>0 ? Math.round(offset/height) : 0,count);
}
export function tutorialKey(accountId) {
  return accountId ? 'matchter:conecta-tutorial:v1:'+accountId : null;
}
