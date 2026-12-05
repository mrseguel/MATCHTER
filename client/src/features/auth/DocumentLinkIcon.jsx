import React from 'react'
import {FileText,FileCheck2,CheckCircle2,Star,FolderOpen,Scale,Wallet,ClipboardList} from 'lucide-react'
import './sixInterfacesApproved.css'
export function DocumentLinkIcon({target}){const Icon=({agreement:FileText,contract:FileText,contractDocument:FileText,notary:FileCheck2,stages:CheckCircle2,progress:ClipboardList,review:Star,dossier:FolderOpen,claims:Scale,payments:Wallet,inspection:ClipboardList})[target]||FileText;return <span className="mt-doc-icon"><Icon size={19} strokeWidth={1.7}/></span>}
