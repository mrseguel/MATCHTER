import React from 'react'
import './swipe-play-navigation.css'
// Exact geometry and timing copied from the approved welcome SVG; only
// the front card's solid fill adapts to the navigation background.
export function SwipeNavIcon({size=23}){
 return <svg className="mn-swipe-icon" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="#ff790c" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round"><rect x="2.8" y="3.6" width="10.5" height="17" rx="1.8" transform="rotate(-8 8 12.1)"/><g className="mw-swipe-front"><rect x="8.5" y="3.6" width="10.5" height="17" rx="1.8" transform="rotate(8 13.75 12.1)" className="mn-swipe-front-card"/></g></svg>
}
