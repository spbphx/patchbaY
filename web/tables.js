// build.py embeds shared wavetables and saturation curves in both scripts.
const FILTER_TYPES=['Filter','Polivoks','ZDF','SEM'],MOD_TYPES=['Chorus','Phaser','Flanger'];
const family=k=>FILTER_TYPES.includes(k)?FILTER_TYPES:MOD_TYPES.includes(k)?MOD_TYPES:null;
const KEY_INDEX={Filter:6,SEM:7,ZDF:7,Polivoks:5};
// Internal kHz at a 48 kHz output: mix, instruments, filter ceiling,
// Dist/Saturator, MultiSat, Amp. Missing settings always use original rates.
const STOCK_RATES=[96,96,192,192,192,192];
const validRates=a=>Array.isArray(a)&&a.length===6&&(a[0]===48||a[0]===96)&&
 a.every((v,i)=>i===1?v===48||v===96:v===a[0]||v===2*a[0]);
const audioSlot=(kind,i)=>i===(kind=='Osc'?19:KEY_INDEX[kind]+1);
const DEFAULT_SHAPE=[[0,0,-.25],[.16,1,-.35],[.56,.42,0],[1,0,0]];
const SHAPE_DIV=[256,128,64,32,16,8,4,2,1];
function shapeAt(pts,u){
 let i=0;while(i<pts.length-2&&u>=pts[i+1][0])i++;
 const a=pts[i],b=pts[i+1],t=Math.max(0,Math.min(1,(u-a[0])/(b[0]-a[0]))),k=a[2]*6;
 return a[1]+(b[1]-a[1])*(Math.abs(k)<.001?t:Math.expm1(k*t)/Math.expm1(k))
}
// MIDI Pad bits run from the bottom row (C3) to the top (A3).
const PAD_NOTES=[48,50,52,53,55,57];
// Even indices retain the four original LFO shapes.
const LFO_NAMES=['sine','saw up','tri','saw down','square','pulse 25%','random'];
const lfoShape=(v,legacy)=>legacy?2*Math.round(v*3):Math.round(v*6);
function lfoWave(w,h,sine,random){
 switch(w){
  case 0:return sine(h);
  case 1:return 2*h-1;
  case 2:return 1-4*Math.abs(h-.5);
  case 3:return 1-2*h;
  case 4:return h<.5?1:-1;
  case 5:return h<.25?1:-1;
  default:return random
 }
}
// Each ADAA pair contains a transfer function with unit slope at zero and its integral.
const SOFT=[u=>u/Math.sqrt(1+u*u),u=>Math.sqrt(1+u*u)];
const SAT=[SOFT,SOFT, // Biased tube and tape.
 // Diode uses asymmetric knees at 1.25 and 2.
 [u=>{const v=u>0?1.25:2,z=u/v;return v*(z>1?.8:z<-1?-.8:z-z*z*z*z*z/5)},u=>{const v=u>0?1.25:2,z=Math.abs(u/v),a=z*z;return v*v*(z<1?a/2-a*a*a/30:.8*z-1/3)}],
 // Transistor uses a harder upper knee.
 [u=>{if(u>0){const z=u/1.1,a=z*z;return z<1?1.1*(z-a*a*a*z/7):1.1*6/7}const z=u/1.5;return z>-1?1.5*(z-z*z*z/3):-1},
  u=>{if(u>0){const z=u/1.1,a=z*z;return 1.21*(z<1?a/2-a*a*a*a/56:6/7*z-.375)}const z=-u/1.5,a=z*z;return 2.25*(z<1?a/2-a*a/12:2/3*z-.25)}]];
const SAT_NAMES=['Tube','Tape','Diode','TransistorSat'],SAT_BIAS=[.35,0,0,.2];
// Compensate drive-dependent loudness.
const satGain=(ty,g,b)=>{const f=SAT[ty][0];let q=0,m=0; // Estimate AC power from four sine samples at amplitude 0.2.
 for(const a of[.0765,.1848,-.0765,-.1848]){const v=f(a*g+b);q+=v*v;m+=v}return Math.sqrt(.08/(q-m*m/4))*g**-.04};
