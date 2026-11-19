export const DURATION_MS=2000;
export const SESSION_KEY='portfolio:valley-entrance:v1';
export const clamp=value=>Math.min(1,Math.max(0,value));
export const smooth=value=>{const p=clamp(value);return p*p*(3-2*p);};
export function frameAt(progress){
 const p=clamp(progress),time=p*DURATION_MS;
 const travel=smooth(p),cloudReveal=smooth(time/650);
 return {
  scale:1+travel*.1,x:-travel*2,y:-travel*3,
  foregroundScale:1+travel*.5,foregroundX:-travel*13,foregroundY:travel*22,
  intro:time>=350?1:0,
  paint:1-(1-clamp((time-800)/400))**3,
  identity:smooth((time-1200)/250),
  destinations:smooth((time-1450)/300),
  cue:smooth((time-1750)/250),
  cloudSplit:cloudReveal*110,cloudScale:1.75-.75*cloudReveal,
  phase:time<350?'Overlook':time<1750?'Approach':'Arrival',
 };
}
export function cloudOffsetAt(progress,index){
 const time=clamp(progress)*DURATION_MS,delay=(index%4)*16;
 const spread=smooth((time-delay)/(650-delay)),side=index<12?-1:1;
 return {x:side*spread*(4+(index%3)*3),y:spread*((index%5)-2)*2,rotation:spread*((index%3)-1)*3,flip:index%4===1?-1:1};
}
