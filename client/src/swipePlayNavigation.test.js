import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
test('SWIPE navigation preserves exact welcome SVG geometry and timing',()=>{
 const welcome=read('../public/matchter-welcome.js'),icon=read('./features/settings/SwipeNavIcon.jsx'),css=read('./features/settings/swipe-play-navigation.css')
 const match=welcome.match(/<svg viewBox="0 0 24 24" aria-hidden="true"><style>(@keyframes mw-swipe-slide.*?)<\/style>(<rect[^>]+\/><g class="mw-swipe-front"><rect[^>]+\/><\/g>)<\/svg>/)
 assert.ok(match)
 assert.ok(icon.includes(match[2].replace('class="mw-swipe-front"','className="mw-swipe-front"').replace(/style="fill:#[0-9a-fA-F]{6}"/,'className="mn-swipe-front-card"')))
 assert.ok(css.includes(match[1]))
 assert.ok(icon.includes('stroke="#ff790c"'))
})
test('icon-only menu retains long-press SWIPE label and independent Play contour',()=>{
 const nav=read('./features/settings/Appearance.jsx'),css=read('./features/settings/swipe-play-navigation.css')
 assert.ok(nav.includes("['explorar',SwipeNavIcon,'SWIPE']"))
 assert.ok(nav.includes('setTimeout(()=>{held.current=true;setTip(k)},480)'))
 assert.ok(css.includes('filter:none!important'))
 assert.ok(css.includes('mask-composite:exclude'))
 assert.ok(!css.includes('.mn-publish'))
 assert.ok(css.includes('prefers-reduced-motion:reduce'))
})
