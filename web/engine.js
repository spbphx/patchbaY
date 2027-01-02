/*ROOMS*/
// Render path and precision contract for a future WASM port:
//   Default: host f32 stereo <- 63-tap FIR <- block: f64 stereo at 2x host rate.
//   K kernels own x.st across calls. Read e.il/ir, write x.L/R, never retain
//   shared mix or cutoff scratch. Only the first n samples belong to this call.
//   Half adds another 2x around strong nonlinearities. Dropping either stage
//   folds harmonics back into the passband before the master can remove them.
// Match JS f64 evaluation order in feedback, phase ramps and sums. Avoid
// reassociation, fused multiply-add and approximate reciprocals for null tests.
// Long delay lines, wavetable storage and host output are deliberate f32 boundaries.
// Keep the RNG call order too: later voices and sequencers share Math.random().
// WASM boundary: keep the graph, parameter smoothing and scratch buffers resident.
// Batch a host callback in one call, advancing notes and CV every 32 host frames.
// Preserve Math.round ties toward positive infinity when mapping discrete controls.
const SC=[[0,2,3,5,7,8,10],[0,2,4,5,7,9,11],[0,2,3,5,7,9,10],[0,1,3,5,7,8,10],[0,3,5,7,10]];
const INST='Osc Pad FM Wavetable Noise Sampler Drum Drone Papa'.split(' ');
const METERS=new Set('Expression Shaper LFO ADSR Follow Drift ReverseMod Compressor TransientShaper Wander BeatRepeat MidiSwitch'.split(' '));
const AU=INST.concat('OTT MultiSat Redux Erosion Amp Resonator Polivoks Filter ZDF SEM Dist Saturator EQ Echo Chorus Flanger Phaser Delay Reverb Utility Pan Mixer TimeWarp PitchShift Compressor TransientShaper Shimmer BeatRepeat'.split(' ')),R=Math.round,EX=Math.exp,SIN=Math.sin,MIN=Math.min,MAX=Math.max;
const ECHO_DIV=[.25,.5,1,1.5,2,3,4,6,8,12,16];
const readDelay=(d,i,n,k)=>{let q=i-k;if(q<0)q+=n;let a=q|0;const f=q-a;if(a>=n)a-=n;const b=a+1<n?a+1:0;return d[a]+(d[b]-d[a])*f};
// A four-point polynomial only runs near discontinuities. The rest of each
// saw or pulse is exact and cheap. Triangle corners need slope correction (BLAMP).
const bl=y=>{if(y<-1){const a=y+2;return a*a*a*a/12}const u=y+1;return(1+u*(4+u*(6+u*(4-3*u))))/12};
const blep=(t,d)=>t<2*d?-bl(-t/d):t>1-2*d?bl((t-1)/d):0;
// Sag lowers tuning under load. Master Circuit adds a small key-dependent
// tracking error, so octaves beat slightly instead of locking together.
const hz=(m,e)=>440*2**((m-69)/12)*(1-e.rail+e.circuit*(m-60)*.000014);
const xor=v=>{v^=v<<13;v^=v>>>17;return v^v<<5};
const rnd=()=>Math.random()*2-1,hash=n=>{const x=SIN(n*91.7+1)*43758.5;return x-Math.floor(x)},euc=(k,h,n)=>(k*h)%n<h;
const C4=[60],EUCLID_PITCH=[0,7,3,12,5,10,2],CHOP_DIV=[.5,1,2,3,4],LFO_DIV=[64,32,16,8,4,2,1];
// MidiChopper rhythms in selector order.
const WANDER_STEPS=[3,5,4,2,1,6],ALBERTI=[0,2,1,2],MOTIF=[0,1,2,1,3,2,0,2],ascending=(a,b)=>a-b;
const PAT=['x','.x','x..x..x.','x.xx','x..x..x...x.x...'];
// Preserve large steps and interpolate small changes.
const curveAt=(c,j,f)=>{const a=c[j],b=j<31?c[j+1]:2*a-c[30];return Math.abs(b-a)>.15?a:a+(b-a)*f};
// Points 0 and 32 share the loop boundary. Smooth transitions return zero.
const jumpAt=(c,k)=>{const d=Math.abs(k%32?c[k]-c[k-1]:curveAt(c,31,1)-c[0]);return k%32&&d<=.15?0:d};
// Note selection: all, lowest, highest, below split, above split.
const sift=(d,a,f,split,add)=>{let k=0;if(f==1||f==2){let m=a[0];for(let i=1;i<a.length;i++)m=(f==1?Math.min:Math.max)(m,a[i]);d[k++]=m+add}else for(let i=0;i<a.length;i++){const v=a[i];if(!(f==3&&v>=split||f==4&&v<split))d[k++]=v+add}d.length=k;return k};
// The ladder needs tanh(x)/x, including its finite limit at zero.
const tx=x=>{const a=x*x;return((a+105)*a+945)/((15*a+420)*a+945)};
const BL=64; // Up to 64 samples. Control ticks always span 32 host frames.
// 63-tap Kaiser-windowed half-band FIR for 96 to 48 kHz.
const I0=x=>{let s=1,t=1;for(let k=1;k<25;k++){t*=(x/2/k)**2;s+=t}return s};
const HB=Float64Array.from({length:16},(_,i)=>{const m=2*i+1;return SIN(Math.PI*m/2)/(Math.PI*m)*I0(8*Math.sqrt(1-(m/32)**2))});
const HBS=.25/HB.reduce((a,b)=>a+b);HB.forEach((v,i)=>HB[i]=v*HBS);
// Slow oscillator drift in cents (about ±3).
const wander=(d,i)=>d[i]=d[i]*.998+rnd()*.33;
const Z=1e-18; // Flush tiny tails before they become subnormal.
// Pade 7/6 soft clipping for voicing. This is intentionally approximate.
// SEM and ZDF use a different transfer with a matching analytic derivative.
const TH=x=>{if(x>4.97)return 1;if(x<-4.97)return -1;const a=x*x;return x*(135135+a*(17325+a*(378+a)))/(135135+a*(62370+a*(3150+a*28)))};
// Interpolate one sine cycle for oscillators. Coefficient prewarps and
// filter poles use the math library, where lookup error would detune resonance.
const ST=Float64Array.from({length:4097},(_,i)=>SIN(i/2048*Math.PI));
const sn=c=>{const q=(c-Math.floor(c))*4096,i=q|0,j=i&4095;return ST[j]+(ST[j+1]-ST[j])*(q-i)}; // Phase in cycles.
const put=(a,b)=>{a.length=b.length;for(let i=0;i<b.length;i++)a[i]=b[i]};
const mute=x=>{x.L.fill(0);x.R.fill(0)};
const stereo=N=>[new Float32Array(N),new Float32Array(N)];
// Reuse the last equal-power gains until the mix control moves.
function wetDry(s,p,n){
 if(s.mix===p){s.dw=s.dd=0;return}
 s.mix=p;s.w1=SIN(p*1.5708);s.y1=Math.cos(p*1.5708);
 s.wet??=s.w1;s.dry??=s.y1;s.dw=(s.w1-s.wet)/n;s.dd=(s.y1-s.dry)/n
}
// With local oversampling disabled, kernels still need a writable buffer.
// Never let nonlinear stages overwrite the upstream node or a parallel bus.
class Half{
 constructor(factor=2){
  this.factor=factor;this.o=new Float64Array(BL*factor);
  this.a=factor==2?new Float64Array(BL+5):null;this.b=factor==2?new Float64Array(BL*2+10):null
 }
 // Only five input and ten output samples survive a block, even on short callbacks.
 matches(h){return this.factor==1||sameSamples(this.a,h.a,5)&&sameSamples(this.b,h.b,10)}
 copyHistory(h){
  if(this.factor==1)return;
  for(let i=0;i<5;i++)this.a[i]=h.a[i];
  for(let i=0;i<10;i++)this.b[i]=h.b[i]
 }
 // Even with zero input, the interpolator and decimator can still emit a tail.
 quiet(x,n){
  if(this.factor==1){for(let i=0;i<n;i++)if(x[i]!==0)return false;return true}
  for(let i=0;i<5;i++)if(this.a[i]!==0)return false;
  for(let i=0;i<10;i++)if(this.b[i]!==0)return false;
  for(let i=0;i<n;i++)if(x[i]!==0)return false;
  return true
 }
 // Even samples are delayed copies. Pair symmetric taps for the odd phase,
 // then reuse the same history layout when filtering back down.
 up(x,n){const a=this.a,o=this.o;if(this.factor==1){o.set(x);return o}a.set(x,5);
  for(let i=0;i<n;i++){o[2*i]=a[i+2];o[2*i+1]=(150*(a[i+2]+a[i+3])-25*(a[i+1]+a[i+4])+3*(a[i]+a[i+5]))*.00390625}
  a.copyWithin(0,n,n+5);return o}
 down(y,n){const b=this.b,o=this.o;if(this.factor==1){y.set(o);return}b.set(o,10);
  for(let i=0;i<n;i++){const k=2*i;y[i]=.5*b[k+5]+(150*(b[k+4]+b[k+6])-25*(b[k+2]+b[k+8])+3*(b[k]+b[k+10]))*.001953125}
  b.copyWithin(0,2*n,2*n+10)}
}
// Analog on OSC, Pad, FM and Wavetable drives a biased VCA for even harmonics
// and adds a low shelf for body. DC removal keeps the offset out of the mix.
// At zero depth the original, symmetric VCA still rounds the peaks.
function warm(buf,n,w,c,a,sr,hp=50){
 const drive=1+a*1.5,bias=.35*a,off=TH(bias),lo=900/sr,dc=hp/sr;
 let bass=w[c*2],mean=w[c*2+1];
 for(let i=0;i<n;i++){
  const q=(TH(buf[i]*drive+bias)-off)/drive;
  bass+=(q-bass)*lo;
  const out=q+bass*.5*a;
  mean+=(out-mean)*dc;
  buf[i]=out-mean
 }
 w[c*2]=bass+Z-Z;w[c*2+1]=mean+Z-Z
}
// Osc and Wavetable share six note slots with seven unison voices each.
const SLOTS=6,UNI=7;
const phases=shift=>Float64Array.from({length:SLOTS*UNI},(_,q)=>{const v=q%UNI;return((v<3?v*.33:v*.618)+(q/UNI|0)*.217+(q?shift:0))%1});
// Project the shared tables onto nested harmonic sets once, outside process().
// Keep the original gain and phase so crossfading only removes partials.
const WT_BANK=(()=>{
 const bank=[WT],N=2048;
 for(let h=16;h;h>>=1)bank.push(new Float32Array(WT.length));
 for(let base=0;base<WT.length;base+=N){
  for(let h=1;h<=16;h++){
   let a=0,b=0;
   for(let j=0;j<128;j++){
    const v=WT[base+j*16]/64,i=(j*h*32)&4095;a+=v*ST[i];b+=v*ST[(i+1024)&4095]
   }
   for(let j=0;j<N;j++){
    const i=(j*h*2)&4095,v=a*ST[i]+b*ST[(i+1024)&4095];
    for(let k=1;h<=(32>>k);k++)bank[k][base+j]+=v
   }
  }
 }
 return bank
})();
function wtRead(t,A,B,m,h,w,z){
 const a=t[A+h]+(t[A+w]-t[A+h])*z;
 return a+(t[B+h]+(t[B+w]-t[B+h])*z-a)*m
}
// Vintage models mismatched components per physical slot. Small tuning and
// attack/release differences keep unison voices from moving in lockstep.
// Osc also varies pulse width and asymmetry, Wavetable adds cubic curvature.
// Deterministic trim and thermal wander leave the patch RNG sequence untouched.
const trims=id=>Array.from({length:SLOTS*UNI},(_,i)=>{
 const k=id*257+i*6;
 return {pitch:(hash(k)-.5)*.0042,rate:(hash(k+1)-.5)*.1,pulse:(hash(k+2)-.5)*.036,
  bias:(hash(k+3)-.5)*.09,speed:.027+.094*hash(k+4),phase:hash(k+5)}
});
const drift=(t,time)=>t.pitch+.00064*sn(t.phase+time*t.speed);
const synth=id=>({trim:trims(id),vn:new Float64Array(SLOTS).fill(60),ve:new Float64Array(SLOTS),vg:new Float64Array(SLOTS),E:new Float64Array(BL),ug:new Float64Array(UNI).fill(-1),g0:new Float64Array(UNI),o0:new Float64Array(UNI),off:new Float64Array(UNI),dr:new Float64Array(UNI),gl:-1,pg:-1,sn:60,e:0,w:new Float64Array(4)});
// Mono follows the first note. Poly keeps each slot alive through release.
const voices=(s,e,poly)=>{const{vn,vg,ve}=s,ns=e.ns,m=MIN(ns.length,SLOTS);vg.fill(0);if(!e.g)return;
 let low=ns[0];for(let j=1;j<m;j++)low=MIN(low,ns[j]);s.sn=poly?low:ns[0];
 if(!poly){vn[0]=ns[0];vg[0]=1;return}
 let used=0;
 for(let j=0;j<m;j++)for(let i=0;i<SLOTS;i++)if(!vg[i]&&vn[i]==ns[j]&&ve[i]>0){vg[i]=1;used|=1<<j;break}
 for(let j=0;j<m;j++)if(!(used>>j&1)){let v=-1;for(let i=0;i<SLOTS;i++)if(!vg[i]&&(v<0||ve[i]<ve[v]))v=i;if(v>=0){vn[v]=ns[j];vg[v]=1}}};
const silent=s=>{for(let i=0;i<SLOTS;i++)if(s.ve[i]>=1e-5)return false;return true};
// Write the slot envelope to s.E and skip silent slots.
const slotEnv=(s,i,ka,kr,n,vintage)=>{const t=s.vg[i],k=(t?ka:kr)*(vintage?1+vintage*s.trim[i*UNI].rate:1),E=s.E;let v=s.ve[i];if(!t&&v<1e-5){s.ve[i]=0;return false}
 if(t&&v==1){E.fill(1);return true}
 for(let j=0;j<n;j++){v+=(t*1.2-v)*k;if(v>1)v=1;E[j]=v}s.ve[i]=v;return true};
// Ramp unison gain and pan from g0/o0 to ug/off.
const uniGain=(s,count,full)=>{for(let v=0;v<UNI;v++){const to=v<count?Math.sqrt(full/count):0,u=s.ug[v],first=u<0;s.g0[v]=first?to:u;s.ug[v]=first||Math.abs(to-u)<1e-3?to:u+(to-u)*.1;
 const at=v<count?spread(v,count):s.off[v],o=first?at:s.off[v];s.o0[v]=o;s.off[v]=Math.abs(at-o)<1e-3?at:o+(at-o)*.1}};
const spread=(v,count)=>count>1?MIN(1,v*2/(count-1)-1):0;
const blamp=(t,d)=>{const u=1-(t<d?t/d:t>1-d?(1-t)/d:1);return u*u*u/6};
// Correct both pulse edges and remove the DC shift from pulse-width trim.
const pulse=(t,d,pw)=>pw?(t<.5+pw?1:-1)-2*pw+blep(t,d)-blep(t<.5+pw?t+.5-pw:t-.5-pw,d)
 :(t<.5?1:-1)+blep(t,d)-blep((t<.5?t+.5:t+.5-1),d);
// Circuit bends the saw without adding DC.
function curveSaw(v,t,d,bend,c,weight){
 // Keep the reset height constant. BLAMP corrects the change in slope.
 const q=t*(1-t)-1/6;
 if(bend)v+=bend*q+(bend+1.25*c*weight)*2*d*blamp(t,d);
 if(c)v+=c*weight*q*1.25;
 return v
}
// The fast pole rounds the edge. Its difference from the slow pole adds overshoot.
function pulseEdge(v,u,weight,c,s,q,k){
 const e=s.edge,i=q+SLOTS*UNI;
 const a=e[q]+=k*(u-e[q]),b=e[i]+=.18*k*(a-e[i]);
 return v+.7*weight*c*(a+.14*(a-b)-u)
}
// Compensate the BLEP's upper-octave droop before the modular output rolls off.
function vcoOutput(buf,n,s,c,mix){
 const b=s.vco,g=s.b0,k=s.a1,o=c*2;let a=b[o],d=b[o+1];
 for(let i=0;i<n;i++){
  const x=buf[i],y=g*x+a;
  a=2*g*x+d+k*y;d=g*x-s.a2*y;
  buf[i]=x+mix*(y-x)
 }
 b[o]=a+Z-Z;b[o+1]=d+Z-Z
}
// OSC Core rolls off the top octave after the VCA and optional 921B stage.
// Cascade the sections in order of increasing Q to limit internal peaks.
function coreOutput(buf,n,s,c,mix){
 const b=s.rc,h=s.poles,o=c*6,step=(mix-s.core)/n,
  b0=h[0],b1=h[1],b2=h[2],c0=h[3],c1=h[4],c2=h[5],d0=h[6],d1=h[7],d2=h[8];
 let a=b[o],d=b[o+1],e=b[o+2],f=b[o+3],g=b[o+4],l=b[o+5],m=s.core;
 for(let i=0;i<n;i++){
  const x=buf[i],u=b0*x,y=u+a,v=c0*y,z=v+e,w=d0*z,out=w+g;
  a=2*u+d+b1*y;d=u-b2*y;
  e=2*v+f+c1*z;f=v-c2*z;
  g=2*w+l+d1*out;l=w-d2*out;
  m+=step;buf[i]=x+m*(out-x)
 }
 b[o]=a+Z-Z;b[o+1]=d+Z-Z;b[o+2]=e+Z-Z;b[o+3]=f+Z-Z;b[o+4]=g+Z-Z;b[o+5]=l+Z-Z
}
function lookup(t,ph){
 const u=t.length*ph,i=u|0,m=t.length-1;
 return hermite(t[(i-1)&m],t[i&m],t[(i+1)&m],t[(i+2)&m],u-i)
}
// A two-sample delay leaves both pre-ringing taps writable even for
// fractional resets. Integrate the same spline for slope discontinuities.
function stepBL(b,o,t,jump,slope){
 for(let i=0;i<4;i++){
  const x=i-1-t,y=-Math.abs(x),u=y+1,v=y+2;
  const ramp=y<-1?v*v*v*v*v:1+u*(5+u*(10+u*(10+u*(5-3*u))));
  b[o+i]+=.5*jump*(i<2?1:-1)*bl(y)+slope*ramp/120
 }
}
function syncEdges(b,o,a,d,start,end,pw,w){
 const lo=a+d*start,hi=a+d*end;
 // A slave advances by less than half a cycle. Check a second period
 // only when a pulse edge can actually lie beyond the wrap.
 for(let k=0;k<=(hi>=1+pw?1:0);k++){
  const edge=k+pw;
  if(w[3]&&lo<edge&&hi>=edge)stepBL(b,o,(edge-a)/d,-1.4*w[3],0);
  if(w[2]&&lo<k+.5&&hi>=k+.5)stepBL(b,o,(k+.5-a)/d,0,-8*d*w[2]);
  if(lo<k+1&&hi>=k+1)stepBL(b,o,(k+1-a)/d,1.4*w[3]-2*w[1],8*d*w[2])
 }
}
function synced(s,q,inc,reset,width){
 const b=s.sync,o=q*4,w=s.W,a=s.ph2[q],pw=.5+width;
 const end=reset<0?1:reset;
 let t=a+inc*end;
 // No correction outside a wrap, a pulse edge or a triangle corner.
 // Test the already computed endpoint before entering the spline code.
 if(t>=1||w[3]&&a<pw&&t>=pw||w[2]&&a<.5&&t>=.5)syncEdges(b,o,a,inc,0,end,pw,w);
 if(t>=1)t-=1;
 if(reset>=0){
  const jump=-(w[0]?w[0]*sn(t):0)-2*t*w[1]+w[2]*(4*Math.abs(t-.5)-2)+(t>=pw?1.4*w[3]:0),
   slope=inc*((w[0]?6.28318530718*w[0]*(1-sn(t+.25)):0)+(t>=.5?8*w[2]:0));
  stepBL(b,o,reset,jump,slope);
  syncEdges(b,o,-reset*inc,inc,reset,1,pw,w);
  t=(1-reset)*inc
 }
 s.ph2[q]=t;
 const v=b[o];b[o]=b[o+1];
 b[o+1]=b[o+2]+(w[0]?w[0]*sn(t):0)+w[1]*(2*t-1)+w[2]*(1-4*Math.abs(t-.5))+.7*w[3]*((t<pw?1:-1)-2*width);b[o+2]=b[o+3];b[o+3]=0;
 return v
}
function oscState(sr,id){
 const t=Math.tan(Math.PI*16300/sr),r=1/(1+t/.98+t*t);
 const g=Math.tan(Math.PI*14500/sr),poles=new Float64Array(9);
 // 0.25 dB Chebyshev passband, normalized to unity at DC.
 const u=Math.asinh(1/Math.sqrt(10**.025-1))/6;
 for(let i=0;i<3;i++){
  const t=(2*i+1)*Math.PI/12,x=g*Math.sinh(u)*Math.cos(t),y=g*Math.cosh(u)*Math.sin(t),
   d=x*x+y*y,a=1/(1+2*x+d);
  poles.set([d*a,2*(1-d)*a,(1-2*x+d)*a],3*i)
 }
 return {...synth(id),ph:phases(0),ph2:phases(0),sync:new Float64Array(4*SLOTS*UNI),
  dr2:new Float64Array(SLOTS*UNI),c2:new Float64Array(SLOTS*UNI),rng:(id*7919|0)||1,prev:0,step:new Float64Array(UNI),sp:0,edge:new Float64Array(SLOTS*UNI*2),
  poles,rc:new Float64Array(12),core:0,seed:(id|0)||1,flutter:0,lastTone:-1,subStep:0,
  W:new Float64Array(4).fill(-1),T:new Float64Array(4),vco:new Float64Array(4),b0:t*t*r,a1:2*(1-t*t)*r,a2:(1-t/.98+t*t)*r}
}
// Two low voices and three high voices as in Solar.
const DRONE=[[-12,-12,0,0,0],[-12,0,0,12,24],[-12,-5,0,7,12],[-12,0,3,7,12],[-12,-5,0,2,7],[-12,0,4,7,14],[0,12,19.02,24,27.86]];
const BEAT=[-1,.62,-.37,.83,-.55],PAN=[.5,.3,.7,.15,.85];

// Soft clipper with derivative (1+x²)^(-3/2).
const soft=SOFT[0];
// Eight analytic envelope endpoints per block. The L buffer is unused by CV nodes.
function detailADSR(x,n,sr,g,c){
 const {st:s,p,L}=x,rem=(s.charge||0)*c,peak=1-.035*rem,up=(1+.22*rem)/((.001+p[0]*p[0]*4)*sr),
  fall=g?(3+1.6*c)/((.005+p[1]*p[1]*4)*sr):(3+1.5*c)/((.005+p[3]*p[3]*6)*(1+.18*c*s.e)*sr),
  target=g?p[2]:0,step=EX(-8*fall),mix=p[4]*2-1;
 if(!g)s.a=0;
 for(let j=0;j<n;j+=8){
  let k=MIN(8,n-j);
  // Only the short attack can hit the peak inside a segment.
  while(s.a&&k){
   s.e+=up*(1+c*(1.12-1.8*s.e));k--;
   if(s.e>=peak){s.e=peak;s.a=0}
  }
  if(k)s.e=target+(s.e-target)*(k==8?step:EX(-k*fall));
  L[j>>3]=s.e*mix
 }
 x.v=s.e*mix
}
// Preserve the other modulators and rail sag. The control grid stays at BL.
function cutoffCV(e,x,src,n){
 const a=e.knots;
 for(let k=0;k<n;k+=8){
  let v=0;
  for(let i=0;i<src.length;i++){const m=src[i];v+=m.detail?m.L[k>>3]:m.v}
  v/=src.length;
  if(e.circuit){const t=v/(1+.08*v*v);x.cvLag+=.205*(t-x.cvLag);v+=e.circuit*(x.cvLag-v)}
  a[k>>3]=MAX(0,MIN(1,x.cut+v)-e.rail/6.238)
 }
 e.fast=true
}
// Bilinear prewarp. The denominator for the ladder is part of each pole.
// Avoid recalculating the panel value once a Hi-Res sweep has a start state.
function prewarp(cut,oct,sr,limit,ladder){
 const g=Math.tan(Math.PI*MIN(30*2**(cut*9+oct),limit*sr)/sr);
 return ladder?g/(1+g):g
}
// Interpolate prewarped coefficients, never tan/exp per audio sample.
function sweepCut(e,n,sr,oct,limit,start,ladder=false,out=e.sweep){
 const scale=sr==e.sr?1:2;
 let a=start,b=start;
 for(let j=0;j<n;j+=8){
  // Reuse the prewarp on clamped peaks and sustain. Start each segment
  // at its exact knot, not the slightly rounded end of the previous ramp.
  const i=j>>3;
  if(!i||e.knots[i]!==e.knots[i-1])b=prewarp(e.knots[i],oct,sr,limit,ladder);
  // A flat run needs one fill. Compare exact coefficients so a shallow sweep
  // still accumulates the same rounded increments as the active path.
  if(a===b){
   const from=j*scale;
   while(j+8<n&&e.knots[(j>>3)+1]===e.knots[i])j+=8;
   out.fill(b,from,MIN(n,j+8)*scale);continue
  }
  const len=MIN(8,n-j)*scale,d=(b-a)/len;
  for(let k=0;k<len;k++)out[j*scale+k]=a+=d;
  a=b
 }
 return out
}