const toneNote=v=>69+12*(13.5*v-8),delayMs=v=>10*200**v;
// Free Echo time is stored in internal samples for existing patches.
const echoSamples=v=>8*Math.exp(v*Math.log(750));
const WT_NAMES=['sine','tri','saw','square','pulse','organ','vox A','vox O','glass','fold','solar'];
const WT=(()=>{const n=2048,t=new Float32Array(n*WT_NAMES.length),S=Math.sin,E=Math.exp;
 // Preserve the exact 0.9.4 sine, triangle and saw tables.
 let a=0,b=0;for(let h=1;h<=24;h++)a+=1/h;for(let h=1;h<=15;h+=2)b+=1/(h*h);
 for(let i=0;i<n;i++){const ph=i/n*6.283;let saw=0,tri=0;for(let h=1;h<=24;h++)saw+=S(ph*h)/h;for(let h=1;h<=15;h+=2)tri+=S(ph*h)*(h%4==1?1:-1)/(h*h);t[i]=S(ph);t[n+i]=tri/b;t[n*2+i]=saw/a}
 // Limit spectra to 32 harmonics and match RMS.
 const make=(k,f)=>{let rms=0,peak=0;for(let i=0;i<n;i++){const v=f(i/n*2*Math.PI);t[k*n+i]=v;rms+=v*v;peak=Math.max(peak,Math.abs(v))}
  const g=Math.min(.45/Math.sqrt(rms/n),1/peak);for(let i=0;i<n;i++)t[k*n+i]*=g};
 const add=(k,amp,shift=0)=>{const A=Array.from({length:33},(_,h)=>h?amp(h):0);make(k,x=>{let v=0;for(let h=1;h<=32;h++)if(A[h])v+=A[h]*S(h*x+shift);return v})};
 const peak=(h,c,w)=>E(-(((h-c)/w)**2));
 add(3,h=>h%2/h);
 add(4,h=>S(Math.PI*h*.25)/h,Math.PI/2);
 add(5,h=>[0,1,.7,.5,.4,0,.25,0,.2][h]||0);
 add(6,h=>(.25+3*peak(h,5.5,1.5)+2*peak(h,8.5,1.5)+peak(h,20,3))/h);
 add(7,h=>(.2+3*peak(h,3,1)+2*peak(h,6,1.2)+.6*peak(h,20,3))/h);
 add(8,h=>({1:1,3:.2,7:.35,11:.25,13:.18,17:.1})[h]||0);
 make(9,x=>S(2.8*S(x)));
 add(10,h=>({1:1,2:.6,3:.55,4:.35,6:.4,8:.2,9:.2,12:.18,16:.12})[h]||0);
 return t})();
// Shared sixteenth-note scales for Beat Repeat and MIDI Switch.
const BR_IV=[1,2,4,8,16,32,64],BR_GATE=[1,2,3,4,6,8,12,16,24,32,48,64],
 BR_GRID=[.25,1/3,.5,2/3,1,4/3,2,8/3,3,4,16/3,8,16],BR_GRID_NAMES=['1/64','1/48','1/32','1/24','1/16','1/12','1/8','1/6','3/16','1/4','1/3','1/2','1/1'],
 BR_TRIP=[1,3,5,7,10],BR_REGRID=[Infinity,4,2,1,0];
const MS_EVERY=[2,4,8,16,32,64,128],MS_IV=[2,4,8,16,32,64],MS_GRID=[.5,2/3,1,4/3,2,8/3,3,4],MS_GRID_NAMES=['1/32','1/24','1/16','1/12','1/8','1/6','3/16','1/4'];

function transform(b,inv,table=sine){
 const size=table.length,half=size/2;
 for(let i=1,j=0;i<size;i++){
  let bit=half;while(j&bit){j^=bit;bit>>=1}j^=bit;
  if(j>i){const a=2*i,c=2*j,r=b[a],v=b[a+1];b[a]=b[c];b[a+1]=b[c+1];b[c]=r;b[c+1]=v}
 }
 for(let w=2;w<=size;w*=2)for(let k=0;k<w;k+=2){
  const t=k*half/w,co=table[t+size/4],si=inv?table[t]:-table[t];
  for(let j=k;j<2*size;j+=2*w){
   const h=j+w,re=b[h]*co-b[h+1]*si,im=b[h]*si+b[h+1]*co;
   b[h]=b[j]-re;b[h+1]=b[j+1]-im;b[j]+=re;b[j+1]+=im
  }
 }
}
// Pekonen et al. (2011), eqs. 3–4. Truncate each PD spectrum before
// playback. Shorter high-register tables keep the whole bank cacheable.
function voyagerBank(sr){
 const bank=[];let b,table;
 for(let i=0;i<=48;i++){
  const f=8*2**(i/4),P=Math.max(.51,.9924-.00002151*f),h=Math.max(1,Math.min(2046,Math.floor(sr*.215/f))),
   N=Math.max(256,2**Math.ceil(Math.log2(h*8))),t=new Float32Array(N);
  // Adjacent pitches share an FFT size. Only the imaginary input needs
  // clearing, and the trigonometric table is identical across the group.
  if(table?.length!=N){
   table=new Float64Array(N);b=new Float64Array(2*N);
   for(let j=0;j<N;j++)table[j]=Math.sin(2*Math.PI*j/N)
  }else b.fill(0);
  for(let j=0;j<N;j++){const u=j/N;b[2*j]=(u<P?-Math.cos(Math.PI*u/P):Math.cos(Math.PI*(u-P)/(1-P)))/N}
  transform(b,false,table);b.fill(0,2*h+2,2*(N-h));b[0]=0;transform(b,true,table);
  for(let j=0;j<N;j++)t[j]=b[2*j];
  bank.push(t)
 }
 return bank
}
