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

// Approved stacked-deck transition. No decision logic belongs here.
export const CONECTA_TRANSITION_MS=550;
export const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
export const easeDeck=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
export function deckPose(relative,height,reduced=false){
  if(Math.abs(relative)>=.9999)return {visible:false,transform:'none',opacity:0,brightness:1};
  if(Math.abs(relative)<.0001)return {visible:true,transform:'none',opacity:1,brightness:1};
  if(reduced)return {visible:true,transform:'translateY('+(relative*height)+'px)',opacity:1,brightness:1};
  if(relative<0){
    const a=clamp(-relative,0,1);
    return {visible:true,transform:'translate3d(0,'+(-height*a*.46)+'px,'+(-470*a)+'px) rotateX('+(16*a)+'deg)',opacity:a>.78?clamp((1-a)/.22,0,1):1-a*.12,brightness:1-.12*a};
  }
  const a=clamp(relative,0,1);
  return {visible:true,transform:'translate3d(0,'+(height*a)+'px,'+(-45*a)+'px)',opacity:1,brightness:1};
}
export function dragTarget(origin,delta,height,count){
  const threshold=Math.min(36,Math.max(18,height*.065));
  return boundedIndex(origin+(Math.abs(delta)>=threshold?Math.sign(delta):0),count);
}