const EXP2=Float64Array.from({length:2050},(_,i)=>2**(i/256-4)),GMAX=Math.tan(.45*Math.PI);
function modCut(g,depth,m){
 const a=1024+depth*MAX(-1,MIN(1,m)),i=a|0;
 return MIN(GMAX,g*(EXP2[i]+(EXP2[i+1]-EXP2[i])*(a-i)))
}
// Keep FM out of the base ramp's history. Convert G back to g before
// scaling a ZDF pole, then normalize the modulated value only once.
function fmSweep(e,x,n,c,cv,f,to,slew,ladder){
 const dst=c?e.fmR:e.fmL,src=x.st.h[c].up(c?e.ir:e.il,n),ext=e.external,
  depth=1024*x.p[8]*x.p[8],N=n*x.st.h[c].factor;
 for(let j=0;j<N;j++){
  f=cv?cv[j]:f+(to-f)*slew;
  const g=modCut(ladder?f/(1-f):f,depth,ext?ext[j]:src[j]);
  dst[j]=ladder?g/(1+g):g
 }
 dst[N]=f;return dst
}
// Eliminate the four rows of the cyclic Newton system in cascade order.
// Each row is affine in the last capacitor correction, so no matrix is built.
function hardwareLadder(e,x,b,N,c,base,df,cv,trim,fm,drive,q,hi,norm){
 const z=x.st.hw,o=c*7,factor=x.st.h[c].factor,sr=e.sr*factor,ext=e.external;
 let A=z[o],B=z[o+1],C=z[o+2],D=z[o+3],inDC=z[o+4],fbDC=z[o+5],outDC=z[o+6],noise=0;
 for(let j=0;j<N;j++){
  base=cv?cv[j]*trim:base+df;
  const g=fm?modCut(base,fm,ext?ext[j]:b[j]):base,g1=g*1.006,g2=g*.991,g3=g*1.003;
  if(factor==1||!(j&1))noise=(Math.random()-.5)*4e-5;
  inDC+=115/sr*(b[j]-inDC);
  const u=(b[j]-inDC)*drive+noise+q*fbDC;
  let a=A,h=B,k=C,d=D;
  for(let it=0;it<4;it++){
   const t=TH(u-q*d),t1=TH(a),t2=TH(h),t3=TH(k),t4=TH(d),
    l1=1-t1*t1,l2=1-t2*t2,l3=1-t3*t3,
    r1=1/(1+g1*l1),r2=1/(1+g2*l2),r3=1/(1+g3*l3),
    da=(A-a+g1*(t-t1))*r1,ka=g1*q*(1-t*t)*r1,
    db=(B-h+g2*(t1-t2+l1*da))*r2,kb=g2*l1*ka*r2,
    dc=(C-k+g3*(t2-t3+l2*db))*r3,kc=g3*l2*kb*r3,
    dd=(D-d+g*(t3-t4+l3*dc))/(1+g*(1-t4*t4+l3*kc));
   a+=da-ka*dd;h+=db-kb*dd;k+=dc-kc*dd;d+=dd;
   if(Math.abs(dd)<1e-7&&Math.abs(da)+Math.abs(db)+Math.abs(dc)<1e-5)break
  }
  A=MAX(-8,MIN(8,2*a-A));B=MAX(-8,MIN(8,2*h-B));C=MAX(-8,MIN(8,2*k-C));D=MAX(-8,MIN(8,2*d-D));
  fbDC+=88.6/sr*(d-fbDC);
  const v=TH(hi?TH(u-q*d)-4*a+6*h-4*k+d:d);
  outDC+=22.6/sr*(v-outDC);b[j]=(v-outDC)*norm
 }
 z[o]=A;z[o+1]=B;z[o+2]=C;z[o+3]=D;z[o+4]=inDC;z[o+5]=fbDC;z[o+6]=outDC
}
// Interleave the two Newton solves. Both channels can issue divides while
// the opposite channel waits for a result. Freeze each root independently
// at the original stopping threshold so a harder right channel cannot
// change the rounding of a converged left channel.
function hardwareSEM(e,x,n,mono,fm,cvL,cvR,f,g,toL,toR,slew,drive,gain,lo,hi,band){
 const s=x.st,left=s.h[0],right=s.h[1],z=s.hw,N=n*left.factor,
  L=fm?left.o:left.up(e.il,n),Q=mono?null:fm?right.o:right.up(e.ir,n),
  r=.06+1.94*(1-x.p[1])**2,a=.45+.55*x.p[2],beta=.08+.18*x.p[6];
 let A=z[0],B=z[1],C=z[2],D=z[3];
 for(let j=0;j<N;j++){
  f=cvL?cvL[j]:f+(toL-f)*slew;
  g=cvR?cvR[j]:g+(toR-g)*slew;
  const u=L[j]*drive,v=mono?0:Q[j]*drive;
  let p=(A+f*(u-B))/(1+f*(r+f)),q=mono?0:(C+g*(v-D))/(1+g*(r+g)),liveL=true,liveR=!mono;
  for(let it=0;it<3;it++){
   const l=TH(a*p),h=liveR?TH(a*q):0,
    t=TH(a*(u-(B+f*l/a)-p*(r+beta*p*p))),w=liveR?TH(a*(v-(D+g*h/a)-q*(r+beta*q*q))):0,
    dp=(A+f*t/a-p)/(1+f*(1-t*t)*(r+3*beta*p*p+f*(1-l*l))),
    dq=liveR?(C+g*w/a-q)/(1+g*(1-w*w)*(r+3*beta*q*q+g*(1-h*h))):0;
   if(liveL){p+=dp;liveL=Math.abs(dp)>=1e-7}
   if(liveR){q+=dq;liveR=Math.abs(dq)>=1e-7}
   if(!liveL&&!liveR)break
  }
  const l=B+f*TH(a*p)/a,h=mono?0:D+g*TH(a*q)/a;
  A=MIN(8,MAX(-8,2*p-A));B=MIN(8,MAX(-8,2*l-B));
  L[j]=gain*(band?p:lo*l+(hi?hi*TH(u-l-p*(r+beta*p*p)):0));
  if(!mono){
   C=MIN(8,MAX(-8,2*q-C));D=MIN(8,MAX(-8,2*h-D));
   Q[j]=gain*(band?q:lo*h+(hi?hi*TH(v-h-q*(r+beta*q*q)):0))
  }
 }
 z[0]=A+Z-Z;z[1]=B+Z-Z;s.z[2]=fm?cvL[N]:f;left.down(x.L,n);
 if(mono){
  z[2]=z[0];z[3]=z[1];s.z[6]=s.z[2];right.copyHistory(left);x.R.set(x.L)
 }else{
  z[2]=C+Z-Z;z[3]=D+Z-Z;s.z[6]=fm?cvR[N]:g;right.down(x.R,n)
 }
}
function sameSamples(a,b,n){
 for(let i=0;i<n;i++)if(a[i]!==b[i])return false;
 return true
}
// One Newton step. Bias skews the loss without shifting the zero crossing.
// Keep both divisions in f64. Rounding the reciprocal changes the feedback state.
function semBand(a,b,f,k,u,bias){
 const D=1+f*(k+f),base=(a+f*(u-b))/D,r=1/Math.sqrt(1+base*base);
 if(bias)return base-.72*f*(base+bias)*(1-r)/(D+.72*f*(1-(1-bias*base)*r*r*r));
 return base-.72*f*base*(1-r)/(D+.72*f*(1-r*r*r))
}
function semHigh(u,lp,bp,k,bias){
 return u-lp-k*bp-.72*(bias?(bp+bias)*(1-1/Math.sqrt(1+bp*bp)):bp-soft(bp))
}
// Fade only the wet path when switching models.
function fadeType(e,x,n,ty){
 const s=x.st,step=(ty==s.ty?1:-1)*160/e.sr,dry=x.kind=='Delay'?1:1-x.p[2];
 let v=s.fade;
 for(let j=0;j<n;j++){
  x.L[j]=x.L[j]*v+e.il[j]*dry*(1-v);x.R[j]=x.R[j]*v+e.ir[j]*dry*(1-v);
  v=MIN(1,MAX(0,v+step))
 }
 s.fade=v
}
// Four-point interpolation keeps moving delay heads smooth. Rounding lag to
// a whole sample would turn slow pitch movement into discrete jumps.
function hermite(a,b,c,r,f){
 return b+.5*f*(c-a+f*(2*a-5*b+4*c-r+f*(3*(b-c)+r-a)))
}
const OFFSET=TH(.072),bend=(v,a)=>v+a*(TH(v+.072)-OFFSET-v);
// Both tracks pass the same head. Share the wrap and fractional position,
// keeping the original Hermite polynomial and f64 rounding on each track.
function stereoTap(s,i,lag,at){
 const t=s.taps;
 // Each head must reach freshly encoded material after a model switch.
 if(s.changed&&s.age<lag+2){t[at]=t[at+1]=0;return}
 const n=s.N,A=s.d[0],B=s.d[1];
 let q=i-lag;if(q<0)q+=n;
 const j=q|0,f=q-j,a=j?j-1:n-1,c=j+1<n?j+1:0,r=j+2<n?j+2:j+2-n;
 t[at]=hermite(A[a],A[j],A[c],A[r],f);
 t[at+1]=hermite(B[a],B[j],B[c],B[r],f)
}
// The three tape heads share the moving transport. Read each stereo pair
// once, then weight the shorter taps differently to spread the echoes.
function delayHeads(s,i,time){
 stereoTap(s,i,time,0);
 if(s.ty!=2)return;
 stereoTap(s,i,time*.667,2);
 stereoTap(s,i,time*.332,4);
 const t=s.taps;
 t[0]=.68*t[0]+.21*t[2]+.11*t[4];
 t[1]=.68*t[1]+.11*t[3]+.21*t[5]
}
// Analog slews the delay motor and softens each feedback pass with a biased
// clipper and bandwidth loss. Small changes accumulate across repeats.
// BBD adds clock bleed, tape uses wow/flutter and three heads, digital holds
// quantized samples. These artifacts belong to the wet path only.
function colourDelay(e,x,n){
 const {st:s,p,L,R:Q}=x,{N,ty,mem:z}=s,{il,ir,sr}=e,A=s.d[0],B=s.d[1],a=p[4],wet=p[2],
  free=p[5]>.5,lag=MIN(N-3,free?delayMs(p[0])*sr*.001:Math.floor((1+R(p[0]*7))*15/e.bpm*sr)),sec=lag/sr,
  fb=p[1]*(.95+.13*a*p[1]**4),rate=MIN(.9,11000/sec/sr),slew=1-EX(-62.83/sr),
  cutoff=ty==1?MIN(8500,2800/sec):ty==2?7900:ty==3?MIN(16000,rate*sr*.45):.35*sr/6.283,
  lp=ty?1-EX(-6.283*cutoff*(1-a*.36)/sr):.35-.16*a,hp=a*150/sr,leak=1-EX(-80/sr);
 if(!s.lag)s.lag=lag;if(!s.motor)s.motor=s.lag;
 if(a||free){s.lag=lag;s.x=0}
 else if(lag!=s.lag&&s.x<=0){s.old=s.lag;s.lag=lag;s.x=1}
 let i=s.i,f=s.f[0],g=s.f[1],xf=s.x,m=s.motor;
 for(let j=0;j<n;j++){
  if(++i==N)i=0;
  let time=s.lag,wow=0;
  if(a||free){m+=(time-m)*slew;time=m}else m=time;
  if(ty==2){const t=(e.t+j)/sr;wow=sr*(.00068*sn(.63*t)+.000073*sn(6.39*t));time=MIN(N-3,time+wow)}
  delayHeads(s,i,time);
  let l=s.taps[0],r=s.taps[1];
  if(xf>0){
   delayHeads(s,i,MIN(N-3,s.old+wow));
   l+=(s.taps[0]-l)*xf;r+=(s.taps[1]-r)*xf;xf-=50/sr
  }
  if(s.changed&&++s.age>=N)s.changed=false;
  const al=il[j],ar=ir[j],u=(al+ar)*.5;
  if(ty==1){
   z[0]+=(Math.abs(l)-z[0])*leak;z[1]+=(Math.abs(r)-z[1])*leak;
   // Scale clock bleed with the detected signal so the BBD breathes without a steady idle tone.
   const clock=.00045*sn((e.t+j)*MIN(17500,6200/sec)/sr);
   l=(l+clock*z[0])*MIN(2,.05+z[0]*1.45);r=(r+clock*z[1])*MIN(2,.05+z[1]*1.45)
  }
  f+=(l-f)*lp;g+=(r-g)*lp;
  if(ty==1||ty==3){l=f;r=g}
  let left=g*fb,right=f*fb;
  if(a){
   z[4]+=(left-z[4])*hp;z[5]+=(right-z[5])*hp;
   left=bend(left-z[4],a);right=bend(right-z[5],a)
  }
  // The pedal's first return arrives on the right, 1 ms later than the repeat spacing.
  if(p[5]&&!ty){
   const pre=s.pre;
   right+=p[5]*pre[s.preAt];pre[s.preAt]=u;
   if(++s.preAt==pre.length)s.preAt=0;
   left+=(1-p[5])*u
  }else left+=u;
  if(ty==1){
   z[2]+=(Math.abs(left)-z[2])*leak;z[3]+=(Math.abs(right)-z[3])*leak;
   left=TH(left/Math.sqrt(.025+z[2]));right=TH(right/Math.sqrt(.025+z[3]))
  }else if(ty==2){
   z[6]+=(left-z[6])*.087;z[7]+=(right-z[7])*.087;
   left=TH(1.65*left+.08*z[6])*.59;right=TH(1.65*right+.08*z[7])*.59
  }else if(ty==3){
   if((z[8]+=rate)>=1){z[8]--;z[9]=R(TH(left)*2048)/2048;z[10]=R(TH(right)*2048)/2048}
   left=z[9];right=z[10]
  }else left=TH(left);
  A[i]=left+Z-Z;B[i]=right+Z-Z;L[j]=al+l*wet;Q[j]=ar+r*wet
 }
 s.i=i;s.x=xf;s.motor=m;s.f[0]=f+Z-Z;s.f[1]=g+Z-Z
}
// Interpolate independent slow offsets across each block.
function driftLines(e,s,n,a,count){
 for(let j=0;j<count;j++){
  const t=(e.t+n)/e.sr,goal=a*e.sr*.00042*(1+sn(t*(.137+j*.039)+j*.371));
  s.delta[j]=(goal-s.drift[j])/n
 }
}
function driftReverb(e,x,n){
 const {st:s,p}=x,{i,d,lp,drift,delta}=s,a=p[4],wet=p[2],fb=.7+p[0]*.28,k=(.8-.7*p[1])*(1-.17*a);
 driftLines(e,s,n,a,8);
 for(let j=0;j<n;j++){
  let sum=0;
  for(let h=0;h<8;h++){
   const line=d[h],v=readDelay(line,i[h],line.length,line.length-(drift[h]+=delta[h]));
   lp[h]+=k*(v-lp[h]);sum+=lp[h]
  }
  const l=e.il[j],r=e.ir[j];
  for(let h=0;h<8;h++){
   d[h][i[h]]=bend((lp[h]-sum*.25)*fb,a)+(h&1?r:l)*.5+Z-Z;
   if(++i[h]==d[h].length)i[h]=0
  }
  x.L[j]=l+((lp[0]-lp[2]+lp[4]-lp[6])*.6-l)*wet;x.R[j]=r+((lp[1]-lp[3]+lp[5]-lp[7])*.6-r)*wet
 }
}
// The spring uses dispersive all-passes. Plate and tank share input diffusion.
// Analog moves fractional taps to break up stationary modes and rounds loud
// returns before they feed the opposite side.
class Tank {
 constructor(sr){
  this.lines=[4.77,3.59,12.73,9.31,22.58,30.51,141.69,149.62,60.48,89.24,106.28,124.99,38.1,43.7,51.3,59.9].map(ms=>new Float32Array(ms*sr/1000|0));
  this.index=new Int32Array(16);this.z=new Float64Array(36)
 }
 reset(){for(const b of this.lines)b.fill(0);this.z.fill(0);this.index.fill(0)}
 // Use fractional delay for modulated all-pass stages.
 line(h,u,g=0,mod=0){
  const b=this.lines[h],i=this.index[h],v=mod?readDelay(b,i,b.length,b.length-mod):b[i],w=u+g*v;
  b[i]=w+Z-Z;this.index[h]=i+1==b.length?0:i+1;return v-g*w
 }
 spring(u,c,hp,lp){
  const z=this.z;
  z[c]+=(u-z[c])*hp;u-=z[c];z[2+c]+=(u-z[2+c])*lp;u=z[2+c];
  for(let j=4+c*14;j<18+c*14;j++){
   const v=z[j]-.83*u;z[j]=u+.83*v+Z-Z;u=v
  }
  return u
 }
 // Dattorro uses twelve lines on every sample. Keep the cursors local
 // and wrap each output tap independently instead of dividing in the loop.
 dattorro(e,x,n,k,fb){
  const {p,st:s,L,R:Q}=x,{lp,drift,delta}=s,a=p[4],wet=p[2],idx=this.index;
  const b0=this.lines[0],b1=this.lines[1],b2=this.lines[2],b3=this.lines[3],
        b4=this.lines[4],b5=this.lines[5],b6=this.lines[6],b7=this.lines[7],
        b8=this.lines[8],b9=this.lines[9],b10=this.lines[10],b11=this.lines[11];
  let i0=idx[0],i1=idx[1],i2=idx[2],i3=idx[3],i4=idx[4],i5=idx[5],
      i6=idx[6],i7=idx[7],i8=idx[8],i9=idx[9],i10=idx[10],i11=idx[11];
  let t6=(i6+3731)%b6.length,t9=(i9+1777)%b9.length,
      t7=(i7+4517)%b7.length,t8=(i8+2011)%b8.length;
  let l=lp[0],r=lp[1];
  for(let j=0;j<n;j++){
   const al=e.il[j],ar=e.ir[j],u=(al+ar)*.5;
   // Four input all-passes. Only the delay writes round to f32.
   const v0=b0[i0],w0=u+.75*v0,h0=v0-.75*w0;
   const v1=b1[i1],w1=h0+.75*v1,h1=v1-.75*w1;
   const v2=b2[i2],w2=h1+.625*v2,h2=v2-.625*w2;
   const v3=b3[i3],w3=h2+.625*v3,h3=v3-.625*w3;
   b0[i0]=w0+Z-Z;if(++i0==b0.length)i0=0;
   b1[i1]=w1+Z-Z;if(++i1==b1.length)i1=0;
   b2[i2]=w2+Z-Z;if(++i2==b2.length)i2=0;
   b3[i3]=w3+Z-Z;if(++i3==b3.length)i3=0;

   // Cross-feed the damped returns through two moving diffusers.
   const m=drift[0]+=delta[0],q=drift[1]+=delta[1];
   const v4=m?readDelay(b4,i4,b4.length,b4.length-m):b4[i4],
         v5=q?readDelay(b5,i5,b5.length,b5.length-q):b5[i5];
   const w4=h3+(a?bend(r*fb,a):r*fb)-.7*v4,w5=h3+(a?bend(l*fb,a):l*fb)-.7*v5;
   b4[i4]=w4+Z-Z;if(++i4==b4.length)i4=0;
   b5[i5]=w5+Z-Z;if(++i5==b5.length)i5=0;
   const v6=b6[i6],v7=b7[i7];
   b6[i6]=v4+.7*w4+Z-Z;if(++i6==b6.length)i6=0;
   b7[i7]=v5+.7*w5+Z-Z;if(++i7==b7.length)i7=0;
   const v8=b8[i8],v9=b9[i9],w8=v6+.5*v8,w9=v7+.5*v9;
   b8[i8]=w8+Z-Z;if(++i8==b8.length)i8=0;
   b9[i9]=w9+Z-Z;if(++i9==b9.length)i9=0;
   const v10=b10[i10],v11=b11[i11];
   b10[i10]=v8-.5*w8+Z-Z;if(++i10==b10.length)i10=0;
   b11[i11]=v9-.5*w9+Z-Z;if(++i11==b11.length)i11=0;
   l+=(v10-l)*k;r+=(v11-r)*k;

   // Tap offsets are relative to the cursor after the write.
   if(++t6==b6.length)t6=0;if(++t9==b9.length)t9=0;
   if(++t7==b7.length)t7=0;if(++t8==b8.length)t8=0;
   L[j]=al+(.6*v10+.5*(b6[t6]-b9[t9])-al)*wet;
   Q[j]=ar+(.6*v11+.5*(b7[t7]-b8[t8])-ar)*wet
  }
  lp[0]=l;lp[1]=r;
  idx[0]=i0;idx[1]=i1;idx[2]=i2;idx[3]=i3;idx[4]=i4;idx[5]=i5;
  idx[6]=i6;idx[7]=i7;idx[8]=i8;idx[9]=i9;idx[10]=i10;idx[11]=i11
 }
 run(e,x,n){
  const {p,st:s}=x,{lp,drift,delta}=s,a=p[4],wet=p[2],spring=s.ty==1,
   k=(.89-.74*p[1])*(1-.2*a),fb=.39+.575*p[0],lo=1-EX(-1885/e.sr),hi=1-EX(-28274/e.sr);
  if(s.ty==3){
   driftLines(e,s,n,.35+a,2);
   return this.dattorro(e,x,n,k,fb)
  }
  if(a)driftLines(e,s,n,a,2);
  for(let j=0;j<n;j++){
   const al=e.il[j],ar=e.ir[j],u=(al+ar)*.5;
   let l,r,m=0,q=0;
   if(a){m=drift[0]+=delta[0];q=drift[1]+=delta[1]}
   const f=a?bend(lp[1]*fb,a):lp[1]*fb,g=a?bend(lp[0]*fb,a):lp[0]*fb;
   if(spring){
    const kick=TH(2.4*u)*.53+(u-this.z[32])*.65;this.z[32]=u;
    l=this.spring(this.line(12,kick+f,0,m),0,lo,hi);r=this.spring(this.line(13,kick+g,0,q),1,lo,hi);
    l=.72*l+.28*this.line(14,l);r=.72*r+.28*this.line(15,r)
   }else{
    const v=this.line(3,this.line(2,this.line(1,this.line(0,u,.75),.75),.625),.625);
    l=this.line(4,v+f,-.66,m);r=this.line(5,v+g,-.66,q);
    l=this.line(12,this.line(14,l,.59),-.55);r=this.line(13,this.line(15,r,.59),-.55)
   }
   lp[0]+=(l-lp[0])*k;lp[1]+=(r-lp[1])*k;
   x.L[j]=al+(l-al)*wet;x.R[j]=ar+(r-ar)*wet
  }
 }
}
// Drum tunings at the center of the controls. Rows: kick, snare, hat, clap, tom, perc.
// Hz, pitch excursion, pitch time (ms), amplitude time (ms), second mode Hz,
// second level, noise, lower/upper noise corners, attack click, drive.
const KITS=[null,
 [ // 606: two short resonators, bright metal and noisy toms.
  [58,8,7,82,112,.53,.012,110,2100,.18,1.35],
  [196,13,6,47,318,.26,1.5,1450,8900,.18,1.28],
  [0,0,0,22,0,0,.24,6350,12400,0,1.2],
  [0,0,8,56,0,0,2.1,1300,5200,0,1.2],
  [132,26,34,112,210,.17,.22,500,3500,.2,1.25],
  [490,0,1,25,810,.5,.16,770,3500,.48,1.5]],
 [ // CR-78: rounded short body, filtered noise, bongo and claves.
  [66,13,9,66,117,.12,.02,120,1100,.11,1.1],
  [218,6,12,39,349,.32,1.33,650,5100,.12,1.18],
  [0,0,0,31,0,0,1.65,4550,9600,0,1.15],
  [0,0,12,56,0,0,2.45,820,3500,0,1.1],
  [228,34,19,68,337,.3,.045,400,2700,.19,1.1],
  [1690,0,1,17,2480,.12,.04,1100,5100,.32,1.05]],
 [ // 808: long bridged-T ring, two snare modes and a two-pulse cowbell.
  [49,67,5.1,230,0,0,.006,120,1300,.12,1.57],
  [180,9,5,72,330,.52,1.52,1100,9600,.17,1.15],
  [0,0,0,38,0,0,.09,5400,11200,0,1.3],
  [0,0,10,106,0,0,2.25,850,4600,0,1.2],
  [106,36,47,160,169,.12,.11,380,2300,.12,1.29],
  [540,0,1,103,800,.86,0,420,2900,.06,1.08]],
 [ // 909: shaped triangle and click. Synthesize the cymbal spectrum, no ROM.
  [52,171,13,154,0,0,.12,200,4200,.75,2],
  [185,85,18,87,348,.43,1.84,950,12700,.57,1.43],
  [0,0,0,46,0,0,1.28,6800,14800,0,1.35],
  [0,0,11,101,0,0,2.35,1150,6600,0,1.42],
  [115,94,55,147,180,.28,.2,260,3900,.47,1.44],
  [454,32,5,28,1490,.56,.14,700,4600,.8,1.78]],
 [ // SDS-V: pitch-bent VCO, tracking noise filter and stick transient.
  [55,143,41,134,0,0,.27,130,3200,.9,1.7],
  [156,220,38,114,311,.18,1.7,580,10500,.74,1.45],
  [0,0,0,54,0,0,1.52,4100,13600,0,1.25],
  [0,0,14,129,0,0,2.05,740,7400,0,1.45],
  [96,243,92,190,0,0,.33,180,4300,.66,1.55],
  [262,479,72,112,449,.13,.4,390,5900,.53,1.62]]
];
const DRUM_TAIL=[1,.5,.15,.4,.8,.5],DRUM_RATE=[35,25,0,0,18,0];
const METAL=[[205,304,369,522,540,800],[211,313,447,517,619,845]];
// Convert decay times to multipliers once per block. Pitch sweep, body,
// click and clap bursts decay independently. Do not retrigger the noise RNG.
function kitDrum(e,x,n){
 const {st:s,p,L}=x,{sr}=e,hit=s.hit,model=s.model,
  [freq,bend,ms,tail,second,mix,noise,low,high,tick,drive]=KITS[model][hit],
  tune=2**((p[1]-.5)*2)*(1-e.rail),dt=tune/sr,amp=p[3]*.71*s.l,
  scale=.22+3.12*p[2]*p[2],fall=EX(-1000/(sr*scale*tail)),drop=ms?EX(-1000/(sr*ms)):0,
  click=EX(-1900/sr),lp=1-EX(-6.283*high*Math.sqrt(tune)/sr),hp=1-EX(-6.283*low*Math.sqrt(tune)/sr),
  hat=hit==2,clap=hit==3,metal=hat&&(model==1||model==3),bell=model==3&&hit==5,
  phases=s.metal,interval=clap?R(ms*.001*sr):0,burst=clap?EX(-345/sr):0;
 let {a,ph,ph2,env,sw,edge,seed,lo,hi,bp,ring,snap,carry}=s;
 if(metal)for(let k=0;k<6;k++)s.inc[k]=METAL[model==1?1:0][k]*dt;
 // A narrow resonator over a wider high-passed signal gives the hats their bite.
 const center=hat?MIN(sr*.21,(model==4?9900:model==2?6200:7600)*Math.sqrt(tune)):0,
  f=hat?Math.tan(Math.PI*center/sr):0,r=metal?.33:.63,D=1/(1+f*(f+r));
 for(let j=0;j<n;j++,a++){
  seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
  let v=seed/2147483648,body=0;
  if(metal){
   let sum=0;
   for(let k=0;k<6;k++){
    const d=s.inc[k];let t=phases[k]+d;if(t>=1)t-=1;phases[k]=t;sum+=pulse(t,d,0)
   }
   v=noise*v+sum*.78
  }else if(hat&&model==4){
   // Metallic partials under the noise attack, with a repeatable low-resolution contour.
   ph+=5821*dt;ph2+=8443*dt;
   v=R((v+.32*sn(ph)+.22*sn(ph2)+.18*sn(ph+ph2))*32)/32
  }else if(!hat&&!clap){
   const d=(freq+bend*sw)*dt,d2=second*dt*(1+.09*sw);
   ph+=d;if(ph>=1)ph-=1;ph2+=d2;if(ph2>=1)ph2-=1;
   if(bell)v=.39*(pulse(ph,d,0)+mix*pulse(ph2,d2,0));
   else{
    const tone=model==5||model==4&&hit==0?1-4*Math.abs(ph-.5):sn(ph);
    body=tone+(mix?mix*sn(ph2)*env:0)
   }
  }
  hi+=lp*((model==5?.32+.68*env:1)*(v-hi));lo+=hp*(hi-lo);
  const air=hi-lo;
  let out;
  if(hat){
   const h=(air-(r+f)*bp-ring)*D,b=bp+f*h;
   bp=b+f*h;ring+=2*f*b;
   out=(metal?b*1.5+air*.22:(air+.78*b)*noise)*env
  }else if(clap){
   if(a==0||a==interval||a==2*interval||a==3*interval)snap=1;
   out=air*noise*(a<3*interval?snap:.52*env+.45*snap);snap*=burst
  }else{
   const tonal=hit==1?body*env*.76:body;
   out=(tonal+air*(bell?2.45:noise*(hit==0?sw:1)))*env+tick*edge*(air+.44)
  }
  L[j]=carry+amp*soft(out*drive);carry*=s.fade;
  env*=fall;sw*=drop;edge*=click
 }
 x.R.set(L);s.a=env<1e-5?null:a;s.ph=ph;s.ph2=ph2;s.env=env;
 // On long kicks the click and retrigger tails can stall at subnormal values.
 // Flush only those auxiliary decays, leaving the body and noise stream intact.
 s.sw=sw<1e-300?0:sw;s.edge=edge<1e-300?0:edge;s.snap=snap<1e-300?0:snap;
 s.carry=Math.abs(carry)<1e-300?0:carry;
 s.seed=seed;s.lo=lo;s.hi=hi;s.bp=bp;s.ring=ring
}
// Allocate buffers at load time to keep the render loop allocation-free.
// The sine fold's primitive is periodic, so the divided difference
// remains bounded even when one sample crosses several folds.
function primitive(t,u){
 return t==0?Math.sqrt(1+u*u):t==1?sn(u*.1591549431+.25):0
}
function stageBias(t,b){
 return t==0?soft(b):t==1?sn(b*.1591549431):t==2?b:Math.abs(soft(b))
}
// Carry the previous primitive across blocks. Rebuild it at a type change
// from the original input, so even a mid-note switch keeps the ADAA interval.
function stage(z,o,t,v,bias,offset,g,k){
 const u=v*g+bias,a=z[o];z[o]=u;
 let w;
 if(t<2){
  const F=primitive(t,u),prev=z[o+2];z[o+2]=F;
  w=t==0?(u+a)/(F+prev):Math.abs(u-a)<.001?sn((u+a)*.07957747155):(prev-F)/(u-a)
 }else w=t==2?MIN(1,MAX(-1,u)):Math.abs(soft(u));
 return z[o+1]+=k*(w-offset-z[o+1])
}
// RBJ peak, shelves and cabinet poles. Rebuild only on control changes.
const CAB=[[90,120,3,450,-2,2800,4,5500],[75,100,4,400,-3,2500,4,5000],[45,80,3,600,-2,2000,2,4000]];
function ampEQ(s,p,sr){
 let changed=false;for(let i=2;i<=7;i++)if(s.last[i-2]!=p[i]){s.last[i-2]=p[i];changed=true}
 if(!changed)return;
 const cab=CAB[R(p[6]*2)],b=s.eq;
 for(let i=0;i<10;i++){
  const f=i==0?120:i==1?650:i==2?3000:i==3?cab[0]:i<=6?cab[2*i-7]:i==7?4200:cab[7],
   db=i<3?(p[i+2]-.5)*24:i==7?12*(.5-p[7])+8*(p[5]-.5):i>3&&i<=6?cab[2*i-6]:0,
   a=10**(db/40),w=2*Math.PI*f/sr,co=Math.cos(w),alpha=SIN(w)/(i==8?1.08239:i==9?2.61313:i==3?Math.SQRT2:2);
  let d,e,g,h,k;
  if(i==0||i==2||i==7){
   const m=i?-1:1,u=a+1,v=a-1,t=Math.sqrt(2*a)*SIN(w);
   d=a*(u-m*v*co+t);e=2*a*(m*v-u*co);g=a*(u-m*v*co-t);
   h=u+m*v*co+t;k=u+m*v*co-t;
   b[i*5+3]=2*(m*v+u*co)/h
  }else{
   if(i==3||i>7){const m=i==3?-1:1;g=d=(1-m*co)/2;e=m*2*d;h=1+alpha;k=1-alpha}
   else{d=1+alpha*a;e=-2*co;g=1-alpha*a;h=1+alpha/a;k=1-alpha/a}
   b[i*5+3]=2*co/h
  }
  b[i*5]=d/h;b[i*5+1]=e/h;b[i*5+2]=g/h;b[i*5+4]=-k/h
 }
}
// Process a whole section before the next. Coefficients and both delays
// stay in registers, and each sample still traverses the same ten sections.
function ampBands(b,z,o,buf,n,start,end){
 for(let i=start;i<end;i++){
  const h=i*5,j=o+2*i,a=b[h],c=b[h+1],d=b[h+2],e=b[h+3],f=b[h+4];
  let l=z[j],r=z[j+1];
  for(let k=0;k<n;k++){
   const u=buf[k],y=a*u+l;
   l=c*u+e*y+r;r=d*u+f*y;buf[k]=y
  }
  z[j]=l;z[j+1]=r
 }
}
function tube(z,i,u){
 const a=z[i],v=Math.sqrt(1+u*u);z[i]=u;
 const y=(a+u)/(v+(z[i+1]||1));z[i+1]=v;return y
}
// Cascaded Butterworth sections. The low branch must see the high
// crossover's phase rotation too, even with dynamics disabled.
function lr4(f,sr){
 const g=Math.tan(Math.PI*f/sr),a=1/(1+g*(Math.SQRT2+g));
 return {l:g*g*a,h:a,a:2*(1-g*g)*a,b:(Math.SQRT2*g-1-g*g)*a}
}
function splitLR(z,o,k,x){
 const y=x+k.a*z[o]+k.b*z[o+1],l=k.l*(y+2*z[o]+z[o+1]),h=k.h*(y-2*z[o]+z[o+1]);
 z[o+1]=z[o];z[o]=y;
 const a=l+k.a*z[o+2]+k.b*z[o+3],b=h+k.a*z[o+4]+k.b*z[o+5],
  low=k.l*(a+2*z[o+2]+z[o+3]),high=k.h*(b-2*z[o+4]+z[o+5]);
 z[o+3]=z[o+2];z[o+2]=a;z[o+5]=z[o+4];z[o+4]=b;
 z[o+6]=high;return low
}
function allpass(z,o,k,x){
 const a=x+k.a*z[o]+k.b*z[o+1],v=z[o+1]-k.a*z[o]-k.b*a;
 z[o+1]=z[o];z[o]=a;return v
}
const INIT={
 Expression:(sr,id)=>({seed:(id*49157|0)||1,count:0,v:1,key:60,rand:0,e:0}),
 Shaper:()=>({ph:0,e:0,active:false,g:0}),
 OTT:sr=>({cross:[lr4(88.3,sr),lr4(2500,sr)],z:new Float64Array(36),bands:new Float64Array(6*BL),gain:new Float64Array(3).fill(1),env:new Float64Array(3)}),
 MultiSat:(sr,id,f)=>({h:[new Half(f),new Half(f)],z:new Float64Array(20),mono:true,t1:-1,t2:-1,d:stereo(sr+4),i:0,env:0,time:0,note:60}),
 Redux:(sr,id)=>({seed:(id*31|0)||1,ph:1,z:new Float64Array(8)}),
 Erosion:(sr,id)=>({seed:(id*13|0)||1,ph:0,z:new Float64Array(4),d:stereo(2048),i:0}),
 Amp:(sr,id,f)=>({h:[new Half(f),new Half(f)],z:new Float64Array(64),eq:new Float64Array(50),last:new Float64Array(7).fill(-1)}),
 Resonator:sr=>({d:Array.from({length:5},()=>stereo(Math.ceil(sr/16)+3)),lp:new Float64Array(10),dc:new Float64Array(2),pitch:Float64Array.of(48,55,60,64,67),lag:new Float64Array(5),count:5,i:0}),
 Osc:oscState,
 Pad:()=>({ph:Float64Array.from({length:12},Math.random),dr:new Float64Array(12),mp:new Float64Array(12),sp:new Float64Array(4),e:0,f:new Float64Array(2),n:[],w:new Float64Array(4)}),
 FM:()=>({cp:0,c2:0,mp:0,y:0,dr:new Float64Array(1),e:0,w:new Float64Array(4)}),
 Wavetable:(sr,id)=>({...synth(id),ph:phases(0),pr:phases(.31),tb:-1}),
 Drone:()=>({ph:Float64Array.of(0,.21,.47,.68,.89),q:Float64Array.of(.1,.5,.3,.8,.6),a:new Float64Array(5),b:new Float64Array(5),D:new Float64Array(5),G:new Float64Array(5),dG:new Float64Array(5),amp:new Float64Array(5).fill(-1),n:-1,to:-1,e:0,y:0,w:new Float64Array(4)}),
 Papa:()=>({ph:0,c:0,r:0,sm:0,f:0,e:0,a:0,g:0,pan:.5,n:60,w:new Float64Array(4)}),
 Polivoks:(sr,id,f)=>({h:[new Half(f),new Half(f)],z:new Float64Array(4),f:new Float64Array(2).fill(-1)}),
 Noise:(sr,id)=>({e:0,g:0,rng:Int32Array.of(id*7919+1,id*104729+7),f:new Float64Array(2),w:new Float64Array(4)}),
 Drum:(sr,id)=>({model:0,seed:(id*2654435761|0)||1,fade:EX(-2300/sr),carry:0,
  metal:Float64Array.of(.11,.76,.39,.2,.9,.42),inc:new Float64Array(6)}),
 Sampler:()=>({sample:null,sampleKey:undefined,voices:Array.from({length:8},()=>({pos:0,end:0,step:1,level:1,fade:0,active:0})),held:new Float64Array(8),count:0,next:0}),
 SEM:(sr,id,f)=>({hw:new Float64Array(4),h:[new Half(f),new Half(f)],z:new Float64Array(8),band:-1,load:0}),
 ZDF:(sr,id,f)=>({h:[new Half(f),new Half(f)],z:new Float64Array(14),loop:new Float64Array(4),q:-1,m:0}),
 Filter:(sr,id,f)=>({h:[new Half(f),new Half(f)],hw:new Float64Array(14),e:0,g:0,f:-1,dr:0,z:new Float64Array(10),ac:new Float64Array(8)}),
 Dist:(sr,id,f)=>({f:new Float64Array(2),h:[new Half(f),new Half(f)]}),
 Saturator:(sr,id,f)=>({ty:-1,fade:1,env:0,z:new Float64Array(18),h:[new Half(f),new Half(f)],g:-1,c:1,b:0,off:0,m:0,o:1}),
 TransientShaper:()=>({pk:0,hold:0,lag:0,long:0,g:1,o:-1,e:0}),
 EQ:()=>({l:new Float64Array(2),h:new Float64Array(2),g:null}),
 Echo:sr=>{const N=Math.ceil(sr*6.1);return{N,d:stereo(N),i:0,t:-1,d0:-1,d1:-1,hp:new Float64Array(2),lp:new Float64Array(2)}},
 Chorus:sr=>{const N=Math.ceil(sr*.05);return{N,d:stereo(N),i:0,ph:0,d0:-1,d1:-1}},
 Flanger:sr=>{const N=Math.ceil(sr*.012);return{N,d:stereo(N),i:0,ph:0,d0:-1}},
 Phaser:()=>({z:new Float64Array(12),f:new Float64Array(2),ph:0,a:-2}),
 Delay:sr=>{const N=sr*4|0;return{N,d:stereo(N),i:0,f:new Float64Array(2),lag:0,old:0,x:0,ty:-1,fade:1,motor:0,age:0,mem:new Float64Array(11),taps:new Float64Array(6),pre:new Float64Array(R(sr*.001)),preAt:0}},
 Reverb:sr=>({ty:-1,fade:1,d:[29.7,37.1,41.1,43.7,53.9,61.3,67.7,73.1].map(ms=>new Float32Array(ms*sr/1000|0)),i:new Int32Array(8),lp:new Float64Array(8),drift:new Float64Array(8),delta:new Float64Array(8),tank:null,conv:null}),
 Shimmer:sr=>({d:[67,79,89,101,113,127,139,151].map(m=>new Float32Array(m*sr/1000|0)),i:new Int32Array(8),lp:new Float64Array(8),v:new Float64Array(8),g:new Float64Array(8),b:new Float32Array(sr*.2|0),w:0,ph:0,a:0,c:0,rk:-1}),
 PitchShift:sr=>{const N=Math.ceil(sr*.2);return{N,d:stereo(N),i:0,ph:0}},
 TimeWarp:sr=>{const N=Math.ceil(sr*12.1);return{N,d:stereo(N),i:0,x:0,dl:-1,od:0,vol:-1}},
 Compressor:()=>({env:0,e:0,k:1,c:0}),
 MidiMix:()=>({a:[],b:[]}),
 BeatRepeat:sr=>{const N=Math.ceil(sr*6.1);return{N,d:stereo(N),z:new Float64Array(8),on:0,held:0,wg:0,t:0,u:0,len:1,end:0,rep:0,gt:0,ratio:1,amp:1,dg:1,c0:0,c1:0,l0:0,l1:0,e:0,a:0,g:4}},
 MidiSwitch:()=>({lit:0,r:0,i:0,pg:0,on:0,held:0,m:0,cur:-1,rep:0,e:0,a:0,g:0,ll:1,last:[60],ev:Array.from({length:8},()=>({at:0,len:0,l:1,n:[]}))}),
 MidiChopper:()=>({s:[]}),
};

