// Physical status is documentary. Funding alone, or a simulated release, is not a start or acceptance.
export function stageDossierStatus(stage,asOf){
 const recorded=v=>!!v&&Number.isFinite(Date.parse(v))&&(!asOf||Date.parse(v)<=Date.parse(asOf));
 if(recorded(stage?.acceptedAt))return 'accepted';
 if(recorded(stage?.startedAt)||recorded(stage?.deliveredAt)||Number.isFinite(stage?.progressPercent)&&stage.progressPercent>0&&stage.progressPercent<=100)return 'in_progress';
 return stage?.progressPercent===0?'not_started':'unverified';
}
