import React,{createContext,useContext,useEffect,useRef} from 'react'
import {ArrowLeft} from 'lucide-react'
import {SettingsGear} from '../settings/Appearance.jsx'
import {NotificationBell} from '../notifications/NotificationCenter.jsx'
import './globalHeaderApproved.css'
export const GlobalHeaderContext=createContext(null)
export function GlobalHeaderActions({right,nested=false}){const ctx=useContext(GlobalHeaderContext);if(!ctx)return <span style={{width:40}}>{right}</span>;return <div className="mn-head-tools mt-global-header-actions">{right&&<span className="mt-context-action">{right}</span>}<SettingsGear onClick={()=>ctx.onSettings(nested)}/><NotificationBell count={ctx.count} onClick={ctx.onNotifications}/></div>}
export function GlobalHeaderDialog({title,onClose,children}){const ref=useRef(null);useEffect(()=>{const el=ref.current;if(typeof el?.showModal==='function'){el.showModal();return()=>{if(el.open)el.close()}}if(el)el.setAttribute('open','')},[]);return <dialog ref={ref} className="mt-global-dialog" aria-label={title} onCancel={e=>{e.preventDefault();onClose()}}><header className="hd mt-context-header"><button type="button" className="chip mt-approved-back" aria-label="Volver" onClick={onClose}><ArrowLeft size={20}/></button><span className="logo">Matchter<small>{title}</small></span><GlobalHeaderActions nested/></header><div className="mt-global-dialog-content">{children}</div></dialog>}
