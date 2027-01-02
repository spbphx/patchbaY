// Convolve the wet signal at 24 kHz. Packing the impulse as L + iR
// allows a single inverse FFT for both channels.
const PART=256,FFT=PART*2,STRIDE=FFT*2;
const sine=Float64Array.from({length:FFT},(_,k)=>Math.sin(k*2*Math.PI/FFT));
// Prepare one partition per block and share spectra across Reverb instances.
class Room {
 constructor(src,scale){
  this.src=src;this.scale=scale;this.ready=0;this.parts=Array.from({length:Math.ceil(src.length/4/PART)},()=>new Float32Array(STRIDE))
 }
 prepare(){
  const p=this.ready,b=this.parts[p];if(!b)return;
  const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  for(let j=0,i=p*STRIDE;j<FFT&&i<this.src.length;j++,i+=2){
   let v=chars.indexOf(this.src[i])*64+chars.indexOf(this.src[i+1]);if(v>2047)v-=4096;
   b[j]=Math.sign(v)*(256**(Math.abs(v)/2047)-1)*this.scale/255
  }
  transform(b,false,sine);this.ready++
 }
}
const rooms=[new Room(ROOM_IR[0],.0631),new Room(ROOM_IR[1],.0671)];
const fir=Float64Array.from({length:49},(_,i)=>{
 const t=i-24;return(t?Math.sin(.21*Math.PI*t)/(Math.PI*t):.21)*(.42+.5*Math.cos(Math.PI*t/24)+.08*Math.cos(Math.PI*t/12))
});
// At 48 kHz the same time support needs every second tap at twice the gain.
// The impulse and FFT partition clock remain at 24 kHz for both engine rates.
const fir48=Float64Array.from({length:25},(_,i)=>2*fir[2*i]);
class Convolution {
 constructor(base=2){
  this.step=base*2;this.fir=base==1?fir48:fir;
  this.ring=Array.from({length:Math.max(...rooms.map(r=>r.parts.length))},()=>new Float32Array(STRIDE));
  this.out=new Float64Array(FFT);this.sum=new Float64Array(STRIDE);this.tail=new Float64Array(FFT);this.input=new Float64Array(64);this.y=new Float64Array(32);this.lp=new Float64Array(2);
  this.reset()
 }
 reset(){
  this.lp.fill(0);this.tail.fill(0);this.input.fill(0);this.y.fill(0);this.sum.fill(0);this.out.fill(0);this.pos=this.page=this.head=this.count=0;this.done=1
 }
 frame(room,size){
  const b=this.ring[this.head];b.fill(0,FFT);transform(b,false,sine);
  // Process the newest partition now and spread the rest across the next frame.
  this.accumulate(room,0,size);
  const a=this.sum,t=this.tail;transform(a,true,sine);
  for(let i=0;i<FFT;i++){this.out[i]=a[i]/FFT+t[i];t[i]=a[FFT+i]/FFT}
  a.fill(0);this.head=(this.head+1)%this.ring.length;this.count=Math.min(this.count+1,room.parts.length-1);this.done=1
 }
 accumulate(room,p,size){
  const a=this.sum,N=this.ring.length;
  const h=room.parts[p],x=this.ring[(this.head+N-p)%N],gain=p?Math.exp(-p*(1-size)*.12):1;
  for(let j=0;j<STRIDE;j+=2){
   a[j]+=gain*(x[j]*h[j]-x[j+1]*h[j+1]);a[j+1]+=gain*(x[j]*h[j+1]+x[j+1]*h[j])
  }
 }
 run(e,x,n){
  const {p,st:s}=x,room=rooms[s.ty-4],a=this.out,y=this.y,u=this.input,wet=p[2],damp=.95-.81*p[1],analog=p[4];
  const step=this.step,taps=this.fir;room.prepare();
  for(let i=0;i<n;i++){
   const l=e.il[i],r=e.ir[i],q=this.pos&(step-1);
   u[this.page]=(l+r)*.5;
   if(!q){
    if(this.done<=this.count)this.accumulate(room,this.done++,p[0]);
    let v=0;for(let j=0;j<taps.length;j++)v+=taps[j]*u[(this.page-j)&63];
    const j=this.pos/(step/2),b=this.ring[this.head];b[j]=v;b[j+1]=0;
    y[j&31]=this.lp[0]+=damp*(a[j]-this.lp[0]);y[(j+1)&31]=this.lp[1]+=damp*(a[j+1]-this.lp[1]);
   }
   this.page=(this.page+1)&63;
   // Suppress spectral images when returning to the mix rate.
   let wl=0,wr=0;
   for(let j=q,k=(this.pos-q)/(step/2);j<taps.length;j+=step,k-=2){wl+=taps[j]*y[k&31];wr+=taps[j]*y[(k+1)&31]}
   wl*=step;wr*=step;
   x.L[i]=l+((analog?bend(wl,analog):wl)-l)*wet;x.R[i]=r+((analog?bend(wr,analog):wr)-r)*wet;
   if(++this.pos==PART*step){this.pos=0;this.frame(room,p[0])}
  }
 }
}
