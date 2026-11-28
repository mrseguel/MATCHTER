const fs=require('node:fs');
function update(path,fn){const s=fs.readFileSync(path,'utf8');const out=fn(s);if(out!==s)fs.writeFileSync(path,out)}
function once(s,a,b){if(s.split(a).length!==2)throw Error('Missing or ambiguous provider intro anchor: '+a);return s.replace(a,b)}
update('client/src/features/auth/RealContractDemo.jsx',s=>{
 if(s.includes('mt-provider-intro-integrated'))return s;
 s="import {ProviderContractIntro} from '../contracts/ProviderContractIntro.jsx';\nimport {showProviderIntro} from '../contracts/providerBenefitsPolicy.js';\n"+s;
 s=once(s," const {client,role,requestId}=context,side=role==='Cliente'?'client':'provider'"," const {client,role,requestId}=context,side=role==='Cliente'?'client':'provider'\n const [benefitsSeen,setBenefitsSeen]=useState('');const benefitsKey=role+':'+requestId+':'+agreement.version; // mt-provider-intro-integrated");
 return once(s,' return <div className="card ct-sign">',' if(loaded&&showProviderIntro({role,signed:!!contract?.confirmed?.provider,notaryOnly,seen:benefitsSeen===benefitsKey}))return <ProviderContractIntro onContinue={()=>setBenefitsSeen(benefitsKey)}/>;\n return <div className="card ct-sign">');
});
update('client/src/approved/visual.js',s=>{
 if(s.includes('function ContractWithProviderIntro('))return s;
 s="import {ProviderContractIntro} from '../features/contracts/ProviderContractIntro.jsx';\nimport {showProviderIntro} from '../features/contracts/providerBenefitsPolicy.js';\n"+s;
 const wrapper="\nfunction ContractWithProviderIntro(props){const {j,actor,onBack}=props;const [seen,setSeen]=useState('');const key=String(j?.id)+':'+String(actor?.id);const side=actor?.id!=null&&String(actor.id)===String(j?.providerId)?'provider':undefined;return showProviderIntro({side,signed:!!j?.formal?.signatures?.provider,seen:seen===key})?html\`<\${Overlay} title=\"CONTRATOS\" onBack=\${onBack}><\${ProviderContractIntro} onContinue=\${()=>setSeen(key)}/><//>\`:React.createElement(Contract,props)}\n";
 s=once(s,'export { IMG,html,Ic,',wrapper+'export { IMG,html,Ic,');
 return once(s,'Messages,Contract,ContractsTab','Messages,ContractWithProviderIntro as Contract,ContractsTab');
});
console.log('Provider contract introduction integrated in real and demo routes.');