function repeatSlice(s,p,gi,S){let i=gi;if(p[5]){i=MAX(0,MIN(12,gi+R(rnd()*p[5]*4)));
    if(!BR_TRIP.includes(gi)&&BR_TRIP.includes(i))i+=i>gi?-1:1} // Keep straight grids out of triplet divisions.
   s.g=i;s.gi=gi;s.len=BR_GRID[i]*S}
function repeatTune(s,p,vol){s.ratio=s.rep?2**(-MIN(48,R(p[7]*24)+p[8]*6*(s.rep-1))/12):1;s.amp=vol*(1-p[14]*.6)**MAX(0,s.rep-1)}
// Separate kernels let the JIT optimize each block type independently.
// Note kernels run once per control block. Pitch may be fractional. A low
// gate preserves pitch for releases, so note count alone cannot signal a rest.
const K={
 // Latch key, accent and velocity at note-on. A release tail still uses
 // the last velocity when scaling an incoming envelope.
 Expression(e,x,n){
  const {st:s,p,note:o,cvIn}=x;
  if(e.g&&!s.g){
   s.key=e.ns[0];s.rand=(s.seed=xor(s.seed))/2147483648;
   const accent=s.count++%(2+R(6*p[5]))?1-p[4]:1;
   s.v=MAX(0,MIN(1,e.nt.l*(1+p[3]*(s.seed=xor(s.seed))/2147483648)*accent))
  }
  if(e.g)put(o.n,e.ns);
  o.g=s.g=e.g;o.l=s.v;
  const mode=R(p[0]*3),gain=p[1]*2-1,
   target=mode==0?s.v:mode==1?(s.key-60)/60:mode==2?s.rand:(cvIn?.v||0)*s.v;
  x.detail=mode==3&&!!cvIn?.detail&&!p[2];
  if(x.detail)for(let j=0;j<n;j+=8)x.L[j>>3]=cvIn.L[j>>3]*gain*s.v;
  x.v=s.e=p[2]?target*gain+(s.e-target*gain)*EX(-n/(2*p[2]*p[2]*e.sr)):target*gain
 },
 // Store one knot per eight internal samples for the cutoff and VCA ramps.
 // Gate holds a point on the curve. Trig runs through to the end.
 Shaper(e,x,n){
  const {p,st:s}=x,pts=x.n.shape||DEFAULT_SHAPE,mode=R(2*p[0]),
   rate=p[5]>.5?e.bpm/(15*SHAPE_DIV[R(p[1]*8)]):.02*2**(10*p[1]),
   sustain=pts[R(p[3]*(pts.length-1))][0],gain=2*p[2]-1;
  if(e.g&&!s.g&&(p[4]>.5||mode&&!s.active)){s.ph=0;s.active=true}
  s.g=e.g;x.detail=true;
  for(let j=0;j<n;j+=8){
   if(!mode||s.active){
    s.ph+=MIN(8,n-j)*rate/e.sr;
    if(!mode){if(s.ph>=1)s.ph-=1}
    else if(mode==2&&s.g&&s.ph>=sustain)s.ph=sustain;
    else if(s.ph>=1){s.ph=1;s.active=false}
   }
   x.L[j>>3]=x.v=mode&&!s.active?0:shapeAt(pts,s.ph)*gain
  }
  s.e=s.ph
 },
 // The tone stack sits between nonlinear stages. The cabinet follows
 // the power stage, so its response must stay outside the drive loop.
 Amp(e,x,n){
  const {p,st:s}=x,z=s.z,sr=s.h[0].factor*e.sr,type=R(p[0]*3),gain=(type==0?1:type==1?3:type==2?9:2)*16**p[1],
   power=type==0?1.2:type==2?3.2:1.9,vol=10**(1.2*(p[9]-.5)),mix=p[8];
  ampEQ(s,p,sr);
  const N=s.h[0].factor*n,first=(type==3?125:251)/sr,second=(type==3?250:502)/sr,up=500/sr,down=22/sr,off=soft(.12);
  let mono=sameSamples(e.il,e.ir,n)&&s.h[0].matches(s.h[1]);
  if(mono)for(let i=0;i<29;i++)if(z[i]!==z[i+32]){mono=false;break}
  for(let c=0;c<(mono?1:2);c++){
   const o=c*32,h=s.h[c],b=h.up(c?e.ir:e.il,n),dry=e.driveScratch;
   dry.set(b); // Keep dry in the sum even at full mix for identical rounding.
   let inDC=z[o+26],dc=z[o+27],env=z[o+28];
   for(let j=0;j<N;j++){
    const v=b[j],abs=Math.abs(v);inDC+=first*(v-inDC);
    env+=(abs-env)*(abs>env?up:down);
    const bias=.18+.32*MIN(1,env),a=tube(z,o+20,(v-inDC)*gain+bias)-soft(bias);
    dc+=second*(a-dc);b[j]=tube(z,o+22,(a-dc)*power-.12)+off
   }
   ampBands(s.eq,z,o,b,N,0,3);
   for(let j=0;j<N;j++)b[j]=tube(z,o+24,b[j]*power);
   ampBands(s.eq,z,o,b,N,3,10);
   for(let j=0;j<N;j++){const v=dry[j];b[j]=(v+mix*(.5*b[j]-v))*vol}
   z[o+26]=inDC;z[o+27]=dc;z[o+28]=env;h.down(c?x.R:x.L,n)
  }
  if(mono){z.copyWithin(32,0,29);s.h[1].copyHistory(s.h[0]);x.R.set(x.L)}
 },
 MultiSat(e,x,n){
  // Once stereo audio enters the delay the two feedback histories may
  // differ indefinitely. A mono input alone cannot merge them again.
  const {p,st:s}=x,mono=s.mono=s.mono&&sameSamples(e.il,e.ir,n),
   count=s.h[0].factor*n,sr=s.h[0].factor*e.sr,z=s.z,A=s.h[0].up(e.il,n),B=mono?A:s.h[1].up(e.ir,n),N=s.d[0].length,
   serial=p[0]>.5,t1=R(p[1]*3),t2=R(p[5]*3),g1=24**p[2],g2=24**p[6],b1=2*p[3]-1,b2=2*p[7]-1,
   k1=1-EX(-1885*64**p[4]/sr),k2=1-EX(-1885*64**p[8]/sr),
   fb=p[9]*.96,f=Math.tan(Math.PI*MIN(.22,40*320**p[11]/sr)),r=1/(1+f*(1+f)),
   amt=(p[12]-.5)*6,mix=p[13],out=10**(1.2*(p[14]-.5)),dc=65/sr;
  if(s.t1!=t1||s.t2!=t2){
   for(let o=0;o<=10;o+=10){z[o+2]=primitive(t1,z[o]);z[o+5]=primitive(t2,z[o+3])}
   s.t1=t1;s.t2=t2
  }
  const off1=stageBias(t1,b1),off2=stageBias(t2,b2),attack=400/sr,release=14/sr;
  if(e.g)s.note=e.ns[0];
  const delay=p[15]>.5?sr/hz(s.note+R(p[10]*48)-24,e):sr*.0001*5000**p[10],
   to=MIN(N-2,MAX(1,delay)),dt=(to-(s.time||to))/count;
  let env=s.env,i=s.i;
  // Separate the linked detector from the two feedback recurrences.
  // The drive vector dies here, before another block needs the scratch.
  const curve=e.driveScratch;
  for(let j=0;j<count;j++){
   const peak=MIN(1,MAX(Math.abs(A[j]),Math.abs(B[j])));
   env+=(peak-env)*(peak>env?attack:release);
   curve[j]=amt>0?1+amt*env:1/(1-amt*env)
  }
  for(let c=0;c<(mono?1:2);c++){
   const d=s.d[c],buf=c?B:A,o=10*c;
   let time=s.time||to,hp=z[o+6],low=z[o+7],mean=z[o+8];
   i=s.i;
   for(let j=0;j<count;j++){
    time+=dt;
    let pos=i-time;if(pos<0)pos+=N;
    const l=pos|0,h=l+1<N?l+1:0,ret=d[l]+(d[h]-d[l])*(pos-l),
     v=buf[j],bp=(hp+f*(ret-low))*r,lp=low+f*bp;
    hp=2*bp-hp;low=2*lp-low;
    const u=v+fb*soft(bp),a=stage(z,o,t1,u,b1,off1,g1*curve[j],k1),
     b=stage(z,o+3,t2,serial?a:u,b2,off2,g2*curve[j],k2),sum=serial?b:(a+b)*.5;
    mean+=dc*(sum-mean);
    const wet=d[i]=sum-mean;buf[j]=(v+mix*(wet-v))*out;
    if(mono)s.d[1][i]=d[i];
    if(++i==N)i=0
   }
   z[o+6]=hp;z[o+7]=low;z[o+8]=mean
  }
  s.i=i;s.env=env+Z-Z;s.time=to;s.h[0].down(x.L,n);
  if(mono){z.copyWithin(10,0,10);s.h[1].copyHistory(s.h[0]);x.R.set(x.L)}
  else s.h[1].down(x.R,n)
 },
 // One jittered sample clock keeps L/R aligned. Quantization error
 // feeds the next clock tick, while both filters run at full rate.
 Redux(e,x,n){
  const {p,st:s}=x,z=s.z,step=100*(e.sr/100)**p[0]/e.sr,levels=2**R(15*p[1]),
   k=1-EX(-Math.PI*step),mix=p[6];
  let ph=s.ph;
  for(let i=0;i<n;i++){
   const tick=ph>=1;if(tick)ph-=1;
   for(let c=0;c<2;c++){
    const o=c*4,v=(c?e.ir:e.il)[i];z[o]+=k*(v-z[o]);
    if(tick){
     const a=MIN(1,MAX(-1,(p[4]>.5?z[o]:v)+p[3]*z[o+3])),
      q=(MIN(2*levels-1,Math.floor((a+1)*levels))+.5)/levels-1;
     z[o+1]=a?q:0;z[o+3]=a-z[o+1]
    }
    z[o+2]+=k*(z[o+1]-z[o+2]);
    (c?x.R:x.L)[i]=v+mix*((p[5]>.5?z[o+2]:z[o+1])-v)
   }
   ph+=step*(1+p[2]*.98*(s.seed=xor(s.seed))/2147483648);if(ph>2)ph=2
  }
  s.ph=ph
 },
 // Move a fractional delay tap with a sine or band-limited noise.
 // Width decorrelates the noise without moving the shared sine.
 Erosion(e,x,n){
  const {p,st:s}=x,z=s.z,inc=MIN(.4,40*400**p[0]/e.sr),f=Math.tan(Math.PI*inc),
   k=.04+1.9*p[1],r=1/(1+f*(k+f)),amt=p[2]*p[2]*e.sr*.002;
  let i=s.i,ph=s.ph;
  for(let j=0;j<n;j++){
   const sine=sn(ph),shared=(s.seed=xor(s.seed))/2147483648;
   for(let c=0;c<2;c++){
    const o=c*2,d=s.d[c],noise=c?shared+p[4]*((s.seed=xor(s.seed))/2147483648-shared):shared,
     bp=(z[o]+f*(noise-z[o+1]))*r,lp=z[o+1]+f*bp;
    z[o]=2*bp-z[o];z[o+1]=2*lp-z[o+1];
    d[i]=(c?e.ir:e.il)[j];
    (c?x.R:x.L)[j]=readDelay(d,i,d.length,amt*(1+sine+p[3]*(soft(4*bp)-sine)))
   }
   i=(i+1)&2047;ph+=inc;if(ph>=1)ph-=1
  }
  s.i=i;s.ph=ph
 },
 // Subtract the damping pole's low-frequency group delay from each period.
 // Set loop gain for a 60 dB decay and hold the last chord on note-off.
 Resonator(e,x,n){
  const {p,st:s}=x,N=s.d[0][0].length,decay=.08*125**p[0],k=1-EX(-1e5*.025**p[1]/e.sr),mix=p[4];
  if(e.g){s.count=MIN(5,e.ns.length);for(let v=0;v<s.count;v++)s.pitch[v]=e.ns[v]}
  mute(x);
  for(let v=0;v<s.count;v++){
   const lag=MIN(N-2,MAX(2,e.sr/hz(s.pitch[v]+R(48*p[3])-24,e)-(1-k)/k)),
    fb=MIN(.99899,10**(-3*lag/(decay*e.sr))),pan=spread(v,s.count)*p[2],start=s.lag[v]||lag,dt=(lag-start)/n;
   for(let c=0;c<2;c++){
    const d=s.d[v][c],o=2*v+c,buf=c?x.R:x.L,u=c?e.ir:e.il,g=(1+(c?pan:-pan))/s.count;
    let i=s.i,lp=s.lp[o],time=start;
    for(let j=0;j<n;j++){
     time+=dt;const a=readDelay(d,i,N,time);lp+=k*(a-lp);d[i]=u[j]+fb*lp;
     buf[j]+=a*g;if(++i==N)i=0
    }
    s.lp[o]=lp+Z-Z
   }
   s.lag[v]=lag
  }
  s.i=(s.i+n)%N;
  for(let c=0;c<2;c++){
   const buf=c?x.R:x.L,u=c?e.ir:e.il;
   for(let j=0;j<n;j++){s.dc[c]+=62/e.sr*(buf[j]-s.dc[c]);buf[j]=u[j]+mix*(buf[j]-s.dc[c]-u[j])}
  }
 },
 // Match the low band phase to the upper LR4 split with an all-pass.
 // Link the stereo detector per band and taper upward gain near silence.
 OTT(e,x,n){
  const {p,st:s}=x,b=s.bands,z=s.z,low=s.cross[0],high=s.cross[1],input=10**(2.4*(p[4]-.5)),
   out=10**(2.4*(p[8]-.5)),speed=10**(2*p[1]-1)*e.sr;
  for(let c=0;c<2;c++){
   const v=c?e.ir:e.il,o=c*18,h=c*BL;
   for(let j=0;j<n;j++){
    const u=v[j]*input,l=splitLR(z,o,low,u),a=splitLR(z,o+7,high,z[o+6]);
    b[h+j]=allpass(z,o+14,high,l);b[h+j+2*BL]=a;b[h+j+4*BL]=z[o+13]
   }
  }
  mute(x);
  for(let i=0;i<3;i++){
   const o=i*2*BL;let peak=0;
   for(let j=0;j<n;j++)peak=MAX(peak,Math.abs(b[o+j]),Math.abs(b[o+j+BL]));
   const a=peak>s.env[i]?i==0?.025:i==1?.012:.005:.14,
    env=s.env[i]=peak+(s.env[i]-peak)*EX(-n/(speed*a))+Z-Z,
    db=20*Math.log10(MAX(1e-6,env)),floor=MIN(1,MAX(0,(db+82)/14)),
    lift=MIN(30,MAX(0,-28-db)*.58)*floor*p[2],drop=MAX(0,db+21)*.9*p[3],
    to=out*10**((p[0]*(lift-drop)+24*(p[5+i]-.5))/20),step=(to-s.gain[i])/n;
   let g=s.gain[i];s.gain[i]=to;
   for(let j=0;j<n;j++){g+=step;x.L[j]+=b[o+j]*g;x.R[j]+=b[o+j+BL]*g}
  }
 },
 Euclid(e,x){
  const {p,note:o}=x,{st,fr}=e;
  const n=1+R(p[0]*15),c=st%n;
  o.n[0]=24+R(p[3]*48)+EUCLID_PITCH[c%7];
  o.g=euc(c+R(p[2]*15),R(p[1]*n),n)&&fr<.5?1:0;
 },
 Steps(e,x){
  const {p,note:o}=x,{st,fr}=e;
  const i=st%8,v=p[i];
  if(v)o.n[0]=36+R(v*36);
  o.g=v&&fr<.5?1:0;o.l=p[8+i]
 },
 MidiPad(e,x){
  // Eight quarter notes. Leave a short gate gap to retrigger repeated chords.
  const o=x.note,bits=x.n.pad?.[(e.st>>2)&7]||0;
  o.g=bits&&e.pos%4<3.94?1:0;
  if(!bits)return;
  let count=0;
  for(let i=0;i<PAD_NOTES.length;i++)if(bits>>i&1)o.n[count++]=PAD_NOTES[i];
  o.n.length=count
 },
 Subharm(e,x){
  const {p,note:o}=x,{st,fr}=e;
  const root=36+R(p[0]*36),a=st%(1+R(p[3]*7))==0,b=st%(1+R(p[4]*7))==0;o.g=(a||b)&&fr<.5?1:0;
  if(o.g){o.n[0]=root;o.n[1]=root-12*Math.log2(1+R(p[a?1:2]*7))}
 },
 Chords(e,x){
  const {p,note:o}=x,{st,fr}=e;
  const len=16*(1+R(p[6]*3)),deg=R(p[2+Math.floor(st/len)%4]*6),set=SC[R(p[1])],key=48+R(p[0]*11)*7%12;
  for(let j=0;j<4;j++){const d=deg+2*j;o.n[j]=key+set[d%7]+12*Math.floor(d/7)}o.g=st%len+fr<len-.5?1:0;
 },
 Wander(e,x){
  const {p,st:s,note:o}=x,{st,fr}=e;
  const len=16<<R(p[2]*3),k=Math.floor(st/len),nw=k!==s.k;
  if(nw){s.k=k;s.e=k%8?((s.e??0)+WANDER_STEPS[hash(k*1.7+x.id)*(3+R(p[5]*3))|0])%7:0}
  if(nw||!(e.c&1)){const set=SC[R(p[1]*3)],key=48+R(p[0]*11)*7%12,r=hash(k*3.1+x.id),q=hash(k*5.3+x.id),c=p[3];let d=s.e;
   if((set[(d+4)%7]-set[d]+12)%12==6)s.e=d=(d+2)%7; // Avoid diminished chords in ambient progressions.
   o.n[0]=key+set[d];o.n.length=4;
   // Choose the octave nearest each voice's register for smoother voice leading.
   for(let j=1;j<4;j++){const deg=j==1?(r<c*.25?1:2):j==2?(q<c?6:4):r<c&&(set[(d+1)%7]-set[d]+12)%12!=1?8:4,pc=key+set[(d+deg)%7];o.n[j]=pc+12*R((48+j*(7+p[4]*5)-pc)/12)}}
  o.g=st%len+fr<len-.5?1:0;
 },
 Clip(e,x){
  const {p,st:s,note:o}=x,{pos}=e;
  const len=16<<R(p[0]*3),q=pos%len;let k=0,m=-1;
  for(let j=0;j<x.notes.length;j++){const e=x.notes[j];if(e[0]<len&&q>=e[0]&&q<e[0]+e[1]-.06){o.n[k++]=e[2];if(e[0]>=m){m=e[0];o.l=e[3]}}}
  if(k)o.n.length=k;o.g=k&&m==s.m?1:0;s.m=m; // Drop the gate for one control block on a new onset.
 },
 MidiMix(e,x){
  const {p,st:s,note:o}=x,{st,nt}=e;
  // Test probability once per B onset. Rhythm modes borrow a gate and
  // velocity from one source while keeping pitches from the other.
  const B=x.b?.note,sp=36+R(p[4]*36),m=R(p[0]*7);
  let a=nt?.g&&sift(s.a,nt.n,R(p[2]*4),sp,0)?1:0,b=B?.g&&sift(s.b,B.n,R(p[3]*4),sp,R(p[5]*48)-24)?1:0;
  if(b&&!s.pb)s.ok=Math.random()<p[6];
  s.pb=b;if(!s.ok)b=0;
  const la=Math.min(1,2-2*p[1]),lb=Math.min(1,2*p[1]),rhythm=m==3||m==4,both=a&&b;
  if(!rhythm){if(!la)a=0;if(!lb)b=0}
  let ua=a,ub=b;
  if(m==1&&a)ub=0;else if(m==2&&b)ua=0;else if(m==3)ub=0;else if(m==4)ua=0;else if(m==6&&a&&b)ua=ub=0;else if(m==7)st>>4&1?ua=0:ub=0;
  const on=rhythm||m==5?both:ua||ub,bits=on?(ua?1:0)+(ub?2:0):0;
  if(on){let k=0;if(ua)for(let j=0;j<s.a.length;j++)o.n[k++]=s.a[j];if(ub)for(let j=0;j<s.b.length;j++)if(!ua||!s.a.includes(s.b[j]))o.n[k++]=s.b[j];o.n.length=k;const d=R(p[7]*48)-24;for(let j=0;j<k;j++)o.n[j]+=d;
   o.l=m==3?B.l:m==4?nt.l:Math.max(ua?nt.l*la:0,ub?B.l*lb:0)}
  o.g=on&&!(bits&~s.bits)?1:0;s.bits=bits;
 },
 Scale(e,x){
  const {p,note:o}=x,{g,ns}=e;
  const root=R(p[0]*11),set=SC[R(p[1]*4)],shift=R(p[2]*48)-24;
  for(let i=0;i<ns.length;i++){
   let n=R(ns[i]);
   while(!set.includes(((n-root)%12+12)%12))n--;
   o.n[i]=n+shift
  }
  o.n.length=ns.length;o.g=g
 },
 Pitch(e,x){
  const {p,note:o}=x,{g,ns}=e;
  const d=R(p[0]*48)-24;for(let i=0;i<ns.length;i++)o.n[i]=ns[i]+d;o.n.length=ns.length;o.g=g;
 },
 Arp(e,x){
  const {p,note:o}=x,{pos,g,ns}=e;
  const d=1+R(p[0]*3),c=Math.floor(pos/d),len=ns.length*(1+R(p[2]*2)),m=R(p[1]*3);
  const j=m==0?c%len:m==1?len-1-c%len:m==2?(len>1?len-1-Math.abs(c%(2*len-2)-len+1):0):Math.floor(hash(c)*len);
  o.n[0]=ns[j%ns.length]+12*Math.floor(j/ns.length);o.g=g&&pos/d%1<.1+p[3]*.85?1:0;
 },
 Melorhythm(e,x){
  const {p,st:s,note:o}=x,{st,fr,g,ns}=e;
  put(o.n,ns);o.g=g&&euc(st%16+R(p[1]*15),R(p[0]*16),16)&&hash(st)<p[2]&&fr<.6?1:0;
  const m=R(p[3]*6);if(!m||!ns.length)return;
  if(o.g&&s.at!=st){s.at=st;s.c=(s.c??-1)+1}
  const c=s.c??0,L=ns.length,N=L*(1+R(p[4]*2)),a=c%N,
   j=m==1?a:m==2?N-1-a:m==3?ALBERTI[c%4]+L*((c>>2)%(N/L)):m==4?(a&1?N-1-(a>>1):a>>1):m==5?MOTIF[c%8]+L*((c>>3)%(N/L)):Math.floor(hash(c)*N);
  o.n[0]=ns[j%L]+12*Math.floor(j/L);o.n.length=1;
 },
 MidiChopper(e,x){
  const {p,st:s,note:o}=x,{pos,nt,g,ns}=e;
  const div=CHOP_DIV[R(p[2]*4)],r=R(p[0]*5);let hit=0;
  if(r){const u=pos/div;let j=Math.floor(u);if(j&1&&u-j<p[6]*.5)j--;if(j!==s.j){s.j=j;const q=PAT[r-1];hit=g&&q[j%q.length]=='x'}}else hit=g&&!s.g;
  s.g=g;
  if(hit&&Math.random()<p[5]){
   put(s.s,ns);s.s.sort(ascending);
   const m=R(p[1]*5),n=s.s.length,L=n*(1+R(p[4]*2)),c=s.c=(s.c??-1)+1;
   if(m==0||m==5&&c%2){const from=m==5&&n>1?1:0,up=m?0:12*(c%(L/n));for(let j=from;j<n;j++)o.n[j-from]=s.s[j]+up;o.n.length=n-from}
   else{const j=m==5?0:m==1?c%L:m==2?L-1-c%L:m==3?(L>1?L-1-Math.abs(c%(2*L-2)-L+1):0):Math.floor(hash(c)*L);o.n[0]=s.s[j%n]+12*Math.floor(j/n);o.n.length=1}
   s.l=(nt.l??1)*(c%4?1-p[7]*.6:1);s.end=pos+.25*64**p[3];s.gap=1}
  o.l=s.l??1;o.g=!s.gap&&pos<s.end?1:0;s.gap=0; // A one-block gate gap retriggers envelopes.
 },
 // Loop the first grid division from one of up to four note inputs.
 MidiSwitch(e,x,n){
  const{p,st:s,note:o}=x,{pos}=e,c=MIN(4,x.in.length),mode=R(p[0]*2),k=Math.floor(pos/MS_EVERY[R(p[2]*6)]);
  // Random selection always changes inputs when possible.
  if(k!==s.k){s.k=k;s.r=c>1?(s.r+1+(hash(k*1.3+x.id)*(c-1)|0))%c:0}
  const i=!c?0:mode==0?MIN(c-1,R(p[1]*3)):mode==1?k%c:s.r%c,src=c?x.in[i].note:null,g=src?src.g:0,moved=i!==s.i,onset=g&&(!s.pg||moved);
  if(g){put(s.last,src.n);s.ll=src.l}s.i=i;s.pg=g;
  const base=MS_GRID[R(p[5]*7)],ik=Math.floor(pos/MS_IV[R(p[4]*5)]),gk=Math.floor(pos/base),hold=p[10]>.5,cv=x.modMask&(1<<10);
  // CV gates follow threshold crossings. Manual and automatic repeats stay quantized.
  if(hold?!s.held&&(cv||gk!==s.gk):!cv&&ik!==s.ik&&hash(ik*2.7+x.id*.31)<p[3]){s.on=1;s.held=hold;s.t0=s.ss=pos;s.end=pos+BR_GATE[R(p[6]*11)];s.len=base;s.rep=0;s.m=0;s.cur=-1}
  s.ik=ik;s.gk=gk;
  if(s.on&&(pos<s.ss||(cv||s.held?!hold:pos>=s.end))){s.on=0;s.held=0}
  if(s.on&&pos-s.ss>=s.len){s.ss+=s.len;s.rep++;s.len=p[7]?MS_GRID[MIN(7,MAX(0,R(p[5]*7)+R(rnd()*p[7]*3)))]:base;s.cur=-1}
  if(!s.on||!s.rep){
   if(s.on){if(g&&(onset||!s.m)&&s.m<8){const v=s.ev[s.m++];v.at=pos-s.t0;v.len=0;v.l=src.l;put(v.n,src.n)}
    if(g&&s.m){const v=s.ev[s.m-1];v.len=pos-s.t0-v.at+n*e.bpm/15/e.sr}}
   if(g){put(o.n,src.n);o.l=src.l}
   o.g=moved&&g?0:g; // A one-block gate gap retriggers envelopes after switching inputs.
  }else{
   const u=pos-s.ss;let j=s.m-1;while(j>=0&&u<s.ev[j].at)j--;
   // Fall back to the last note when the captured division was silent.
   const v=s.m?s.ev[j]:null,at=v?v.at:0,len=v?v.len:s.len*.5,on=(!s.m||j>=0)&&u<MIN(at+len,s.len*.85),id=s.m?j:0;
   if(on){const from=v?v.n:s.last,shift=MAX(-36,MIN(36,(R(p[9]*24)-12)*s.rep));
    for(let q=0;q<from.length;q++)o.n[q]=from[q]+shift;o.n.length=from.length;o.l=(v?v.l:s.ll)*(1-p[8]*.5)**s.rep}
   o.g=on&&s.cur===id?1:0;s.cur=on?id:-1;
  }
  s.lit=o.g?6144:MAX(0,s.lit-n);s.e=i;s.a=s.on?s.rep+1:0;s.g=s.lit>0
 },
 // Instruments. Keep oscillator phase in cycles and time constants in seconds
 // until conversion at the actual internal rate. Pitch drift updates per block.
 Osc(e,x,n){
  const{p,st:s,L,R:Q}=x,{sr}=e,vco=p[13],core=p[14],free=!x.midi.length,g=free||e.g,poly=!free&&p[8]>.5;
  let motion=0;
  if(free){
   // Split hand smoothing over two poles. CV keeps its original bandwidth.
   let tone=p[12];
   if(core&&s.lastTone>=0){
    if(!(x.modMask&4096))tone+=.875*core*(s.lastTone-tone);
    motion=MIN(1,Math.abs(tone-s.lastTone)*sr*4/n)
   }
   s.lastTone=tone;s.l=1;s.vg.fill(0);s.vg[0]=1;s.vn[0]=toneNote(tone)
  }else{s.lastTone=-1;if(g)s.l=e.nt.l;voices(s,e,poly)}
  mute(x);
  if(!g&&!x.open&&silent(s)){s.ve.fill(0);s.e=0;s.w.fill(0);if(vco)s.vco.fill(0);if(s.core){s.rc.fill(0);s.core=0}return}
  const rev=p[21]>.5,mode=R(3*p[17]),model=mode==1?0:R(2*p[20]),pitch=p[16]==.5?1:2**(2*p[16]-1),
   amt=p[19],ratio=1+7*p[18],ratio0=s.ratio??ratio,dratio=(ratio-ratio0)/n,ext=x.fm.length?e.carrier:null,
   width=.9*(p[15]-.5),pw0=s.pw??width;
  s.ratio=ratio;s.pw=width;
  if(mode==1&&s.mode!=1)s.sync.fill(0);
  s.mode=mode;
  const ka=1-EX(-1/(.005*sr)),kr=1-EX(-1/((.02+p[2]*p[2]*2)*sr)),amp=p[3]*.35*(s.l??1),sh=p[4]*.18,decay=.99995**n,kick=.05*Math.sqrt(n);
  // Combine wave and morph into four weights once per block.
  const a=R(p[5]*3),m=p[6],W=s.W,T=s.T,first=W[0]<0;T.fill(0);T[a]+=1-m;T[(a+1)%4]+=m;
  for(let i=0;i<4;i++)W[i]=first||Math.abs(T[i]-W[i])<1e-3?T[i]:W[i]+(T[i]-W[i])*.25;
  const count=1+R(p[7]*6);uniGain(s,count,3);
  // Keep a solo VCO on pitch. Component drift still follows Analog.
  if((free||vco)&&count==1)s.dr[0]=vco ? .9*sn((.25+s.trim[0].speed)*e.t/sr)*MIN(1,p[4]*25) : 0;
  else for(let v=0;v<count;v++)s.dr[v]=s.dr[v]*decay+rnd()*kick;
  const vintage=p[11],circuit=p[10],edge=circuit?1-EX(-105000/sr):0;
  // Core bends the saw more at high pitch to model capacitor charging.
  // Faster Tone sweeps add correlated pitch flutter and faint contact noise.
  // A local RNG keeps the movement independent of the patch sequencers.
  let seed=s.seed,tune=1;
  if(core){
   seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
   s.flutter+=.32*(seed/2147483648-s.flutter);
   tune+=core*(.00014+.007*motion)*s.flutter
  }
  const glide=free?0:p[9]*p[9]*.35,to=s.vn[0];s.gl=glide<1e-4||s.gl<0?to:to+(s.gl-to)*EX(-n/(glide*sr));
  // Keep weights local across voices. Skip zero-weight waves, but compute
  // the pulse only once when both the mixer and the edge model need it.
  const sine=W[0],saw=W[1],tri=W[2],square=W[3];
  for(let i=0;i<SLOTS;i++){
   const start=rev&&!s.ve[i]&&s.vg[i]&&!(x.open&&x.post.amp);
   if(!slotEnv(s,i,ka,kr,n,vintage)){if(!x.open||i)continue;s.E.fill(0)}
   if(x.open&&!i){x.env.set(s.E);s.E.fill(1)}
   const f=hz(!poly&&!i?s.gl:s.vn[i],e),E=s.E;
   for(let v=0;v<UNI;v++){let u=s.g0[v];const u1=s.ug[v];if(!u&&!u1)continue;
    const q=i*UNI+v,t=s.trim[q];
    if(start)s.ph[q]=.5+(s.rng=xor(s.rng))/4294967296;
    // Free uses a private random walk per slot and unison voice so it
    // never advances the shared random stream of unrelated instruments.
    const driftCents=rev?(s.dr2[q]=s.dr2[q]*decay+(s.rng=xor(s.rng))/2147483648*kick):s.dr[v],
     pw=vintage*t.pulse,bias=sh+vintage*t.bias,
     off=s.off[v],target=f*pitch*2**((off*p[0]*25+driftCents)/1200)/sr*(vintage?1+vintage*drift(t,e.t/sr):1)*tune,du=(u1-u)/n,dp=(s.o0[v]-off)*.25/n,
     bend=core*saw*(.08+MIN(.38,8*target));
    let ph=s.ph[q],pan=.5-s.o0[v]*.25,d=free&&!i?s.step[v]||target:target;
    const dd=(target-d)/n;if(!i)s.step[v]=target;
    if(mode||model||width||pw0){
     const idx=model==1?MIN(47.999,MAX(0,4*Math.log2(target*sr/8))):0,bank=idx|0,
      A=model==1?e.voyager[bank]:null,B=model==1?e.voyager[bank+1]:null,
      leak=model==2?MIN(.84,36/(target*sr)):0,hp=45/sr,
      w0=MAX(-.45,MIN(.45,pw0+pw)),dw=(MAX(-.45,MIN(.45,width+pw))-w0)/n;
     let w=w0,r=ratio0,c2=s.c2[q],ph2=s.ph2[q],last=s.prev;
     for(let j=0;j<n;j++){
      w+=dw;r+=dratio;d+=dd;u+=du;pan+=dp;
      let mod=0;
      if(mode>=2){
       if(ext)mod=ext[j];
       else{ph2+=MIN(.49,d*r);if(ph2>=1)ph2-=1;mod=sn(ph2)}
      }
      const inc=MIN(.49,mode==3?d*MAX(0,1+4*amt*mod):d);
      ph+=inc;const wrap=ph>=1;if(wrap)ph-=1;
      let wave=0;
      if(mode==1){
       const reset=ext?(last<0&&ext[j]>=0?-last/(ext[j]-last):-1):wrap?1-ph/inc:-1;
       if(ext)last=ext[j];
       wave=synced(s,q,MIN(.49,d*r),reset,w)
      }
      if(mode!=1||amt<1){
       const threshold=w+.5,edgePW=leak?w-.5*leak*threshold*(1-threshold):w;
       let raw=0;
       if(saw){
        if(A){const a=lookup(A,ph);raw=saw*(a+(lookup(B,ph)-a)*(idx-bank))}
        else raw=saw*(2*ph-1-blep(ph,inc)+(leak?leak*(ph*(1-ph)-1/6+2*inc*blamp(ph,inc)):0))
       }
       if(sine)raw+=sine*sn(ph);
       if(tri)raw+=tri*(1-4*Math.abs(ph-.5)+8*inc*(blamp(ph,inc)-blamp(ph<.5?ph+.5:ph-.5,inc)));
       if(square){const sq=pulse(ph,inc,edgePW);raw+=square*.7*sq;if(circuit)raw=pulseEdge(raw,sq,square,circuit,s,q,edge)}
       if(saw&&!model&&(circuit||bend))raw=curveSaw(raw,ph,inc,bend,circuit,saw);
       if(model==2){c2+=hp*(raw-c2);raw-=c2}
       wave=mode==1?raw+amt*(wave-raw):mode==2?raw+amt*(raw*mod-raw):raw
      }
      const out=(wave-bias*(wave*wave-.333))*E[j]*u;
      L[j]+=out*pan;Q[j]+=out*(1-pan)
     }
     if(mode>=2)s.ph2[q]=ph2;
     s.c2[q]=c2;s.ph[q]=ph;continue
    }
    // Increment before sampling. The ramp endpoints and phase convention
    // are audible when Tone changes or a unison voice enters mid-note.
    for(let j=0;j<n;j++){
     d+=dd;ph+=d;if(ph>=1)ph-=1;
     u+=du;pan+=dp;
     let wave=saw?saw*(2*ph-1-blep(ph,d)):0;
     if(sine)wave+=sine*sn(ph);
     if(tri)wave+=tri*(1-4*Math.abs(ph-.5)+8*d*(blamp(ph,d)-blamp(ph<.5?ph+.5:ph+.5-1,d)));
     const sq=square?pulse(ph,d,pw):0;
     if(square)wave+=square*.7*sq;
     if(saw&&(circuit||bend))wave=curveSaw(wave,ph,d,bend,circuit,saw);
     if(circuit&&square)wave=pulseEdge(wave,sq,square,circuit,s,q,edge);
     const w=(wave-bias*(wave*wave-.333))*E[j]*u;
     L[j]+=w*pan;Q[j]+=w*(1-pan)
    }
    s.ph[q]=ph
   }
  }
  // The sub follows the lowest held pitch in poly mode, with its own gate.
  if(ext)s.prev=ext[n-1];
  const target=hz(poly?s.sn:s.gl,e)*pitch*.5/sr*tune,gate=g?1:0,k=gate?ka:kr,pt=poly?.6:1,pg0=s.pg<0?pt:s.pg,dpg=(pt-pg0)*.25/n;
  let ph=s.sp,env=s.e,pg=pg0,d=free&&core&&s.subStep?s.subStep:target;
  // Core ramps sub pitch with the main oscillator. Gate noise with the same
  // envelope so a released MIDI voice can still reach exact silence.
  const dd=(target-d)/n,noise=core*(.00036+.00048*motion)/2147483648;
  s.subStep=target;
  for(let i=0;i<n;i++){
   d+=dd;ph+=d;if(ph>=1)ph-=1;
   env+=(gate*1.2-env)*k;if(env>1)env=1;
   pg+=dpg;
   let sub=p[1]?pulse(ph,d,0)*p[1]*(x.open?1:env):0;
   if(core){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;sub+=seed*noise*(x.open?1:env)}
   L[i]=(L[i]*pg+sub)*amp;Q[i]=(Q[i]*pg+sub)*amp
  }
  s.sp=ph;s.e=env;s.pg=Math.abs(pt-pg)<1e-3?pt:pg;
  const hp=(free?12:50)*(1-vco)+6*vco;
  // A single centered voice can share the output stages once all stereo tails match.
  const w=s.w,b=s.vco,rc=s.rc,filter=core||s.core;
  let mono=count==1&&w[0]===w[2]&&w[1]===w[3]&&b[0]===b[2]&&b[1]===b[3]&&sameSamples(L,Q,n);
  // Equal inputs alone cannot collapse stereo. Copy all output histories back
  // after a shared pass so the next unison change can split immediately.
  if(mono&&filter)for(let i=0;i<6;i++)if(rc[i]!==rc[i+6]){mono=false;break}
  warm(L,n,w,0,p[4],sr,hp);
  if(vco)vcoOutput(L,n,s,0,vco);else if(s.vcoOn)b.fill(0);
  if(filter)coreOutput(L,n,s,0,core);
  if(mono){
   Q.set(L);w[2]=w[0];w[3]=w[1];b[2]=b[0];b[3]=b[1];
   if(filter)rc.copyWithin(6,0,6)
  }else{
   warm(Q,n,w,1,p[4],sr,hp);
   if(vco)vcoOutput(Q,n,s,1,vco);
   if(filter)coreOutput(Q,n,s,1,core)
  }
  s.vcoOn=vco;s.seed=seed;s.core=core;
  if(!core&&filter)rc.fill(0)
 },
 // Three panned saws per pitch. Analog adds independent random walk and
 // quadratic asymmetry. The plain saw path avoids a second edge and FM lookup.
 Pad(e,x,n){
  const{p,st:s,L,R:Q}=x,{sr,g}=e;if(g){put(s.n,e.ns);s.l=e.nt.l}if(!g&&s.e<1e-5){s.e=0;s.w.fill(0);s.f.fill(0);mute(x);return}
  const k=1-EX(-1/((g?.035+p[0]*5:.1+p[1]*5)*sr)),sh=p[4]*.18,pw=p[5],xm=p[6]*.9,sub=p[7];mute(x);
  for(let j=0;j<MIN(4,s.n.length);j++){const f=hz(s.n[j],e);for(let v=0;v<3;v++){const q=j*3+v,d=f*(1+(v-1)*p[2]*.012+.0015*SIN(e.pos*.13+q)+wander(s.dr,q)*p[4]*.00058)/sr,pan=.5+(1-v)*.35;let ph=s.ph[q];
    if(!pw&&!xm)for(let i=0;i<n;i++){ph+=d;if(ph>=1)ph-=1;const w0=2*ph-1-blep(ph,d),w=w0-sh*(w0*w0-.333);L[i]+=w*pan;Q[i]+=w*(1-pan)}
    else{let m=s.mp[q];const dm=d*.5003,norm=1-.3*pw; // Shape blends saw into square. Xmod uses the sub sine for FM.
     for(let i=0;i<n;i++){const c=m*4096,t=c|0,u=t&4095,di=d*(1+xm*(ST[u]+(ST[u+1]-ST[u])*(c-t)));m+=dm;ph+=di;if(ph>=1)ph-=1;const h=ph<.5?ph+.5:ph+.5-1,w0=(2*ph-1-blep(ph,di)-pw*(2*h-1-blep(h,di)))*norm,w=w0-sh*(w0*w0-.333);L[i]+=w*pan;Q[i]+=w*(1-pan)}s.mp[q]=m%1}
    s.ph[q]=ph}
   if(sub>.001){const d=f*.5/sr;let ph=s.sp[j];for(let i=0;i<n;i++){ph+=d;const w=sn(ph)*sub*1.3;L[i]+=w;Q[i]+=w}s.sp[j]=ph%1}}
  const a=1-EX(-1256*2**(p[3]*6)/sr),amp=.12*(s.l??1);let l=s.f[0],r=s.f[1],env=s.e;
  for(let i=0;i<n;i++){env+=(g*1.2-env)*k;if(env>1)env=1;l+=(L[i]-l)*a;r+=(Q[i]-r)*a;L[i]=l*env*amp;Q[i]=r*env*amp}
  s.f[0]=l;s.f[1]=r;s.e=env;warm(L,n,s.w,0,p[4],sr);warm(Q,n,s.w,1,p[4],sr)
 },
 // FM Analog drifts the carrier and modulator together to preserve their ratio.
 // Feedback depends on the previous modulator sample. Mono shares the VCA state.
 FM(e,x,n){
  const{p,st:s,L,R:Q}=x,{sr,g}=e;if(g){s.n=e.ns[0];s.l=e.nt.l}if(!g&&s.e<1e-5){s.e=0;s.w.fill(0);mute(x);return}
  const inc=hz(s.n??60,e)*(1+wander(s.dr,0)*p[4]*.00058)/sr,mi=inc*2**(p[0]*4-2+p[6]*p[6]*.06),idx=p[1]*10/6.283185307,k=1-EX(-1/((g?.007:.01+p[2]*3)*sr)),amp=p[3]*.28*(s.l??1);
  const fb=p[5]*p[5]*.3,inc2=inc*2**(p[7]*p[7]*.015),wide=MIN(1,p[7]*6);let cp=s.cp,c2=s.c2,mp=s.mp,y=s.y,env=s.e;
  if(!fb&&!wide)for(let i=0;i<n;i++){cp+=inc;if(cp>=1)cp-=1;mp+=mi;if(mp>=1)mp%=1;env+=(g*1.2-env)*k;if(env>1)env=1;L[i]=sn(cp+sn(mp)*idx)*env*amp}
  else for(let i=0;i<n;i++){cp+=inc;if(cp>=1)cp-=1;c2+=inc2;if(c2>=1)c2-=1;mp+=mi;if(mp>=1)mp-=1;env+=(g*1.2-env)*k;if(env>1)env=1;
   const m=sn(mp+y*fb),l=sn(cp+m*idx)*env*amp;y=(y+m)*.5;L[i]=l;if(wide)Q[i]=l+(sn(c2+m*idx)*env*amp-l)*wide}
  s.cp=cp;s.c2=c2;s.mp=mp;s.y=y;s.e=env;warm(L,n,s.w,0,p[4],sr);
  if(wide)warm(Q,n,s.w,1,p[4],sr);else{Q.set(L);s.w[2]=s.w[0];s.w[3]=s.w[1]}
 },
 // Wavetable AA crossfades to tables with fewer harmonics as pitch rises.
 // The faster stereo voice sets the limit so neither side folds across Nyquist.
 // Analog adds common pitch wander plus per-voice tuning and cubic coloration.
 Wavetable(e,x,n){
  const{p,st:s,L,R:Q}=x,{sr,g}=e,poly=p[8]>.5;if(g)s.l=e.nt.l;voices(s,e,poly);mute(x);
  if(!g&&!x.open&&silent(s)){s.ve.fill(0);s.w.fill(0);return}
  const wd=1+wander(s.dr,0)*p[4]*.00058,ka=1-EX(-1/(.014*sr)),kr=1-EX(-1/((.015+p[2]*3)*sr)),amp=p[3]*.35*(s.l??1),dt=2**((p[1]-.5)*.24),N=2048,T=WT_NAMES.length;
  // Morph advances up to two tables from the selected table.
  const tt=R(p[5]*(T-1));s.tb=s.tb<0||Math.abs(tt-s.tb)<1e-3?tt:s.tb+(tt-s.tb)*.25;
  const pos=s.tb+p[0]*2,a=pos|0,m=pos-a,A=a%T*N,B=(a+1)%T*N,count=1+R(p[6]*6);uniGain(s,count,1);
  const vintage=p[9],aa=p[10];
  for(let i=0;i<SLOTS;i++){if(!slotEnv(s,i,ka,kr,n,vintage)){if(!x.open||i)continue;s.E.fill(0)}
   if(x.open&&!i){x.env.set(s.E);s.E.fill(1)}
   const f=hz(s.vn[i],e)*wd/sr,E=s.E;
   for(let v=0;v<UNI;v++){let u=s.g0[v];const u1=s.ug[v];if(!u&&!u1)continue;
    const q=i*UNI+v,trim=s.trim[q],bias=vintage*trim.bias,
     off=s.off[v],d=f*2**(off*p[7]*50/1200)*(vintage?1+vintage*drift(trim,e.t/sr):1),dr=d*dt,du=(u1-u)/n,dp=(s.o0[v]-off)*.7/n;let ph=s.ph[q],pr=s.pr[q],gl=1-s.o0[v]*.7;
    // Crossfade before Nyquist, using the faster stereo oscillator.
    let level=0,blend=0;
    if(aa){
     let top=MAX(d,dr)*32;
     while(level<5&&top>=.49){level++;top*=.5}
     if(level<5&&top>.39)blend=(top-.39)*10*(level?1:aa)
    }
    const bank=WT_BANK[level],next=WT_BANK[level+1],raw=level&&aa<.99999?1-aa:0;
    // Most voices stay on a single table pair for the entire block.
    if(!blend&&!raw&&!bias){
     for(let j=0;j<n;j++){
      ph+=d;if(ph>=1)ph-=1;pr+=dr;if(pr>=1)pr-=1;u+=du;gl+=dp;
      const k=E[j]*u,t=ph*N,h=t|0,v=pr*N,r=v|0;
      L[j]+=wtRead(bank,A,B,m,h,(h+1)&2047,t-h)*k*gl;
      Q[j]+=wtRead(bank,A,B,m,r,(r+1)&2047,v-r)*k*(2-gl)
     }
    }else for(let j=0;j<n;j++){ph+=d;if(ph>=1)ph-=1;pr+=dr;if(pr>=1)pr-=1;u+=du;gl+=dp;const k=E[j]*u,gr=2-gl;
     let t=ph*N,h=t|0,z=t-h,w=(h+1)&(N-1),l=wtRead(bank,A,B,m,h,w,z);
     if(blend)l+=(wtRead(next,A,B,m,h,w,z)-l)*blend;
     if(raw)l+=(wtRead(WT,A,B,m,h,w,z)-l)*raw;
     t=pr*N;h=t|0;z=t-h;w=(h+1)&(N-1);let r=wtRead(bank,A,B,m,h,w,z);
     if(blend)r+=(wtRead(next,A,B,m,h,w,z)-r)*blend;
     if(raw)r+=(wtRead(WT,A,B,m,h,w,z)-r)*raw;
     if(bias){l-=bias*l*l*l;r-=bias*r*r*r}
     L[j]+=l*k*gl;Q[j]+=r*k*gr}
    s.ph[q]=ph;s.pr[q]=pr}}
  const pt=poly?.6:1,pg0=s.pg<0?pt:s.pg,dpg=(pt-pg0)*.25/n;let pg=pg0;
  for(let i=0;i<n;i++){pg+=dpg;L[i]*=amp*pg;Q[i]*=amp*pg}
  s.pg=Math.abs(pt-pg)<1e-3?pt:pg;warm(L,n,s.w,0,p[4],sr);warm(Q,n,s.w,1,p[4],sr)
 },
 // Independent deterministic streams keep the noise stereo through the low-pass.
 Noise(e,x,n){
  const{p,st:s}=x,{sr,g}=e;if(g&&!s.g)s.e=1;s.g=g;if(s.e<1e-5){s.e=0;s.w.fill(0);s.f.fill(0);mute(x);return}
  const a=1-EX(-6.283*80*225**p[0]/sr),k=EX(-1/((.03+p[1]*5)*sr)),thru=p[3],amp=p[2]*.22;let env=s.e;
  for(let c=0;c<2;c++){const b=c?x.R:x.L;let z=s.rng[c],f=s.f[c];env=s.e;
   for(let i=0;i<n;i++){z^=z<<13;z^=z>>>17;z^=z<<5;const white=z/2147483648;f+=(white-f)*a;b[i]=(f*(1-thru)+white*thru)*env*amp;env*=k}
   s.rng[c]=z;s.f[c]=f;warm(b,n,s.w,c,.25,sr)}
  s.e=env
 },
 // Trigger each new pitch once. Short edge fades protect arbitrary slice cuts.
 // Sample position stays fractional across blocks and follows the file rate.
 Sampler(e,x,n){
  const{p,st:s,L,R:Q}=x,{sr,ns}=e,b=s.sample;mute(x);
  if(b&&e.g){let count=0;for(let j=0;j<MIN(ns.length,8);j++){const note=ns[j];let held=0;for(let h=0;h<s.count;h++)if(s.held[h]==note)held=1;
     if(!held){const v=s.voices[s.next++&7],slice=MAX(1,1+R(p[1]*31)),index=((note-48)%slice+slice)%slice,cut=p[0]>.5;v.pos=cut?Math.floor(b.left.length*index/slice):0;v.end=cut?MIN(b.left.length,Math.floor(b.left.length*(index+1)/slice)):b.left.length;v.step=b.rate/sr*(cut?1:2**((note-48)/12));v.level=e.nt.l;v.fade=0;v.active=1}
     s.held[count++]=note}s.count=count}else s.count=0;
  if(!b)return;
  for(const v of s.voices){if(!v.active)continue;const amp=v.level*p[2]*2;
   for(let i=0;i<n;i++){const j=v.pos|0;if(j+1>=v.end){v.active=0;break}const f=v.pos-j,a=MIN(1,v.fade++/(sr*.001),(v.end-v.pos)/(b.rate*.001))*amp;
    L[i]+=(b.left[j]+(b.left[j+1]-b.left[j])*f)*a;Q[i]+=(b.right[j]+(b.right[j+1]-b.right[j])*f)*a;v.pos+=v.step*(1-e.rail)}}
 },
 Drum(e,x,n){
  const{p,st:s,L,R:Q}=x,{sr,g}=e;
  // Latch the machine on a trigger. Moving Type never cuts a ringing drum.
  if(g&&!s.g){
   const model=R(p[4]*5);
   s.carry=model||s.model?L[n-1]:0;s.model=model;s.a=0;s.ph=0;s.l=e.nt.l;
   if(model){
    s.hit=R(p[0]*5);if(model==4&&s.hit==2)s.seed=0x90909;
    s.ph2=model==5||model==4&&s.hit==0?.25:0;s.ph=s.ph2;
    s.env=s.sw=s.edge=1;s.lo=s.hi=s.bp=s.ring=s.snap=0
   }
  }
  s.g=g;if(s.a==null){mute(x);return}
  if(s.model)return kitDrum(e,x,n);
  const ty=R(p[0]*5),tau=.01+p[2]*p[2]*.4*DRUM_TAIL[ty],rate=DRUM_RATE[ty],tune=2**((p[1]-.5)*2)*(1-e.rail)/sr*6.283,amp=p[3]*.8*(s.l??1),k=EX(-1/(sr*tau)),ks=EX(-rate/sr);
  let env=EX(-s.a/(sr*tau)),sw=EX(-s.a*rate/sr),ph=s.ph,w0=s.w||0,a=s.a;
  for(let i=0;i<n;i++){const t=a++/sr,w=rnd(),hp=(w-w0)*.6;w0=w;
   ph+=(ty==0?45+150*sw:ty==1?180:ty==4?90+80*sw:ty==5?520:0)*tune;
   L[i]=(ty==0?TH(SIN(ph)*2*env):ty==1?(SIN(ph)*sw+hp)*env:ty==2?hp*env:ty==3?hp*(t<.03?EX(-(t%.01)*300):env):ty==4?SIN(ph)*env:SIN(ph+3*env*SIN(ph*1.41))*env)*amp;
   env*=k;sw*=ks}
  if(s.carry){for(let i=0;i<n;i++){L[i]+=s.carry;s.carry*=s.fade}if(Math.abs(s.carry)<1e-8)s.carry=0}
  Q.set(L);s.ph=ph;s.w=w0;s.a=env<1e-5&&a>sr*.05?null:a
 },
 Drone(e,x,n){
  const{p,st:s,L,R:Q}=x,{sr,g,nt}=e,hold=p[9]>.5,on=hold||g?1:0;
  if(nt){if(g||s.to<0)s.to=e.ns[0]+R(p[0]*36)-12}else s.to=24+R(p[0]*36);
  if(!on&&s.e<1e-5){s.e=0;s.w.fill(0);mute(x);return}
  s.n=s.n<0?s.to:s.to+(s.n-s.to)*EX(-n/(.25*sr)); // Glide to the target pitch as the knob moves.
  const k=1-EX(-1/((on?.01+p[6]*p[6]*5:.02+p[7]*p[7]*8)*sr)),amp=p[8]*.24,set=DRONE[R(p[1]*6)],beat=p[2]*p[2]*40,volt=p[3],mod=p[5];
  const f=hz(s.n+MIN(0,volt-.5)*48,e)/sr,fm=MAX(0,volt-.5)*1.4,wk=MIN(1,p[4]*2),width=.5-MAX(0,p[4]-.5)*.76,norm=1-.35*wk;
  const{ph,q,a,b,D,G,dG}=s;
  for(let i=0;i<5;i++){q[i]+=(.07+.05*i*.7)*n/sr;if(q[i]>=1){q[i]%=1;a[i]=b[i];b[i]=rnd()}
   const h=q[i],u=a[i]+(b[i]-a[i])*h*h*(3-2*h); // Photocell response slowly varies gain and pitch.
   D[i]=f*2**(set[i]/12+(BEAT[i]*beat+u*mod*9)/1200);const to=1-mod*.85*(.5+.5*u),from=s.amp[i]<0?to:s.amp[i];s.amp[i]=to;G[i]=from;dG[i]=(to-from)/n}
  let env=s.e,y=s.y;
  for(let j=0;j<n;j++){env+=(on*1.2-env)*k;if(env>1)env=1;let l=0,r=0;
   for(let i=0;i<5;i++){const d=MIN(.45,D[i]*(1+fm*y));let t=ph[i]+d;if(t>=1)t-=1;ph[i]=t;let w=2*t-1-blep(t,d);
    if(wk){let h=t+width;if(h>=1)h-=1;w=(w-wk*(2*h-1-blep(h,d)))*norm}
    y=w;G[i]+=dG[i];w*=G[i];l+=w*(1-PAN[i]);r+=w*PAN[i]}
   L[j]=l*env*amp;Q[j]=r*env*amp}
  s.e=env;s.y=y;warm(L,n,s.w,0,.35,sr);warm(Q,n,s.w,1,.35,sr)
 },
 // A smoothed clock modulates pulse frequency and level. Sample-and-hold
 // changes pitch only at clock wraps, keeping the randomness tied to the clock.
 Papa(e,x,n){
  const{p,st:s,L,R:Q}=x,{sr,g,nt}=e,hold=p[8]>.5;
  if(g&&!s.g){s.a=1;s.pan=.5+rnd()*.35}s.g=g;if(g)s.n=e.ns[0];
  if(!hold&&!s.a&&s.e<1e-5){s.e=0;s.w.fill(0);mute(x);return}
  const base=40*64**p[0]*(1-e.rail)*(nt?2**((s.n-48)/12):1)/sr,ci=.2*1000**p[1]/sr,fm=p[2]*.95,am=p[3],noise=p[4],snh=p[5]*2;
  const up=1/(.0015*sr),dec=EX(-1/((.01+p[6]*p[6]*1.5)*sr)),ka=1-EX(-1/(.05*sr)),level=p[7]*.22*(nt?.l??1),soft=1-EX(-1/(.0006*sr)),lp=1-EX(-40000/sr),pan=s.pan;
  let{ph,c,r,sm,f,e:env,a}=s,step=2**(r*snh);
  for(let i=0;i<n;i++){c+=ci;if(c>=1){c-=1;r=rnd();step=2**(r*snh)}
   sm+=((c<.5?1:-1)-sm)*soft; // Smooth the square clock to avoid clicks in AM.
   const d=MIN(.45,base*step*(1+fm*sm));ph+=d;if(ph>=1)ph-=1;
   let y=(ph<.5?1:-1)+blep(ph,d)-blep((ph<.5?ph+.5:ph+.5-1),d);if(noise)y+=(rnd()-y)*noise;f+=(y*(1-am*(.5-.5*sm))-f)*lp;
   if(hold){env+=(1-env)*ka;a=0}else if(a){env+=up;if(env>=1){env=1;a=0}}else env*=dec;
   const v=f*env*level;L[i]=v*(1-pan)*2;Q[i]=v*pan*2}
  s.ph=ph;s.c=c;s.r=r;s.sm=sm;s.f=f+Z-Z;s.e=env;s.a=a;warm(L,n,s.w,0,.3,sr);warm(Q,n,s.w,1,.3,sr)
 },
 // Two-pole Polivoks-style SVF with saturating integrator and self-oscillation.
 // Filters. Polivoks deliberately injects noise and clips the band integrator.
 // Input silence alone cannot justify skipping a noisy or resonating filter.
 Polivoks(e,x,n){
  const{p,st:s}=x,fm=1024*p[6]*p[6],scale=fm?s.h[0].factor:1,N=scale*n,sr=scale*e.sr,z=s.z,k=2-p[1]*2.07,drive=1+p[2]*p[2]*10,off=TH(.15),norm=1/Math.sqrt(drive),band=p[4]>.5;
  for(let c=0;c<2;c++){const h=s.h[c],srcIn=c?e.ir:e.il,outBuf=c?x.R:x.L,v=N==n?srcIn:h.up(srcIn,n),y=N==n?outBuf:v,o=c*2,to=Math.tan(Math.PI*MIN(30*2**(p[0]*9+(c?.6:-.6)*p[3]),sr*.17)/sr),start=s.f[c]<0?to:s.f[c],df=(to-start)/N;s.f[c]=to;
   const cv=e.fast?sweepCut(e,n,sr,(c?.6:-.6)*p[3],.17,start):null;
   if(cv)s.f[c]=cv[N-1];
   let a=z[o],b=z[o+1],f=start;
   let noise=0,base=start;
   for(let i=0;i<N;i++){
    base=cv?cv[i]:base+df;f=fm?modCut(base,fm,e.external?e.external[i]:v[i]):base;
    if(N==n||!(i&1))noise=(Math.random()-.5)*1e-4;
    const u=TH(v[i]*drive+.15)-off+noise,hp=(u-(k+f)*a-b)/(1+k*f+f*f),v1=f*hp,bp=v1+a,v2=f*bp,lp=v2+b;
    a=TH((bp+v1)*.5)*2;b=lp+v2;y[i]=(band?bp*.7:lp)*norm}
   if(scale==2)h.down(outBuf,n);
   z[o]=a+Z-Z;z[o+1]=b+Z-Z}
 },
 Filter(e,x,n){
  const{p,st:s}=x,fm=1024*p[7]*p[7],hw=p[10]>.5,scale=fm||hw?s.h[0].factor:1,N=scale*n,sr=scale*e.sr,g=e.g;if(g&&!s.g)s.e=1;s.g=g;s.e*=EX(-N/(.18*sr));if(s.e<1e-6)s.e=0;
  s.dr=s.dr*.999+rnd()*.0003; // Component tolerances introduce slow drift and a small stereo offset.
  const to=Math.tan(Math.PI*MIN(30*2**(p[0]*9+s.e*p[3]*5),sr*.22)*(1+s.dr)/sr),start=s.f<0?to:s.f,df=(to-start)/N;s.f=to;
  const cv=e.fast?sweepCut(e,n,sr,s.e*p[3]*5,.22,start):null;
  if(cv)s.f=cv[N-1];
  // Nonlinear zero-delay transistor ladder (mystran method).
  // 904A matches L/R tuning, leaves more input headroom and inverts the output.
  // AC coupling in the feedback loop lets resonance thin the bass naturally.
  const ladder=p[5],head=1-.45*ladder,q=p[1]*4.3,dv=.6+p[2]*p[2]*6,
   norm=1.2/Math.sqrt(MAX(1,dv))/head*(1-.14*ladder*MAX(0,1-q*.3))*(1-2*ladder),drive=dv*head*(1+q*.25*(1-ladder)),hi=p[4]>.5,z=s.z,
   ac=s.ac,inK=115/sr,outK=22.6/sr,loopK=88.6/sr;
  if(!ladder&&s.coupled)ac.fill(0);
  s.coupled=ladder;
  for(let c=0;c<2;c++){const h=s.h[c],srcIn=c?e.ir:e.il,outBuf=c?x.R:x.L,v=N==n&&!hw?srcIn:h.up(srcIn,n),y=N==n?outBuf:v,o=c*5,m=1+(c?.006:-.006)*(1-ladder);let f=start*m,z0=z[o],z1=z[o+1],z2=z[o+2],z3=z[o+3],z4=z[o+4];
   const j=c*4;let input=ac[j],output=ac[j+1],dc=ac[j+2],tail=ac[j+3];
   if(hw){hardwareLadder(e,x,v,N,c,start*m,df*m,cv,m,fm,drive,q,hi,norm);h.down(outBuf,n);continue}
   let base=f,noise=0;
   for(let i=0;i<N;i++){
    base=cv?cv[i]*m:base+df*m;f=fm?modCut(base,fm,e.external?e.external[i]:v[i]):base;
    // AC coupling inside regeneration changes both bass phase and gain with Q.
    let src=v[i],offset=0;
    if(ladder){input+=inK*(src-input);src-=ladder*input;offset=ladder*(dc+tail)}
    if(N==n||!(i&1))noise=(Math.random()-.5)*4e-5;
    const inp=src*drive+noise,x0=(inp+z4)*.5;z4=inp; // Thermal noise seeds self-oscillation.
    const t0=tx(x0-q*(z3-offset)),t1=tx(z0),t2=tx(z1),t3=tx(z2),t4=tx(z3),a=1/(1+f*t1),bb=1/(1+f*t2),d=1/(1+f*t3),g4=1/(1+f*t4),
     f3=f*t3*g4,f2=f*t2*d*f3,f1=f*t1*bb*f2,f0=f*t0*a*f1,y3=(g4*z3+f3*d*z2+f2*bb*z1+f1*a*z0+f0*(x0+q*offset))/(1+q*f0),
     u=t0*(x0-q*(y3-offset)),y0=t1*a*(z0+f*u),y1=t2*bb*(z1+f*y0),y2=t3*d*(z2+f*y1);
    z0+=2*f*(u-y0);z1+=2*f*(y0-y1);z2+=2*f*(y1-y2);z3+=2*f*(y2-t4*y3);
    let out=hi?u-4*y0+6*y1-4*y2+y3:y3;
    if(ladder){
     dc+=loopK*(y3-dc);tail+=loopK*(y3-dc-tail);
     output+=outK*(out-output);out-=ladder*output
    }
    y[i]=out*norm}
   if(scale==2)h.down(outBuf,n);
   if(ladder){ac[j]=input+Z-Z;ac[j+1]=output+Z-Z;ac[j+2]=dc+Z-Z;ac[j+3]=tail+Z-Z}
   z[o]=z0+Z-Z;z[o+1]=z1+Z-Z;z[o+2]=z2+Z-Z;z[o+3]=z3+Z-Z;z[o+4]=z4+Z-Z}
 },
 // TPT state-variable filter. Interleave independent L/R integrators so the CPU
 // can overlap two chains of square roots and divides without changing either.
 SEM(e,x,n){
  const {p,st:s}=x,sr=e.sr*s.h[0].factor,N=n*s.h[0].factor,z=s.z,ota=p[6],skew=ota*(.1+.15*p[2]),
   damping=(1-p[1])**2,k=.105+1.895*damping-ota*p[1]*p[1]*(.042+1.55*damping),
   drive=1+4*p[2]*p[2],gain=1/Math.sqrt(drive),bias=soft(.065),
   lpMix=MIN(1,2-2*p[4]),hpMix=MIN(1,2*p[4]),band=p[5]>.5?1:0,slew=1-EX(-3300/sr);
  // SEM OTA skews the feedback loss for even harmonics. Band-pass energy
  // slowly increases damping, letting attacks ring before sustained peaks soften.
  // Both channels share this bias current to preserve the stereo image.
  const follow=ota?1-EX(-135/sr):0,depth=.85*ota*p[1];
  let load=ota?s.load:0;
  // Per-channel state: band integrator, low integrator, cutoff, biased input.
  const left=s.h[0],right=s.h[1],spread=p[3]*.28;
  const toL=e.fast&&z[2]||prewarp(p[0],-spread,sr,.16,false),
        toR=e.fast&&z[6]||(spread?prewarp(p[0],spread,sr,.16,false):toL);
  let aL=z[0],bL=z[1],fL=z[2]||toL,prevL=z[2]?z[3]:.065,
      aR=z[4],bR=z[5],fR=z[6]||toR,prevR=z[6]?z[7]:.065,m=s.band<0?band:s.band;
  // The channels may share a coefficient ramp even with different audio.
  // Their starting cutoff and spread must agree, also after a stereo sweep.
  let cvL=e.fast?sweepCut(e,n,sr,-spread,.16,fL):null,
        cvR=e.fast?(spread||fL!==fR?sweepCut(e,n,sr,spread,.16,fR,false,e.sweepR):cvL):null;

  // Check both FIR histories before upsampling changes either one. The
  // hardware model has separate integrators but shares the cutoff history.
  const fm=p[8]>0,hw=p[11]>.5,
   mono=!spread&&fL===fR&&(hw?s.hw[0]===s.hw[2]&&s.hw[1]===s.hw[3]:aL===aR&&bL===bR&&prevL===prevR)&&
    sameSamples(e.il,e.ir,n)&&left.matches(right);
  if(fm){
   cvL=fmSweep(e,x,n,0,cvL,fL,toL,slew,false);
   if(!mono)cvR=fmSweep(e,x,n,1,cvR,fR,toR,slew,false)
  }
  if(hw){
   hardwareSEM(e,x,n,mono,fm,cvL,cvR,fL,fR,toL,toR,slew,drive,gain,lpMix,hpMix,band);
   return
  }
  // Zero is a fixed point only after both integrators, ADAA and both FIRs settle.
  // Advance cutoff through rests so the next attack sees the correct coefficient.
  if(!fm&&aL===0&&bL===0&&aR===0&&bR===0&&prevL===.065&&prevR===.065&&m===band&&
     (cvL||fL===toL&&fR===toR)&&left.quiet(e.il,n)&&right.quiet(e.ir,n)){
   // With zero band energy the OTA detector decays analytically over the skipped samples.
   z[2]=cvL?cvL[N-1]:fL;z[6]=cvR?cvR[N-1]:fR;
   z[3]=z[7]=.065;s.band=m;s.load=load?load*EX(-135*N/sr)+Z-Z:0;mute(x);return
  }
  if(mono){
   const L=fm?left.o:left.up(e.il,n);
   let area=Math.sqrt(1+prevL*prevL);
   for(let j=0;j<N;j++){
    fL=cvL?cvL[j]:fL+(toL-fL)*slew;
    m+=(band-m)*slew;
    const raw=L[j]*drive+.065,S=Math.sqrt(1+raw*raw),u=(raw+prevL)/(S+area)-bias;
    prevL=raw;area=S;
    const loss=k+depth*load,bp=semBand(aL,bL,fL,loss,u,skew),lp=bL+fL*bp;
    if(ota)load+=follow*(MIN(.36,bp*bp)-load);
    aL=2*bp-aL;bL=2*lp-bL;
    const hp=hpMix?semHigh(u,lp,bp,loss,skew):0;
    L[j]=((lp*lpMix+hp*hpMix)*(1-m)+bp*m)*gain
   }
   z[0]=z[4]=aL+Z-Z;z[1]=z[5]=bL+Z-Z;z[2]=z[6]=fm?cvL[N]:fL;z[3]=z[7]=prevL;
   s.band=m;s.load=load+Z-Z;left.down(x.L,n);
   // Stereo may resume on the very next sample.
   right.copyHistory(left);
   x.R.set(x.L);return
  }
  const L=fm?left.o:left.up(e.il,n),Q=fm?right.o:right.up(e.ir,n);
  let areaL=Math.sqrt(1+prevL*prevL),areaR=Math.sqrt(1+prevR*prevR);
  for(let j=0;j<N;j++){
   fL=cvL?cvL[j]:fL+(toL-fL)*slew;
   fR=cvR?cvR[j]:fR+(toR-fR)*slew;
   m+=(band-m)*slew;
   // Biased input adds even harmonics. The rationalized ADAA difference
   // remains defined for identical samples, including digital silence.
   const rawL=L[j]*drive+.065,SL=Math.sqrt(1+rawL*rawL),uL=(rawL+prevL)/(SL+areaL)-bias,
         rawR=Q[j]*drive+.065,SR=Math.sqrt(1+rawR*rawR),uR=(rawR+prevR)/(SR+areaR)-bias;
   prevL=rawL;areaL=SL;prevR=rawR;areaR=SR;
   const loss=k+depth*load,bpL=semBand(aL,bL,fL,loss,uL,skew),lpL=bL+fL*bpL,
         bpR=semBand(aR,bR,fR,loss,uR,skew),lpR=bR+fR*bpR;
   if(ota)load+=follow*(MIN(.36,(bpL*bpL+bpR*bpR)*.5)-load);
   aL=2*bpL-aL;bL=2*lpL-bL;
   aR=2*bpR-aR;bR=2*lpR-bR;
   // Pure LP needs neither high-pass saturation nor its extra square root.
   const hpL=hpMix?semHigh(uL,lpL,bpL,loss,skew):0,
         hpR=hpMix?semHigh(uR,lpR,bpR,loss,skew):0;
   L[j]=((lpL*lpMix+hpL*hpMix)*(1-m)+bpL*m)*gain;
   Q[j]=((lpR*lpMix+hpR*hpMix)*(1-m)+bpR*m)*gain
  }
  z[0]=aL+Z-Z;z[1]=bL+Z-Z;z[2]=fm?cvL[N]:fL;z[3]=prevL;
  z[4]=aR+Z-Z;z[5]=bR+Z-Z;z[6]=fm?cvR[N]:fR;z[7]=prevR;
  s.band=m;s.load=load+Z-Z;left.down(x.L,n);right.down(x.R,n)
 },
 ZDF(e,x,n){
  // Seven f64 values per channel: four pole states, previous G, biased
  // input and its primitive. The AC return has two more values per channel.
  // ZDF saturates each pole before it drives the next. Solve resonance at
  // the current sample to keep its tuning stable as cutoff moves.
  const {p,st:s}=x,sr=e.sr*s.h[0].factor,N=n*s.h[0].factor,q=p[1]*4.24,drive=1+4*p[2]*p[2],gain=1/Math.sqrt(drive),
   comp=1+p[4]*q*.55,mode=p[5]>.5?1:0,slew=1-EX(-1800/sr),z=s.z,fb=p[6],
   lo=fb?1-EX(-145/sr):0,hi=fb?1-EX(-54000/sr):0;
  const left=s.h[0],right=s.h[1],spread=p[3]*.28;
  const toL=e.fast&&z[4]||prewarp(p[0],-spread,sr,.16,true),
        toR=e.fast&&z[11]||(spread?prewarp(p[0],spread,sr,.16,true):toL);
  let GL=z[4]||toL,GR=z[11]||toR,k=s.q<0?q:s.q,m=s.q<0?mode:s.m;
  let cvL=e.fast?sweepCut(e,n,sr,-spread,.16,GL,true):null,
        cvR=e.fast?(spread||GL!==GR?sweepCut(e,n,sr,spread,.16,GR,true,e.sweepR):cvL):null;
  const fm=p[8]>0;
  if(fm){
   cvL=fmSweep(e,x,n,0,cvL,GL,toL,slew,true);
   cvR=fmSweep(e,x,n,1,cvR,GR,toR,slew,true)
  }
  if(!z[6]){z[5]=.09;z[6]=Math.sqrt(1+.09*.09)}
  if(!z[13]){z[12]=.09;z[13]=Math.sqrt(1+.09*.09)}
  if(!fb)s.loop.fill(0);
  let dcL=s.loop[0],retL=s.loop[1],dcR=s.loop[2],retR=s.loop[3];
  // The return can outlive the ladder. Keep processing until every state is at rest.
  if(!fm&&z[0]===0&&z[1]===0&&z[2]===0&&z[3]===0&&z[5]===.09&&dcL===0&&retL===0&&
     z[7]===0&&z[8]===0&&z[9]===0&&z[10]===0&&z[12]===.09&&dcR===0&&retR===0&&
     k===q&&m===mode&&(cvL||GL===toL&&GR===toR)&&left.quiet(e.il,n)&&right.quiet(e.ir,n)){
   z[4]=cvL?cvL[N-1]:GL;z[11]=cvR?cvR[N-1]:GR;
   s.q=k;s.m=m;mute(x);return
  }

  // The two channels are independent SIMD lanes. Successive samples depend
  // on the corrected pole states, so parallelizing across time changes the loop.
  const L=fm?left.o:left.up(e.il,n),Q=fm?right.o:right.up(e.ir,n),bias=soft(.09);
  let aL=z[0],bL=z[1],dL=z[2],rL=z[3],prevL=z[5],areaL=z[6],
      aR=z[7],bR=z[8],dR=z[9],rR=z[10],prevR=z[12],areaR=z[13];
  for(let j=0;j<N;j++){
   GL=cvL?cvL[j]:GL+(toL-GL)*slew;
   GR=cvR?cvR[j]:GR+(toR-GR)*slew;
   k+=(q-k)*slew;m+=(mode-m)*slew;
   const rawL=L[j]*drive+.09+(fb?fb*.83*soft(retL):0),
         rawR=Q[j]*drive+.09+(fb?fb*.83*soft(retR):0);
   // Rationalized ADAA on the biased input, as in SEM.
   const SL=Math.sqrt(1+rawL*rawL),uL=((rawL+prevL)/(SL+areaL)-bias)*comp,
         SR=Math.sqrt(1+rawR*rawR),uR=((rawR+prevR)/(SR+areaR)-bias)*comp;
   prevL=rawL;areaL=SL;prevR=rawR;areaR=SR;

   // Keep the four TPT states in locals. Alternate independent channels
   // through the cascade so divides on one side can overlap the other.
   const HL=1-GL,AL=HL*aL,BLeft=HL*bL,DL=HL*dL,FL=HL*rL,
         HR=1-GR,AR=HR*aR,BRight=HR*bR,DR=HR*dR,FR=HR*rR;
   const tL=soft(rL),vL=soft(uL-k*tL),h1L=AL+GL*vL,wL=soft(h1L),
         tR=soft(rR),vR=soft(uR-k*tR),h1R=AR+GR*vR,wR=soft(h1R);
   const h2L=BLeft+GL*wL,yL=soft(h2L),h3L=DL+GL*yL,z3L=soft(h3L),
         h2R=BRight+GR*wR,yR=soft(h2R),h3R=DR+GR*yR,z3R=soft(h3R);

   // Newton correction at pole four. The derivative is specific to soft().
   // Keep its product order: rounding here changes high-Q feedback.
   const TL=GL*GL,derL=(1-tL*tL)*(1-vL*vL)*(1-wL*wL)*(1-yL*yL)*(1-z3L*z3L),
         TR=GR*GR,derR=(1-tR*tR)*(1-vR*vR)*(1-wR*wR)*(1-yR*yR)*(1-z3R*z3R);
   const y4L=rL+(FL+GL*z3L-rL)/(1+k*TL*TL*derL*Math.sqrt(derL)),
         y4R=rR+(FR+GR*z3R-rR)/(1+k*TR*TR*derR*Math.sqrt(derR));
   // Re-evaluate the input, then propagate the correction through local slopes.
   const y1L=AL+GL*soft(uL-k*soft(y4L)),dwL=1-wL*wL,dyL=1-yL*yL,
         y1R=AR+GR*soft(uR-k*soft(y4R)),dwR=1-wR*wR,dyR=1-yR*yR;
   const y2L=h2L+GL*dwL*Math.sqrt(dwL)*(y1L-h1L),y3L=h3L+GL*dyL*Math.sqrt(dyL)*(y2L-h2L),
         y2R=h2R+GR*dwR*Math.sqrt(dwR)*(y1R-h1R),y3R=h3R+GR*dyR*Math.sqrt(dyR)*(y2R-h2R);
   aL=2*y1L-aL;bL=2*y2L-bL;dL=2*y3L-dL;rL=2*y4L-rL;
   aR=2*y1R-aR;bR=2*y2R-bR;dR=2*y3R-dR;rR=2*y4R-rR;
   const l=y4L+(y2L-y4L)*m,r=y4R+(y2R-y4R)*m;
   // AC-coupled feedback takes the selected slope, delayed by one 4x sample.
   // Resonance always sees pole four with no extra delay.
   if(fb){
    dcL+=lo*(l-dcL);retL+=hi*(l-dcL-retL);
    dcR+=lo*(r-dcR);retR+=hi*(r-dcR-retR)
   }
   L[j]=l*gain;Q[j]=r*gain
  }
  z[0]=aL+Z-Z;z[1]=bL+Z-Z;z[2]=dL+Z-Z;z[3]=rL+Z-Z;z[5]=prevL;z[6]=areaL;
  z[7]=aR+Z-Z;z[8]=bR+Z-Z;z[9]=dR+Z-Z;z[10]=rR+Z-Z;z[12]=prevR;z[13]=areaR;
  z[4]=fm?cvL[N]:GL;z[11]=fm?cvR[N]:GR;s.q=k;s.m=m;
  s.loop[0]=dcL;s.loop[1]=retL;s.loop[2]=dcR;s.loop[3]=retR;
  left.down(x.L,n);right.down(x.R,n)
 },
 // Biased clipping adds even harmonics. Filter the bright wet signal at
 // the selected rate before decimation and mix with the equally delayed dry signal.
 Dist(e,x,n){
  const{p,st:s}=x,d=1+p[0]*30,N=n*s.h[0].factor,tone=.05+p[1]*p[1]*.9,
   a=s.h[0].factor*(e.base||2)==4?tone:1-(1-tone)**(4/((e.base||2)*s.h[0].factor)),mix=p[2],off=TH(.2),g=1/Math.sqrt(d);
  const mono=s.f[0]===s.f[1]&&sameSamples(e.il,e.ir,n)&&s.h[0].matches(s.h[1]);
  for(let c=0;c<(mono?1:2);c++){const h=s.h[c],b=h.up(c?e.ir:e.il,n);let f=s.f[c];
   for(let i=0;i<N;i++){const v=b[i];f+=((TH(v*d+.2)-off)*g-f)*a;b[i]=v+(f-v)*mix}
   s.f[c]=f+Z-Z;h.down(c?x.R:x.L,n)}
  if(mono){s.f[1]=s.f[0];s.h[1].copyHistory(s.h[0]);x.R.set(x.L)}
 },
 // Match the dry path to the first-order ADAA to prevent comb filtering.
 Saturator(e,x,n){
  const{p,st:s}=x,{sr,il,ir}=e,z=s.z,w=s.h[0].factor*sr,want=R(p[0]*3),step=n/(sr*.005);
  // Fade through dry while switching transfer curves.
  let reset=s.ty<0;if(reset)s.ty=want;else if(want!=s.ty){s.fade=MAX(0,s.fade-step);if(!s.fade){s.ty=want;reset=true}}else s.fade=MIN(1,s.fade+step);
  const ty=s.ty,[f,F]=SAT[ty],tape=ty==1,g1=32**p[1];
  let peak=0;for(let i=0;i<n;i++)peak=MAX(peak,Math.abs(il[i]),Math.abs(ir[i]));
  s.env+=(MIN(1,peak*g1)-s.env)*(1-EX(-n/(.03*sr)));
  // Loudness calibration only depends on the curve, drive and current bias.
  const b1=SAT_BIAS[ty]+(ty==0?.25*s.env:0),off1=f(b1),
   c1=!reset&&s.g===g1&&s.b===b1?s.c:satGain(ty,g1,b1),m1=p[3]*s.fade,o1=16**(p[4]-.5);
  if(reset){s.b=b1;s.off=off1;s.c=c1;z.fill(0);z[0]=z[8]=b1;z[1]=z[9]=F(b1)}
  if(s.g<0){s.g=g1;s.m=m1;s.o=o1}
  const N=s.h[0].factor*n,dg=(g1-s.g)/N,db=(b1-s.b)/N,doff=(off1-s.off)/N,dc=(c1-s.c)/N,dm=(m1-s.m)/N,d_o=(o1-s.o)/N;
  const ke=1-EX(-6.283*3000/w),kh=1-EX(-6.283*110/w),kl=1-EX(-6.283*35/w),kd=6.283*8/w,kt=1-EX(-6.283*800/w),lo=10**((.5-p[2])*.6),hi=10**((p[2]-.5)*.6);
  // A centered drum can share the entire ADAA solve after both tails match.
  let mono=z[16]===z[17]&&sameSamples(il,ir,n)&&s.h[0].matches(s.h[1]);
  if(mono)for(let i=0;i<8;i++)if(z[i]!==z[i+8]){mono=false;break}
  for(let c=0;c<(mono?1:2);c++){const h=s.h[c],buf=h.up(c?ir:il,n),o=c*8;
   let u1=z[o],F1=z[o+1],pre=z[o+2],de=z[o+3],bh=z[o+4],bl=z[o+5],d0=z[o+6],tl=z[o+7],v1=z[16+c],g=s.g,b=s.b,of=s.off,k=s.c,m=s.m,out=s.o;
   for(let i=0;i<N;i++){g+=dg;b+=db;of+=doff;k+=dc;m+=dm;out+=d_o;const v=buf[i];let a=v;
    if(tape){pre+=(v-pre)*ke;a=2*v-pre} // Tape pre-emphasis drives highs harder before complementary de-emphasis.
    const u=a*g+b,Fu=ty<2?SOFT[1](u):ty==2?SAT[2][1](u):SAT[3][1](u),du=u-u1;
    // Near equal inputs subtracting primitives loses significant digits.
    // The midpoint transfer supplies the smooth small-interval limit.
    const mid=(u+u1)*.5;
    let y=((du>1e-4||du<-1e-4?(Fu-F1)/du:ty<2?soft(mid):ty==2?SAT[2][0](mid):SAT[3][0](mid))-of)*k;u1=u;F1=Fu;
    if(tape){y=(y+(1-ke)*de)/(2-ke);de+=(y-de)*ke;bh+=(y-bh)*kh;bl+=(y-bl)*kl;y+=(bh-bl)*.3} // head bump
    y-=d0;d0+=y*kd;tl+=(y-tl)*kt;y=tl*lo+(y-tl)*hi;
    const dry=(v+v1)*.5;v1=v;buf[i]=(dry+(y-dry)*m)*out}
   h.down(c?x.R:x.L,n);
   z[o]=u1;z[o+1]=F1;z[o+2]=pre+Z-Z;z[o+3]=de+Z-Z;z[o+4]=bh+Z-Z;z[o+5]=bl+Z-Z;z[o+6]=d0+Z-Z;z[o+7]=tl+Z-Z;z[16+c]=v1}
  // Restore both FIR tails, all eight nonlinear and tone states, and the dry delay.
  // A stereo transient in the next block must see exactly the same past.
  if(mono){s.h[1].copyHistory(s.h[0]);z.copyWithin(8,0,8);z[17]=z[16];x.R.set(x.L)}
  s.g=g1;s.b=b1;s.off=off1;s.c=c1;s.m=m1;s.o=o1
 },
 // Relative envelope differences track transients. A 12 ms hold prevents bass ripple.
 TransientShaper(e,x,n){
  const{p,st:s,L,R:Q}=x,{sr,il,ir}=e,atk=p[0]*2-1,sus=p[1]*2-1,rise=1-EX(-1/((.004+p[2]*p[2]*.1)*sr)),rel=EX(-1/(.05*sr)),tail=EX(-1/(.35*sr)),sm=1-EX(-1/(.0007*sr)),H=sr*.012|0,o1=16**(p[3]-.5);
  let{pk,hold,lag,long,g}=s,o=s.o<0?o1:s.o;const d=(o1-o)/n;s.o=o1;
  for(let k=0;k<n;k++){const al=il[k],ar=ir[k],a=MAX(Math.abs(al),Math.abs(ar));
   if(a>=pk){pk=a;hold=H}else if(hold)hold--;else pk*=rel;
   if(pk<lag)lag=pk;else lag+=(pk-lag)*rise;
   long=MAX(pk,long*tail);
   const t=atk*(pk-lag)/(pk+.003),u=sus*(long-pk)/(long+.003);
   g+=((t>0?1+3*t:1/(1-3*t))*(u>0?1+3*u:1/(1-3*u))-g)*sm;o+=d;L[k]=al*g*o;Q[k]=ar*g*o}
  s.pk=pk+Z-Z;s.hold=hold;s.lag=lag+Z-Z;s.long=long+Z-Z;s.g=g;s.e=g
 },
 // Differences of two one-poles split three bands that sum back to the input.
 // Ramp gains independently so moving a band never resets its filter history.
 EQ(e,x,n){
  const{p,st:s}=x,{sr}=e,G=s.g??=Float64Array.of(p[0]*2,p[1]*2,p[2]*2),low=1-EX(-1570/sr),high=1-EX(-18850/sr),sm=1-EX(-n/(.015*sr));
  const a0=G[0],a1=G[1],a2=G[2];for(let j=0;j<3;j++)G[j]+=(p[j]*2-G[j])*sm;
  const d0=(G[0]-a0)/n,d1=(G[1]-a1)/n,d2=(G[2]-a2)/n;
  for(let c=0;c<2;c++){const v=c?e.ir:e.il,y=c?x.R:x.L;let l=s.l[c],h=s.h[c],g0=a0,g1=a1,g2=a2;
   for(let i=0;i<n;i++){const u=v[i];l+=(u-l)*low;h+=(u-h)*high;g0+=d0;g1+=d1;g2+=d2;y[i]=l*g0+(h-l)*g1+(u-h)*g2}
   s.l[c]=l+Z-Z;s.h[c]=h+Z-Z}
 },
 Echo(e,x,n){
  const{p,st:s,L,R:Q}=x,{sr,il,ir}=e,{N}=s,[A,B]=s.d;
  const target=p[1]>.5?ECHO_DIV[R(p[0]*10)]*60/e.bpm/4*sr:echoSamples(p[0])*(e.base==1?.5:1);
  s.t=s.t<0?target:target+(s.t-target)*EX(-n/(.035*sr));
  const ph=(e.t+n)*.23/sr,depth=p[5]*sr*.002,e0=MIN(N-2,MAX(1,s.t+sn(ph)*depth)),e1=MIN(N-2,MAX(1,s.t+sn(ph+.25)*depth));
  let d0=s.d0<0?e0:s.d0,d1=s.d1<0?e1:s.d1,i=s.i;const s0=(e0-d0)/n,s1=(e1-d1)/n;s.d0=e0;s.d1=e1;
  const lc=1-EX(-6.283*20*100**p[3]/sr),hc=1-EX(-6.283*500*36**p[4]/sr),fb=.94*p[2],cross=p[6];wetDry(s,p[7],n);const{w1,y1,dw,dd}=s;
  let wet=s.wet,dry=s.dry,h0=s.hp[0],h1=s.hp[1],l0=s.lp[0],l1=s.lp[1];
  for(let k=0;k<n;k++){if(++i==N)i=0;d0+=s0;d1+=s1;wet+=dw;dry+=dd;
   const l=readDelay(A,i,N,d0),r=readDelay(B,i,N,d1),al=il[k],ar=ir[k];
   h0+=(l-h0)*lc;h1+=(r-h1)*lc;l0+=(l-h0-l0)*hc;l1+=(r-h1-l1)*hc;
   A[i]=TH(al+(l0*(1-cross)+l1*cross)*fb)+Z-Z;B[i]=TH(ar+(l1*(1-cross)+l0*cross)*fb)+Z-Z;
   L[k]=al*dry+l*wet;Q[k]=ar*dry+r*wet}
  s.i=i;s.wet=w1;s.dry=y1;s.hp[0]=h0+Z-Z;s.hp[1]=h1+Z-Z;s.lp[0]=l0+Z-Z;s.lp[1]=l1+Z-Z
 },
 // Modulation effects ramp delay or all-pass coefficients in sample time.
 // Phase belongs to the effect, so changing Rate keeps the wet signal continuous.
 Chorus(e,x,n){
  const{p,st:s,L,R:Q}=x,{sr,il,ir}=e,{N}=s,[A,B]=s.d;
  // Accumulated phase keeps delay continuous when rate changes.
  s.ph=(s.ph+(.08+p[0]*p[0]*4)*n/sr)%1;const depth=p[1]*sr*.012,base=sr*.012,e0=base+depth*(.5+.5*sn(s.ph-p[2]*.25)),e1=base+depth*(.5+.5*sn(s.ph+p[2]*.25));
  let d0=s.d0<0?e0:s.d0,d1=s.d1<0?e1:s.d1,i=s.i;const s0=(e0-d0)/n,s1=(e1-d1)/n;s.d0=e0;s.d1=e1;
  wetDry(s,p[3],n);const{w1,y1,dw,dd}=s;let wet=s.wet,dry=s.dry;
  for(let k=0;k<n;k++){if(++i==N)i=0;d0+=s0;d1+=s1;wet+=dw;dry+=dd;const al=il[k],ar=ir[k];A[i]=al;B[i]=ar;
   L[k]=al*dry+readDelay(A,i,N,d0)*wet;Q[k]=ar*dry+readDelay(B,i,N,d1)*wet}
  s.i=i;s.wet=w1;s.dry=y1
 },
 Flanger(e,x,n){
  const{p,st:s,L,R:Q}=x,{sr,il,ir}=e,{N}=s,[A,B]=s.d;
  s.ph=(s.ph+(.08+p[0]*p[0]*4)*n/sr)%1;const e0=sr*(.001+p[1]*.006*(.5+.5*sn(s.ph)));
  let d0=s.d0<0?e0:s.d0,i=s.i;const s0=(e0-d0)/n,fb=p[2]*.82;s.d0=e0;
  wetDry(s,p[3],n);const{w1,y1,dw,dd}=s;let wet=s.wet,dry=s.dry;
  for(let k=0;k<n;k++){if(++i==N)i=0;d0+=s0;wet+=dw;dry+=dd;const al=il[k],ar=ir[k],l=readDelay(A,i,N,d0),r=readDelay(B,i,N,d0);
   A[i]=TH(al+l*fb)+Z-Z;B[i]=TH(ar+r*fb)+Z-Z;L[k]=al*dry+l*wet;Q[k]=ar*dry+r*wet}
  s.i=i;s.wet=w1;s.dry=y1
 },
 Phaser(e,x,n){
  const{p,st:s}=x,{sr}=e,z=s.z;s.ph=(s.ph+(.05+p[0]*p[0]*4)*n/sr)%1;
  const t=Math.tan(Math.PI*MIN(sr*.4,60*2**(p[1]*5)*(.2+1.8*(.5+.5*sn(s.ph))))/sr),to=(1-t)/(1+t),start=s.a<-1?to:s.a,da=(to-start)/n;s.a=to;
  wetDry(s,p[3],n);const{w1,y1,dw,dd}=s,fb=p[2]*.78;
  for(let c=0;c<2;c++){const v=c?e.ir:e.il,y=c?x.R:x.L,o=c*6;let a=start,wet=s.wet,dry=s.dry,f=s.f[c];
   for(let k=0;k<n;k++){a+=da;wet+=dw;dry+=dd;let u=v[k]+f*fb;for(let j=o;j<o+6;j++){const q=z[j]-a*u;z[j]=u+a*q;u=q}f=u;y[k]=v[k]*dry+u*wet}
   s.f[c]=f+Z-Z;for(let j=o;j<o+6;j++)z[j]=z[j]+Z-Z}
  s.wet=w1;s.dry=y1
 },
 Delay(e,x,n){
  const s=x.st,ty=R(x.p[3]*3),a=x.p[4];
  if(s.ty<0)s.ty=ty;
  if(s.ty!=ty&&!s.fade){
   s.ty=ty;s.mem.fill(0);s.pre.fill(0);s.f.fill(0);s.motor=s.x=s.lag=s.age=0;s.changed=true
  }
  if(!a&&x.p[5]<=.5&&s.motor&&Math.abs(s.motor-s.lag)>.01){
   s.old=s.motor;s.motor=s.lag;s.x=1
  }
  if(!x.p[5]&&s.pedal)s.pre.fill(0);
  s.pedal=x.p[5];
  if(s.ty||a||x.p[5]||s.changed||!Number.isInteger(s.lag)||s.x>0&&!Number.isInteger(s.old))colourDelay(e,x,n);
  else K.plainDelay(e,x,n);
  if(s.ty!=ty||s.fade<1)fadeType(e,x,n,ty)
 },
 plainDelay(e,x,n){
  const{p,st:s,L,R:Q}=x,{sr,il,ir}=e,{N}=s,[A,B]=s.d;
  const lag=MIN(N-1,Math.floor((1+R(p[0]*7))*15/e.bpm*sr));if(!s.lag)s.lag=lag;
  if(lag!=s.lag&&s.x<=0){s.old=s.lag;s.lag=lag;s.x=1} // Crossfade time changes to avoid clicks.
  const step=1/(.02*sr),fb=p[1]*.95,mix=p[2],k1=.35;let i=s.i,f0=s.f[0],f1=s.f[1],xf=s.x;
  for(let k=0;k<n;k++){if(++i==N)i=0;let j=i-s.lag;if(j<0)j+=N;let l=A[j],r=B[j];
   if(xf>0){let q=i-s.old;if(q<0)q+=N;l+=(A[q]-l)*xf;r+=(B[q]-r)*xf;xf-=step}
   f0+=(l-f0)*k1;f1+=(r-f1)*k1;const al=il[k],ar=ir[k];A[i]=TH((al+ar)*.5+f1*fb)+Z-Z;B[i]=f0*fb+Z-Z;L[k]=al+l*mix;Q[k]=ar+r*mix}
  s.i=i;s.f[0]=f0+Z-Z;s.f[1]=f1+Z-Z;s.x=xf;s.motor=s.lag
 },
 Reverb(e,x,n){
  const s=x.st,ty=R(x.p[3]*5);
  if(s.ty<0)s.ty=ty;
  if(s.ty!=ty&&!s.fade){
   s.ty=ty;s.lp.fill(0);s.drift.fill(0);
   if(!ty){for(const b of s.d)b.fill(0)}
   else if(ty<4)s.tank.reset();else s.conv.reset()
  }
  if(!s.ty){
   if(x.p[4])driftReverb(e,x,n);else K.plainReverb(e,x,n)
  }else if(s.ty<4)s.tank.run(e,x,n);
  else s.conv.run(e,x,n);
  if(s.ty!=ty||s.fade<1)fadeType(e,x,n,ty)
 },
 // Eight delay lines with a Householder reflection: subtract twice the mean.
 // Unroll to keep indices and damping states local. Preserve summation order
 // and f32 writes because the feedback magnifies rounding over long tails.
 plainReverb(e,x,n){
  const{p,st:s,L,R:Q}=x,{il,ir}=e,{d,i,lp}=s,c=.8-p[1]*.7,fb=.7+p[0]*.28,mix=p[2];
  const d0=d[0],n0=d0.length;let i0=i[0],l0=lp[0];
  const d1=d[1],n1=d1.length;let i1=i[1],l1=lp[1];
  const d2=d[2],n2=d2.length;let i2=i[2],l2=lp[2];
  const d3=d[3],n3=d3.length;let i3=i[3],l3=lp[3];
  const d4=d[4],n4=d4.length;let i4=i[4],l4=lp[4];
  const d5=d[5],n5=d5.length;let i5=i[5],l5=lp[5];
  const d6=d[6],n6=d6.length;let i6=i[6],l6=lp[6];
  const d7=d[7],n7=d7.length;let i7=i[7],l7=lp[7];
  for(let k=0;k<n;k++){const al=il[k],ar=ir[k];
   l0+=(d0[i0]-l0)*c;l1+=(d1[i1]-l1)*c;
   l2+=(d2[i2]-l2)*c;l3+=(d3[i3]-l3)*c;
   l4+=(d4[i4]-l4)*c;l5+=(d5[i5]-l5)*c;
   l6+=(d6[i6]-l6)*c;l7+=(d7[i7]-l7)*c;
   const m=l0*.25+l1*.25+l2*.25+l3*.25+l4*.25+l5*.25+l6*.25+l7*.25;
   d0[i0]=(l0-m)*fb+al*.5+Z-Z;if(++i0==n0)i0=0;
   d1[i1]=(l1-m)*fb+ar*.5+Z-Z;if(++i1==n1)i1=0;
   d2[i2]=(l2-m)*fb+al*.5+Z-Z;if(++i2==n2)i2=0;
   d3[i3]=(l3-m)*fb+ar*.5+Z-Z;if(++i3==n3)i3=0;
   d4[i4]=(l4-m)*fb+al*.5+Z-Z;if(++i4==n4)i4=0;
   d5[i5]=(l5-m)*fb+ar*.5+Z-Z;if(++i5==n5)i5=0;
   d6[i6]=(l6-m)*fb+al*.5+Z-Z;if(++i6==n6)i6=0;
   d7[i7]=(l7-m)*fb+ar*.5+Z-Z;if(++i7==n7)i7=0;
   L[k]=al+((l0-l2+l4-l6)*.6-al)*mix;Q[k]=ar+((l1-l3+l5-l7)*.6-ar)*mix}
  i[0]=i0;lp[0]=l0;i[1]=i1;lp[1]=l1;
  i[2]=i2;lp[2]=l2;i[3]=i3;lp[3]=l3;
  i[4]=i4;lp[4]=l4;i[5]=i5;lp[5]=l5;
  i[6]=i6;lp[6]=l6;i[7]=i7;lp[7]=l7;
 },
 // Shimmer feeds an octave-shifted mono return into the stereo network.
 // Individual line gains compensate for unequal trip times at a common RT60.
 Shimmer(e,x,n){
  const{p,st:s,L,R:Q}=x,{sr,il,ir}=e,{d,i,lp,g,b}=s;
  // Snapshot gains before updating the next block, as in existing patches.
  const d0=d[0],n0=d0.length,g0=g[0];let i0=i[0],l0=lp[0];
  const d1=d[1],n1=d1.length,g1=g[1];let i1=i[1],l1=lp[1];
  const d2=d[2],n2=d2.length,g2=g[2];let i2=i[2],l2=lp[2];
  const d3=d[3],n3=d3.length,g3=g[3];let i3=i[3],l3=lp[3];
  const d4=d[4],n4=d4.length,g4=g[4];let i4=i[4],l4=lp[4];
  const d5=d[5],n5=d5.length,g5=g[5];let i5=i[5],l5=lp[5];
  const d6=d[6],n6=d6.length,g6=g[6];let i6=i[6],l6=lp[6];
  const d7=d[7],n7=d7.length,g7=g[7];let i7=i[7],l7=lp[7];
  if(s.rk!==p[0]){s.rk=p[0];const rt=40**p[0];for(let j=0;j<8;j++)g[j]=10**(-3*d[j].length/(rt*sr))}
  const damp=.9-p[1]*.75,gin=Math.sqrt(1-g[3]**2);wetDry(s,p[4],n);const{w1,y1,dw,dd}=s,B=b.length,W=sr*.09,up=p[2]*1.2,dp=p[3]*sr*.001;
  const h0=e.t*.11/sr%1,h1=e.t*.18/sr%1,h2=e.t*.25/sr%1,h3=e.t*.32/sr%1;
  const m0=d[0].length-1-dp*(2-4*Math.abs(h0-.5)),m1=d[1].length-1-dp*(2-4*Math.abs(h1-.5)),m2=d[2].length-1-dp*(2-4*Math.abs(h2-.5)),m3=d[3].length-1-dp*(2-4*Math.abs(h3-.5));
  let wet=s.wet,dry=s.dry,wp=s.w,ph=s.ph,sa=s.a,sc=s.c;
  for(let k=0;k<n;k++){wet+=dw;dry+=dd;
   l0+=(readDelay(d0,i0,n0,m0)-l0)*damp;l1+=(readDelay(d1,i1,n1,m1)-l1)*damp;
   l2+=(readDelay(d2,i2,n2,m2)-l2)*damp;l3+=(readDelay(d3,i3,n3,m3)-l3)*damp;
   l4+=(d4[i4]-l4)*damp;l5+=(d5[i5]-l5)*damp;
   l6+=(d6[i6]-l6)*damp;l7+=(d7[i7]-l7)*damp;
   const m=l0*.25+l1*.25+l2*.25+l3*.25+l4*.25+l5*.25+l6*.25+l7*.25;
   const wl=(l0-l2+l4-l6)*.7,wr=(l1-l3+l5-l7)*.7;
   // Limit bass and treble buildup in the octave feedback loop.
   if(++wp==B)wp=0;b[wp]=(wl+wr)*.5;ph+=1-1/W;if(ph>=1)ph-=1;const a=.5-.5*sn(ph+.25);
   const oct=readDelay(b,wp,B,2+ph*W)*a+readDelay(b,wp,B,2+(ph<.5?ph+.5:ph+.5-1)*W)*(1-a);
   sa+=(oct-sa)*.3;sc+=(sa-sc)*.015;const fb=TH((sa-sc)*up),al=il[k],ar=ir[k];
   d0[i0]=(l0-m)*g0+(al+fb)*gin+Z-Z;if(++i0==n0)i0=0;
   d1[i1]=(l1-m)*g1+(ar+fb)*gin+Z-Z;if(++i1==n1)i1=0;
   d2[i2]=(l2-m)*g2+(al+fb)*gin+Z-Z;if(++i2==n2)i2=0;
   d3[i3]=(l3-m)*g3+(ar+fb)*gin+Z-Z;if(++i3==n3)i3=0;
   d4[i4]=(l4-m)*g4+(al+fb)*gin+Z-Z;if(++i4==n4)i4=0;
   d5[i5]=(l5-m)*g5+(ar+fb)*gin+Z-Z;if(++i5==n5)i5=0;
   d6[i6]=(l6-m)*g6+(al+fb)*gin+Z-Z;if(++i6==n6)i6=0;
   d7[i7]=(l7-m)*g7+(ar+fb)*gin+Z-Z;if(++i7==n7)i7=0;
   const side=(wl-wr)*(p[5]-.5);L[k]=al*dry+(wl+side)*wet;Q[k]=ar*dry+(wr-side)*wet}
  i[0]=i0;lp[0]=l0;i[1]=i1;lp[1]=l1;
  i[2]=i2;lp[2]=l2;i[3]=i3;lp[3]=l3;
  i[4]=i4;lp[4]=l4;i[5]=i5;lp[5]=l5;
  i[6]=i6;lp[6]=l6;i[7]=i7;lp[7]=l7;
  s.w=wp;s.ph=ph;s.a=sa+Z-Z;s.c=sc+Z-Z;s.wet=w1;s.dry=y1
 },
 PitchShift(e,x,n){
  const{p,st:s,L,R:Q}=x,{sr,il,ir}=e,{N}=s,[A,B]=s.d;
  // Half-grain spacing keeps the two read windows complementary.
  const ratio=2**((R(p[0]*48)-24+(p[1]-.5)*2)/12),W=sr*(.02+p[2]*.08),step=(1-ratio)/W,mix=p[3];let i=s.i,ph=ratio==1?.5:s.ph;
  for(let k=0;k<n;k++){if(++i==N)i=0;const al=il[k],ar=ir[k];A[i]=al;B[i]=ar;
   if(ratio!=1){ph=ph+step+1;if(ph>=1)ph-=1}const h=ph<.5?ph+.5:ph+.5-1,a=.5-.5*sn(ph+.25),d0=2+ph*W,d1=2+h*W;
   L[k]=al+(readDelay(A,i,N,d0)*a+readDelay(A,i,N,d1)*(1-a)-al)*mix;Q[k]=ar+(readDelay(B,i,N,d0)*a+readDelay(B,i,N,d1)*(1-a)-ar)*mix}
  s.i=i;s.ph=ph
 },
 TimeWarp(e,x,n){
  const{p,st:s,L,R:Q}=x,{sr,il,ir}=e,{N}=s,[A,B]=s.d,c=x.n.curve;
  const len=4<<R(p[0]*3),cyc=len*15/e.bpm*sr,scale=p[1]*cyc,fade=(.001+p[3]*.03)*sr,sm=1-EX(-1/((.0005+p[3]*.01)*sr)),dp=e.bpm/15/sr,thr=sr*.002,depth=p[2],mix=p[4];
  let i=s.i,last=-1,j0=0,j1=0;
  for(let k=0;k<n;k++){if(++i==N)i=0;A[i]=il[k];B[i]=ir[k];
   const q=(e.pos+k*dp)/len%1*32,j=q|0,dl=MIN(N-2,curveAt(c[0],j,q-j)*scale);
   if(j!=last){last=j;j0=jumpAt(c[0],j)*scale>thr;j1=jumpAt(c[0],j+1)*scale>thr}
   // Fade around known jumps so the old head misses the next attack.
   let win=1;if(j0)win=MIN(1,(q-j)*cyc/32/fade);if(j1)win=MIN(win,(j+1-q)*cyc/32/fade);
   if(win>.1&&s.dl>=0&&Math.abs(dl-s.dl)>thr){s.od=s.dl;s.x=1} // Crossfade live curve edits.
   s.dl=dl;s.x=MAX(0,s.x-1/fade);
   const vt=1+(curveAt(c[1],j,q-j)-1)*depth;if(s.vol<0)s.vol=vt;s.vol+=(vt-s.vol)*sm;
   for(let ch=0;ch<2;ch++){const d=ch?B:A,v=ch?ir[k]:il[k];let w=readDelay(d,i,N,dl);if(s.x)w+=(readDelay(d,i,N,s.od)-w)*s.x;(ch?Q:L)[k]=v+(w*s.vol*win-v)*mix}}
  s.i=i
 },
 // Capture from the trigger onwards. Downward pitch keeps reads behind writes.
 BeatRepeat(e,x,n){
  const{p,st:s,L,R:Q}=x,{sr,il,ir,pos}=e,{N,z}=s,[A,B]=s.d,S=sr*15/e.bpm,dp=1/S,last=pos+(n-1)*dp;
  const iv=BR_IV[R(p[1]*6)],off=R(p[2]*15)%iv,gate=BR_GATE[R(p[3]*11)]*S,gi=R(p[4]*12),mode=R(p[12]*2),vol=p[13]*2,hold=p[15]>.5;
  // Offset of the first sample to capture in this block.
  let trig=-1;const k=Math.floor((last-off)/iv),gk=Math.floor(last/BR_GRID[gi]);
  if(hold){if(!s.held&&gk!==s.gk){trig=MAX(0,MIN(n-1,Math.ceil((gk*BR_GRID[gi]-pos)*S)));s.held=1}}
  else{if(s.held){s.held=0;s.stop=1}
   if(k!==s.k&&hash(k*7.13+x.id*.37)<p[0])trig=MAX(0,MIN(n-1,Math.ceil((k*iv+off-pos)*S)))}
  s.k=k;s.gk=gk;
  const F=sr*.0015,st=1/(sr*.002),kc=EX(-1/(sr*.001)),f0=s.fm??p[9],df=(p[9]-f0)/n,run=f0||p[9];s.fm=p[9];
  // Second-order high-pass and low-pass filters span width octaves around freq.
  const fc=50*360**p[10],half=(.4+p[11]*7.6)/2,gh=Math.tan(Math.PI*MIN(sr*.2,fc*2**-half)/sr),gl=Math.tan(Math.PI*MIN(sr*.22,fc*2**half)/sr),
   dh=1/(1+1.414*gh+gh*gh),dl=1/(1+1.414*gl+gl*gl);
  let{dg,wg,c0,c1,l0,l1}=s,fm=f0;
  for(let q=0;q<n;q++){
   // Fade the previous slice briefly on interruption or restart.
   if(q==trig){c0+=l0;c1+=l1;l0=l1=0;wg=mode==2?1:0;s.on=1;s.stop=0;s.t=s.u=s.rep=s.gt=0;s.end=hold?Infinity:gate;repeatSlice(s,p,gi,S);repeatTune(s,p,vol)}
   else if(s.on&&(s.stop||s.t>=s.end)){c0+=l0;c1+=l1;l0=l1=0;s.on=0;s.stop=0;wg=0}
   const al=il[q],ar=ir[q];let w0=0,w1=0,dry=mode==2?0:1;
   if(s.on){
    if(s.t<N){A[s.t]=al;B[s.t]=ar}
    if(s.u>=s.len){s.u-=s.len;s.rep++;if(gi!==s.gi||s.t-s.gt>=BR_REGRID[R(p[6]*4)]*S){s.gt=s.t;repeatSlice(s,p,gi,S)}repeatTune(s,p,vol)}
    const play=mode==2||s.rep>0;wg+=MAX(-st,MIN(st,(play?1:0)-wg));
    if(play&&mode==1)dry=0;
    if(wg>0){
     const a=MAX(0,MIN(1,s.u/F,(s.len-s.u)/F,(s.end-s.t)/F)),g=a*a*(3-2*a)*wg*s.amp,r=s.u*s.ratio,i=r|0,f=r-i,j=i+1<N?i+1:i,m=j>s.t?i:j;
     w0=(A[i]+(A[m]-A[i])*f)*g;w1=(B[i]+(B[m]-B[i])*f)*g}
    s.t++;s.u++}
   l0=w0;l1=w1;w0+=c0;w1+=c1;c0*=kc;c1*=kc;
   if(run){fm+=df;
    for(let c=0;c<2;c++){const o=c*4,v=c?w1:w0;
     let hp=(v-(1.414+gh)*z[o]-z[o+1])*dh,a=gh*hp,bp=a+z[o];z[o]=bp+a;let b=gh*bp;z[o+1]+=2*b;
     const hi=hp;hp=(hi-(1.414+gl)*z[o+2]-z[o+3])*dl;a=gl*hp;bp=a+z[o+2];z[o+2]=bp+a;b=gl*bp;const lp=b+z[o+3];z[o+3]=lp+b;
     if(c)w1+=(lp-w1)*fm;else w0+=(lp-w0)*fm}
   }
   dg+=MAX(-st,MIN(st,dry-dg));L[q]=al*dg+w0;Q[q]=ar*dg+w1}
  for(let i=0;i<8;i++)z[i]=z[i]+Z-Z;
  s.dg=dg;s.wg=wg;s.c0=c0+Z-Z;s.c1=c1+Z-Z;s.l0=l0;s.l1=l1;s.e=s.t/S;s.a=s.on
 },
 // Track peaks every sample, evaluate the dB gain law every eight and smooth
 // the gain between evaluations. Both channels share gain to preserve imaging.
 Compressor(e,x,n){
  const{p,st:s,L,R:Q}=x,{sr,il,ir}=e;let key;for(const c of x.in)if(c.kind=='Follow')key=c; // A Follow input supplies the sidechain.
  const at=1-EX(-1/(.0001*1000**p[2]*sr)),rl=1-EX(-1/(.01*100**p[3]*sr)),slope=1-1/(1+p[1]*p[1]*19);let env=s.env,g=s.k;
  for(let k=0;k<n;k++){const al=il[k],ar=ir[k],a=key?Math.abs(key.v):MAX(Math.abs(al),Math.abs(ar));env+=(a-env)*(a>env?at:rl);
   if(!(s.c++&7)){const gr=MAX(0,20*Math.log10(env+1e-9)-(p[0]*60-60))*slope;s.to=1+(10**((p[4]*24-gr)/20)-1)*p[5];s.e=MIN(1,gr/24)}
   g+=(s.to-g)*.25;L[k]=al*g;Q[k]=ar*g}
  s.env=env+Z-Z;s.k=g
 },
 Utility(e,x,n){
  const{p,st:s,L,R:Q}=x,{il,ir}=e,gain=p[0]*2,m1=p[1]*gain,s1=p[2]*gain,onL=p[3]>.5,onR=p[4]>.5;s.m??=m1;s.s??=s1;
  let m=s.m,q=s.s;const dm=(m1-m)/n,ds=(s1-q)/n;
  for(let k=0;k<n;k++){m+=dm;q+=ds;const a=(il[k]+ir[k])*m,b=(il[k]-ir[k])*q;L[k]=onL?a+b:0;Q[k]=onR?a-b:0}
  s.m=m1;s.s=s1
 },
 Pan(e,x,n){
  const{p,st:s,L,R:Q}=x,{il,ir}=e,a=p[0]*Math.PI/2,l1=Math.SQRT2*Math.cos(a),r1=Math.SQRT2*SIN(a);
  let l=s.l??l1,r=s.r??r1;const dl=(l1-l)/n,dr=(r1-r)/n;
  for(let k=0;k<n;k++){l+=dl;r+=dr;L[k]=il[k]*l;Q[k]=ir[k]*r}
  s.l=l1;s.r=r1
 },
 Mixer(e,x){x.L.set(e.il);x.R.set(e.ir)},
 // ADSR Circuit models capacitor charge in both normal and Hi-Res modes.
 // Residual charge speeds up retriggers and lowers the peak. Level-dependent
 // attack and release soften repeated notes without changing the note gate.
 ADSR(e,x,n){
  const{p,st:s}=x,{sr,g}=e;const c=p[5];s.e??=0;
  if(g&&!s.g){s.a=1;s.charge=s.e}s.g=g;
  x.detail=p[6]>.5;if(x.detail)return detailADSR(x,n,sr,g,c);
  if(c){
   const rem=(s.charge||0)*c,peak=1-.035*rem,
    up=(1+.22*rem)/((.001+p[0]*p[0]*4)*sr),dn=1-EX(-(3+1.6*c)/((.005+p[1]*p[1]*4)*sr));
   if(!g){s.a=0;s.e*=EX(-(3+1.5*c)*n/((.005+p[3]*p[3]*6)*(1+.18*c*s.e)*sr))}
   else for(let j=0;j<n;j++)if(s.a){
    s.e+=up*(1+c*(1.12-1.8*s.e));if(s.e>=peak){s.e=peak;s.a=0}
   }else s.e+=(p[2]-s.e)*dn;
   x.v=s.e*(p[4]*2-1);return
  }
  if(!g){s.a=0;s.e*=EX(-3*n/((.005+p[3]*p[3]*6)*sr))}
  else{const up=1/((.001+p[0]*p[0]*4)*sr),k=1-EX(-3/((.005+p[1]*p[1]*4)*sr));for(let i=0;i<n;i++)if(s.a){s.e+=up;if(s.e>=1){s.e=1;s.a=0}}else s.e+=(p[2]-s.e)*k}
  x.v=s.e*(p[4]*2-1)
 },
 Follow(e,x,n){
  const{p,st:s}=x,{sr,il,ir}=e,m=.5+p[2]*5,up=1-EX(-1/((.001+p[0]*p[0]*.5)*sr)),dn=1-EX(-1/((.001+p[1]*p[1]*2)*sr));let v=s.e??0;
  for(let i=0;i<n;i++){const a=MIN(1,(Math.abs(il[i])+Math.abs(ir[i]))*m);v+=(a-v)*(a>v?up:dn)}
  s.e=v+Z-Z;x.v=v*(p[3]*2-1)
 },
 ReverseMod(e,x){x.v=-(x.in[0]?.v||0)*(x.p[0]*4-2)},
 Drift(e,x,n){
  const{p,st:s}=x;s.h=(s.h??1)+.02*2**(p[0]*8)*n/e.sr;if(s.h>=1){s.h%=1;s.a=s.b??0;s.b=rnd()}
  const h=s.h;x.v=(s.a+(s.b-s.a)*h*h*(3-2*h))*p[1]*.5
 },
 LFO(e,x,n){
  const{p,st:s}=x,h0=s.ph||0,h=s.ph=p[3]>.5?e.pos/LFO_DIV[R(p[0]*6)]%1:(h0+.02*2**(p[0]*10)*n/e.sr)%1;if(h<h0)s.h=rnd();
  x.v=lfoWave(lfoShape(p[2],x.n.legacyShape),h,sn,s.h||0)*p[1]*.5+(p[4]-.5)
 },
};
// Order dependencies to avoid adding a block of latency to backward cables.
const order=nodes=>{const left=new Set(nodes),q=[],free=d=>!left.has(d);
 while(left.size){let next;for(const x of left)if(x.dep.every(free)){next=x;break}
  // Break modulation edges first when a cycle cannot be ordered.
  if(!next)for(const x of left)if(x.in.every(free)&&free(x.b)){next=x;break}
  next??=left.values().next().value;left.delete(next);q.push(next)}
 return q};
