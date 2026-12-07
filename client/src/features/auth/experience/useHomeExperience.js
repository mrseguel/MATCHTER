import React,{useEffect,useRef,useState} from 'react';
import {homeRequest} from './homeExperienceApi.js';
import {resolveHome} from './homeExperienceModel.js';
const toSection={swipe:'swipe',projects:'projects',account:'profile'};
const fromSection={swipe:'swipe',projects:'projects',profile:'account'};
export function useHomeExperience({client,accountId,ready,section,projectsEnabled,onInitial}){
 const [preference,setPreference]=useState(null),[error,setError]=useState('');
 const initiated=useRef(false),current=useRef(section),queue=useRef(Promise.resolve()),lastWritten=useRef(null),onInitialRef=useRef(onInitial);
 current.current=section;onInitialRef.current=onInitial;
 const available=['swipe','account',...(projectsEnabled?['projects']:[])];
 useEffect(()=>{if(!ready||initiated.current)return;initiated.current=true;let active=true;
 Promise.all([homeRequest(client),fetch('/api/auth-preview/config').then(r=>r.ok?r.json():null).catch(()=>null)]).then(([p,config])=>{
 if(!active)return;const enabled=['swipe','account',...(config?.myProjectsEnabled===true?['projects']:[])];
 const destination=resolveHome(p.startSection,p.lastSection,enabled);
 // Never redirect if the user has already opened another section.
 if(current.current==='profile'&&destination)onInitialRef.current(toSection[destination]);
 lastWritten.current=p.lastSection;setPreference(p);
 }).catch(e=>{if(active)setError(e.message)});
 return()=>{active=false};
 },[client,ready,accountId]);
 useEffect(()=>{const last=fromSection[section];if(!preference||!last||!available.includes(last)||lastWritten.current===last)return;
 const timer=setTimeout(()=>{lastWritten.current=last;queue.current=queue.current.catch(()=>{}).then(()=>homeRequest(client,'remember',last)).catch(()=>{if(lastWritten.current===last)lastWritten.current=null})},300);
 return()=>clearTimeout(timer)
 },[client,section,!!preference,projectsEnabled]);
 async function save(value){if(value!=='last'&&!available.includes(value))throw Error('Esta sección aún no está habilitada');const p=await homeRequest(client,'save',value);setPreference(p);return p;}
 return {preference,error,available,save};
}
