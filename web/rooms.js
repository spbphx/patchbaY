// Convolve the wet signal at 24 kHz. Packing the impulse as L + iR
// allows a single inverse FFT for both channels.
const PART=256,FFT=PART*2,STRIDE=FFT*2;
const sine=Float64Array.from({length:FFT},(_,k)=>Math.sin(k*2*Math.PI/FFT));
function transform(b,inv){
 for(let i=1,j=0;i<FFT;i++){
  let bit=PART;while(j&bit){j^=bit;bit>>=1}j^=bit;
  if(j>i){const a=2*i,c=2*j,r=b[a],v=b[a+1];b[a]=b[c];b[a+1]=b[c+1];b[c]=r;b[c+1]=v}
 }
 for(let w=2;w<=FFT;w*=2)for(let k=0;k<w;k+=2){
  const t=k*PART/w,co=sine[t+FFT/4],si=inv?sine[t]:-sine[t];
  for(let j=k;j<STRIDE;j+=2*w){
   const h=j+w,re=b[h]*co-b[h+1]*si,im=b[h]*si+b[h+1]*co;
   b[h]=b[j]-re;b[h+1]=b[j+1]-im;b[j]+=re;b[j+1]+=im
  }
 }
}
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
  transform(b,false);this.ready++
 }
}
const rooms=[new Room(ROOM_IR[0],.0631),new Room(ROOM_IR[1],.0671)];
const fir=Float64Array.from({length:49},(_,i)=>{
 const t=i-24;return(t?Math.sin(.21*Math.PI*t)/(Math.PI*t):.21)*(.42+.5*Math.cos(Math.PI*t/24)+.08*Math.cos(Math.PI*t/12))
});
class Convolution {
 constructor(){
  this.ring=Array.from({length:Math.max(...rooms.map(r=>r.parts.length))},()=>new Float32Array(STRIDE));
  this.out=new Float64Array(FFT);this.sum=new Float64Array(STRIDE);this.tail=new Float64Array(FFT);this.input=new Float64Array(64);this.y=new Float64Array(32);this.lp=new Float64Array(2);
  this.reset()
 }
 reset(){
  this.lp.fill(0);this.tail.fill(0);this.input.fill(0);this.y.fill(0);this.sum.fill(0);this.out.fill(0);this.pos=this.page=this.head=this.count=0;this.done=1
 }
 frame(room,size){
  const b=this.ring[this.head];b.fill(0,FFT);transform(b,false);
  // Process the newest partition now and spread the rest across the next frame.
  this.accumulate(room,0,size);
  const a=this.sum,t=this.tail;transform(a,true);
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
  room.prepare();
  for(let i=0;i<n;i++){
   const l=e.il[i],r=e.ir[i],q=this.pos&3;
   u[this.page]=(l+r)*.5;
   if(!q){
    if(this.done<=this.count)this.accumulate(room,this.done++,p[0]);
    let v=0;for(let j=0;j<49;j++)v+=fir[j]*u[(this.page-j)&63];
    const j=this.pos>>1,b=this.ring[this.head];b[j]=v;b[j+1]=0;
    y[j&31]=this.lp[0]+=damp*(a[j]-this.lp[0]);y[(j+1)&31]=this.lp[1]+=damp*(a[j+1]-this.lp[1]);
   }
   this.page=(this.page+1)&63;
   // Suppress spectral images when returning to 96 kHz.
   let wl=0,wr=0;
   for(let j=q,k=(this.pos>>2)*2;j<49;j+=4,k-=2){wl+=fir[j]*y[k&31];wr+=fir[j]*y[(k+1)&31]}
   wl*=4;wr*=4;
   x.L[i]=l+((analog?bend(wl,analog):wl)-l)*wet;x.R[i]=r+((analog?bend(wr,analog):wr)-r)*wet;
   if(++this.pos==PART*4){this.pos=0;this.frame(room,p[0])}
  }
 }
}