const approach=(a,b)=>Math.abs(a-b)<1e-6?b:a+(b-a)*.12;
// Jitter on FM and Wavetable blends a lower-rate sample-and-hold DAC into
// the clean path. Timing variation, quantization and reconstruction roll off
// sharp highs and add low-level grain. L/R use the same local clock sequence.
function converter(x,n,amount){
 const z=x.dac;
 for(let c=0;c<2;c++){
  const y=c?x.R:x.L,j=4*c;let a=z[j],b=z[j+1],held=z[j+2],prev=z[j+3],seed=x.seed;
  for(let i=0;i<n;i++){
   const v=y[i];
   if(!((i+x.phase)&1)){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
    held=R((v+(prev-v)*(1+seed/2147483648)*.04)*8192)/8192}
   prev=v;a+=.74*(held-a);b+=.74*(a-b);y[i]+=amount*.085*(b-v)
  }
  z[j]=a;z[j+1]=b;z[j+2]=held;z[j+3]=prev;if(c)x.seed=seed
 }
 x.phase=(x.phase+n)&1
}
// Master Circuit rounds high frequencies and drives a biased soft clipper
// harder on bass peaks. Subtract the small-signal path before blending in
// the residual so the depth primarily changes harmonics and compression.
function outputStage(e,n){
 const a=e.circuit,z=e.iron,k=1-EX(-115000/e.sr);
 for(let c=0;c<2;c++){
  const y=c?e.mr:e.ml;let bass=z[2*c],lp=z[2*c+1];
  for(let i=0;i<n;i++){
   const v=y[i];bass+=(v-bass)*(1000/e.sr);lp+=k*(v-lp);
   const u=v+.6*bass;
   y[i]+=a*(.11*(lp-v)+.18*(soft(u+.04)-soft(.04)-u))
  }
  z[2*c]=bass+Z-Z;z[2*c+1]=lp+Z-Z
 }
}
// Linked Analog doubles the panel depth. OSC also bends ramps, shapes pulse
// edges and varies voice trims. Wavetable shares the trims. Pad has its own drift.
// Expand after CV so old patches retain separate values until the first edit.
function toneTargets(x){
 const t=x.tg,b=x.base,mod=x.modMask,linked=x.n.linked;
 if(linked&1){
  const a=t[4]=2*(mod&16?t[4]:b[4]);
  if(x.kind=='Osc'){
   t[10]=mod&1024?t[10]:a;
   t[11]=mod&2048?t[11]:a
  }else if(x.kind=='Wavetable'&&!(mod&512))t[9]=a
 }
 if(linked&2)t[7]=.5*(mod&128?t[7]:b[7])
}
// The single upstream voice runs open. Apply its saved envelope after
// the filter unless an explicit amp cable takes over the VCA.
function postVCA(x,n){
 const a=x.vca,src=x.amp;
 if(!src){
  const floor=x.p[x.key+3];
  for(let i=0;i<n;i++){const g=floor+(1-floor)*a.env[i];x.L[i]*=g;x.R[i]*=g}
  return
 }
 let v=x.st.amp||0;
 for(let j=0;j<n;j+=8){
  let t=0;for(const m of src)t+=m.detail?m.L[j>>3]:m.v;
  t=MIN(1,MAX(0,x.base[x.key+3]+t/src.length));
  const end=MIN(j+8,n),d=(t-v)/(end-j);
  for(let k=j;k<end;k++){v+=d;x.L[k]*=v;x.R[k]*=v}
  v=t
 }
 x.st.amp=v
}
// Keep both kernels alive only during the short model transition.
function changeover(e,x,n){
 const old=x.previous;
 old.run(e,old,n);
 const step=1/(.012*e.sr);
 let t=x.fade;
 for(let j=0;j<n;j++){
  t=MIN(1,t+step);
  const a=t<=0?0:t*t*(3-2*t);
  x.L[j]=old.L[j]+(x.L[j]-old.L[j])*a;
  x.R[j]=old.R[j]+(x.R[j]-old.R[j])*a
 }
 x.fade=t;if(t>=1)x.previous=null
}
// Instruments can run one octave above or below the bus clock. Convert
// only at the boundary, once per source even when it has many receivers.
// The two clocks always cover exactly the same control tick.
function voiceRate(h,src,n,up){
 if(up)return h.up(src,n/2);
 h.o.set(src);h.down(h.o,n);return h.o
}
function voiceOut(h,buf,n,up){
 const samples=voiceRate(h,buf,n,up);
 for(let i=0;i<n;i++)buf[i]=samples[i]
}
function mixedVoice(e,x,n){
 const h=x.voice,k=x.factor,carrier=e.carrier;
 if(x.fm.length)e.carrier=voiceRate(h[2],carrier,n*k,k==2);
 e.sr*=k;e.t*=k;
 K[x.kind](e,x,n*k);
 e.sr/=k;e.t/=k;e.carrier=carrier;
 voiceOut(h[0],x.L,n,k<1);voiceOut(h[1],x.R,n,k<1);
 if(x.open)voiceOut(h[3],x.env,n,k<1)
}
function rateGroup(k){
 return INST.includes(k)?1:KEY_INDEX[k]?2:k=='Dist'||k=='Saturator'?3:k=='MultiSat'?4:k=='Amp'?5:0
}
class Block{
 constructor(n,sr,factor){this.id=n.id;this.kind=n.kind;this.factor=factor;
  this.voice=factor!=1&&INST.includes(n.kind)?[new Half,new Half,n.kind=='Osc'?new Half:null,
   n.kind=='Osc'||n.kind=='Wavetable'?new Half:null]:null;
  // Keep the same field layout across the render queue. Only allocate
  // optional buffers for kernels that use them, before the first sample.
  this.dac=n.kind=='FM'||n.kind=='Wavetable'?new Float64Array(8):null;
  this.seed=(n.id>>>0)%2147483646+1;this.phase=0;this.fmUp=KEY_INDEX[n.kind]&&factor==2?new Half:null;
  this.cut=0;this.hot=0;this.held=this.notes=this.env=null;
  this.modOut=['ADSR','Shaper','LFO','Follow','Drift','ReverseMod'].includes(n.kind);
  this.au=AU.includes(n.kind);this.needsInput=n.kind=='Follow'||this.au&&!INST.includes(n.kind);this.run=this.voice?mixedVoice:K[n.kind];this.st=INIT[n.kind]?.(this.voice?factor*sr:sr,n.id,factor)??{};
  this.L=new Float64Array(BL);this.R=new Float64Array(BL);this.p=new Float64Array(32);this.base=new Float64Array(32);this.tg=new Float64Array(32);this.fresh=true;this.note={n:[60],g:0,l:1};this.v=0;this.detail=false;this.paramCount=0;this.previous=null;this.fade=0;this.mg=-1;this.gains=new Float64Array(16).fill(-1)}
}
// Some worklet hosts only expose a millisecond clock. Average over a second
// of audio so clock granularity and individual scheduler stalls matter less.
const meterClock=globalThis.performance?.now?globalThis.performance:globalThis.Date;
class PB extends AudioWorkletProcessor{
 constructor(o){super();this.dec=[new Float64Array(62+BL),new Float64Array(62+BL)];this.dc=new Float64Array(2);this.s=[];this.q=[];this.map=new Map();this.t=0;this.c=0;this.posted=0;this.bpm=112;this.sr=sampleRate*2;
  this.base=2;this.rates=STOCK_RATES;this.voyager=null;this.bankRate=0;
  this.bridge=0;this.lastOut=[0,0];this.fromOut=[0,0];
  this.meters=[];this.live=[];this.meterPeriod=sampleRate/64;this.renderMs=0;this.renderFrames=0;
  this.driveScratch=new Float64Array(2*BL);this.fmL=new Float64Array(2*BL+1);this.fmR=new Float64Array(2*BL+1);this.carrier=new Float64Array(BL);this.knots=new Float64Array(BL/8);this.sweep=new Float64Array(BL*2);this.sweepR=new Float64Array(BL*2);
  this.sumL=new Float64Array(BL);this.sumR=new Float64Array(BL);this.zero=new Float64Array(BL);this.ml=new Float64Array(BL);this.mr=new Float64Array(BL);
  this.sag=this.circuit=this.jitter=this.rail=this.power=0;this.iron=new Float64Array(4);this.clockSeed=48271;this.lastL=this.lastR=0;
  this.port.onmessage=({data})=>{
   if(data.type=='voyager'){this.voyager=data.bank;this.bankRate=data.rate}
   else if(data.type=='meters')this.meterPeriod=sampleRate/(data.level===2?16:data.level===1?32:64);
   else if(data.type=='sample')this.setSample(data);
   else if(data.type=='control')this.control(data);
   else this.load(data)
  };if(o?.processorOptions)this.load(o.processorOptions)}
 setSample({id,key,left,right,rate}){const x=this.map.get(id);if(x?.kind=='Sampler'&&x.n.sampleKey==key){x.st.sample={left,right,rate};x.st.sampleKey=key;x.st.count=0;for(const v of x.st.voices)v.active=0}}
 setMaster(master){this.master=master?.some(v=>v)?master.map(v=>v*2):null}
 control({id,p,gain,master}){
  if(master){this.setMaster(master);return}
  const x=this.map.get(id);if(!x)return;
  x.n.gain=gain;this.params(x,p)
 }
 params(x,p){
  for(let i=0;i<p.length&&i<32;i++)x.base[i]=p[i];
  // Keep the high-water mark to finish ramps after loading a shorter legacy array.
  x.paramCount=MIN(32,MAX(x.paramCount,p.length));
  x.tg.set(x.base);if(x.n.linked)toneTargets(x);x.smooth=!x.fresh;
  if(x.kind=='Osc'&&(R(2*x.base[20])==1||x.modMask&1<<20)){
   const sr=this.sr*x.factor;
   if(this.bankRate!=sr){this.voyager=voyagerBank(sr);this.bankRate=sr}
  }
  if(x.kind=='Reverb'){
   const ty=R(x.base[3]*5),mod=x.mod.some(m=>m[0]===3);
   if(mod||ty>0&&ty<4)x.st.tank??=new Tank(this.sr);
   if(mod||ty>=4)x.st.conv??=new Convolution(this.base)
  }
  if(x.fresh){x.p.set(x.tg);x.fresh=false}
 }
 load({nodes,wires,bpm,master,rates}){
  if(!validRates(rates))rates=STOCK_RATES;
  const base=rates[0]/48,changed=base!=this.base;
  if(rates.some((v,i)=>v!==this.rates[i])){
   // A rate change invalidates time-indexed DSP histories, not the beat
   // position. Bridge from the last host sample to suppress a hard step.
   if(this.t){
    this.bridge=1;this.fromOut[0]=this.lastOut[0];this.fromOut[1]=this.lastOut[1]
   }
   if(changed){
    this.t=this.t*base/this.base;this.base=base;this.sr=base*sampleRate;
    this.dec[0].fill(0);this.dec[1].fill(0)
   }
   this.rates=rates;this.shape=null
  }
  this.setMaster(master);
  nodes=nodes.filter(n=>n.kind!='Caption');
  const old=this.map,by=this.map=new Map();this.bpm=bpm;
  this.s=nodes.map(n=>{
   const factor=rates[rateGroup(n.kind)]/rates[0];
   let x=old.get(n.id);
   if(x?.kind!=n.kind||x.factor!=factor||changed&&x.au){
    const prev=x;x=new Block(n,this.sr,factor);
    if(prev?.kind=='Sampler'&&n.kind=='Sampler'&&n.sampleKey==prev.st.sampleKey){
     x.st.sampleKey=prev.st.sampleKey;x.st.sample=prev.st.sample
    }
    if(prev&&!changed&&prev.factor==factor&&prev.kind!=n.kind&&family(n.kind)?.includes(prev.kind)){
     x.previous=prev.previous&&prev.fade<.5?prev.previous:prev;prev.previous=null;
     // Keep the new wet line muted until even the farthest tap has real input.
     x.fade=n.kind=='Chorus'?-2.1:n.kind=='Flanger'?-.65:0
    }
   }
   by.set(n.id,x);x.n=n;
   if(n.kind=='Sampler'&&x.st.sampleKey!=n.sampleKey){x.st.sample=null;x.st.sampleKey=n.sampleKey}
   x.base.fill(.5);if(n.kind=='Steps')x.base.fill(1,8);if(n.kind=='FM')x.base[4]=.35;
   if(n.kind=='Osc'){x.base[10]=x.base[11]=x.base[13]=x.base[14]=0;x.base[12]=4/9;x.base[15]=x.base[16]=.5;x.base.fill(0,17);x.base[18]=.2;x.base[19]=1}
   if(KEY_INDEX[n.kind])x.base.fill(0,KEY_INDEX[n.kind]);
   if(n.kind=='SEM')x.base[6]=0;
   if(n.kind=='Filter'||n.kind=='Delay')x.base[5]=0;
   if(n.kind=='ADSR')x.base[5]=x.base[6]=0;
   if(n.kind=='Wavetable')x.base[9]=x.base[10]=0;if(n.kind=='Drum')x.base[4]=0;if(n.kind=='ZDF')x.base[6]=0;
   if(n.kind=='Delay'||n.kind=='Reverb')x.base[3]=x.base[4]=0;
   return x});
  // Topology and rate changes invalidate execution order. Retaining blocks by id and
  // kind keeps oscillator phase and effect tails alive across panel edits.
  const shape=JSON.stringify([wires,nodes.map(n=>[n.id,n.kind])]),same=shape===this.shape;this.shape=shape;
  if(!same){
   for(let i=0;i<this.s.length;i++){
    const x=this.s[i];x.index=i;x.in=[];x.audio=[];x.midi=[];x.mod=[];x.dep=[];x.b=undefined;
    x.fm=[];x.open=false;x.cvIn=x.vca=x.post=x.amp=null;x.receivers=0;x.key=KEY_INDEX[x.kind];
    x.master=x.au;x.modMask=0;x.cvLag=0;
    x.cutoff=x.kind=='Filter'||x.kind=='Polivoks'||x.kind=='ZDF'||x.kind=='SEM'
   }
   // One pass preserves mixer and CV summation order. Later modulators still lag one block.
   for(const w of wires){
    const source=by.get(w[0]),x=by.get(w[1]),i=w[2];
    if(!source||!x)continue;
    if(!(i>=0)||source.au||source.index<x.index||i===x.key+3)x.dep.push(source);
    if(source.au)source.receivers++;
    if(source.au&&audioSlot(x.kind,i)){x.fm.push(source);source.master=false;continue}
    if(w.length<3&&x.kind=='Expression'&&!source.au&&source.modOut){x.cvIn=source;continue}
    if(w.length<3){
     x.in.push(source);(source.au?x.audio:x.midi).push(source);
     if(x.au)source.master=false
    }else if(i<0)x.b??=source;
    else if(i>=0){
     let m=x.mod.find(m=>m[0]===i);
     if(!m){m=[i,[],0];x.mod.push(m)}
     m[1].push(source);
     if(i<=30){x.paramCount=MAX(x.paramCount,i+1);x.modMask|=1<<i}
    }
   }
  }
  for(const x of this.s){
   if(x.kind=='Clip')x.notes=[...(x.n.notes||[])].sort((a,b)=>a[2]-b[2]);
   this.params(x,x.n.p)
  }
  if(!same){
   // Moving a shared VCA would change the level in other branches.
   // Check routing here, then check mono voicing at render time.
   for(const x of this.s)if(x.key&&x.audio.length==1){
    const a=x.audio[0];
    if(a.receivers==1&&(a.kind=='Osc'||a.kind=='Wavetable')){
     x.vca=a;a.post=x;a.env??=new Float64Array(BL);
     x.amp=x.mod.find(m=>m[0]==x.key+3)?.[1]
    }
   }
   this.q=order(this.s);
   // Cache report membership with the graph. Hot MIDI pulses are collected
   // separately because a note can arrive on any input, including MidiMix B.
   this.meters=this.s.filter(x=>x.mod.length||METERS.has(x.kind));
   // postMessage clones synchronously. Reuse the tuples and the stable
   // parameter arrays until the graph or the set of modulated blocks changes.
   this.live=this.meters.map(x=>[x.id,[0,0,0,0,x.mod.length?x.p:0]])
  }
 }
 block(n){
  const{sumL:il,sumR:ir,ml,mr}=this,pos=(this.t+this.base*.5)*this.bpm/15/this.sr;this.pos=pos;this.st=Math.floor(pos);this.fr=pos-this.st;ml.fill(0);mr.fill(0);
  // Continue smoothing after the last master knob reaches zero. Only bypass
  // once the internal depths have settled, avoiding a discontinuity.
  if(this.master||this.sag||this.circuit||this.jitter){
   const a=this.master;
   this.sag=approach(this.sag,a?.[0]||0);this.circuit=approach(this.circuit,a?.[1]||0);this.jitter=approach(this.jitter,a?.[2]||0);
   // Master Sag models a shared supply rail. The previous block's smoothed
   // stereo load pulls pitch and cutoff down on loud attacks, then recovers.
   this.rail=this.sag*MIN(.002,this.power*.004)
  }
  for(const x of this.q){
   const p=x.p,tg=x.tg;this.fast=false;
   // Settled controls skip the parameter loop. Modulation and rail sag can
   // move targets without a UI message, so they must wake it independently.
   if(x.smooth||x.mod.length||x.cutoff&&(this.rail||p[x.key])){
    if(x.cutoff){
     const note=x.midi[x.midi.length-1]?.note;
     if(note?.g)x.st.key=note.n[0];
     // Cutoff spans nine octaves. Offset the unclipped target first so
     // both block CV and the high-resolution sweep track the same note.
     x.cut=x.base[0]+p[x.key]*((x.st.key??60)-60)/108;
     tg[0]=MIN(1,MAX(0,x.cut))
    }
    for(const m of x.mod){
     const i=m[0],src=m[1];let a=0,detail=false;
     for(let j=0;j<src.length;j++){a+=src[j].v;if(src[j].detail)detail=true}a/=src.length;
     if(!i&&x.cutoff&&detail)cutoffCV(this,x,src,n);
     // Master Circuit softens large CV swings and slews edges like a loaded jack.
     // It also offsets pitch tracking in hz() and colors the bus in outputStage().
     if(this.circuit){const v=a/(1+.08*a*a);m[2]+=.84*(v-m[2]);a+=this.circuit*(m[2]-a)}
     // Repeat is a gate. Bipolar LFOs cross its midpoint at zero.
     if(i==10&&x.kind=='MidiSwitch'){
      for(let j=0;j<src.length;j++)if(src[j].kind=='LFO'||src[j].kind=='Drift')a+=.5/src.length;
      tg[i]=a>.5?1:0
     }else tg[i]=MIN(1,MAX(0,(!i&&x.cutoff?x.cut:x.base[i])+a))
    }
    if(this.rail&&x.cutoff)tg[0]=MAX(0,tg[0]-this.rail/6.238);
    x.smooth=false;
    if(x.au){
     if(x.kind=='Delay'||x.kind=='Reverb')p[3]=tg[3];
     if(x.kind=='Drum')p[4]=tg[4];
     if(x.kind=='Osc'){p[17]=tg[17];p[20]=tg[20];p[21]=tg[21]}
     if(x.key)p[x.key+3]=tg[x.key+3];
     if(x.n.linked&&x.mod.length)toneTargets(x);
     for(let i=0;i<x.paramCount;i++){
      if(p[i]===tg[i])continue;
      // Smooth hand movement across pointer events without slowing CV or note gates.
      const manual=!(x.modMask>>i&1)&&(i==12&&x.kind=='Osc'&&!x.midi.length||!i&&p[5]&&(x.kind=='Filter'||x.kind=='Delay'));
      const v=p[i]+(tg[i]-p[i])*(manual ? .075+(i==12?.05*p[14]:0) : .25),next=!tg[i]&&v<1e-9?0:v;
      if(next!==p[i]){p[i]=next;x.smooth=true}
     }
     if(x.cutoff&&this.rail)x.smooth=true
    }else p.set(tg)
   }
   let nt;
   for(const c of x.midi){nt=c.note;if(nt.g)x.hot=1}
   if(x.needsInput){
    const src=x.audio;
    // A single input is read-only. Mix into scratch buffers for fan-in and self-loops.
    if(!src.length){this.il=this.ir=this.zero}
    else if(src.length==1&&src[0]!=x&&x.kind!='Mixer'){this.il=src[0].L;this.ir=src[0].R}
    else{
     il.fill(0);ir.fill(0);this.il=il;this.ir=ir;
     for(let i=0;i<src.length;i++){
      const {L,R:Q}=src[i];let g=1,d=0;
      if(x.kind=='Mixer'){const to=p[i]*2;g=x.gains[i]<0?to:x.gains[i];d=(to-g)/n;x.gains[i]=to}
      for(let k=0;k<n;k++){g+=d;il[k]+=L[k]*g;ir[k]+=Q[k]*g}
     }
    }
   }
   this.nt=nt;this.g=nt?nt.g:0;this.ns=nt?nt.n:C4;if(nt)x.note.l=nt.l;
   if(this.g)x.held=this.ns;if(x.b?.note.g)x.hot=1;
   if(x.fm.length){
    // Audio-rate cables replace the internal oscillator or filter input.
    // Keep CV on the depth control independent of the audio average.
    const buf=this.carrier,first=x.fm[0];
    if(x.fm.length==1){
     for(let k=0;k<n;k++)buf[k]=.5*(first.L[k]+first.R[k])
    }else{
     buf.fill(0);
     for(const a of x.fm)for(let k=0;k<n;k++)buf[k]+=a.L[k]+a.R[k];
     const gain=.5/x.fm.length;for(let k=0;k<n;k++)buf[k]*=gain
    }
   }
   this.external=x.key&&x.fm.length?(x.fmUp?x.fmUp.up(this.carrier,n):this.carrier):null;
   if(x.post)x.open=x.post.base[x.post.key+2]>.5&&p[8]<=.5;
   x.run(this,x,n);
   if(x.previous)changeover(this,x,n);
   if(x.vca?.open)postVCA(x,n);
   if(this.jitter&&x.dac)converter(x,n,this.jitter);
   if(x.master){const to=(x.n.gain??.5)*2,L=x.L,Q=x.R;let g=x.mg<0?to:x.mg;const d=(to-g)/n;x.mg=to;for(let k=0;k<n;k++){g+=d;ml[k]+=L[k]*g;mr[k]+=Q[k]*g}}
  }
  this.t+=n;this.c++;
  if(this.sag){
   let sum=0;for(let i=0;i<n;i++)sum+=Math.abs(ml[i])+Math.abs(mr[i]);
   this.power+=(sum/(2*n)-this.power)*(1-EX(-105*n/this.sr))
  }
  if(this.circuit)outputStage(this,n);
  if(this.jitter){
   // Master Jitter varies fractional delay to model clock error on fast edges.
   // Both channels share a clock. FM and Wavetable also use converter() above.
   let l=this.lastL,r=this.lastR,z=this.clockSeed;
   for(let j=0;j<n;j++){
    z^=z<<13;z^=z>>>17;z^=z<<5;
    const d=(1+z/2147483648)*.004*this.jitter,u=ml[j],v=mr[j];
    ml[j]+=d*(l-u);mr[j]+=d*(r-v);l=u;r=v
   }
   this.lastL=l;this.lastR=r;this.clockSeed=z
  }
  // Asymmetric soft clipping adds even harmonics before DC rejection.
  const dk=30/this.sr;
  for(let c=0;c<2;c++){
   const m=c?mr:ml;
   let dc=this.dc[c];
   for(let k=0;k<n;k++){
    const a=m[k],y=TH(a+.12*a*a/(1+a*a));
    dc+=(y-dc)*dk;m[k]=y-dc
   }
   this.dc[c]=dc+Z-Z
  }
 }
 // Decimate after clipping. Symmetric tap pairs share one multiply and
 // every second tap except the center is zero. Keep the 62-sample history
 // across host callbacks, including callbacks shorter than a control block.
 process(_,outputs){
  const out=outputs[0],len=out[0].length,start=meterClock?.now()??0;
  for(let at=0;at<len;at+=BL/2){
   const n=MIN(BL/2,len-at);
   this.block(this.base*n);
   for(let c=0;c<2;c++){
    const y=out[c],b=this.dec[c],m=c?this.mr:this.ml;
    if(!y)continue;
    if(this.base==1){
     for(let k=0;k<n;k++)y[at+k]=m[k];
     continue
    }
    b.set(m,62);
    for(let k=0;k<n;k++){
     const o=32+2*k;
     let v=.5*b[o];
     // Four symmetric pairs per iteration, still accumulated center out.
     for(let j=0;j<16;j+=4){
      const l=o-2*j,r=o+2*j;
      v+=HB[j]*(b[l-1]+b[r+1]);v+=HB[j+1]*(b[l-3]+b[r+3]);
      v+=HB[j+2]*(b[l-5]+b[r+5]);v+=HB[j+3]*(b[l-7]+b[r+7])
     }
     y[at+k]=v
    }
    b.copyWithin(0,2*n,2*n+62)
   }
  }
  if(this.bridge>0){
   const step=1/(sampleRate*.006);
   for(let i=0;i<len&&this.bridge>0;i++,this.bridge-=step)
    for(let c=0;c<out.length;c++)out[c][i]+=(this.fromOut[c]-out[c][i])*this.bridge
  }
  this.lastOut[0]=out[0][len-1];this.lastOut[1]=out[1]?.[len-1]||0;
  // Only meter traffic changes rate. Control and audio clocks never move.
  this.renderFrames+=len;
  this.renderMs+=MIN(2000*len/sampleRate,MAX(0,(meterClock?.now()??0)-start));
  // Count host frames here, not oversampled kernel samples. The UI can lower
  // the message rate without changing control resolution or render latency.
  if((this.posted+=len)>=this.meterPeriod){this.posted=0;const live=this.live;
   let load=null;
   if(this.renderFrames>=sampleRate){
    load=this.renderMs*sampleRate/(1000*this.renderFrames);
    this.renderMs=this.renderFrames=0
   }
   for(let i=0;i<this.meters.length;i++){
    const x=this.meters[i],m=live[i][1];
    m[0]=x.v;m[1]=x.kind=='LFO'?x.st.ph:x.st.e;m[2]=x.st.a;m[3]=x.st.g
   }
   const midi=[];
   for(const x of this.s)if(x.hot){x.hot=0;midi.push([x.id,x.kind=='Arp'?[x.held,x.note.n[0]]:1])}
   this.port.postMessage([this.t*this.bpm/15/this.sr,live,midi,load])}
  return true;
 }
}
registerProcessor('pb',PB);
