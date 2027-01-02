const N='C C# D D# E F F# G G# A A# B'.split(' '),MODES=['minor','major','dorian','phrygian','penta'],ECHO_TIMES=['1/64','1/32','1/16','1/16.','1/8','1/8.','1/4','1/4.','1/2','1/2.','1/1'],R=Math.round,W=170;
const DEF={
Expression:'midi source:0 amount:.8 slew:0 spread:0 accent:0 every:.3333',
Shaper:'mod mode:0 rate:.5 amount:.8 sustain:.6667 retrig:1 sync:1',
OTT:'fx depth:.4 time:.5 up:1 down:1 in:.5 low:.5 mid:.5 high:.5 out:.5',
MultiSat:'fx serial:1 type1:0 amount1:.25 bias1:.5 tone1:.85 type2:0 amount2:.15 bias2:.5 tone2:.8 fb:0 fbTime:.5 fbFreq:.5 env:.5 mix:.5 out:.35 note:0',
Redux:'fx rate:.68 bits:.55 jitter:0 shape:0 pre:0 post:0 mix:.65',
Erosion:'fx freq:.75 width:.3 amount:.24 noise:.75 stereo:.5',
Amp:'fx type:0 gain:.35 bass:.5 mid:.5 treble:.5 presence:.5 cab:0 mic:.5 mix:.7 out:.45',
Resonator:'fx decay:.48 damp:.4 spread:.5 transpose:.5 mix:.35',
Euclid:'gen steps:1 hits:.45 shift:0 note:.5',Steps:'gen s1:.3 s2:0 s3:.5 s4:.3 s5:.65 s6:0 s7:.45 s8:.6 v1:.8 v2:.8 v3:.8 v4:.8 v5:.8 v6:.8 v7:.8 v8:.8',Subharm:'gen root:.35 sub1:.15 sub2:.3 rhyA:.3 rhyB:.45',Chords:'gen key:0 mode:0 ch1:0 ch2:.84 ch3:.34 ch4:.67 bars:0',
MidiPad:'gen',Clip:'gen bars:.33',Wander:'gen key:0 mode:0 bars:.67 color:.6 spread:.5 move:.4',Shimmer:'fx size:.8 damp:.4 shimmer:.4 mod:.4 mix:.4 wide:.5',Drift:'mod rate:.25 depth:.5',Scale:'midi root:0 mode:0 pitch:.5',Pitch:'midi semi:.75',Arp:'midi rate:.33 mode:0 oct:.5 gate:.5',Melorhythm:'midi hits:.6 shift:0 chance:1 melody:0 range:0',Caption:'note',Pan:'fx pan:.5',
MidiMix:'midi mode:0 mix:.5 filtA:0 filtB:0 split:.5 semi:.5 chance:1 pitch:.5',Osc:'inst detune:.35 sub:.5 release:.3 level:.7 analog:.6 wave:.3333 morph:0 unison:.3333 voicing:0 glide:0 circuit:0 vintage:0 tone:0.4444444444444444 vco:0 core:0 pw:.5 pitch:.5 xmode:0 ratio:.2 amt:1 model:0 rev:0',Pad:'inst attack:.3 release:.5 detune:.5 bright:.45 analog:.6 shape:0 xmod:0 sub:0',FM:'inst ratio:.5 index:.35 release:.3 level:.7 analog:.35 feedback:0 fine:0 spread:0',Wavetable:'inst morph:0 detune:.5 release:.3 level:.7 analog:.4 table:.1 unison:0 spread:.3 voicing:0 vintage:0 aa:0',
Drone:'inst tune:.3333 chord:.3333 beat:.25 volt:.5 shape:.5 mod:.4 attack:.4 release:.5 level:.6 hold:1',Papa:'inst pitch:.5 clock:.35 fm:.35 am:.3 noise:.1 sh:.3 decay:.3 level:.6 hold:0',Noise:'inst color:.35 decay:.3 level:.7 tone:.2',Sampler:'inst mode:0 slices:.48 level:.8',Drum:'inst hit:0 tune:.5 decay:.5 level:.8 type:0',
ZDF:'fx cutoff:.5 reso:.35 drive:.3 spread:.08 bass:.55 slope:0 feedback:0 key:0 fm:0 vca:0 amp:0',SEM:'fx cutoff:.5 reso:.35 drive:.3 spread:.08 mode:0 band:0 ota:0 key:0 fm:0 vca:0 amp:0 hw:0',Filter:'fx cutoff:.4 reso:.35 drive:.3 env:.6 mode:0 ladder:0 key:0 fm:0 vca:0 amp:0 hw:0',Polivoks:'fx cutoff:.5 reso:.45 drive:.3 spread:.2 mode:0 key:0 fm:0 vca:0 amp:0',Dist:'fx drive:.3 tone:.6 mix:.6',EQ:'fx low:.5 mid:.5 high:.5',Echo:'fx time:.5 sync:1 feedback:.42 lowcut:.15 highcut:.82 mod:.15 pingpong:.7 mix:.35',Chorus:'fx rate:.25 depth:.45 width:.65 mix:.35',Flanger:'fx rate:.25 depth:.55 feedback:.3 mix:.3',Phaser:'fx rate:.2 depth:.6 feedback:.2 mix:.35',Delay:'fx time:.3 fback:.45 wet:.35 type:0 analog:0 free:0',Reverb:'fx size:.8 damp:.4 wet:.4 type:0 analog:0',Utility:'fx gain:.5 mid:.5 side:.5 left:1 right:1',Mixer:'fx',
LFO:'mod rate:.2 depth:.3 shape:0 sync:0 offset:.5',Follow:'mod attack:.1 release:.3 gain:.4 amount:.8',ADSR:'mod attack:.05 decay:.35 sustain:.2 release:.3 amount:.8 circuit:0 detail:0',ReverseMod:'mod gain:.75',
MidiChopper:'midi rhythm:0 order:0 rate:.25 length:.3334 octaves:0 chance:1 swing:0 accent:.3',
Saturator:'fx type:0 drive:.35 tone:.5 mix:1 output:.5',TransientShaper:'fx attack:.5 sustain:.5 speed:.4 output:.5',
TimeWarp:'fx length:.67 time:1 volume:1 smooth:.25 mix:1',PitchShift:'fx semi:.75 fine:.5 grain:.4 mix:1',
Compressor:'fx threshold:.6 ratio:.45 attack:.4 release:.5 makeup:.2 mix:1',
BeatRepeat:'fx chance:1 interval:.667 offset:0 gate:.27 grid:.333 variation:0 varmode:0 pitch:0 pitchdecay:0 filter:0 freq:.5 width:.5 mode:.5 volume:.5 decay:0 repeat:0',
MidiSwitch:'midi mode:.5 input:0 every:.5 chance:0 interval:.6 grid:.29 gate:.27 variation:0 decay:0 pitch:.5 repeat:0'};
const inputs=n=>patch.wires.filter(w=>w[1]==n.id&&w.length<3);
// Keep connected, modulated or pinned mixer rows visible, with at least two rows.
const mixRows=n=>Math.min(16,Math.max(2,inputs(n).length,...patch.wires.filter(w=>w[1]==n.id&&w[2]>=0).map(w=>w[2]+1),...patch.pins.filter(q=>q[0]==n.id).map(q=>q[1]+1)));
// TimeWarp stores delay as a fraction of the cycle (zero means now).
const CURVES=[{Off:()=>0,Half:t=>t/2,Stop:t=>t*t/2,Rev:t=>t<.5?0:2*t-1,Stut:t=>Math.floor(t*4)/4,Wob:t=>.03*(1-Math.cos(t*25.13))},{Full:()=>1,Pump:t=>Math.min(1,t*4%1*2),Gate:t=>t*16&1?0:1,Fade:t=>1-t}];
const shape=f=>Array.from({length:32},(_,i)=>f(i/32));
for(const k in DEF){const[c,...a]=DEF[k].split(' ');DEF[k]=[c,a.map(s=>{const[n,v]=s.split(':');return[n,+v]})]}
DEF.Mixer[1]=Array.from({length:16},(_,i)=>['in'+(i+1),.5]);
// Menu heading, color and block order.
const CAT={gen:['MIDI Generators','#e8b04b','Euclid Steps MidiPad Clip Chords Wander Subharm'],midi:['MIDI FX','#e57f5a','Pitch Scale Arp MidiMix MidiSwitch MidiChopper Melorhythm Expression'],
 inst:['Instruments','#4abeb4','Osc FM Wavetable Noise Pad Drone Papa Drum Sampler'],fx:['Audio FX','#6c9be8','Filter EQ Delay Reverb Echo Chorus Dist Saturator Shimmer TimeWarp PitchShift Compressor TransientShaper BeatRepeat MultiSat OTT Redux Erosion Amp Resonator Mixer Pan Utility'],
 mod:['Modulation','#b284f0','LFO ADSR Shaper Drift Follow ReverseMod'],note:['','#8a93a6','Caption']};
// Display names stay separate from serialized block kinds.
const TITLE={Amp:'Amp & Cabinet',MidiPad:'MIDI Pad',Osc:'OSC',Clip:'MIDI Clip',Chords:'Camelot Chords',Wander:'Wander Chords',Polivoks:'Filter',ZDF:'Filter',SEM:'Filter',Chorus:'Mod FX',Phaser:'Mod FX',Flanger:'Mod FX',TransientShaper:'Transient Shaper',BeatRepeat:'Beat Repeat',MidiSwitch:'MIDI Switch'},title=k=>TITLE[k]||k;
const INFO={
 Expression:'Shape velocity and accents. Send notes to a block or modulation to a slider. Input scales a CV by velocity.',
 Shaper:'Loop, trigger or hold at sustain. Double-click to add or remove a point. Drag a segment to bend it.',
 OTT:'Three-band upward and downward compression',
 MultiSat:'Two drive stages with filtered feedback. Note follows MIDI.',
 Redux:'Sample rate and bit reduction with clock jitter',
 Erosion:'Short delay modulated by sine or filtered noise',
 Amp:'Tube stages, tone stack, cabinet and mic position',
 Resonator:'Tune five resonating delays with incoming notes',
 Euclid:'Euclidean rhythm generator',Steps:'8-step note sequencer',MidiPad:'Two bars, one beat per column. Drag to draw notes or chords, right-drag to erase.',Subharm:'Subharmonic polyrhythm sequencer',Chords:'Four-chord progression',Clip:'Piano-roll MIDI clip',Wander:'Evolving generative chords',Scale:'Snaps notes to a scale, then shifts by up to two octaves',Pitch:'Transposes notes',Arp:'Arpeggiator',Melorhythm:'Rhythmizes chords and plays melody patterns from them',MidiMix:'Combines two note streams',MidiChopper:'Re-rhythms and slices notes',Osc:'Tone runs without MIDI · Core adds ramp curvature and drift · 921B models the output',Pad:'Warm polyphonic pad',FM:'FM synth',Wavetable:'AA limits harmonics by pitch · Analog varies each voice',Drone:'Drone voice',Papa:'Chaotic experimental synth',Noise:'Noise voice',Sampler:'Sample player and slicer',Drum:'Choose a hit and a synthesized drum machine',SEM:'LPF through notch to HPF, or band-pass · OTA adds dynamic resonance and asymmetry',ZDF:'Zero-delay ladder · 4× oversampling · modulate cutoff with ADSR',Filter:'Moog · 904A keeps the channels aligned and lets resonance thin the bass',Polivoks:'Gritty Soviet-style filter',Dist:'Distortion',EQ:'Three-band equalizer',Echo:'Tape-style echo',Chorus:'Chorus · Phaser · Flanger',Flanger:'Flanger',Phaser:'Phaser',Delay:'Ping-pong delay · ms switches from tempo sync to free time',Reverb:'Spring, Plate, Dattorro or Convolution · OpenAIR tunnel and church',Utility:'Gain and mid/side tool',Mixer:'Mixes up to 16 inputs',TimeWarp:'Time and volume curves',PitchShift:'Audio pitch shifter',Compressor:'Compressor with sidechain',Shimmer:'Octave shimmer reverb',LFO:'Seven shapes · Offset shifts the modulation up or down',Follow:'Envelope follower',ADSR:'Note-triggered envelope · Hi-Res tracks filter cutoff within each block',ReverseMod:'Inverts and scales modulation',Drift:'Slow random modulation',Pan:'Stereo panner; modulate with LFO for auto-pan',Saturator:'Analog saturation: tube, tape, diode, transistor',TransientShaper:'Sharpens or softens attacks and tails',Caption:'Text comment box',BeatRepeat:'Live-style beat repeat with band-pass filter',MidiSwitch:'Switches up to 4 note inputs, with MIDI beat repeat'};
const hint=n=>({midi:'Input: MIDI notes',inst:'Input: MIDI notes',fx:'Input: audio'}[cat(n)]||{ADSR:'Input: MIDI notes',Shaper:'Input: MIDI notes',Follow:'Input: audio',ReverseMod:'Input: modulation'}[n.kind])+(n.kind=='Compressor'?' (Follow = sidechain)':n.kind=='MidiMix'?' (A; lower port is B)':FILTER_TYPES.includes(n.kind)?' or MIDI notes (key tracking, Moog envelope)':n.kind=='Expression'?' or modulation':n.kind=='Resonator'||n.kind=='MultiSat'?' or MIDI notes':n.kind=='MidiSwitch'?' (up to 4, in connection order)':'');
// Rewrap only when text changes.
const NOTE_FONT='14px system-ui',wraps=new WeakMap();
function lines(n){const t=n.text||'double-click to write';let c=wraps.get(n);if(c?.t!==t){g.font=NOTE_FONT;const out=[];for(const par of t.split('\n')){let line='';for(const word of par.split(' ')){const next=line?line+' '+word:word;if(line&&g.measureText(next).width>W-24){out.push(line);line=word}else line=next}out.push(line)}wraps.set(n,c={t,out})}return c.out}
const textH=n=>lines(n).length*22+14;
let midi={};
// Nodes use [kind, column, row, parameters]. Wires use source.target[.parameter].
function splitEQ(lr){
 return [[['Caption',0,-.3,'INPUT: plug your audio here'],['Utility',0,0],
  ['Caption',1,-.3,lr?'LEFT':'MID · center'],['Utility',1,0,lr?{4:0}:{2:0}],['EQ',2,0],['Compressor',3,0,{0:.75,1:.25,4:0}],
  ['Caption',1,.62,lr?'RIGHT':'SIDE · width'],['Utility',1,.9,lr?{3:0}:{1:0}],['EQ',2,.9],['Compressor',3,.9,{0:.75,1:.25,4:0}],
  ['Mixer',4,.45]],'1.3 3.4 4.5 5.10 1.7 7.8 8.9 9.10']
}
const PRE={'L/R EQ COMP':splitEQ(true),'MID/SIDE EQ COMP':splitEQ(false),
'Ambient Pad':[[['Chords',0,0],['Pad',1,0],['Delay',2,0],['Reverb',3,0,{0:.92,2:.55}],['LFO',1,1,{0:.1,1:.5}]],'01 12 23 413'],
'Generative Arpeggio':[[['Chords',0,0],['Arp',1,0],['Melorhythm',2,0,{2:.75}],['Osc',3,0],['Filter',4,0],['Delay',5,0],['Reverb',6,0],['LFO',4,1,{0:.1,1:.4}]],'01 12 23 34 24 45 56 740'],
'Subharmonics':[[['Subharm',0,0],['Pad',1,0,{0:0,1:.1,3:.6}],['Filter',2,0,{0:.35,1:.6}],['Delay',3,0],['LFO',2,1,{1:.3}]],'01 12 23 02 420'],
'Percussive Bass':[[['Steps',0,0],['Osc',1,0,{1:.8,2:.05}],['Filter',2,0,{0:.25,1:.7,3:.8}],['Dist',3,0]],'01 12 23 02'],
'ADSR Pluck':[[['Euclid',0,0],['Scale',1,0],['Osc',2,0],['Filter',3,0,{0:.2,3:0}],['Delay',4,0],['ADSR',2,1,{0:0,1:.25,2:0,4:.85}]],'01 12 23 34 15 530'],
'Breathing Pad':[[['Chords',0,0],['Pad',1,0],['Filter',2,0,{0:.3,3:0}],['Reverb',3,0],['ADSR',1,1,{0:.6,1:.6,2:.5,3:.6}],['LFO',3,1,{0:.1,1:.5}]],'01 12 23 04 420 532'],
'Acid Steps':[[['Steps',0,0],['Osc',1,0,{1:.3,2:.1}],['Filter',2,0,{0:.2,1:.8,3:0}],['Dist',3,0],['ADSR',1,1,{0:0,1:.2,2:0}]],'01 12 23 04 420'],
'Biting Subharmonics':[[['Subharm',0,0],['Pad',1,0,{0:0,1:.1,3:.2}],['Delay',2,0],['ADSR',0,1,{0:0,1:.25,2:0,4:.9}]],'01 12 03 313'],
'Rhythm Chords':[[['Chords',0,0],['Euclid',0,1,{1:.45}],['MidiMix',1,0,{0:.43}],['Pad',2,0,{0:0,1:.1}],['Delay',3,0]],'02 12b 23 34'],
'Clip: Melody':[[['Clip',0,0,{},[[0,2,57,.9],[3,2,60,.7],[6,2,64,.8],[10,2,69,.9],[16,2,55,.9],[19,2,59,.7],[22,2,62,.8],[26,4,67,.9]]],['Osc',1,0],['Filter',2,0,{0:.35}],['Delay',3,0]],'01 12 23'],
'Drum Machine':[[['Euclid',0,0,{1:.25}],['Drum',1,0],['Euclid',0,1,{1:.125,2:.27}],['Drum',1,1,{0:.2}],['Euclid',0,2,{1:.7}],['Drum',1,2,{0:.4,3:.4}],['Mixer',2,1]],'01 23 45 16 36 56'],
'Echo & Modulation':[[['Chords',0,0],['Pad',1,0,{0:.15,1:.3}],['Echo',2,0,{1:1,3:.15,4:.82,5:.25,6:.7,7:.4}],['Chorus',3,0,{0:.2,1:.4,3:.35}],['Flanger',4,0,{0:.15,1:.35,2:.2,3:.2}],['Phaser',5,0,{0:.15,1:.4,2:.2,3:.15}]],'01 12 23 34 45'],
'Noise: Wind':[[['Euclid',0,0,{0:.3,1:.18,3:.4}],['Noise',1,0,{0:.2,1:.5,2:.75,3:.15}],['Filter',2,0,{0:.25,1:.15,3:.15}],['Reverb',3,0,{0:.9,1:.55,2:.42}],['ADSR',1,1,{0:.02,1:.2,2:.35,3:.25,4:.9}],['LFO',2,1,{0:.1,1:.2}]],'01 12 23 04 412 520'],
'Slice: Jungle':[[['Clip',0,0,{0:0},[[0,1,48,.95],[1,1,49,.65],[2,1,50,.8],[3,1,51,.7],[4,1,52,.9],[5,1,53,.7],[6,1,54,.8],[7,1,55,.65],[8,1,56,.9],[9,1,57,.7],[10,1,58,.8],[11,1,59,.65],[12,1,60,.9],[13,1,61,.7],[14,1,62,.8],[15,1,63,.75]]],['Sampler',1,0,{0:1,1:.48,2:.72}],['Filter',2,0,{0:.42,1:.2,3:.12}],['Reverb',3,0,{0:.72,1:.5,2:.25}],['ADSR',1,1,{0:.01,1:.18,2:.25,3:.15,4:.9}],['LFO',2,1,{0:.2,1:.12}]],'01 12 23 04 412 520'],
'Sidechain: kick & bass':[[['Euclid',0,0,{0:.2,1:.25,3:.22}],['Drum',1,0,{0:0,1:.48,2:.14,3:.8}],['Follow',2,0,{0:.01,1:.2,2:.2,3:.95}],['ReverseMod',3,0],['Steps',0,1,{0:.28,1:0,2:.5,3:.3,4:.55,5:0,6:.4,7:.2}],['FM',1,1,{0:.48,1:.22,2:.2,3:.7}],['Utility',2,1,{0:.5,1:.5,2:.5}],['Mixer',4,0]],'01 12 23 45 56 17 67 360'],
'Halftime Keys':[[['Chords',0,0],['MidiChopper',1,0,{0:.2,1:.2,3:.3}],['Osc',2,0,{2:.3}],['Filter',3,0,{0:.3,1:.45,3:0}],['TimeWarp',4,0],['Reverb',5,0,{2:.3}],['ADSR',2,1,{0:0,1:.3,2:.1,4:.85}],['LFO',3,1,{0:.1,1:.3}]],'01 12 23 34 45 16 630 731'],
'Sidechain Chop':[[['Euclid',0,0,{0:.2,1:.25,3:.22}],['Drum',1,0,{0:0,2:.14}],['Follow',2,0,{0:0,1:.25,2:.3,3:.95}],['Chords',0,1],['MidiChopper',1,1,{0:.6,2:.25,3:.45}],['Pad',2,1,{0:0,1:.1}],['Compressor',3,1,{0:.5,1:.75,2:.2,3:.45,4:.25}],['LFO',3,2,{0:.1,1:.5}],['ADSR',2,2,{0:.3,1:.5,2:.3,4:.7}]],'01 12 34 45 56 26 753 48 852'],
'Octave Shimmer':[[['Chords',0,0],['MidiChopper',1,0,{0:.2,1:.6,2:.5,3:.5,4:.5}],['FM',2,0,{1:.15,2:.3}],['PitchShift',3,0,{3:.4}],['Echo',4,0,{7:.3}],['Reverb',5,0,{0:.9}],['ADSR',2,1,{0:0,1:.3,2:.2,4:.7}],['LFO',3,1,{0:.05,1:.4}]],'01 12 23 34 45 16 621 733'],
'Moog: Rubber Bass':[[['Steps',0,0,{0:.01,1:.01,2:0,3:.333,4:.01,5:0,6:.278,7:.195,8:1,9:.55,11:.9,12:.75,14:.85,15:.65}],['Osc',1,0,{0:.2,1:.8,2:.24,3:.75,4:.85,9:.32}],['Filter',2,0,{0:.2,1:.55,2:.72,3:.2}],['Dist',3,0,{0:.3,1:.55,2:.65}],['EQ',4,0,{0:.62,1:.5,2:.42}],['Compressor',5,0,{0:.72,1:.45,2:.55,3:.35,4:.12}],['ADSR',1,1,{0:0,1:.34,2:.08,3:.3,4:.72}],['LFO',2,1,{0:.3,1:.35}],['Drift',0,1,{0:.25,1:.2}]],'0.1 1.2 2.3 3.4 4.5 0.6 6.2.0 7.2.2 8.1.0'],
'Ambient: Aurora':[[['Wander',0,0,{0:.18,1:.67,5:.3}],['Pad',1,0,{0:.6,1:.8,2:.55,3:.4,4:.5}],['Chorus',2,0,{0:.15,1:.5,2:.9,3:.45}],['Filter',3,0,{0:.55,1:.2,2:.15,3:0}],['Echo',4,0,{0:.8,2:.4,4:.6,5:.4,6:.3,7:.25}],['Shimmer',5,0,{2:.5}],['Pitch',0,1],['Wavetable',1,1,{0:.3,1:.55,2:.9,3:.35,5:0}],['Phaser',2,1,{0:.1,1:.5,2:.3,3:.4}],['Delay',3,1,{0:.714,2:.3}],['Reverb',4,1,{0:.9,2:.45}],['Arp',0,2,{1:1,3:.3}],['Melorhythm',1,2,{0:.55,2:.75}],['Pitch',2,2],['FM',3,2,{0:.75,1:.18,2:.25,3:.4,4:.2}],['Delay',4,2,{0:.286,1:.5}],['Echo',5,2,{0:.7,2:.6,4:.55,6:1,7:.45}],['Shimmer',6,2,{0:.75,2:.35,4:.5}],['MidiChopper',0,3,{0:.6,2:.5,3:.667,5:.9}],['Pitch',1,3,{0:.25}],['FM',2,3,{1:.08,2:.2,3:.75,4:.4}],['Filter',3,3,{0:.3,1:.15,3:0}],['Mixer',7,1,{0:.45,1:.4,2:.4,3:.4}],['Utility',8,0,{2:0}],['EQ',9,0,{0:.52,1:.45,2:.48}],['Compressor',10,0,{0:.6,1:.35,2:.6,3:.6,4:.1}],['Utility',8,1,{1:0,2:.7}],['EQ',9,1,{0:0,2:.65}],['Echo',10,1,{0:.9,2:.35,6:0,7:.3}],['Reverb',11,1,{0:.85,2:.35}],['Mixer',12,0],['LFO',0,4,{0:.08,1:.5}],['Drift',1,4,{0:.3}],['Drift',2,4,{0:.2,1:.8}],['Drift',3,4,{0:.35,1:.4}],['LFO',4,4,{0:.15,1:.25}],['ADSR',5,4,{0:.8,1:.7,2:.5,3:.7,4:.7}],['Drift',6,4,{0:.15,1:.3}]],'0.1 1.2 2.3 3.4 4.5 0.6 6.7 7.8 8.9 9.10 0.11 11.12 12.13 13.14 14.15 15.16 16.17 0.18 18.19 19.20 20.21 5.22 10.22 17.22 21.22 22.23 23.24 24.25 22.26 26.27 27.28 28.29 25.30 29.30 31.3.0 32.1.3 33.7.0 34.14.1 35.16.4 0.36 36.5.2 37.30.1'],
'Ambient: Deep Tide':[[['Wander',0,0,{0:.36,5:.6}],['Pad',1,0,{0:.8,1:.9,2:.7,3:.25,4:.7}],['Filter',2,0,{0:.5,1:.25,3:0}],['Chorus',3,0,{0:.1,1:.6,3:.5}],['Shimmer',4,0,{0:.9,1:.55,2:.3,4:.5}],['Arp',0,1,{0:.67,1:.67}],['Euclid',0,2,{0:.47,1:.625}],['MidiMix',1,1,{0:.43}],['Wavetable',2,1,{0:.6,2:.35,3:.3,5:0}],['PitchShift',3,1,{2:.8,3:.35}],['Echo',4,1,{0:.5,2:.62,6:.9,7:.45}],['Delay',5,1,{0:1,2:.3}],['Reverb',6,1,{0:.95,1:.5,2:.55}],['Euclid',0,3,{0:1,1:.19}],['MidiMix',1,3,{0:.43}],['Pitch',2,3,{0:.25}],['Osc',3,3,{0:.08,1:.8,2:.25,3:.6,4:.5}],['Filter',4,3,{0:.25,1:.2,3:.25}],['Euclid',0,4,{0:.2,1:1}],['Noise',1,4,{0:.45,1:1,2:.25,3:.1}],['Filter',2,4,{0:.4,3:0}],['Delay',3,4,{0:.57,1:.5,2:.4}],['Reverb',4,4,{0:.9,2:.5}],['Mixer',7,1,{0:.45,1:.4,2:.35,3:.2}],['Utility',8,0,{2:0}],['EQ',9,0,{0:.55,1:.42,2:.45}],['Utility',8,1,{1:0,2:.75}],['EQ',9,1,{0:0,1:.48,2:.68}],['Phaser',10,1,{0:.08,1:.6,3:.35}],['Echo',11,1,{0:.9,2:.4,6:0,7:.35}],['Mixer',12,0],['LFO',0,5,{0:.1,1:.7}],['Drift',1,5,{1:.45}],['Drift',2,5,{0:.2,1:.7}],['Drift',3,5,{0:.3,1:.35}],['ADSR',4,5,{0:.7,1:.7,2:.5,3:.7,4:.75}],['Drift',5,5,{0:.15,1:.4}]],'0.1 1.2 2.3 3.4 0.5 5.7 6.7.b 7.8 8.9 9.10 10.11 11.12 0.14 13.14.b 14.15 15.16 16.17 18.19 19.20 20.21 21.22 4.23 12.23 17.23 22.23 23.24 24.25 23.26 26.27 27.28 28.29 25.30 29.30 31.20.0 32.2.0 33.8.0 34.10.2 0.35 35.1.3 36.30.1'],
'Ambient: Solar':[[['Wander',0,0,{0:.18,2:1,3:.65,4:.6,5:.5}],['Pitch',0,1,{0:.25}],['Drone',1,0,{2:.32,4:.55,5:.6,6:.45,7:.75,8:.55}],['Polivoks',2,0,{0:.38,1:.62,2:.45,3:.55}],['Phaser',3,0,{0:.06,1:.7,2:.4,3:.4}],['Drone',1,1,{1:1,2:.22,3:.62,4:.1,5:.85,6:.75,7:.8,8:.3}],['Polivoks',2,1,{0:.55,1:.6,2:.2,3:.7,4:1}],['Shimmer',3,1,{0:.85,1:.45,2:.35,3:.6,4:.55}],['Pad',1,2,{0:.6,1:.8,2:.55,3:.32,4:.65,5:.25,6:.12,7:.35}],['Chorus',2,2,{0:.12,1:.55,2:.8,3:.4}],['Filter',3,2,{0:.45,1:.25,2:.35,3:0}],['Echo',4,2,{0:.8,2:.4,3:.2,4:.6,5:.35,6:.5,7:.22}],['MidiChopper',1,3,{0:.6,2:.5,3:.5,5:.75,6:.15,7:.4}],['Osc',2,3,{0:.3,1:.75,2:.32,3:.72,4:1,6:.25,7:.6667,9:.45}],['Filter',3,3,{0:.22,1:.65,2:.85,3:.35}],['Dist',4,3,{0:.2,1:.45,2:.55}],['Arp',1,4,{1:.667,2:.6,3:.35}],['Melorhythm',2,4,{0:.7,2:.2}],['FM',3,4,{0:.75,1:.2,2:.25,3:.55,4:.4,5:.2,6:.25,7:.6}],['Delay',4,4,{0:.286,1:.5,2:.45}],['Euclid',0,5,{0:1,1:.19,2:.2}],['MidiMix',1,5,{0:.43,6:.3}],['Wavetable',2,5,{0:.15,2:.25,3:.6,4:.5,5:.6,6:.3333,7:.4,8:1}],['Filter',3,5,{0:.5,1:.4,2:.3,3:.5}],['Echo',4,5,{0:.5,2:.65,3:.3,4:.55,5:.4,6:1,7:.55}],['Euclid',0,6,{0:1,1:.32,3:.2}],['Melorhythm',1,6,{0:1,2:.45}],['Drum',2,6,{0:.8,1:.35,2:.45,3:.55}],['Euclid',0,7,{0:.8,1:.4,2:.3,3:.6}],['Euclid',0,8,{0:.4,1:.3,3:.75}],['MidiMix',1,7,{6:.55}],['Melorhythm',2,7,{0:1,2:.45}],['Papa',3,7,{0:.55,1:.45,2:.45,3:.5,4:.12,5:.45,6:.22,7:.55}],['Euclid',0,9,{0:1,1:.6,2:.13}],['Melorhythm',1,8,{0:1,2:.38}],['Noise',2,8,{0:.9,1:0,2:.55,3:.65}],['Euclid',0,10,{0:.73,1:.17,2:.5}],['Melorhythm',1,9,{0:1,2:.5}],['Drum',2,9,{0:1,1:.65,2:.3,3:.4}],['Mixer',4,7],['Delay',5,7,{0:.286,1:.42,2:.3}],['Reverb',6,7,{0:.8,1:.4,2:.25}],['Papa',1,10,{0:.72,1:.1,2:.18,3:.75,4:.2,5:.9,7:.3,8:1}],['Echo',2,10,{0:.9,2:.72,3:.35,4:.5,5:.5,6:.85,7:.65}],['Mixer',7,2,{0:.46,1:.66,2:.46,3:.25,4:.46,5:.58,6:.4,7:.24}],['Utility',8,1,{2:0}],['EQ',9,1,{0:.45,1:.49,2:.5}],['Compressor',10,1,{0:.58,1:.4,2:.55,3:.55,4:.14}],['Utility',8,2,{1:0,2:.95}],['EQ',9,2,{0:0,1:.56,2:.7}],['Compressor',10,2,{0:.45,1:.35,2:.4,3:.6,4:.2}],['Echo',11,2,{0:.9,2:.3,6:0,7:.2}],['Reverb',12,2,{0:.88,1:.4,2:.3}],['Mixer',13,1,{0:.6,1:.66}],['LFO',0,11,{0:.03,1:.3}],['Drift',1,11,{0:.1,1:.3}],['LFO',2,11,{0:.08,1:.45}],['Drift',3,11,{0:.15,1:.2}],['Drift',4,11,{0:.12,1:.6}],['Drift',5,11,{0:.2,1:.5}],['LFO',6,11,{0:.05,1:.35}],['Drift',7,11,{0:.18,1:.5}],['LFO',8,11,{0:.42,1:.3}],['Drift',9,11,{0:.3,1:.55}],['LFO',0,12,{0:0,1:1}],['LFO',1,12,{0:.07,1:1}],['Drift',2,12,{0:.15,1:.6}],['LFO',3,12,{0:.1,1:.4}],['LFO',4,12,{0:.13,1:.5}],['LFO',5,12,{0:.03,1:1}],['ReverseMod',6,12],['Drift',7,12,{0:.2,1:.6}],['Drift',8,12,{0:.1,1:.35}]],'0.1 1.2 2.3 3.4 0.5 5.6 6.7 0.8 8.9 9.10 10.11 1.12 12.13 13.14 14.15 0.16 16.17 17.18 18.19 0.21 20.21.b 21.22 22.23 23.24 25.26 26.27 28.30 29.30.b 30.31 31.32 33.34 34.35 36.37 37.38 27.39 32.39 35.39 38.39 39.40 40.41 42.43 4.44 7.44 11.44 15.44 19.44 24.44 41.44 43.44 44.45 45.46 46.47 44.48 48.49 49.50 50.51 51.52 47.53 52.53 54.3.0 55.3.1 56.6.0 57.5.3 58.2.4 59.8.5 60.8.6 61.10.0 62.14.0 63.13.6 64.44.3 65.17.2 66.21.6 67.25.1 68.33.1 69.70 70.44.6 71.22.0 72.44.7'],
'Ambient: Eclipse':[[['Caption',0,-.606,'ECLIPSE\nRight-click a slider to pin it. Master window has the layer faders.'],['Caption',-1.05,0,'PAD\nWander chords feed every layer. ADSR swells the filter.'],['Wander',0,0,{0:.18,1:.67,2:.67,3:.65,4:.55,5:.35}],['Pad',1,0,{0:.6,1:.75,2:.5,3:.36,4:.75,7:.15}],['Filter',2,0,{0:.48,1:.22,2:.35,3:0}],['Chorus',3,0,{0:.1,1:.5,2:.55,3:.4}],['Saturator',4,0,{0:.3333,1:.3,2:.45}],['Shimmer',5,0,{0:.8,1:.55,2:.28,3:.5,4:.3}],['ADSR',1,.848,{0:.75,1:.75,2:.45,3:.75,4:.72}],['LFO',2,.848,{0:.04,1:.22}],['Caption',-1.05,1.636,'CHOIR\nWavetable voices drift between vowels and glass.'],['Wavetable',1,1.636,{0:.15,1:.58,2:.65,3:.5,4:.8,5:.7,6:.17,7:.45,8:1}],['Polivoks',2,1.636,{0:.62,1:.2,2:.15,3:.3}],['Phaser',3,1.636,{0:.05,1:.6,2:.35,3:.4}],['Drift',1,2.606,{0:.08,1:.8}],['LFO',2,2.606,{0:.09,1:.35,2:.34}],['Caption',-1.05,3.273,'DEEP DRONE\nLeft and right get their own modulation.'],['Drone',1,3.273,{1:.34,2:.27,3:.5,4:.32,5:.55,6:.75,7:.8,8:.55}],['Polivoks',2,3.273,{0:.36,1:.55,2:.4,3:.45}],['Utility',3,3.273,{4:0}],['Utility',3,3.788,{3:0}],['Flanger',4,3.273,{0:.04,1:.7,2:.45,3:.45}],['Phaser',4,3.788,{0:.09,1:.65,2:.4,3:.5}],['Mixer',5,3.273],['Drift',2,4.242,{0:.1,1:.55}],['Caption',-1.05,4.909,'ARPEGGIO 3/16\nADSR plucks the FM brightness, pad swell darkens it.'],['Arp',0,4.909,{0:.67,1:.67,2:.5,3:.35}],['Pitch',0,5.394,{0:.75}],['FM',1,4.909,{0:.5,1:.2,2:.35,3:.55,4:.55,5:.15,6:.3,7:.4}],['Filter',2,4.909,{0:.6,1:.25,2:.3,3:0}],['Delay',3,4.909,{0:.714,1:.5,2:.45}],['Pan',4,4.909],['ADSR',1,5.727,{0:0,1:.34,2:0,3:.3,4:.82}],['ReverseMod',2,5.727,{0:.68}],['LFO',4,5.727,{0:.29,1:.75}],['Caption',-1.05,6.606,'POLYRHYTHM\nEuclidean motif, ping-pong tape echo.'],['Melorhythm',0,6.606,{0:.3125,1:.2,2:.8,3:.83,4:.5}],['Pitch',0,7.152,{0:.75}],['Osc',1,6.606,{0:.2,1:0,2:.28,3:.55,4:.8,5:.667,6:.15,7:.17,9:.18}],['Polivoks',2,6.606,{0:.52,1:.4,2:.35,3:.2}],['Echo',3,6.606,{0:.5,2:.55,3:.3,4:.6,5:.35,6:1,7:.4}],['Pan',4,6.606],['Drift',2,7.545,{0:.14,1:.5}],['LFO',4,7.545,{0:.22,1:.8,2:.34}],['Caption',-1.05,8.242,'STAR BELLS\nRare random chops into shimmer.'],['Pitch',0,8.242,{0:1}],['MidiChopper',0,8.727,{0:1,1:.8,2:.5,3:.3,4:.5,5:.34,6:.2,7:.6}],['FM',1,8.242,{0:.9517,1:.14,2:.8,3:.4,4:.35,7:.55}],['Shimmer',2,8.242,{0:.82,1:.45,2:.35,3:.55,4:.55}],['Mixer',6,6.606,{0:.36,1:.34,2:.3}],['LFO',5,7.545,{0:.06,1:.6}],['LFO',6,7.545,{0:.11,1:.6,2:.34}],['Caption',-1.05,9.697,'BREATHING BASS\nComes and goes with a slow LFO, pumps with the kick.'],['Euclid',0,9.697,{0:1,1:.3125,2:0}],['MidiMix',0,10.212,{0:.43}],['Pitch',0,10.909,{0:.25}],['Osc',1,9.697,{0:.12,1:.55,2:.22,3:.7,4:.7,5:.3333,6:0,7:0,9:.28}],['Filter',2,9.697,{0:.27,1:.3,2:.45,3:.38}],['Saturator',3,9.697,{0:0,1:.36,2:.38}],['Compressor',4,9.697,{0:.5,1:.5,2:.4,3:.45,4:.19}],['LFO',2,10.636,{0:.333,1:.3,3:1}],['Caption',-1.05,11.636,'PERCUSSION\nLoops of 16, 13 and 7 steps. Fades in now and then.'],['Euclid',0,11.636,{0:1,1:.1875}],['Drum',1,11.636,{0:0,1:.5,2:.45,3:.55}],['Follow',2,11.636,{0:0,1:.25,2:.4,3:1}],['Euclid',0,12.242,{0:.8,1:.385,3:.7}],['MidiChopper',1,12.242,{0:0,1:0,2:.25,3:.2,5:.65,7:.6}],['Drum',2,12.242,{0:.4,1:.62,2:.3,3:.3}],['Pan',3,12.242],['Echo',4,12.242,{0:.3,2:.35,3:.5,4:.6,6:.8,7:.3}],['Euclid',0,13.061,{0:.4,1:.29,2:.2,3:.6}],['Drum',1,13.061,{0:1,1:.55,2:.45,3:.34}],['Reverb',2,12.97,{0:.82,1:.45,2:.4}],['Mixer',5,11.636],['TransientShaper',6,11.636,{0:.62,1:.64,2:.4,3:.4}],['LFO',3,13.03,{0:.42,1:.8}],['Caption',-1.05,14.061,'ATMOSPHERE\nBand-passed wind and Papa sparks, panned by chance.'],['Euclid',0,14.061,{0:1,1:.0625}],['Noise',1,14.061,{0:.45,1:.9,2:.8,3:.14}],['TransientShaper',2,13.485,{0:0,2:1}],['Polivoks',2,14.061,{0:.55,1:.72,2:.25,3:.6,4:1}],['Pan',3,14.061],['Reverb',4,14.061,{0:.95,1:.45,2:.6}],['Euclid',0,14.788,{0:.9333,1:.22,2:.3,3:.5}],['Papa',1,14.788,{0:.62,1:.14,2:.3,3:.55,4:.15,5:.6,6:.2,7:.26}],['Echo',2,14.788,{0:.55,1:0,2:.62,3:.45,4:.5,5:.6,6:1,7:.55}],['Mixer',5,14.061,{0:.9,1:.8}],['Drift',2,15.727,{0:.16,1:.75}],['Drift',3,15.727,{0:.2,1:1}],['Caption',8,4.667,'MASTER · MID / SIDE\nMid stays solid, side gets air and echo. Tape glue at the end.'],['Mixer',8,5.273,{0:.47,1:.54,2:.4,3:.68,4:.2,5:.08,6:.62}],['Utility',9,5.273,{2:0}],['EQ',10,5.273,{0:.42,1:.5,2:.6}],['Compressor',11,5.273,{0:.68,1:.3,2:.65,3:.6,4:.1}],['Utility',9,6.182,{1:0,2:.46}],['EQ',10,6.182,{0:.12,1:.5,2:.56}],['Echo',11,6.182,{0:.625,2:.3,3:.45,4:.6,6:.7,7:.12}],['Mixer',12,5.273],['Saturator',13,5.273,{0:.3333,1:.16,2:.48,4:.54,name:'Eclipse'}],['LFO',7,6.545,{0:0,1:.3}],['LFO',7,7.121,{0:.12,1:.45,2:.34}],['LFO',8,6.545,{0:0,1:1,2:.34}],['LFO',8,7.121,{0:0,1:.9,2:.34}],['LFO',8,7.697,{0:.075,1:.9,2:.34}]],'2.3 3.4 4.5 5.6 6.7 2.8 8.4.0 9.4.0 2.11 11.12 12.13 14.11.0 15.12.0 2.17 17.18 18.19 18.20 19.21 21.23 20.22 22.23 24.18.0 2.26 26.27 27.28 28.29 29.30 30.31 31.49 27.32 32.28.1 8.33 33.29.0 34.31.0 2.36 36.37 37.38 38.39 39.40 40.41 41.49 42.39.0 43.41.0 2.45 45.46 46.47 47.48 48.49 50.49.0 51.49.1 2.54 53.54.b 54.55 55.56 56.57 57.58 58.59 64.59 60.57.0 62.63 63.64 65.66 66.67 67.68 68.69 70.71 71.72 63.73 69.73 72.73 73.74 75.68.0 77.78 78.79 79.80 80.81 81.82 82.86 83.84 84.85 85.86 87.80.0 88.81.0 7.90 13.90 23.90 49.90 59.90 74.90 86.90 99.90.2 100.90.3 101.90.4 102.90.5 103.90.5 90.91 91.92 92.93 93.97 90.94 94.95 95.96 96.97 97.98',[[90,0,'Pad'],[90,1,'Choir'],[90,2,'Drone'],[90,3,'Arpeggios'],[90,4,'Bass'],[90,5,'Percussion'],[90,6,'Atmosphere'],[4,0,'Pad brightness'],[30,1,'Echo trail'],[94,2,'Stereo width']]],
'Dub Techno: Undertow':[[["Caption",-1.05,0.0,"UNDERTOW · 122 BPM\nDub techno. Master has the layer faders."],["Wander",0,0.0,{"0":0.1818,"1":0.67,"2":0.67,"3":0.6,"4":0.5,"5":0.3}],["Caption",-1.05,0.752,"KICK\nSwitch cycles 4 patterns every 8 bars, the last is a breakdown."],["Euclid",0,0.752,{"0":1.0,"1":0.25,"2":0.0,"3":0.5}],["Clip",0,1.212,{"0":0.333},[[0,1,36,1],[4,1,36,1],[8,1,36,1],[12,1,36,1],[16,1,36,1],[20,1,36,1],[24,1,36,1],[28,1,36,1],[30,1,36,0.45]]],["Euclid",0,1.658,{"0":0.4666666666666667,"1":0.25,"2":0.0,"3":0.5}],["Clip",0,2.118,{"0":0},[[0,1,36,1],[11,1,36,0.4]]],["MidiSwitch",1,0.752,{"0":0.5,"2":1,"3":0}],["Drum",2,0.752,{"0":0,"1":0.4,"2":0.6,"3":0.82}],["Saturator",3,0.752,{"0":0.3333,"1":0.2,"2":0.44}],["EQ",4,0.752,{"0":0.56,"1":0.42,"2":0.46}],["TransientShaper",5,0.752,{"0":0.57,"1":0.5,"2":0.1}],["Caption",-1.05,2.715,"RUMBLE\nKick into dark reverb, low-pass and diode, ducked by the kick."],["Reverb",0,2.715,{"0":0.42,"1":0.82,"2":1}],["Filter",1,2.715,{"0":0.18,"1":0.22,"2":0.45,"3":0}],["Drift",1,3.45,{"0":0.06,"1":0.14}],["Saturator",2,2.715,{"0":0.6667,"1":0.24,"2":0.4}],["Utility",3,2.715,{"0":0.5,"2":0}],["Follow",4,2.715,{"0":0,"1":0.19,"2":0.12,"3":0.97}],["ReverseMod",5,2.715,{"0":0.68}],["ReverseMod",5,3.106,{"0":0.63}],["ReverseMod",5,3.497,{"0":0.6}],["Caption",-1.05,4.039,"BASS\nChord root, rhythm from two clips. Sometimes stutters."],["Pitch",0,4.039,{"0":0.25}],["Clip",0,4.291,{"0":0},[[3,2,36,1],[6,1,36,0.7],[11,3,36,0.9]]],["Clip",0,4.736,{"0":0.333},[[2,2,36,1],[10,1,36,0.7],[14,2,36,0.8],[19,2,36,1],[23,1,36,0.6],[27,4,36,0.9]]],["MidiSwitch",1,4.039,{"0":1,"2":0.667,"3":0.22,"4":0.6,"5":0.29,"6":0.27,"8":0.3}],["MidiMix",2,4.039,{"0":0.4286}],["Osc",3,4.039,{"0":0.1,"1":0.55,"2":0.26,"3":0.62,"4":0.5,"5":0,"6":0.22,"7":0,"9":0.18}],["Filter",4,4.039,{"0":0.26,"1":0.2,"2":0.4,"3":0.22}],["Utility",5,4.039,{"0":0.5}],["Caption",-1.05,5.333,"DUB STABS\nRare chords. Square LFO jumps the echo time."],["Euclid",0,5.333,{"0":0.8,"1":0.15384615384615385,"2":0.2,"3":0.5}],["Euclid",0,5.794,{"0":0.6666666666666666,"1":0.09090909090909091,"2":0.4,"3":0.5}],["MidiSwitch",1,5.333,{"0":1,"2":0.667,"3":0.28,"4":0.6,"5":0.857,"6":0.636,"8":0.45}],["MidiMix",2,5.333,{"0":0.4286}],["Osc",3,5.333,{"0":0.45,"1":0,"2":0.22,"3":0.55,"4":0.7,"5":0.333,"6":0,"7":0.333,"8":1}],["ADSR",3,6.32,{"0":0,"1":0.28,"2":0,"3":0.25,"4":0.8}],["Polivoks",4,5.333,{"0":0.42,"1":0.48,"2":0.35,"3":0.35}],["LFO",4,6.065,{"0":0.167,"1":0.3,"2":0.667,"3":1}],["Chorus",5,5.333,{"0":0.15,"1":0.4,"2":0.7,"3":0.35}],["Drift",5,5.86,{"0":0.08,"1":0.22}],["Echo",6,5.333,{"0":0.5,"1":1,"2":0.62,"3":0.35,"4":0.55,"5":0.3,"6":0.85,"7":0.42}],["Reverb",7,5.333,{"0":0.86,"1":0.4,"2":0.3}],["BeatRepeat",8,5.333,{"0":0.16,"1":0.833,"2":0.2667,"3":0.636,"4":0.333,"5":0.35,"6":0.5,"9":1,"10":0.55,"11":0.4,"13":0.48,"14":0.4}],["Caption",-1.05,7.033,"GLASS\nHigh FM drops into ping-pong echo and shimmer."],["Pitch",0,7.033,{"0":0.75}],["MidiChopper",0,7.285,{"0":1,"1":0.8,"2":0.75,"3":0.55,"4":0.5,"5":0.16,"7":0.5}],["FM",1,7.033,{"0":0.75,"1":0.16,"2":0.4,"3":0.5,"4":0.5,"5":0.1,"6":0.25,"7":0.6}],["Echo",2,7.033,{"0":0.6,"1":1,"2":0.64,"3":0.45,"4":0.6,"5":0.35,"6":1,"7":0.5}],["LFO",2,7.912,{"0":0,"1":0.2,"2":0.667,"3":1}],["Shimmer",3,7.033,{"0":0.76,"1":0.55,"2":0.16,"3":0.5,"4":0.35}],["Pan",4,7.033],["LFO",4,7.285,{"0":0.07,"1":0.55}],["Caption",-1.05,8.664,"PAD + DRONE\nSlow filters; the drone fades in and out."],["Pitch",0,8.664,{"0":0.25}],["Pad",0,8.915,{"0":0.55,"1":0.7,"2":0.55,"3":0.3,"4":0.8,"7":0.1}],["Filter",1,8.664,{"0":0.45,"1":0.3,"2":0.35,"3":0}],["LFO",1,9.39,{"0":0.03,"1":0.35}],["Phaser",2,8.664,{"0":0.05,"1":0.65,"2":0.45,"3":0.35}],["Drone",3,8.664,{"0":0.3333,"1":0.333,"2":0.25,"3":0.5,"4":0.4,"5":0.4,"6":0.6,"7":0.6,"8":0.45}],["Polivoks",4,8.664,{"0":0.4,"1":0.35,"2":0.3,"3":0.5}],["Drift",4,9.39,{"0":0.05,"1":0.45}],["Flanger",5,8.664,{"0":0.03,"1":0.6,"2":0.4,"3":0.3}],["Utility",6,8.664,{"0":0.4}],["LFO",6,9.194,{"0":0,"1":0.7}],["Caption",-1.05,9.945,"TEXTURES\nWind, vinyl ticks and rare Papa sparks."],["Euclid",0,9.945,{"0":1.0,"1":0.0625,"2":0.0,"3":0.5}],["Euclid",0,10.406,{"0":0.6666666666666666,"1":0.45454545454545453,"2":0.13333333333333333,"3":0.5}],["Euclid",0,10.867,{"0":0.9333333333333333,"1":0.06666666666666667,"2":0.3333333333333333,"3":0.5}],["Noise",1,9.975,{"0":0.5,"1":0.85,"2":0.8,"3":0.2}],["Noise",1,10.406,{"0":0.85,"1":0,"2":0.5,"3":0.8}],["Papa",1,10.867,{"0":0.55,"1":0.2,"2":0.3,"3":0.5,"4":0.2,"5":0.7,"6":0.25,"7":0.45}],["Polivoks",2,9.945,{"0":0.55,"1":0.68,"2":0.2,"3":0.6,"4":1}],["LFO",2,10.675,{"0":0.02,"1":0.45}],["Pan",3,9.945],["LFO",3,10.197,{"0":0.08,"1":0.85}],["Drift",3,10.797,{"0":0.14,"1":0.35}],["Echo",4,9.945,{"0":0.3,"1":1,"2":0.45,"3":0.6,"4":0.75,"6":1,"7":0.35}],["Echo",5,9.945,{"0":0.8,"1":1,"2":0.64,"3":0.5,"4":0.45,"5":0.5,"6":1,"7":0.55}],["Reverb",6,9.945,{"0":0.9,"1":0.5,"2":0.45}],["Caption",-1.05,11.827,"PERCUSSION\nOffbeat hat, ghost 16ths, backbeat clap, rim stutters."],["Euclid",0,11.827,{"0":0.2,"1":0.25,"2":0.13333333333333333,"3":0.5}],["Euclid",0,12.288,{"0":1.0,"1":0.4375,"2":0.2,"3":0.5}],["Euclid",0,12.748,{"0":0.4666666666666667,"1":0.125,"2":0.26666666666666666,"3":0.5}],["Euclid",0,13.209,{"0":0.8,"1":0.23076923076923078,"2":0.3333333333333333,"3":0.5}],["Drum",1,11.827,{"0":0.4,"1":0.6,"2":0.28,"3":0.4}],["Drum",1,12.32,{"0":0.4,"1":0.78,"2":0.1,"3":0.2}],["Drum",1,12.81,{"0":0.6,"1":0.45,"2":0.3,"3":0.3}],["Drift",1,13.30,{"0":0.1,"1":0.3}],["MidiSwitch",2,11.827,{"0":0,"3":0.25,"4":0.8,"5":0,"6":0.27,"7":0.4,"8":0.4}],["Drum",3,11.827,{"0":1,"1":0.7,"2":0.1,"3":0.26}],["Reverb",4,11.827,{"0":0.74,"1":0.5,"2":0.32}],["Mixer",5,11.827,{"0":0.5,"1":0.4,"2":0.45,"3":0.4}],["Echo",6,11.827,{"0":0.4,"1":1,"2":0.42,"3":0.55,"4":0.7,"6":0.7,"7":0.18}],["LFO",6,12.706,{"0":0.333,"1":0.2,"2":0.667,"3":1}],["Caption",8.95,5.303,"MASTER · MID / SIDE\nMid stays solid, side gets air and echo. Low end stays mono."],["Mixer",10,5.303,{"0":0.78,"1":0.52,"2":0.42,"3":0.34,"4":0.6,"5":0.55,"6":0.62}],["Utility",11,5.303,{"0":0.5}],["Utility",12,5.303,{"2":0}],["Utility",12,5.833,{"1":0,"2":0.62}],["EQ",13,5.303,{"0":0.38,"1":0.5,"2":0.5}],["EQ",13,5.833,{"0":0.06,"1":0.52,"2":0.6}],["Compressor",14,5.303,{"0":0.72,"1":0.3,"2":0.6,"3":0.6,"4":0.08}],["Echo",14,6.042,{"0":0.5,"1":1,"2":0.3,"3":0.55,"4":0.7,"6":0.6,"7":0.16}],["Mixer",15,5.303],["Mixer",16,5.303,{"0":0.42,"1":0.46,"2":0.8,"3":0.76,"4":0.82}],["Saturator",17,5.303,{"0":0.3333,"1":0.1,"2":0.5,"4":0.5,"name":"Undertow"}]],"3.7 4.7 5.7 6.7 7.8 8.9 9.10 10.11 8.13 13.14 15.14.0 14.16 16.17 8.18 18.19 18.20 18.21 19.17.0 1.23 24.26 25.26 23.27 26.27.b 27.28 28.29 29.30 20.30.0 32.34 33.34 1.35 34.35.b 35.36 35.37 36.38 37.38.0 38.40 40.42 39.42.0 41.42.2 42.43 43.44 1.46 46.47 47.48 48.49 50.49.0 49.51 51.52 53.52.0 1.56 56.57 58.57.0 57.59 1.55 55.60 60.61 62.61.0 61.63 63.64 65.64.0 67.70 70.73 74.73.0 73.75 76.75.0 68.71 77.71.2 71.78 69.72 72.79 79.80 82.86 83.87 84.88 85.90 90.91 89.86.2 88.92 86.93 87.93 92.93 91.93 93.94 95.94.0 44.97 52.97 59.97 64.97 75.97 78.97 80.97 97.98 21.98.0 98.99 98.100 99.101 101.103 100.102 102.104 103.105 104.105 11.106 17.106 30.106 105.106 94.106 106.107",[[106,0,"Kick"],[106,1,"Rumble"],[106,2,"Bass"],[106,4,"Percussion"],[97,0,"Stabs"],[97,1,"Glass"],[97,2,"Pad"],[97,3,"Drone"],[97,4,"Wind"],[97,5,"Vinyl"],[97,6,"Sparks"],[42,2,"Dub echo"],[14,0,"Rumble tone"],[100,2,"Stereo width"]],122],
};
// Keep the original pad available without duplicating its wiring.
{
 const name='Breathing Pad',[nodes,...rest]=PRE[name];
 PRE[name+' · Classic']=PRE[name];
 PRE[name]=[nodes.map(([k,x,y,...args])=>k=='Filter'?['SEM',x,y,[.28,.2,.08,.16,.01,0]]:[k,x,y,...args]),...rest];
 PRE[name][0][3][3]={2:.12}
}
PRE['Moog: 2 · 904A']=[[['Osc',0,0,{0:0,1:0,3:.65,4:.035,7:0,10:.035,11:.035,12:(Math.log2(41.25/110)+6)/13.5,13:1}],
 ['Filter',1,0,{0:Math.log2(3180/30)/9,1:.775,2:.53,3:0,5:1}]],'01',[[0,12,'Tone'],[1,0,'Cutoff'],[1,1,'Resonance'],[1,2,'Drive']]];
PRE['IDM: Night Ferry']=[[
 ['Caption',0,0,'01   SWELL\nD Dorian · M/S'],
 ['Wander',1,0,{0:.18,1:.667,2:.67,3:.62,4:.26,5:.52}],
 ['Pad',2,0,{0:.18,1:.48,2:.38,3:.58,4:.52}],
 ['ADSR',2,0.697,{0:.44,1:.68,2:.44,3:.55,4:.72,5:.52,6:1}],
 ['LFO',1,0.697,{0:.036,1:.69,2:0}],
 ['LFO',3,0.697,{0:.365,1:.36,2:0}],
 ['SEM',4,0,{0:.427,1:.29,2:.21,3:.16}],
 ['Utility',5,0,{2:0}],
 ['Utility',5,0.5455,{1:0,2:.69}],
 ['EQ',6,0,{0:.28,2:.47}],
 ['EQ',6,0.5455,{0:.09,2:.62}],
 ['Reverb',7,0,{0:.78,1:.49,2:.31,3:.6,4:.21}],
 ['Caption',0,1.6364,'02   KEEL\n5 in 13 · mono'],
 ['Euclid',1,1.6364,{0:.8,1:.3846,2:.1333}],
 ['MidiMix',2,1.6364,{0:.429,2:.25,6:.89,7:.25}],
 ['Osc',3,1.6364,{0:0,1:.14,2:.218,3:.87,4:.27,5:.667,6:.24,7:0,9:.13,10:.22,11:.17,13:1}],
 ['ADSR',3,2.5152,{0:.028,1:.24,2:.25,3:.19,4:.656,5:.52,6:1}],
 ['SEM',4,1.6364,{0:.229,1:.16,2:.21,3:0}],
 ['Caption',0,3.3636,'03   SIGNAL\nTwin VCO · L/R'],
 ['Euclid',1,3.3636,{0:.6667,1:.3636,2:.0667}],
 ['LFO',1,3.8182,{0:.018,1:.92,2:.333}],
 ['MidiMix',2,3.3636,{0:.429,6:.37}],
 ['MidiChopper',3,3.3636,{1:.6,3:.389,7:.47}],
 ['Osc',4,3.3636,{0:.21,1:0,2:.32,3:.52,4:.22,5:.333,6:.17,7:.167,9:.17,10:.24,11:.18,13:1}],
 ['Osc',4,4.2424,{0:0,1:.08,2:.4,3:.58,4:.14,5:.667,7:0,9:.12,10:.12,11:.19,13:1}],
 ['ADSR',3,4.1515,{0:.056,1:.325,2:.28,3:.32,4:.704,5:.52,6:1}],
 ['ZDF',5,3.7879,{0:.399,1:.343,2:.31,3:.14,6:.108}],
 ['Utility',6,3.3636,{4:0}],
 ['Utility',6,3.9091,{3:0}],
 ['EQ',7,3.3636,{0:.36,1:.54,2:.44}],
 ['EQ',7,3.9091,{0:.36,1:.47,2:.61}],
 ['Echo',8,3.3636,{0:.6,2:.45,3:.28,4:.66,5:.19,6:.93,7:.295}],
 ['Reverb',9,3.3636,{0:.65,1:.48,2:.23}],
 ['Caption',0,5.2727,'04   GLASS\n3 in 14 · tape'],
 ['Euclid',1,5.2727,{0:.8667,1:.2143,2:.2}],
 ['LFO',1,5.7273,{0:.062,1:.97,2:0}],
 ['MidiMix',2,5.2727,{0:.429,6:.39}],
 ['Wavetable',3,5.2727,{0:.1,1:.16,2:.28,3:.57,4:.28,5:.08,6:0,7:.43,8:1,9:.12,10:1}],
 ['ADSR',3,6.2424,{0:.032,1:.22,2:.21,3:.23,4:.7,5:.52,6:1}],
 ['SEM',4,5.2727,{0:.452,1:.313,2:.16,3:.15}],
 ['Delay',5,5.2727,{0:.43,1:.48,2:.32,3:.667,4:.26}],
 ['LFO',5,5.7879,{0:.23,1:.5,2:0}],
 ['Pan',6,5.2727],
 ['Reverb',7,5.2727,{0:.69,1:.5,2:.28}],
 ['Caption',0,7.0606,'05   ENGINE\n4 bars per turn'],
 ['Euclid',1,7.0606,{0:1,1:.25,2:0}],
 ['Euclid',1,7.5152,{0:1,1:.1875,2:0}],
 ['Euclid',1,7.9697,{0:1,1:0,2:0}],
 ['MidiSwitch',2,7.0606,{2:.833}],
 ['Drum',3,7.0606,{1:.488,2:.408,3:.78,4:.8}],
 ['ADSR',3,7.6061,{0:.004,1:.126,2:.11,3:.14,4:.708,5:.52,6:1}],
 ['SEM',4,7.0606,{0:.421,1:.087,2:.105,3:0}],
 ['Follow',5,7.0606,{0:.04,1:.195,2:.35,3:.97}],
 ['Caption',0,8.5455,'06   SPRAY\n5 in 9 · 606'],
 ['Euclid',1,8.5455,{0:.5333,1:.5556,2:.0667}],
 ['Drift',1,9,{0:.335,1:.64}],
 ['Melorhythm',2,8.5455,{0:1,2:.64}],
 ['Drum',3,8.5455,{0:.4,1:.425,2:.36,3:.61,4:.2}],
 ['ADSR',3,9.0909,{0:.008,1:.109,2:.18,3:.13,4:.61,5:.52,6:1}],
 ['SEM',4,8.5455,{0:.816,1:.156,2:.1,3:.04}],
 ['LFO',5,9.2121,{0:.342,1:.46,2:0}],
 ['Pan',5,8.5455],
 ['Caption',0,9.9091,'07   HULL\n2 in 7 · CR-78'],
 ['Euclid',1,9.9091,{0:.4,1:.2857,2:.1333}],
 ['Melorhythm',2,9.9091,{0:1,2:.59}],
 ['Drum',3,9.9091,{0:1,1:.255,2:.43,3:.48,4:.4}],
 ['ADSR',3,10.4545,{0:.015,1:.145,2:.12,3:.19,4:.645,5:.52,6:1}],
 ['SEM',4,9.9091,{0:.617,1:.29,2:.12,3:.065}],
 ['Pan',5,9.9091,{0:.43}],
 ['Caption',0,11.2727,'08   FOAM\nLate clap · CR-78'],
 ['Euclid',1,11.2727,{0:1,1:.0625,2:.2667}],
 ['Melorhythm',2,11.2727,{0:1,2:.58}],
 ['Drum',3,11.2727,{0:.6,1:.43,2:.395,3:.52,4:.4}],
 ['ADSR',3,11.8182,{0:.007,1:.191,2:.17,3:.165,4:.625,5:.52,6:1}],
 ['SEM',4,11.2727,{0:.655,1:.12,2:.11,3:.1}],
 ['Mixer',6,9.9091,{0:.255,1:.215,2:.66}],
 ['BeatRepeat',7,9.9091,{0:.156,1:.833,2:.8,3:.27,4:.167,5:.18,13:.427,14:.42}],
 ['Reverb',8,9.9091,{0:.32,1:.55,2:.166}],
 ['Caption',0,12.6364,'09   BEACON\nRare · 15 steps'],
 ['Euclid',1,12.6364,{0:.9333,1:.0667,2:.4}],
 ['Melorhythm',2,12.6364,{0:1,2:.127}],
 ['Drift',2,13.1818,{0:.29,1:.38}],
 ['Papa',3,12.6364,{0:.301,1:.41,2:.042,3:.27,4:.069,5:.025,6:.245,7:.53}],
 ['ADSR',3,13.4545,{0:.043,1:.18,2:.14,3:.29,4:.65,5:.52,6:1}],
 ['SEM',4,12.6364,{0:.406,1:.27,2:.17,3:.16}],
 ['Echo',5,12.6364,{0:.7,2:.55,3:.26,4:.56,5:.23,6:.88,7:.46}],
 ['Reverb',6,12.6364,{0:.85,1:.43,2:.41}],
 ['Caption',10,4.9091,'10   RETURN\nKick sidechain'],
 ['Mixer',10,5.2727,{0:.23,1:.404,2:.441,3:.322,4:.48,5:.44}],
 ['Compressor',11,5.2727,{0:.719,1:.34,2:.35,3:.468,4:0,5:.61}],
 ['Mixer',12,5.2727,{0:.417,1:.5,name:'Night Ferry'}]
],
 '1.2 1.3 4.5.0 2.6 3.6.0 5.6.0 6.7 6.8 7.9 8.10 9.11 10.11 1.14 13.14.b 14.15 14.16 15.17 16.17.0 1.21 19.21.b 20.21.6 21.22 22.23 22.24 22.25 23.26 24.26 25.26.0 26.27 26.28 27.29 28.30 29.31 30.31 31.32 1.36 34.36.b 35.36.6 36.37 36.38 37.39 38.39.0 39.40 40.42 41.42.0 42.43 45.48 46.48 47.48 48.49 48.50 49.51 50.51.0 51.52 54.56 55.56.2 56.57 56.58 57.59 58.59.0 59.61 60.61.0 63.64 64.65 64.66 65.67 66.67.0 67.68 55.68.0 70.71 55.71.2 71.72 71.73 72.74 73.74.0 61.75 68.75 74.75 75.76 76.77 79.80 80.82 81.82.1 80.83 82.84 83.84.0 84.85 85.86 11.88 17.88 32.88 43.88 77.88 86.88 88.89 52.89 51.90 89.90',
 [[51,0,'Kick Cut'],[90,0,'Kick Vol'],[49,2,'Tail'],
  [17,0,'Bass Cut'],[88,1,'Bass Vol'],[14,6,'Pulse'],
  [6,0,'Pad Cut'],[88,0,'Pad Vol'],[5,0,'Swell'],
  [26,0,'Lead Cut'],[88,2,'Lead Vol'],[31,2,'Echo'],
  [39,0,'Stab Cut'],[88,3,'Stab Vol'],[40,1,'Tape'],
  [59,0,'Hat Cut'],[75,0,'Hat Vol'],[56,2,'Flow'],
  [67,0,'Rim Cut'],[75,1,'Rim Vol'],[76,0,'Glitch'],
  [74,0,'Clap Cut'],[75,2,'Clap Vol'],[71,2,'Scatter'],
  [84,0,'Papa Cut'],[88,5,'Papa Vol'],[80,2,'Beacon'],
  [11,2,'Space'],[89,5,'Duck'],[88,4,'Perc Vol']],112];
PRE['Electro: Funkstrecke']=[[
 // Bass. Switch the rhythm independently of the four-bar harmonic clock.
 ['Wander',0,0,{0:.182,1:0,2:.667,3:.28,4:.22,5:.48}],
 ['Clip',1,0,{0:0},[[0,1.6,38,1],[2,.8,38,.68],[3,.7,38,.8],[6,1.5,38,.96],[8,1,38,.74],[10,.75,38,.9],[11,1.6,38,1],[14,.8,38,.82]]],
 ['Euclid',1,.52,{1:.375,2:.07}],
 ['MidiSwitch',2,0,{0:.5,2:1,3:.09,4:1,5:.09,6:.18,8:.44}],
 ['MidiMix',3,0,{0:3/7,2:.25}],
 ['Pitch',3,.78,{0:.25}],
 ['Expression',4,0,{0:1,1:.66,3:.11,4:.23,5:1/3}],
 ['Osc',5,0,{0:.055,1:.27,2:.08,3:.8,4:.29,6:.08,7:0,9:.09,10:.18,11:.26,13:1,14:1,20:.5,21:1}],
 ['Filter',6,0,{0:.43,1:.51,2:.38,3:0,6:.46,7:.19,8:1,10:1}],
 ['ADSR',5,.91,{0:.012,1:.19,2:.53,3:.118,4:.96,5:.68,6:1}],
 ['Amp',7,0,{0:1,1:.14,2:.54,3:.46,4:.57,6:1,7:.2,8:.27,9:.46}],
 // Two interlocking clocks. Velocity colors the attack of the sync voice.
 ['Arp',1,1.65,{0:.333,1:.667,2:0,3:.52}],
 ['Expression',2,1.65,{1:.61,2:.135,3:.15,4:.36,5:.5}],
 ['Shaper',3,1.65,{0:.5,1:.75,2:.68,shape:[[0,0,0],[.028,1,-.58],[.34,.19,.32],[.55,.32,-.24],[1,0,0]]}],
 ['Osc',4,1.65,{0:.09,1:0,2:.115,3:.54,4:.22,6:.16,7:.167,11:.23,14:1,17:1/3,18:.07,19:.94,21:1,view:1}],
 ['SEM',5,1.65,{0:.47,1:.46,2:.3,3:.08,4:.06,6:1,7:.38,8:.24,9:1,11:1}],
 ['Echo',6,1.65,{0:.5,2:.39,3:.41,4:.56,5:.08,6:.91,7:.25}],
 ['Drift',1,2.36,{0:.11,1:.3}],
 ['LFO',2,2.45,{0:.795,1:.005}],
 // Short, hollow replies with a slower pulse-width sweep.
 ['MidiChopper',1,3.15,{0:.6,1:.8,2:.5,3:.43,4:0,5:.64,6:.08,7:.45}],
 ['Shaper',2,3.15,{0:1,1:.75,2:.98,3:.5,shape:[[0,0,-.4],[.045,1,-.5],[.24,.52,.2],[.62,.27,-.45],[1,0,0]]}],
 ['Osc',3,3.15,{0:.08,1:.04,2:.2,3:.79,4:.16,5:1,6:.19,7:0,10:.27,11:.25,14:1,15:.36,17:2/3,18:1/7,19:.52,20:1,21:1,view:1}],
 ['ZDF',4,3.15,{0:.62,1:.42,2:.2,3:.11,4:.44,6:.12,7:.53,8:.23,9:1}],
 ['Pan',5,3.15,{0:.34}],
 ['Delay',6,3.15,{0:2/7,1:.41,2:.25,3:2/3,4:.5}],
 ['LFO',3,3.91,{0:.21,1:.51,2:1/3}],
 // A sine carrier drives both audio slots. Keep it out of the master.
 ['Osc',1,4.72,{1:0,2:.13,3:.79,4:.03,5:0,7:0,16:1,21:1}],
 ['Melorhythm',0,4.72,{0:.3125,1:.27,2:.62,3:5/6,4:.5}],
 ['Osc',2,4.72,{1:0,2:.17,3:.49,4:.12,5:0,6:.025,7:0,14:1,17:1,19:.53,21:1,view:1}],
 ['Polivoks',3,4.72,{0:.68,1:.3,2:.15,3:.1,5:.5,6:.52}],
 ['MultiSat',4,4.72,{1:1/3,2:.21,3:.57,4:.73,6:.17,7:.46,8:.71,9:.26,10:.5,11:.54,12:.62,13:.33,14:.37,15:1}],
 ['Echo',5,4.72,{0:.7,2:.5,3:.56,4:.71,6:.9,7:.4}],
 // Drum grid, off-beat metal and a quieter tuned return.
 ['Euclid',0,6.12,{1:.25}],
 ['Drum',1,6.12,{0:0,1:.47,2:.265,3:.58,4:.6}],
 ['Euclid',0,6.65,{0:7/15,1:.125,2:4/15}],
 ['Drum',1,6.65,{0:.2,1:.61,2:.34,3:.65,4:.2}],
 ['Euclid',0,7.18,{0:.8,1:5/13,2:2/15}],
 ['Drum',1,7.18,{0:.4,1:.46,2:.19,3:.45,4:.6}],
 ['Redux',2,7.18,{0:.79,1:.47,2:.14,3:.29,4:1,6:.32}],
 ['Erosion',3,7.18,{0:.71,1:.34,2:.31,3:.68,4:.78}],
 ['Resonator',4,7.18,{0:.49,1:.19,2:.83,3:.75,4:.76}],
 ['Mixer',5,6.12,{0:.315,1:.47,2:.47,3:.28}],
 ['OTT',6,6.12,{0:.24,1:.35,2:.48,3:.85,5:.51,7:.47}],
 // Long-form fades and independent drift keep the parts trading places.
 ['Shaper',7,1.65,{1:0,2:.74,shape:[[0,.08,0],[.12,.24,-.4],[.29,.92,.14],[.48,.51,-.1],[.63,0,0],[.72,0,.33],[.89,1,-.34],[1,.08,0]]}],
 ['LFO',7,3.15,{0:.056,1:.72,2:1/3}],
 ['Drift',6,4.72,{0:.12,1:.4}],
 ['Mixer',8,3.15,{0:.68,1:.065,2:.44,3:.16,4:.53}],
 ['Utility',9,3.15,{0:.46,2:.58,name:'Funkstrecke'}],
 ['Caption',0,1.65,'FUNKSTRECKE · 118 BPM\nSync and pulse trade phrases. Open Master to play the mix.'],
 ['Caption',0,3.15,'PULSE\nTry the Ring knob as the width sweeps. The amber point holds while a note plays.']
 ],'1.3 2.3 0.4 3.4.b 4.5 5.6 5.9 9.6 6.7 6.8 7.8 6.8.0 9.8.9 8.10 0.11 11.12 12.13 12.14 12.15 13.14.18 12.15.0 14.15 15.16 17.15.8 18.14.16 0.19 19.20 19.21 19.22 20.22.10 21.22 22.23 23.24 25.21.15 0.27 27.26 27.28 26.28.19 26.29.6 27.29 28.29 29.30 27.30 30.31 32.33 34.35 36.37 37.38 38.39 39.40 0.40 33.41 35.41 39.41 40.41 41.42 10.46 16.46 24.46 31.46 42.46 43.46.1 44.46.2 45.46.3 46.47',
 [[46,4,'Drums'],[46,0,'Bass'],[8,0,'Cutoff'],[8,1,'Resonance'],[46,1,'Sync'],[14,18,'Sweep'],[46,2,'Pulse'],[21,19,'Ring'],[46,3,'Radio'],[28,19,'FM'],[30,9,'Return'],[31,2,'Echo']],118];
// Display order does not change parameter indices.
const ORDER={SEM:[0,1,2,3,4,5,7,8],Filter:[0,1,2,3,4,6,7],Polivoks:[0,1,2,3,4,5,6],ZDF:[0,1,2,3,4,5,6,7,8],Delay:[0,1,2,3,4],Saturator:[1,2,3,4],Osc:[5,6,0,1,7,8,9,2,3,4],Wavetable:[5,0,1,6,7,8,2,3,4],Pad:[0,1,2,3,4,5,7],ADSR:[0,1,2,3,4,5],Drum:[0,4,1,2,3]},TOGGLE={Shaper:[4,5],MultiSat:[0,15],Redux:[4,5],SEM:5,ZDF:5,Filter:4,LFO:3,Echo:1,Osc:8,Wavetable:8,Drone:9,Papa:8,Polivoks:4,BeatRepeat:[9,15],MidiSwitch:10};
const defaultRows=Object.fromEntries(Object.entries(DEF).map(([k,[,p]])=>[k,p.map((_,i)=>i)]));
// Cache only topology. Voicing and page switches still respond to control messages.
const layouts=new Map(),freeRows=[12,...ORDER.Osc],stepRows=[defaultRows.Steps.slice(0,8),defaultRows.Steps.slice(8)];
function layout(n){
 if(!dirty&&layouts.has(n.id))return layouts.get(n.id);
 const v=n.kind=='Osc'?!patch.wires.some(w=>w[1]==n.id&&w.length==2):
  n.kind=='Mixer'?defaultRows.Mixer.slice(0,mixRows(n)):vcaSource(n);
 if(!dirty)layouts.set(n.id,v);
 return v
}
const freeOsc=n=>n.kind=='Osc'&&layout(n);
const ampRows=Object.fromEntries(['SEM','ZDF','Filter','Polivoks'].map(k=>[k,[...ORDER[k],ORDER[k].at(-1)+2]]));
const rows=n=>n.kind=='Osc'&&n.view?(n.p[17]?[15,16,18,19]:[15,16]):ampRows[n.kind]&&n.p[KEY_INDEX[n.kind]+2]>.5?ampRows[n.kind]:freeOsc(n)?freeRows:n.kind=='BeatRepeat'?(n.view?[7,8,9,10,11,12,13,14]:[0,1,2,3,4,5,6,15]):ORDER[n.kind]||(n.kind=='Mixer'?layout(n):n.kind=='Steps'?stepRows[n.view?1:0]:defaultRows[n.kind]);
const cat=n=>DEF[n.kind][0],col=n=>CAT[cat(n)][1];
const extraHeight=n=>n.kind=='Shaper'?72:n.kind=='Expression'?46:n.kind=='Osc'&&n.view?48:n.kind=='MidiPad'?102:n.kind=='LFO'?36:n.kind=='BeatRepeat'?90:n.kind=='MidiSwitch'?64:n.kind=='Chords'?110:n.kind=='TimeWarp'?92:(n.kind=='Compressor'||cat(n)=='mod'||n.kind=='EQ'||n.kind=='Echo'||n.kind=='Wavetable'||n.kind=='Sampler'?46:n.kind=='Clip'||n.kind=='Saturator'?64:n.kind=='TransientShaper'?46:0);
const GRID=10,grid=v=>Math.round(v/GRID)*GRID;
// Keep LFO blocks at 180 px so saved layouts still fit.
const rowStep=n=>n.kind=='LFO'?21:23;
const paramTop=n=>n.y+36+(family(n.kind)?23:0);
const hh=n=>grid(n.kind=='Caption'?textH(n)+3:39+rows(n).length*rowStep(n)+extraHeight(n)+(family(n.kind)?25:0));
const hasIn=n=>n.kind=='Shaper'||['midi','inst','fx'].includes(cat(n))||n.kind=='ADSR'||n.kind=='Follow'||n.kind=='ReverseMod';
const midiIn=n=>cat(n)=='midi'||cat(n)=='inst'||!!KEY_INDEX[n.kind]||['ADSR','Shaper','Resonator','MultiSat'].includes(n.kind);
const canVCA=n=>layout(n)?.p[8]<=.5;
function vcaSource(n){
 const a=inputs(n).map(w=>byId(w[0])).filter(AUD),v=a[0];
 return a.length==1&&(v.kind=='Osc'||v.kind=='Wavetable')&&patch.wires.filter(w=>w[0]==v.id).length==1?v:null
}
const accepts=(t,f)=>cat(t)!='note'&&(t.kind!='MidiSwitch'||cat(f)=='mod'||inputs(t).length<4||inputs(t).some(w=>w[0]==f.id))&&(t.kind!='Mixer'||inputs(t).length<16||inputs(t).some(w=>w[0]==f.id))&&(cat(f)=='mod'?t.kind=='Expression'||t.kind=='ReverseMod'||t.kind=='Compressor'&&f.kind=='Follow':['gen','midi'].includes(cat(f))?midiIn(t):['inst','fx'].includes(cat(f))&&(cat(t)=='fx'||t.kind=='Follow'));
const cv=document.querySelector('canvas'),g=cv.getContext('2d'),menu=document.getElementById('menu');
let live={},ghosts=[],sig,hold,patch={nodes:[],wires:[],pins:[],bpm:96},id=0,view={x:30,y:80,z:.85},drag,from,mouse=[0,0],ac,node,an,step=0;
let dirty=1,refresh=1,sweep,marquee,buf,mini,ups=[],rollId,sampleTarget;const sampleAssets=new Map(),sampleReady=new Map(),samplePending=new Map(),sel=new Set(),send=()=>{dirty=refresh=1};
// Continuous controls can reach the worklet before the next animation frame.
// A pending graph update already includes the current values.
// Build the PD bank away from the real-time thread and transfer it once.
let sentBank=0;
function prepareOsc(n){
 const rate=dspRate(1);
 if(sentBank==rate||n.kind!='Osc'||R(n.p[20]*2)!=1)return;
 const bank=voyagerBank(rate);
 node.port.postMessage({type:'voyager',rate,bank},bank.map(t=>t.buffer));sentBank=rate
}
function control(n){
 if(!dirty&&node&&n)prepareOsc(n);
 if(!dirty&&node)node.port.postMessage(n?{type:'control',id:n.id,p:n.p,gain:n.gain}:{type:'control',master:patch.master});
 refresh=1
}
const detail={Osc:13,SEM:6,Wavetable:10,ADSR:6,Filter:5,Delay:5},badge={Osc:'921B',SEM:'OTA',Wavetable:'AA',ADSR:'Hi-Res',Filter:'904A',Delay:'ms'},toneBits={Osc:1,Wavetable:1,Pad:3};
const toneBit=(n,i)=>i==4?toneBits[n.kind]&1:i==7?toneBits[n.kind]&2:0;
// Keep raw values in old files until the corresponding control is touched.
function amount(n,i,v=n.p[i],live=false){
 const bit=toneBit(n,i);
 if(!bit||(!live&&(n.linked&bit)))return v;
 return bit==1?v*.5:Math.min(1,v*2)
}
function setParam(n,i,v){
 if(i==2&&n.legacyShape){delete n.legacyShape;send()}
 const bit=toneBit(n,i);
 if(bit&&!(n.linked&bit)){n.linked|=bit;send()}
 n.p[i]=Math.max(0,Math.min(1,v))
}
function resetParam(n,i){setParam(n,i,DEF[n.kind][1][i][1]*(toneBit(n,i)==1?.5:1))}
// Rates are patch settings. Edit a draft so a series of choices incurs
// only one worklet reconfiguration and one undo step.
const settings=document.getElementById('settings'),rates=document.getElementById('rates');
const dspRate=i=>(ac?.sampleRate||48000)*(patch.rates||STOCK_RATES)[i]/48;
const rateLabels=[
 ['Mix & other FX','Set the main rate for the master, buses, delay, reverb and other effects. Filters and drive effects can also run at twice this rate.'],
 ['Synths & drums','Set the instrument rate, including oscillators, drums and samples. Maximum 96 kHz.'],
 ['Filters · max','SEM and ZDF use this rate. Moog and Polivoks use it for audio FM or HW, otherwise they follow the mix.'],
 ['Dist & Saturator','Higher rates reduce foldback from clipping and saturation.'],
 ['MultiSat','Set the rate for both drive stages and the feedback loop.'],
 ['Amp & Cabinet','Set the rate for the tube stages, tone stack and speaker filters.']
];
let draft;
function showRates(){
 const base=draft[0];
 for(const b of rates.querySelectorAll('[data-cap]'))
  b.setAttribute('aria-pressed',draft.every((v,i)=>v==Math.min(STOCK_RATES[i],+b.dataset.cap)));
 for(const b of rates.querySelectorAll('[data-group]')){
  const i=+b.dataset.group,v=+b.value;
  b.hidden=i>1&&v!=base&&v!=2*base;b.setAttribute('aria-pressed',draft[i]==v)
 }
}
function closeRates(){
 rates.hidden=true;settings.setAttribute('aria-expanded','false')
}
for(const [i,[label,tip]] of rateLabels.entries()){
 const row=rates.querySelector('article').appendChild(document.createElement('div'));
 row.setAttribute('role','group');row.setAttribute('aria-label',label);
 const name=row.appendChild(document.createElement('span'));name.textContent=label;name.dataset.tip=tip;
 for(const v of [48,96,192]){
  if(v>STOCK_RATES[i])break;
  const b=row.appendChild(document.createElement('button'));
  b.dataset.group=i;b.value=v;b.textContent=v;b.dataset.tip=tip;
  b.onclick=()=>{
   draft[i]=v;
   if(!i)for(let j=2;j<draft.length;j++)draft[j]=Math.max(v,Math.min(2*v,draft[j]));
   showRates()
  }
 }
}
for(const b of rates.querySelectorAll('[data-cap]'))b.onclick=()=>{
 draft=STOCK_RATES.map(v=>Math.min(v,+b.dataset.cap));showRates()
};
settings.onclick=()=>{
 if(!rates.hidden)return closeRates();
 menu.hidden=true;draft=[...(patch.rates||STOCK_RATES)];showRates();
 rates.hidden=false;settings.setAttribute('aria-expanded','true');
 const r=settings.getBoundingClientRect();
 rates.style.left=Math.max(6,Math.min(r.left,innerWidth-rates.offsetWidth-6))+'px';
 rates.style.top=Math.max(6,Math.min(r.bottom+6,innerHeight-rates.offsetHeight-6))+'px'
};
rates.querySelector('.apply').onclick=()=>{
 if(draft.every((v,i)=>v==STOCK_RATES[i]))delete patch.rates;
 else patch.rates=draft;
 closeRates();send();commit()
};
addEventListener('pointerdown',e=>{if(!rates.hidden&&!rates.contains(e.target)&&!settings.contains(e.target))closeRates()},true);
addEventListener('resize',closeRates);
addEventListener('keydown',e=>{
 if(!rates.hidden&&e.key=='Escape'){closeRates();settings.focus()}
 else if(!rates.hidden&&(e.metaKey||e.ctrlKey))closeRates()
});
let snap=false;
const magnet=document.getElementById('snap');
magnet.onclick=e=>{
 if(secondary(e))return arrange();
 snap=!snap;magnet.setAttribute('aria-pressed',String(snap))
};
magnet.oncontextmenu=arrange;
function arrange(){
 const nodes=patch.nodes;if(!nodes.length)return;
 // Group nearby coordinates before snapping so a grid boundary cannot split a row.
 function bands(axis,span){
  const groups=[];
  for(const n of [...nodes].sort((a,b)=>a[axis]-b[axis])){
   const last=groups.at(-1);
   // Keep short blocks and captions above the modules they already sit over.
   if(!last||n[axis]-last[0][axis]>span||
      axis=='y'&&last.some(m=>Math.abs(m.x-n.x)<W/2&&m.y+hh(m)<=n.y))groups.push([n]);
   else last.push(n)
  }
  return groups
 }
 const cols=new Map(),lines=bands('y',165),step=W+30;
 bands('x',130).forEach((group,i)=>{for(const n of group)cols.set(n,i)});
 let width=0;
 for(const line of lines){
  let next=0;
  for(const n of line.sort((a,b)=>a.x-b.x)){const col=Math.max(next,cols.get(n));cols.set(n,col);next=col+1}
  width=Math.max(width,next)
 }
 // Widely scattered nodes would otherwise make a sparse diagonal.
 if(width*lines.length>4*nodes.length){
  const sorted=lines.flat().sort((a,b)=>a.y-b.y),count=Math.ceil(Math.sqrt(nodes.length*2));
  lines.length=0;
  for(let i=0;i<sorted.length;i+=count){
   const line=sorted.slice(i,i+count).sort((a,b)=>a.x-b.x);
   line.forEach((n,j)=>cols.set(n,j));lines.push(line)
  }
 }
 // Keep the block nearest the visible top left in place, even on a large canvas.
 const pos=[],distance=n=>Math.hypot(view.x+n.x*view.z,view.y+n.y*view.z-56);
 let top=0,best=Infinity,x0,y0;
 for(const line of lines){
  let height=330;
  for(const n of line){
   const x=cols.get(n)*step,d=distance(n);
   if(d<best){best=d;x0=grid(n.x-x);y0=grid(n.y-top)}
   pos.push([n,x,top]);height=Math.max(height,hh(n)+30)
  }
  top+=height
 }
 commit();
 for(const [n,x,y] of pos){n.x=x0+x;n.y=y0+y}
 repaint=true;commit()
}
function align(n){if(snap){n.x=grid(n.x);n.y=grid(n.y)}}
function add(kind,x,y,preset=false){
 const p=DEF[kind][1].map(d=>d[1]);
 if(!preset&&(kind=='Wavetable'||kind=='ADSR'||kind=='SEM'))p[detail[kind]]=1;
 if(!preset&&kind=='Osc')p[14]=p[21]=1;
 const n={id:++id,kind,x,y,p};
 if(kind=='Shaper')n.shape=structuredClone(DEFAULT_SHAPE);
 if(kind=='MidiPad')n.pad=Array(8).fill(0);
 if(kind=='TimeWarp')n.curve=[shape(CURVES[0].Half),shape(CURVES[1].Full)];
 if(!preset&&toneBits[kind]){n.linked=toneBits[kind];p[4]*=.5}
 align(n);patch.nodes.push(n);send();return id
}
const toggle=w=>{const i=patch.wires.findIndex(v=>v.join()==w.join());i<0?patch.wires.push(w):drop(patch.wires[i]);send()};
// Keep channel gains, modulation and pins attached to their sources.
function drop(w){const m=byId(w[1]);
 if(m.kind=='Mixer'&&w.length<3){const i=inputs(m).indexOf(w);m.p.splice(i,1);m.p.push(.5);
  patch.wires=patch.wires.filter(v=>!(v[1]==m.id&&v[2]==i));patch.pins=patch.pins.filter(q=>!(q[0]==m.id&&q[1]==i));
  for(const v of patch.wires)if(v[1]==m.id&&v[2]>i)v[2]--;for(const q of patch.pins)if(q[0]==m.id&&q[1]>i)q[1]--}
 patch.wires=patch.wires.filter(v=>v!=w)}
function load(name,[x,y]){const[nodes,w,pins=[],bpm]=PRE[name];if(bpm){patch.bpm=bpm;bpmUI()}const ids=nodes.map(([k,c,r,o,notes])=>{const i=add(k,x+c*200,y+r*(name=='Drum Machine'?170:330),true);const m=patch.nodes.at(-1);if(typeof o=='string')m.text=o;else if(o){const{name,shape:pts,view,...q}=o;if(name)m.name=name;if(pts)m.shape=structuredClone(pts);if(view)m.view=view;Object.assign(m.p,q)}if(notes)patch.nodes.at(-1).notes=structuredClone(notes);if(k=='TimeWarp'&&o?.[1]===0)patch.nodes.at(-1).curve[1]=shape(CURVES[1].Pump);return i});
 if(w)for(const s of w.split(' ')){const[a,b,i]=(s.includes('.')?s.split('.'):[...s]).map(c=>c=='b'?-1:+c);patch.wires.push(i!=null?[ids[a],ids[b],i]:[ids[a],ids[b]])}for(const[a,i,t]of pins)patch.pins.push([ids[a],i,t]);send()}
load('Ambient Pad',[0,0]);
async function play(btn){
 if(ac){if(ac.state=='running'){ac.suspend();btn.textContent='▶ Play'}else{ac.resume();btn.textContent='❚❚ Pause'}return}
 ac=new AudioContext({sampleRate:48000,latencyHint:.012});btn.textContent='❚❚ Pause';
 const src=document.getElementById('engine').textContent;
 try{await ac.audioWorklet.addModule(URL.createObjectURL(new Blob([src],{type:'text/javascript'})))}
 catch{await ac.audioWorklet.addModule('data:text/javascript,'+encodeURIComponent(src))}
 node=new AudioWorkletNode(ac,'pb',{outputChannelCount:[2]});an=ac.createAnalyser();node.connect(an).connect(ac.destination);
 ac.onstatechange=()=>{repaint=true;displayFrames=paintMs=busy=idle=0};
 node.port.onmessage=({data})=>{
  if(data[3]!=null)paceMeters(data[3]);
  step=data[0];live=Object.fromEntries(data[1]);
  // Preserve short note flashes when multiple reports share one display frame.
  if(!reports)midi={};
  for(const [id,value] of data[2])midi[id]=value;
  reports++
 };
 send();ensureSamples();
}
function ensureSamples(){if(!node||!ac)return;for(const[id,key]of sampleReady)if(byId(id)?.sampleKey!=key)sampleReady.delete(id);for(const n of patch.nodes)if(n.kind=='Sampler'&&n.sampleKey&&sampleReady.get(n.id)!=n.sampleKey)pushSample(n.id,n.sampleKey)}
async function pushSample(id,key){if(samplePending.get(id)==key||sampleReady.get(id)==key)return;const file=sampleAssets.get(key);if(!file||!node||!ac)return;samplePending.set(id,key);
 try{const b=await ac.decodeAudioData(await(await fetch(file.data)).arrayBuffer()),n=byId(id);if(!node||n?.sampleKey!=key||sampleAssets.get(key)!=file)return;
  const left=b.getChannelData(0).slice(),right=(b.numberOfChannels>1?b.getChannelData(1):b.getChannelData(0)).slice();node.port.postMessage({type:'sample',id,key,left,right,rate:b.sampleRate},[left.buffer,right.buffer]);sampleReady.set(id,key)
 }catch{if(byId(id)?.sampleKey==key)alert('Could not decode this audio file')}finally{if(samplePending.get(id)==key)samplePending.delete(id)}}
function openSample(n){sampleTarget=n.id;document.getElementById('sampleFile').click()}
async function loadSample(input){const file=input.files[0],n=byId(sampleTarget);input.value='';if(!file||!n)return;if(file.size>32*1024*1024){alert('Sample size limit is 32 MB');return}
 try{const data=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file)}),key=globalThis.crypto?.randomUUID?.()||`${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  const asset={name:file.name,data};sampleAssets.set(key,asset);n.sampleKey=key;n.sampleName=file.name;sampleReady.delete(n.id);send();if(ac)pushSample(n.id,key);commit()
 }catch{alert('Could not read the audio file')}}
const mac=/Mac/.test(navigator.platform),secondary=e=>e.button==2||mac&&e.button==0&&e.ctrlKey;
let space=false,lastX=innerWidth/2,lastY=innerHeight/2,wheelZoom;
if(mac){
 const help=document.getElementById('help');
 help.querySelector('[data-nav]').innerHTML='<b>Two fingers</b> pan · pinch to zoom';
 for(const key of help.querySelectorAll('b'))key.textContent=key.textContent.replace('Ctrl','⌘')
}
const world=e=>[(e.clientX-view.x)/view.z,(e.clientY-view.y)/view.z];
const at=([x,y])=>patch.nodes.findLast(n=>x>=n.x&&x<=n.x+W&&y>=n.y&&y<=n.y+hh(n));
const row=(n,[,y])=>rows(n)[Math.floor((y-paramTop(n))/rowStep(n))]??-1;
const curveTop=n=>paramTop(n)+rows(n).length*rowStep(n);
// The gap between bars belongs to neither cell. Bit zero is the lowest note.
const padX=(n,c)=>n.x+30+16*c+(c>=4?4:0);
function padCell(n,[x,y]){
 const bar=x>=padX(n,4)?4:0,c=Math.floor((x-padX(n,bar))/16),r=5-Math.floor((y-curveTop(n))/16);
 return c>=0&&c<4&&r>=0&&r<6?{c:c+bar,r}:null
}
function paintNotes(d,cell){
 if(!cell)return;
 const {c,r}=cell,{pad}=d.pad,prev=d.last||cell;
 const steps=Math.max(1,Math.abs(c-prev.c),Math.abs(r-prev.r));
 let changed=false;
 // Interpolate fast drags, using the first cell to choose draw or erase.
 for(let i=1;i<=steps;i++){
  const col=R(prev.c+(c-prev.c)*i/steps),bit=1<<R(prev.r+(r-prev.r)*i/steps);
  const next=d.erase?pad[col]&~bit:pad[col]|bit;
  if(next!==pad[col]){pad[col]=next;changed=true}
 }
 d.last=cell;
 if(changed)send()
}
// Beat Repeat maps horizontal motion to frequency and vertical motion to width.
const inPad=(n,[x,y])=>x>=n.x+10&&x<=n.x+160&&y>=curveTop(n)+50&&y<=curveTop(n)+86;
function xyPad(n,[x,y]){n.p[10]=Math.max(0,Math.min(1,(x-n.x-10)/150));n.p[11]=Math.max(0,Math.min(1,1-(y-curveTop(n)-50)/36));control(n)}
function shapeHit(n,[x,y],edit){
 const a=n.shape,u=(x-n.x-10)/150,v=1-(y-curveTop(n)-3)/60;
 if(u<-.025||u>1.025||v<-.1||v>1.05)return false;
 const i=a.findIndex(t=>Math.hypot((t[0]-u)*150,(t[1]-v)*60)<6),
  j=Math.max(0,Math.min(a.length-2,a.findLastIndex(t=>t[0]<=u)));
 if(!edit)drag={shaper:n,i,j,y,c:a[j][2]};
 else{
  if(i>0&&i<a.length-1)a.splice(i,1);
  else if(i<0&&a.length<16&&u>a[j][0]+.01&&u<a[j+1][0]-.01)a.splice(j+1,0,[u,Math.max(0,Math.min(1,v)),0]);
  shapePaths.delete(a);send()
 }
 return true
}
function bendShape(d,[x,y]){
 const n=d.shaper,a=n.shape,i=d.i;
 if(i<0)a[d.j][2]=Math.max(-1,Math.min(1,d.c+(y-d.y)*Math.sign(a[d.j+1][1]-a[d.j][1])/40));
 else{
  if(i&&i<a.length-1)a[i][0]=Math.max(a[i-1][0]+.01,Math.min(a[i+1][0]-.01,(x-n.x-10)/150));
  a[i][1]=Math.max(0,Math.min(1,1-(y-curveTop(n)-3)/60))
 }
 shapePaths.delete(a);send()
}
function paint(d,[px,py]){const n=d.curve,i=Math.max(0,Math.min(31,Math.floor((px-n.x-10)/150*32))),y=Math.max(0,Math.min(1,(py-curveTop(n))/64)),v=n.view?1-y:y,c=n.curve[n.view?1:0],a=d.i??i,u=d.v??v;
 for(let j=Math.min(a,i);j<=Math.max(a,i);j++)c[j]=a==i?v:u+(v-u)*(j-a)/(i-a);d.i=i;d.v=v;send()}
const filterNames=['Moog','Polivok','ZDF','SEM'],satNames=['Tube','Tape','Diode','Trans'],warpNames=['Time','Vol'];
// Parameter names carry common controls. The three mode sliders have different meanings.
function switchType(n,kind){
 if(!kind||n.kind==kind)return;
 const key=(k,name)=>name=='mode'?k+'Mode':name,bank=n.bank??={};
 const before=DEF[n.kind][1].map(([name])=>key(n.kind,name)),after=DEF[kind][1].map(([name])=>key(kind,name));
 for(let i=0;i<before.length;i++)bank[before[i]]={value:n.p[i]};
 for(const w of [...patch.wires])if(w[1]==n.id&&w[2]>=0){
  const k=before[w[2]],j=after.indexOf(k);
  if(j>=0)w[2]=j;else{(bank[k].sources??=[]).push(w[0]);drop(w)}
 }
 patch.pins=patch.pins.filter(q=>{
  if(q[0]!=n.id)return true;
  const k=before[q[1]],j=after.indexOf(k);
  if(j<0){bank[k].pin=q.slice(2);return false}
  q[1]=j;return true
 });
 n.kind=kind;n.p=after.map((k,i)=>{
  const old=bank[k];if(!old)return k=='ota'?1:DEF[kind][1][i][1];
  for(const id of old.sources||[])if(byId(id))patch.wires.push([id,n.id,i]);
  if(old.pin)patch.pins.push([n.id,i,...old.pin]);
  delete bank[k];return old.value
 });
 delete live[n.id];sig=null;send()
}
function tabs(n,y,names,active,left=10){
 const x=n.x+left,w=(162-left)/names.length;
 g.font='10px system-ui';g.textAlign='center';
 for(let i=0;i<names.length;i++){
  const on=i==active;
  box(x+i*w,y,w-2,18,4,on?col(n):'#1c2028');g.fillStyle=on?'#11141a':'#bbc7db';
  g.fillText(names[i],x+i*w+(w-2)/2,y+9,w-5)
 }
}
function tabIndex(n,p,y,count,left=10){
 const x=p[0]-n.x-left;
 return x>=0&&x<160-left&&p[1]>=y&&p[1]<y+18?Math.floor(x*count/(162-left)):-1
}
// Round from the pointer origin so fractional trackpad moves accumulate.
function moveNodes(n,p){
 const group=sel.has(n.id)?patch.nodes.filter(m=>sel.has(m.id)):[n];
 return {n,p,items:group.map(m=>[m,m.x,m.y])}
}
cv.onpointerdown=e=>{
 wheelZoom=null;lastX=e.clientX;lastY=e.clientY;
 menu.hidden=true;cv.setPointerCapture(e.pointerId);const p=mouse=world(e);
 if(e.button==1||space&&e.button==0){e.preventDefault();drag={pan:1};cv.style.cursor='grabbing';return}
 const h=at(p);
 if(h?.kind=='MidiPad'&&!from&&(secondary(e)||!e.button&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey)){
  const cell=padCell(h,p);
  if(cell){
   drag={pad:h,erase:secondary(e)||!!(h.pad[cell.c]>>cell.r&1)};
   paintNotes(drag,cell);return
  }
 }
 if(secondary(e)){
  if(from){from=null;return}
  const i=h?row(h,p):-1,w=!h&&patch.wires.find(w=>hit(w,p));
  sweep={x:e.clientX,y:e.clientY,last:p,h,i};
  if(h){if(i<0)kill(h)}else if(w)cut(w);
  else if(!e.altKey){sweep.menu=true;openMenu(e)}
  return
 }
 if(e.button)return;
 if(e.ctrlKey||e.metaKey||e.shiftKey){if(!h){sel.clear();marquee=[p,p]}else if(e.shiftKey)flip(h);else drag={dup:h,p,x:e.clientX,y:e.clientY};return}
 if(from&&connect(p,h))return;
 const types=h&&family(h.kind);
 if(types){const i=tabIndex(h,p,h.y+35,types.length);if(i>=0){switchType(h,types[i]);return}}
 if(h&&p[1]<h.y+30){
  const u=p[0]-h.x,i=headerParam(h,u);
  if(h.kind=='Osc'&&u>=139&&u<160){h.view^=1;repaint=true;return}
  if(i>=0){
   if(!KEY_INDEX[h.kind]||i!=KEY_INDEX[h.kind]+2||canVCA(h)){h.p[i]^=1;control(h)}
   return
  }
 }
 if(h?.kind=='Osc'&&h.view){
  const y=curveTop(h),a=tabIndex(h,p,y,4),b=tabIndex(h,p,y+23,3);
  if(a>=0||b>=0){if(a>=0)h.p[17]=a/3;else h.p[20]=b/2;control(h);return}
 }
 if(h?.kind=='BeatRepeat'){if(p[1]<h.y+30&&p[0]>h.x+90&&p[0]<h.x+160){h.view^=1;return}if(inPad(h,p)){h.p[9]=1;drag={xy:h};xyPad(h,p);return}}
 if(h?.kind=='MidiSwitch'){const k=switchCell(h,p);if(k>=0&&k<inputs(h).length){h.p[0]=0;h.p[1]=k/3;send();return}}
 if(h?.kind=='Saturator'){const i=tabIndex(h,p,curveTop(h),4);if(i>=0){h.p[0]=i/3;control(h);return}}
 if(h?.kind=='Steps'&&p[1]<h.y+30&&p[0]>h.x+70&&p[0]<h.x+160||h?.kind=='Chords'&&p[1]>h.y+197){h.view^=1;return}
 if(h?.kind=='Shaper'&&shapeHit(h,p,false))return;
 if(h?.kind=='TimeWarp'){const view=tabIndex(h,p,h.y+6,2,91);if(view>=0){h.view=view;repaint=true;return}
  const top=curveTop(h);if(p[1]>=top&&p[0]>h.x+9&&p[0]<h.x+161){const k=h.view?1:0;
   if(p[1]<=top+64){drag={curve:h};paint(drag,p)}else{const f=Object.values(CURVES[k]),j=tabIndex(h,p,top+68,f.length);if(f[j]){h.curve[k]=shape(f[j]);send()}}return}}
 for(const n of patch.nodes)if(cat(n)!='note'&&Math.hypot(p[0]-n.x-W,p[1]-n.y-15)<11){
  from=n;drag={output:p};return
 }
 const n=h;if(!n){sel.clear();drag={pan:1};return}
 const i=row(n,p);
 if(!sel.has(n.id))sel.clear();
 if(i>=0&&(TOGGLE[n.kind]===i||TOGGLE[n.kind]?.includes?.(i))){n.p[i]=n.p[i]>.5?0:1;control(n);return}
 drag=i<0?moveNodes(n,p):{n,i};
};
cv.onpointermove=e=>{
 const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
 mouse=world(e);if(from&&e.buttons&2&&!sweep)from=null; // Pressing right while holding left generates a pointermove.
 if(sweep){if(Math.hypot(e.clientX-sweep.x,e.clientY-sweep.y)>6)sweep.moved=1;if(!sweep.moved)return;
  if(sweep.menu){const b=menuButton(e);if(b!==sweep.hover){sweep.hover?.classList.remove('hot');b?.classList.add('hot');sweep.hover=b}return}
  const a=sweep.last,k=Math.ceil(Math.hypot(mouse[0]-a[0],mouse[1]-a[1])/8)||1;
  for(let j=1;j<=k;j++){const q=[a[0]+(mouse[0]-a[0])*j/k,a[1]+(mouse[1]-a[1])*j/k],h=at(q),w=patch.wires.find(w=>hit(w,q));if(h)kill(h);else if(w)cut(w)}sweep.last=mouse;return}
 if(marquee){const[a]=marquee;marquee[1]=mouse;sel.clear();for(const n of patch.nodes)if(n.x<Math.max(a[0],mouse[0])&&n.x+W>Math.min(a[0],mouse[0])&&n.y<Math.max(a[1],mouse[1])&&n.y+hh(n)>Math.min(a[1],mouse[1]))sel.add(n.id);return}
 if(!drag||drag.output)return;
 if(drag.dup){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;const h=drag.dup;if(!sel.has(h.id)){sel.clear();sel.add(h.id)}
  const i=[...patch.nodes.filter(n=>sel.has(n.id))].indexOf(h),made=paste(copy(),mouse[0]-drag.p[0],mouse[1]-drag.p[1]);drag=moveNodes(made[i],mouse);return}
 if(drag.pad)return paintNotes(drag,padCell(drag.pad,mouse));
 if(drag.shaper)return bendShape(drag,mouse);
 if(drag.curve){paint(drag,mouse);return}if(drag.xy){xyPad(drag.xy,mouse);return}
 if(drag.pan){view.x+=dx;view.y+=dy;mouse=world(e)}
 else if(drag.i!=null){const {n,i}=drag;setParam(n,i,amount(n,i)+dx/view.z/(e.shiftKey?1500:150));control(n)}
 else for(const [m,x,y] of drag.items){m.x=x+(mouse[0]-drag.p[0]);m.y=y+(mouse[1]-drag.p[1]);align(m)}
};
cv.onpointerup=e=>{
 if(drag?.dup)flip(drag.dup);
 if(drag?.output&&from&&e.button==0){
  const p=world(e);
  if(Math.hypot(p[0]-drag.output[0],p[1]-drag.output[1])*view.z>4)connect(p)
 }
 if(sweep?.menu&&sweep.moved){
  const b=menuButton(e);sweep.hover?.classList.remove('hot');
  if(b)b.onclick(e);else menu.hidden=true
 }else if(sweep?.h&&!sweep.moved&&sweep.i>=0){pin(sweep.h,sweep.i);send()}
 sweep=marquee=drag=null;cv.style.cursor=space?'grab':''};
function cancelDrag(){
 if(sweep?.menu)menu.hidden=true;
 if(drag?.output)from=null;
 if(sweep||drag||marquee){sweep=marquee=drag=null;repaint=true;commit()}
 cv.style.cursor=space?'grab':''
}
cv.onpointercancel=cv.onlostpointercapture=cancelDrag;
addEventListener('keydown',e=>{
 if(e.code!='Space'||rollId||e.target.matches('input,textarea,button')||e.metaKey||e.ctrlKey)return;
 e.preventDefault();space=true;if(!drag)cv.style.cursor='grab'
});
addEventListener('keyup',e=>{if(e.code=='Space'){space=false;if(!drag)cv.style.cursor=''}});
addEventListener('blur',()=>{space=hold=false;wheelZoom=null;cancelDrag()});
const flip=n=>sel.has(n.id)?sel.delete(n.id):sel.add(n.id);
// Preview, click and drag use the same target, including the second MIDI Mix jack.
function target(p,h=at(p)){
 const [x,y]=p,mod=cat(from)=='mod';
 if(h&&h!=from){
  const i=row(h,p);
  if(i>=0&&(mod||from.kind=='Expression'||AUD(from)&&audioSlot(h.kind,i)))return [from.id,h.id,i]
 }
 let best,d=mod?11:Math.max(38,Math.min(60,28/view.z));
 for(const n of patch.nodes){
  if(n==from||!hasIn(n))continue;
  const b=n.kind=='MidiMix'&&y-n.y>24.5,dist=n==h&&(!mod||n.kind=='Expression')?0:Math.hypot(x-n.x,y-n.y-(b?34:15));
  if(dist>=d||!accepts(n,from))continue;
  best=b?[from.id,n.id,-1]:[from.id,n.id];d=dist
 }
 return best
}
function connect(p,h){
 const w=target(p,h);if(!w)return false;
 const n=byId(w[1]),i=w[2];
 if(i>=0&&toneBit(n,i)&&!patch.wires.some(c=>c[1]==n.id&&c[2]==i))setParam(n,i,amount(n,i));
 if(i==null&&cat(from)=='mod'&&['Expression','ReverseMod'].includes(n.kind))
  for(const v of inputs(n))if(v[0]!=from.id&&cat(byId(v[0]))=='mod')drop(v);
 toggle(w);from=null;return true
}
function editText(n){const t=document.body.appendChild(document.createElement('textarea'));t.value=n.text||'';
 const z=view.z;t.style.cssText=`position:fixed;z-index:4;box-sizing:border-box;left:${view.x+n.x*z}px;top:${view.y+n.y*z}px;width:${W*z}px;height:${Math.max(70,(hh(n)+22)*z)}px;font:${14*z}px/${22*z}px system-ui;padding:${7*z}px ${10*z}px ${7*z}px ${13*z}px;background:#253449;color:#c7e4ff;border:1px solid #91caff;border-radius:${8*z}px;resize:none;outline:none;overflow:hidden`;
 t.onblur=()=>{n.text=t.value;t.remove();send();commit()};t.onkeydown=e=>{e.stopPropagation();if(e.key=='Escape')t.blur()};setTimeout(()=>t.focus())}
cv.ondblclick=e=>{const p=world(e),n=at(p),i=n?row(n,p):-1;if(n?.kind=='Shaper'&&shapeHit(n,p,true))return;if(n?.kind=='BeatRepeat'&&inPad(n,p)){n.p[9]=0;send();return}if(n?.kind=='Caption')return editText(n);if(i>=0){resetParam(n,i);control(n)}else if(n?.kind=='Clip')openRoll(n);else if(n?.kind=='Sampler')openSample(n)};
// WebKit reports cumulative gesture scales. Chromium and Firefox send Ctrl-wheel deltas.
function navigation(el,blocked,zoom,scroll){
 let scale=0,x=0,y=0;
 const opt={passive:false};
 el.addEventListener('gesturestart',e=>{
  e.preventDefault();wheelZoom=null;scale=e.scale||1;
  x=e.clientX??lastX;y=e.clientY??lastY;
  if(el===cv){lastX=x;lastY=y}
 },opt);
 el.addEventListener('gesturechange',e=>{
  e.preventDefault();if(!scale||!(e.scale>0))return;
  if(!blocked())zoom(x,y,e.scale/scale);
  scale=e.scale
 },opt);
 el.addEventListener('gestureend',e=>{e.preventDefault();scale=0},opt);
 addEventListener('blur',()=>scale=0);
 el.addEventListener('wheel',e=>{
  e.preventDefault();if(scale||blocked())return;
  const mode=e.deltaMode,unit=mode==1?32:mode==2?el.clientHeight:1;
  const dx=e.deltaX*unit,dy=e.deltaY*unit;
  if(e.ctrlKey||e.metaKey){
   if(el===cv){lastX=e.clientX;lastY=e.clientY}
   wheelZoom=null;zoom(e.clientX,e.clientY,Math.exp(Math.max(-.35,Math.min(.35,-dy*.01))))
  }else scroll(e,dx,dy)
 },opt)
}
const limitZoom=z=>Math.max(.25,Math.min(2.5,z));
function zoomAt(x,y,factor){
 const z=limitZoom(view.z*factor),k=z/view.z;
 view.x=x-(x-view.x)*k;view.y=y-(y-view.y)*k;view.z=z;
 mouse=[(lastX-view.x)/z,(lastY-view.y)/z];repaint=true
}
navigation(cv,()=>drag||sweep||marquee||rollId,zoomAt,(e,dx,dy)=>{
 lastX=e.clientX;lastY=e.clientY;
 if((mac&&!e.deltaMode)||dx||e.shiftKey){
  wheelZoom=null;view.x-=e.shiftKey&&!dx?dy:dx;view.y-=e.shiftKey&&!dx?0:dy;
  mouse=world(e);repaint=true
 }else{
  const z=limitZoom((wheelZoom?.z??view.z)*Math.exp(-dy*.0015));
  wheelZoom={z,x:lastX,y:lastY,time:performance.now()}
 }
});
// Only discrete wheel zoom needs easing. Trackpad events already follow the fingers.
function advanceZoom(){
 const q=wheelZoom,now=performance.now(),dt=Math.max(8,now-q.time);q.time=now;
 let z=q.z+(view.z-q.z)*Math.exp(-dt/30);
 if(Math.abs(z-q.z)<.0005){z=q.z;wheelZoom=null}
 zoomAt(q.x,q.y,z/view.z)
}
// On Windows contextmenu may fire over the newly opened menu after pointerup.
addEventListener('contextmenu',e=>e.preventDefault());
// Capture Tab before text editors or focused controls can move browser focus.
addEventListener('keydown',e=>{
 if(e.key!='Tab'||!rates.hidden)return;
 e.preventDefault();
 if(e.repeat||rollId||drag||marquee||sweep||e.target.matches?.('input[type=text],textarea'))return;
 wheelZoom=null;
 openMenu({clientX:lastX,clientY:lastY})
},true);
// The canvas retains capture until release, even while the pointer is over the menu.
const menuButton=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('#menu button');
function openMenu(e){
 const p=world(e);menu.innerHTML='';menu.scrollTop=menu.scrollLeft=0;
 const column=t=>{const d=document.createElement('div');d.innerHTML='<b>'+(t||'&nbsp;')+'</b>';menu.append(d);return d};
 const item=(d,t,fn,tip='')=>{const b=document.createElement('button');b.textContent=t;b.title=tip;b.onclick=fn;d.append(b);return b};
 const place=ev=>{menu.hidden=false;menu.style.left=Math.max(4,Math.min(ev.clientX,innerWidth-menu.offsetWidth-4))+'px';menu.style.top=Math.max(4,Math.min(ev.clientY,innerHeight-menu.offsetHeight-4))+'px'};
 const pick=fn=>()=>{fn();menu.hidden=true};
 for(const c in CAT){const[head,,kinds]=CAT[c],d=column(head);if(c=='fx')d.className='effects';for(const k of kinds.split(' '))item(d,title(k),pick(()=>add(k,...p)),INFO[k]);
  // Insert the selected patch at the original click location.
  if(c=='note')item(d,'Patches ▸',ev=>{menu.innerHTML='';const list=column('Patches');list.className='patches';for(const k in PRE)item(list,k,pick(()=>load(k,p)));place(ev)})}
 place(e);
}
const note=m=>N[m%12]+(Math.floor(m/12)-1);
const WAVES=['sine','saw','tri','square'],CHORD_SETS=['unison','octaves','fifths','minor','sus2','major','harmonic'];
const wtPos=p=>R(p[5]*(WT_NAMES.length-1))+p[0]*2;
function value(n,i){const v=amount(n,i),k=n.kind,name=DEF[k][1][i][0],pct=R(v*100)+'%',sec=t=>t<1?R(t*1000)+' ms':t.toFixed(1)+' s';
 const gain=x=>(x>0?'+':'')+x.toFixed(1)+' dB';
 if(k=='Osc'&&i>=15)return [R(5+90*v)+'%',R((v-.5)*2400)+' ct',['Off','Sync','Ring','FM'][R(3*v)],(1+7*v).toFixed(2)+'×',pct,['Std','Voyager','HW'][R(2*v)],v>.5?'Free':'Fixed'][i-15];
 if(k=='Expression')return [['Vel','Key','Random','Input'][R(v*3)],R(200*v-100)+'%',sec(2*v*v),pct,pct,2+R(6*v)][i];
 if(k=='Shaper')return [['Loop','Trig','Gate'][R(v*2)],n.p[5]>.5?['16 bars','8 bars','4 bars','2 bars','1 bar','1/2','1/4','1/8','1/16'][R(8*v)]:(.02*2**(10*v)).toFixed(2)+' Hz',R(200*v-100)+'%',1+R(v*(n.shape.length-1)),v>.5?'on':'off',v>.5?'on':'off'][i];
 if(k=='OTT')return i==1?(10**(2*v-1)).toFixed(2)+'×':i>=4?gain((v-.5)*(i==4||i==8?48:24)):pct;
 if(k=='MultiSat'){
  if(!i)return v>.5?'serial':'parallel';
  if(i==1||i==5)return ['Soft','Fold','Hard','Rectify'][R(3*v)];
  if(i==10)return n.p[15]>.5?R(48*v)-24+' st':(.1*5000**v).toFixed(1)+' ms';
  if(i==11)return R(40*320**v)+' Hz';
  if(i==15)return v>.5?'on':'off';
  return i==14?gain(24*(v-.5)):i==3||i==7||i==12?R(200*v-100)+'%':pct
 }
 if(k=='Redux')return !i?R(100*(dspRate(0)/100)**v)+' Hz':i==1?1+R(15*v):i==4||i==5?v>.5?'on':'off':pct;
 if(k=='Erosion')return !i?R(40*400**v)+' Hz':pct;
 if(k=='Amp')return !i?['Clean','Crunch','Lead','Bass'][R(v*3)]:i==6?['1×12','4×12','8×10'][R(v*2)]:i==9||i>=2&&i<=4?gain(24*(v-.5)):pct;
 if(k=='Resonator')return !i?sec(.08*125**v):i==3?R(48*v)-24+' st':pct;
 if(audioSlot(k,i))return pct;
 if(k=='Saturator')return i==1?'+'+R(v*30)+' dB':i==2?v==.5?'neutral':(v<.5?'dark ':'bright ')+R(Math.abs(v-.5)*200):i==4?gain((v-.5)*24):pct;
 if(k=='TransientShaper')return i<2?(v>.5?'+':'')+R(v*200-100)+'%':i==2?R(4+v*v*100)+' ms':gain((v-.5)*24);
 if(k=='MidiMix'&&i==7||k=='ReverseMod')return k=='MidiMix'?R(v*48)-24+' st':R(v*400-200)+'%';
 if(k=='Pan')return v==.5?'C':(v<.5?'L ':'R ')+R(Math.abs(v-.5)*200);
 if(k=='BeatRepeat'){const g16=x=>x<16?x+'/16':x/16+' bar';
  return[pct,['1/16','1/8','1/4','1/2','1 bar','2 bars','4 bars'][R(v*6)],R(v*15)%BR_IV[R(n.p[1]*6)]+'/16',g16(BR_GATE[R(v*11)]),BR_GRID_NAMES[R(v*12)],pct,['trigger','1/4','1/8','1/16','auto'][R(v*4)],(v?'-':'')+R(v*24)+' st',(v*6).toFixed(1)+' st',v>.5?'on':'off',R(50*360**v)+' Hz',(.4+v*7.6).toFixed(1)+' oct',['mix','insert','gate'][R(v*2)],v?gain(20*Math.log10(v*2)):'−∞ dB',pct,v>.5?'on':'off'][i]}
 if(k=='MidiSwitch'){const g16=x=>x<16?x+'/16':x/16+' bar',T=['1/8','1/4','1/2','1 bar','2 bars','4 bars','8 bars'],st=R(v*24)-12;
  return[['manual','cycle','random'][R(v*2)],String(1+R(v*3)),T[R(v*6)],pct,T[R(v*5)],MS_GRID_NAMES[R(v*7)],g16(BR_GATE[R(v*11)]),pct,pct,(st>0?'+':'')+st+' st',(live[n.id]?.[4]?.[10]??v)>.5?'on':'off'][i]}
 if(name=='voicing')return v>.5?'poly':'mono';
 if(name=='hold')return v>.5?'on':'off';
 if(k=='Osc'&&i==12){const f=440*2**((toneNote(v)-69)/12);return (f<100?f.toFixed(2):f.toFixed(1))+' Hz'}
 if(k=='Osc'&&i>4)return i==5?WAVES[R(v*3)]:i==7?String(1+R(v*6)):i==9?v?sec(v*v*.35):'off':pct;
 if(k=='Wavetable'){if(!i){const c=R(wtPos(n.p)*100),a=c/100|0,m=c%100,T=WT_NAMES.length;return m?'→'+WT_NAMES[(a+1)%T]+' '+m+'%':WT_NAMES[a%T]}
  if(i==5)return WT_NAMES[R(v*(WT_NAMES.length-1))];if(i==6)return String(1+R(v*6));if(i==7)return R(v*50)+' ct'}
 if(k=='FM'&&i>5)return R(i==6?v*v*72:v*v*18)+' ct';
 if(k=='Drone'){if(!i)return inputs(n).length?(R(v*36)-12)+' st':note(24+R(v*36));if(i==1)return CHORD_SETS[R(v*6)];if(i==2)return(v*v*40).toFixed(1)+' ct';
  if(i==3)return v<.5?R((v-.5)*48)+' st':v>.5?'fm '+R((v-.5)*200)+'%':'0';if(i==6)return sec(.01+v*v*5);if(i==7)return sec(.02+v*v*8);return pct}
 if(k=='Papa')return i==0?R(40*64**v)+' Hz':i==1?(.2*1000**v).toFixed(v<.5?1:0)+' Hz':i==6?sec(.01+v*v*1.5):pct;
 if(k=='SEM')return !i?R(30*2**(9*v))+' Hz':i==2?gain(20*Math.log10(1+4*v*v)):i==4?v==0?'LPF':v==1?'HPF':Math.abs(v-.5)<.005?'Notch':(v<.5?'LPF ':'HPF ')+R(Math.abs(v*2-1)*100)+'%':i==5?v>.5?'BP':'off':pct;
 if(k=='Drum'&&i==4)return ['Default','TR-606','CR-78','TR-808','TR-909','SDS-V'][R(v*5)];
 if(k=='ZDF')return i==0?R(30*2**(9*v))+' Hz':i==2?gain(20*Math.log10(1+4*v*v)):i==5?v>.5?'12 dB/oct':'24 dB/oct':pct;
 if(k=='Filter'&&!i)return R(30*2**(9*v))+' Hz';
 if(k=='Shimmer'&&i==5)return R(v*200)+'%';
 if(k=='Delay'&&i==3)return['Default','BBD','Tape','12-bit PCM'][R(v*3)];
 if(k=='Reverb'&&i==3)return['Default','Spring','Plate','Dattorro','Conv · Tunnel','Conv · Church'][R(v*5)];
 if(k=='Polivoks')return i==0?R(30*2**(v*9))+' Hz':i==4?v>.5?'BP':'LPF':pct;
 if(k=='Wander')return i==0?N[R(v*11)*7%12]:i==1?MODES[R(v*3)]:i==2?(1<<R(v*3))+' bar':R(v*100)+'%';
 if(k=='Shimmer'&&!i)return(40**v).toFixed(1)+' s';
 if(k=='Drift'&&!i)return(.02*2**(v*8)).toFixed(2)+' Hz';
 if(k=='TimeWarp'&&!i)return['1/4','1/2','1 bar','2 bars'][R(v*3)];
 if(k=='TimeWarp'&&i==3)return R(1+v*30)+' ms';
 if(k=='PitchShift'&&i<3)return i==0?R(v*48)-24+' st':i==1?R((v-.5)*200)+' ct':R(20+v*80)+' ms';
 if(k=='Compressor'&&i<5)return[R(v*60-60)+' dB',(1+v*v*19).toFixed(1)+':1',(.1*1000**v).toFixed(1)+' ms',R(10*100**v)+' ms','+'+R(v*24)+' dB'][i];
 if(k=='MidiChopper'&&i<5)return i==0?['input','straight','offbeat','tresillo','gallop','synco'][R(v*5)]:i==1?['chord','up','down','updown','random','bass+chord'][R(v*5)]:i==2?['1/32','1/16','1/8','3/16','1/4'][R(v*4)]:i==3?(.25*64**v).toFixed(2)+'/16':1+R(v*2);
 if(k=='EQ')return v<=0?'−∞ dB':(20*Math.log10(v*2)).toFixed(1)+' dB';
 if(k=='Echo'){
  if(i==0){
   if(n.p[1]>.5)return ECHO_TIMES[R(v*10)];
   const ms=echoSamples(v)*500/(ac?.sampleRate||48000);
   return ms.toFixed(ms<1?2:1)+' ms'
  }
  if(i==1)return v>.5?'sync':'free';
  if(i==3)return Math.round(20*100**v)+' Hz';
  if(i==4)return Math.round(500*36**v)+' Hz';
  if(i==5)return Math.round(v*2)+' ms';
  return R(v*100)+'%'
 }
 if(k=='Utility'&&i<3)return R(v*200)+'%';
 if(k=='FM')return i==0?(2**(v*4-2)).toFixed(2)+'×':i==1?R(v*10):i==2?sec(.01+v*3):R(v*100)+'%';
 if(k=='Wavetable')return i==1?(R((v-.5)*288)+' ct'):i==2?sec(.015+v*3):R(v*100)+'%';
 if(k=='Noise')return i==0?R(80*225**v)+' Hz':i==1?(.03+v*5).toFixed(1)+' s':R(v*100)+'%';
 if(k=='Sampler')return i==0?v>.5?'slice':'pitch':i==1?1+R(v*31)+' slices':R(v*100)+'%';
 if(k=='Clip')return(1<<R(v*3))+' bar';
 if(k=='MidiMix'){if(!i)return['sum','A over B','B over A','rhythm B','rhythm A','both only','no overlap','A/B by bar'][R(v*7)];if(i==2||i==3)return['all','lowest','highest','below split','above split'][R(v*4)];if(i==4)return note(36+R(v*36))}
 if(k=='Euclid'){const s=1+R(n.p[0]*15);return[s,R(v*s),R(v*15),note(24+R(v*48))][i]}
 if(k=='Filter'&&i==4)return v>.5?'HPF':'LPF';
 if(name=='sync'&&k=='LFO')return v>.5?'sync':'Hz';
 if(k=='LFO'&&!i)return n.p[3]>.5?['4 bars','2 bars','1/1','1/2','1/4','1/8','1/16'][R(v*6)]:(.02*2**(v*10)).toFixed(3)+' Hz';
 if(k=='Steps')return i>7?R(v*100)+'%':v?note(36+R(v*36)):'rest';
 if(k=='Subharm')return i==0?note(36+R(v*36)):(i<3?'÷':'every ')+(1+R(v*7));
 if(k=='Chords')return i==0?N[R(v*11)*7%12]:i==1?MODES[R(v)]:i==6?1+R(v*3)+' bar':['I','II','III','IV','V','VI','VII'][R(v*6)];
 if(k=='Scale')return i==2?(R(v*48)-24)+' st':i?MODES[R(v*4)]:N[R(v*11)];
 if(k=='Arp'&&i<3)return i==0?1+R(v*3)+'/16':i==1?['up','down','updown','random'][R(v*3)]:1+R(v*2);
 if(k=='Melorhythm'&&i>2)return i==3?['off','up','down','alberti','converge','motif','random'][R(v*6)]:1+R(v*2)+' oct';
 if(k=='Melorhythm'&&i<2)return R(v*(i?15:16));
 if(k=='Delay'&&!i)return n.p[5]>.5?delayMs(v).toFixed(1)+' ms':1+R(v*7)+'/16';
 if(name=='amount')return R(v*200-100)+'%';
 if(name=='semi')return R(v*48)-24;
 if(name=='hit')return['Kick','Snare','Hat','Clap','Tom','Perc'][R(v*5)];
 if(k=='LFO'&&i==2)return LFO_NAMES[lfoShape(v,n.legacyShape)];
 if(k=='LFO'&&i==4)return (v>.5?'+':'')+R(v*200-100)+'%';
 if(name=='left'||name=='right')return v>.5?'on':'off';
 return R(v*100)+'%';
}
function box(x,y,w,h,r,c){g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
function dot(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
function cells(n,s,on,x=72){for(let i=0;i<s;i++){g.fillStyle=i==Math.floor(step)%s?'#fff':on(i)?col(n):'#555e70';g.fillRect(n.x+x+i*(160-x)/s,n.y+12,3,6)}}
const index=new Map(),pinMask=new Map(),byId=i=>dirty?patch.nodes.find(n=>n.id==i):index.get(i),AUD=n=>['inst','fx'].includes(cat(n));
function bez(x,y,u,v){const d=Math.max(40,Math.abs(u-x)/2),q=new Path2D();q.moveTo(x,y);q.bezierCurveTo(x+d,y,u-d,v,u,v);return q}
function stroke(q,c,w=2.5){g.strokeStyle=c;g.lineWidth=w;g.stroke(q)}
// Panning and zooming change the transform, not the cable geometry.
const cables=new WeakMap();
function cable(w){
 const m=byId(w[0]),n=byId(w[1]),i=w[2],x=m.x+W,y=m.y+15,u=n.x+(i>=0?10:0),r=i>=0?rows(n).indexOf(i):-1,v=r>=0?paramTop(n)+9+r*rowStep(n):n.y+(i==null?15:i<0?34:24);
 let c=cables.get(w);
 if(!c||c.x!=x||c.y!=y||c.u!=u||c.v!=v){
  const d=Math.max(40,Math.abs(u-x)/2);
  c={x,y,u,v,left:Math.min(x,u-d)-7,right:Math.max(u,x+d)+7,top:Math.min(y,v)-7,bottom:Math.max(y,v)+7,path:bez(x,y,u,v)};
  cables.set(w,c)
 }
 return c
}
function hit(w,[x,y]){
 const c=cable(w);if(x<c.left||x>c.right||y<c.top||y>c.bottom)return false;
 g.setTransform(1,0,0,1,0,0);g.lineWidth=14;return g.isPointInStroke(c.path,x,y)
}
function drawCables(mod,w,h){
 // Reuse visible paths in wire order until the next full canvas redraw.
 // Pan, zoom and edits invalidate regions. Keep both layers separate so
 // modulation still crosses above nodes and audio stays behind them.
 const list=regions?.cables[+mod];
 if(list){
  for(const item of list)drawWire(item.c,item.color,mod);
  return
 }
 const visible=regions?[]:null;
 const left=-view.x/view.z,top=-view.y/view.z,right=left+w/view.z,bottom=top+h/view.z;
 for(const wire of patch.wires){
  if((wire[2]>=0)!=mod)continue;
  const c=cable(wire);if(c.right<left||c.left>right||c.bottom<top||c.top>bottom)continue;
  const color=mod&&!AUD(byId(wire[0]))?'#b284f0':col(byId(wire[0]));
  if(visible)visible.push({c,color});
  drawWire(c,color,mod)
 }
 if(visible)regions.cables[+mod]=visible
}
function drawWire(c,color,mod){
 stroke(c.path,color,mod?1.5:2.5);
 if(mod)dot(c.u,c.v,4,color)
}
function kill(n){
 if(cat(n)=='mod')for(const m of patch.nodes)if(m.bank)for(const slot of Object.values(m.bank))if(slot.sources)slot.sources=slot.sources.filter(i=>i!=n.id);
 ghosts.push({n:structuredClone(n),t:performance.now()});patch.wires.filter(w=>w[0]==n.id).forEach(drop);patch.nodes=patch.nodes.filter(m=>m!=n);patch.wires=patch.wires.filter(w=>w[0]!=n.id&&w[1]!=n.id);patch.pins=patch.pins.filter(q=>q[0]!=n.id);from=null;send()}
function cut(w){ghosts.push({w:cable(w).path,c:col(byId(w[0])),t:performance.now()});drop(w);send()}
function pin(n,i){const k=patch.pins.findIndex(q=>q[0]==n.id&&q[1]==i);k<0?patch.pins.push([n.id,i]):patch.pins.splice(k,1)}
// Keep chord formulas in sync with engine.js.
function chord(p,c){const set=p[1]>.5?[0,2,4,5,7,9,11]:[0,2,3,5,7,8,10],d=R(p[2+c]*6);return[0,1,2,3].map(j=>48+R(p[0]*11)*7%12+set[(d+2*j)%7]+12*Math.floor((d+2*j)/7))}
// Relative major and minor chords share a wheel position.
const cof=c=>(c[0]+(c[2]-c[0]==6?8:c[1]-c[0]==3?3:0))*7%12;
const link=(a,b)=>{const d=Math.abs(cof(a)-cof(b)),k=Math.min(d,12-d);return k<2?0:k<3?1:2};
const GRADE=[['#6fd08c','smooth'],['#e8c84b','bold'],['#ef6a6a','harsh']];
const now16=n=>step/(16*(1+R(n.p[6]*3)))%4;
function fifths(n){const cx=n.x+85,cy=n.y+249,cs=[0,1,2,3].map(c=>chord(n.p,c)),xy=(j,r)=>[cx+r*Math.cos(j/12*6.283-1.571),cy+r*Math.sin(j/12*6.283-1.571)];
 g.textAlign='center';g.font='9px system-ui';for(let j=0;j<12;j++){g.fillStyle='#aab';g.fillText(N[j*7%12],...xy(j,49));dot(...xy(j,38),2,'#555e70')}
 const pts=cs.map(c=>xy(c[0]*7%12,38)),gr=cs.map((c,i)=>link(c,cs[(i+1)%4]));
 pts.forEach((q,i)=>{const l=new Path2D();l.moveTo(...q);l.lineTo(...pts[(i+1)%4]);stroke(l,GRADE[gr[i]][0],2)});
 pts.forEach(q=>dot(...q,4,col(n)));dot(...pts[Math.floor(now16(n))],6,'#fff');
 const worst=GRADE[Math.max(...gr)];g.fillStyle=worst[0];g.fillText(worst[1],n.x+146,n.y+291)}
function clip(n){const x=n.x+10,y=n.y+200,cs=[0,1,2,3].map(c=>chord(n.p,c)),all=cs.flat(),lo=Math.min(...all),hi=Math.max(...all),h=90/(hi-lo+1);
 box(x,y,150,100,4,'#1c2028');cs.forEach((c,i)=>{for(const m of c)box(x+i*37.5+1,y+4+(hi-m)*h,35.5,Math.max(2,h-1),1,col(n));box(x+i*37.5+1,y+96,35.5,2,1,GRADE[link(c,cs[(i+1)%4])][0])});
 g.fillStyle='#fff';g.fillRect(x+now16(n)*37.5,y,1.5,100)}
// Every EQ has the same two crossovers. Only the three gains move.
let eqRate=0;
const eqBasis=new Float64Array(151*4);
function eqPreview(n){
 const x=n.x+10,y=curveTop(n),w=150,p=n.p,sr=dspRate(0);
 if(sr!==eqRate){
  eqRate=sr;
  for(let j=0;j<2;j++){
   const k=1-Math.exp(-(j?18850:1570)/sr),r=1-k;
   for(let i=0;i<=w;i++){
    const t=20*900**(i/w)/sr*6.283,dr=1-r*Math.cos(t),di=r*Math.sin(t),q=k/(dr*dr+di*di);
    eqBasis[4*i+2*j]=q*dr;eqBasis[4*i+2*j+1]=-q*di
   }
  }
 }
 box(x,y,w,40,4,'#1c2028');g.strokeStyle='#465064';g.lineWidth=1;
 for(const db of[0,-12]){
  const py=y+4+(12-db)/36*32;g.beginPath();g.moveTo(x,py);g.lineTo(x+w,py);g.stroke()
 }
 const path=new Path2D();
 for(let i=0;i<=w;i++){
  const j=4*i,l=eqBasis[j],li=eqBasis[j+1],h=eqBasis[j+2],hi=eqBasis[j+3];
  const re=2*p[0]*l+2*p[1]*(h-l)+2*p[2]*(1-h);
  const im=2*p[0]*li+2*p[1]*(hi-li)-2*p[2]*hi;
  const db=20*Math.log10(Math.max(.0001,Math.hypot(re,im)));
  const py=y+4+(12-Math.max(-24,Math.min(12,db)))/36*32;
  if(i)path.lineTo(x+i,py);else path.moveTo(x+i,py)
 }
 stroke(path,col(n),1.5)
}
function echoView(n){
 const x=n.x+10,y=n.y+36+rows(n).length*23,p=n.p;
 const time=p[1]>.5?ECHO_TIMES[R(p[0]*10)]:Math.round(8*Math.exp(p[0]*Math.log(750)))+' ms';
 box(x,y,150,40,4,'#1c2028');g.strokeStyle='#465064';g.beginPath();g.moveTo(x+4,y+21);g.lineTo(x+146,y+21);g.stroke();
 g.strokeStyle=col(n);g.lineWidth=1.5;g.beginPath();g.moveTo(x+4,y+21);
 for(let i=1;i<=12;i++){
 const amp=14*Math.pow(p[2]*.94,i/2),px=x+4+i*11.7,py=y+21+(i%2?1:-1)*amp*(.3+.7*p[6]);
  g.lineTo(px,py)
 }
 g.stroke();g.fillStyle='#aab4c5';g.font='9px system-ui';g.textAlign='left';g.fillText(time,x+5,y+8);
 g.textAlign='right';g.fillText(p[6]>.5?'PING '+R(p[6]*100)+'%':'STEREO',x+145,y+8)
}
const trails=new WeakMap();
const lfoSin=h=>Math.sin(h*2*Math.PI);
function preview(n){const x=n.x+10,y=curveTop(n),p=n.p,[v=0,e=0,att,gate,mod]=live[n.id]||[],lfo=n.kind=='LFO';box(x,y,150,lfo?32:40,4,'#1c2028');const l=new Path2D();let level;
 if(lfo){
  const q=mod||p,w=lfoShape(q[2],n.legacyShape),bias=q[4]-.5,depth=q[1]*.5,scale=13/Math.max(.5,Math.abs(bias)+depth);
  g.fillStyle='#ffffff24';g.fillRect(x,y+16,150,1);
  for(let i=0;i<=150;i++){
   const h=i/75%1,a=lfoWave(w,h,lfoSin,w==6?Math.sin((Math.floor(i/75)+1)*91.7):0);
   l.lineTo(x+i,y+16-(bias+depth*a)*scale)
  }
  level=y+16-v*scale;g.fillStyle='#fff8';g.fillRect(x+e*75,y,1,32)
 }
 else if(n.kind=='Follow'){box(x,y+14,150*e,12,3,col(n));return}
 else if(n.kind=='ReverseMod'||n.kind=='Drift'){let t=trails.get(n);if(!t)trails.set(n,t=Array(76).fill(0));const drift=n.kind=='Drift',u=Math.max(-1,Math.min(1,drift?v*2.5:v));t.c=(t.c||0)+1;if(!drift||t.c%6==0){t.push(u);t.shift()}t[75]=u;
  // The dim trace shows the input and the bright trace shows the inverted output.
  for(const[k,c]of n.kind=='Drift'?[[1,col(n)]]:[[-1,'#ffffff30'],[1,col(n)]]){const q=new Path2D();t.forEach((u,i)=>q.lineTo(x+i*2,y+20-k*u*17));stroke(q,c,1.5)}
  dot(x+150,y+20-t[75]*17,3,'#fff');return}
 else{const a=x+2+p[0]*38,d=a+2+p[1]*38,s=y+36-p[2]*32,c=p[5]*.42;
  l.moveTo(x,y+36);l.quadraticCurveTo(x+(a-x)*(.5-c),y+20-32*c,a,y+4);
  l.quadraticCurveTo(a+(d-a)*(.5-c),y+4+(s-y-4)*(.5+c),d,s);l.lineTo(d+26,s);
  l.quadraticCurveTo(d+26+(2+p[3]*38)*(.5-c),s+(y+36-s)*(.5+c),d+28+p[3]*38,y+36);level=y+36-32*e;var cx=gate?att?x+e*(a-x):e>p[2]+.02?a+(1-e)/(1-p[2])*(d-a):d+13:e>.01?d+26+(1-Math.min(1,e/(p[2]||1)))*(2+p[3]*38):x}
 stroke(l,col(n),1.5);dot(n.kind=='ADSR'?cx:x+e*75,level,3,'#fff')}
const WT_PEAK=WT_NAMES.map((_,k)=>WT.subarray(k*2048,(k+1)*2048).reduce((m,v)=>Math.max(m,Math.abs(v)),0)),waveShown=new WeakMap();
function wavePreview(n){const x=n.x+10,y=n.y+36+rows(n).length*23,T=WT_NAMES.length,to=wtPos(live[n.id]?.[4]||n.p);box(x,y,150,40,4,'#1c2028');
 // Smooth table changes across display frames.
 let pos=waveShown.get(n)??to;pos+=(to-pos)*.4;waveShown.set(n,pos);
 const a=pos|0,m=pos-a,A=a%T,B=(a+1)%T,k=17/(WT_PEAK[A]+(WT_PEAK[B]-WT_PEAK[A])*m),path=new Path2D();
 for(let i=0;i<=150;i++){const j=Math.round(i*2048/150)&2047;path.lineTo(x+i,y+20-(WT[A*2048+j]*(1-m)+WT[B*2048+j]*m)*k)}stroke(path,col(n),1.5)}
function samplerView(n){const x=n.x+10,y=n.y+36+rows(n).length*23;box(x,y,150,40,4,'#1c2028');g.fillStyle=n.sampleName?col(n):'#aab4c5';g.font='10px system-ui';g.textAlign='center';g.fillText(n.sampleName?`${n.p[0]>.5?'SLICE':'PITCH'} · ${n.sampleName.slice(0,20)}`:'double-click: load sample',x+75,y+20)}
// The playhead moves each frame but the curve changes only on an edit.
const shapePaths=new WeakMap();
function shapeView(n){
 const x=n.x+10,y=curveTop(n),a=n.shape,hold=R(n.p[0]*2)==2?R(n.p[3]*(a.length-1)):-1;
 box(x,y,150,66,4,'#1c2028');
 let path=shapePaths.get(a);
 if(!path||path.x!=x||path.y!=y){
  const q=new Path2D();
  for(let j=0;j<=150;j++)q.lineTo(x+j,y+63-60*shapeAt(a,j/150));
  shapePaths.set(a,path={x,y,q})
 }
 stroke(path.q,col(n),1.5);
 a.forEach(([u,v],i)=>dot(x+150*u,y+63-60*v,i==hold?4:3,i==hold?'#e8b04b':'#fff'));
 if(live[n.id]){g.fillStyle='#fff8';g.fillRect(x+150*live[n.id][1],y,1,66)}
}
function warpView(n){const x=n.x+10,y=curveTop(n),k=n.view?1:0,q=new Path2D(),names=Object.keys(CURVES[k]);
 box(x,y,150,64,4,'#1c2028');n.curve[k].forEach((v,i)=>{const py=y+(k?1-v:v)*64;q.lineTo(x+i*150/32,py);q.lineTo(x+(i+1)*150/32,py)});stroke(q,col(n),1.5);
 g.fillStyle='#fff';g.fillRect(x+step/(4<<R(n.p[0]*3))%1*150,y,1,64);
 tabs(n,y+68,names,names.findIndex(t=>n.curve[k].every((v,i)=>v===CURVES[k][t](i/32))))}
function grView(n){const x=n.x+10,y=curveTop(n),e=live[n.id]?.[1]||0;box(x,y,150,40,4,'#1c2028');box(x+4,y+24,142*e,8,2,col(n));
 g.fillStyle='#aab4c5';g.font='9px system-ui';g.textAlign='left';g.fillText('gain reduction '+(e*24).toFixed(1)+' dB',x+5,y+10);
 if(patch.wires.some(w=>w[1]==n.id&&w.length<3&&byId(w[0]).kind=='Follow')){g.textAlign='right';g.fillText('SC',x+145,y+10)}}
function satView(n){const x=n.x+10,y=curveTop(n),ty=R(n.p[0]*3),drive=32**(live[n.id]?.[4]?.[1]??n.p[1]),b=SAT_BIAS[ty],f=SAT[ty][0],o=f(b),q=new Path2D(),top=Math.max(f(.5*drive+b)-o,o-f(b-.5*drive));
 tabs(n,y,satNames,ty);
 box(x,y+21,150,40,4,'#1c2028');for(let i=0;i<=150;i+=3)q.lineTo(x+i,y+41-(f((i/150-.5)*drive+b)-o)/top*17);stroke(q,col(n),1.5)}
function shaperView(n){const x=n.x+10,y=curveTop(n),gain=20*Math.log10(live[n.id]?.[1]||1),w=Math.max(-70,Math.min(70,gain/15*70));box(x,y,150,40,4,'#1c2028');box(x+4,y+24,142,8,2,'#2d333f');box(x+75+Math.min(0,w),y+24,Math.abs(w),8,2,col(n));
 g.fillStyle='#fff';g.fillRect(x+74.5,y+22,1,12);g.fillStyle='#aab4c5';g.font='9px system-ui';g.textAlign='left';g.fillText('gain '+(gain>0?'+':'')+gain.toFixed(1)+' dB',x+5,y+10)}
// Repeat height shows volume and decay. The white line follows pitch.
function repeatView(n){const x=n.x+10,y=curveTop(n),[,e=0,on,gi,m=n.p]=live[n.id]||[],q=m||n.p,iv=BR_IV[R(q[1]*6)],off=R(q[2]*15)%iv,gate=BR_GATE[R(q[3]*11)],i=on?gi:R(q[4]*12),grid=BR_GRID[i],span=Math.max(iv,off+gate),sx=150/span,line=new Path2D();
 box(x,y,150,46,4,'#1c2028');g.save();if(!on)g.globalAlpha=.25+.55*q[0];
 for(let k=0;off+k*grid<off+gate&&k<150;k++){const a=Math.min(1,q[13]*2)*(1-q[14]*.6)**Math.max(0,k-1),h=Math.max(1,30*a),px=x+(off+k*grid)*sx,w=Math.max(1,Math.min(grid,gate-k*grid)*sx-1);
  box(px,y+43-h,w,h,1,on&&k==Math.floor(e/grid)?'#fff':col(n));line.lineTo(px+w/2,y+14+Math.min(28,k?q[7]*24+q[8]*6*(k-1):0))}
 g.restore();if(n.p[7]||n.p[8])stroke(line,'#fff9',1);
 const pos=on?off+e%gate:off+(((step-off)%iv)+iv)%iv;g.fillStyle='#fff';g.fillRect(x+Math.min(149,pos*sx),y+12,1.5,32);
 g.fillStyle='#aab4c5';g.font='9px system-ui';g.textAlign='left';g.fillText(n.p[15]>.5?'HOLD':on?'REPEAT':'every '+value(n,1),x+5,y+7);
 g.textAlign='right';g.fillText(BR_GRID_NAMES[i]+' · '+value(n,12),x+145,y+7);
 const fy=y+50,lit=n.p[9]>.5,lo=50*360**q[10]*2**-(.2+q[11]*3.8),hi=50*360**q[10]*2**(.2+q[11]*3.8),curve=new Path2D();
 box(x,fy,150,36,4,'#1c2028');for(let j=0;j<=150;j+=3){const f=50*360**(j/150),r=(f/lo)**2;curve.lineTo(x+j,fy+33-28*r/Math.sqrt(1+r*r)/Math.sqrt(1+(f/hi)**4))}
 stroke(curve,lit?col(n):'#555e70',1.5);dot(x+n.p[10]*150,fy+(1-n.p[11])*36,3,lit?'#fff':'#8a93a6');g.fillStyle='#aab4c5';g.textAlign='left';g.fillText(lit?'band-pass':'filter off · drag',x+5,fy+7)}
// Click one of four input slots to select it manually.
function switchView(n){const x=n.x+10,y=curveTop(n),src=inputs(n),[,i,rep,lit]=live[n.id]||[],cur=i??Math.min(Math.max(0,src.length-1),R(n.p[1]*3)),every=MS_EVERY[R(n.p[2]*6)];
 g.font='10px system-ui';g.textAlign='left';for(let k=0;k<4;k++){const bx=x+k%2*76,by=y+(k>>1)*20,on=k==cur&&src[k];box(bx,by,74,18,4,on?col(n):'#1c2028');g.fillStyle=on?'#11141a':src[k]?'#dde':'#555e70';g.fillText(k+1+(src[k]?' '+title(byId(src[k][0]).kind):''),bx+5,by+9,56);if(on&&lit)dot(bx+67,by+9,3,'#fff')}
 box(x,y+43,150,18,4,'#1c2028');box(x,y+43,150*(rep?1:step/every%1),18,4,col(n)+(rep?'aa':'33'));g.fillStyle='#fff';g.textAlign='center';
 g.fillText(rep?'REPEAT '+value(n,5)+' ×'+rep:n.p[0]<.25?'manual':value(n,0)+' every '+value(n,2),x+75,y+52)}
function midiPadView(n){
 const y=curveTop(n),active=ac?.state=='running'?Math.floor(step/4)%8:-1;
 g.font='10px system-ui';g.textAlign='right';g.fillStyle='#aab4c5';
 g.fillText('2 bars',n.x+158,n.y+15);
 for(let r=0;r<6;r++){
  const top=y+(5-r)*16;
  g.fillStyle='#aab4c5';g.fillText(note(PAD_NOTES[r]),n.x+24,top+7);
  for(let c=0;c<8;c++){
   const lit=n.pad[c]>>r&1;
   box(padX(n,c),top,14,14,3,lit?(c==active?'#fff':col(n)):(c==active?'#66563d':'#1c2028'))
  }
 }
}
// Keep the clickable header regions identical to the hover regions.
function headerParam(n,u){
 const k=n.kind,key=KEY_INDEX[k];
 if(k=='Osc')return n.view?(u>=92&&u<138?21:-1):u>=100&&u<138?13:u>=60&&u<99?14:-1;
 if(key){
  if(u>=62&&u<93)return key+2;
  if(u>=94&&u<119&&n.p.length>key+4)return key+4
 }
 return detail[k]&&u>=(key?120:103)&&u<159?detail[k]:-1
}
function switchCell(n,p){
 const y=p[1]-curveTop(n),x=p[0]-n.x-10;
 return y>=0&&y<39&&x>=0&&x<150?(y>19?2:0)+(x>75?1:0):-1
}
function modelButton(n,i,label,x,w,disabled=false){
 const on=!disabled&&n.p[i]>.5;
 box(n.x+x,n.y+6,w,18,4,on?col(n)+'50':'#1c2028');g.fillStyle=disabled?'#565e70':on?'#fff':'#9ba4b5';g.textAlign='center';g.font='11px system-ui';
 g.fillText(label,n.x+x+(w>>1),n.y+15)
}
function drawNode(n,rowMask=-1){
 if(n.kind=='Caption'){const h=hh(n),a=lines(n);box(n.x,n.y,W,h,8,'#253449');box(n.x,n.y+8,3,h-16,2,'#91caff');g.textAlign='left';g.font=NOTE_FONT;g.fillStyle=n.text?'#c7e4ff':'#8eb2d4';a.forEach((t,i)=>g.fillText(t,n.x+13,n.y+h/2+(i-(a.length-1)/2)*22,W-23));return}
 box(n.x,n.y,W,hh(n),8,'#2d333f');g.textAlign='left';g.fillStyle=col(n);g.font='15px system-ui';g.fillText(title(n.kind),n.x+(midiIn(n)?22:14),n.y+15,n.kind=='Melorhythm'?80:134);
 if(midiIn(n))dot(n.x+13,n.y+15,3,midi[n.id]?'#fff':'#555e70');
 if(n.kind=='Arp'&&midi[n.id]){const[ns,cur]=midi[n.id],all=[];for(let o=0;o<=R(n.p[2]*2);o++)for(const m of ns)all.push(m+12*o);const lo=Math.min(...all),r=Math.max(12,Math.max(...all)-lo);
  all.slice(0,18).forEach((m,i)=>dot(n.x+57+i*6,n.y+21-(m-lo)/r*12,m==cur?3:2,m==cur?'#fff':col(n)))}
 const types=family(n.kind);
 if(types)tabs(n,n.y+35,types==FILTER_TYPES?filterNames:types,types.indexOf(n.kind));
 if(types==FILTER_TYPES){
  const key=KEY_INDEX[n.kind];
  modelButton(n,key+2,'VCA',62,30,!canVCA(n));
  if(n.p.length>key+4)modelButton(n,key+4,'HW',94,24);
  if(detail[n.kind])modelButton(n,detail[n.kind],badge[n.kind],120,39)
 }else if(n.kind=='Osc'){
  modelButton(n,-1,n.view?'‹':'›',140,19);
  if(n.view){
   modelButton(n,21,'Free',92,45);
   tabs(n,curveTop(n),['Off','Sync','Ring','FM'],R(3*n.p[17]));
   tabs(n,curveTop(n)+23,['Std','Voyager','HW'],R(2*n.p[20]))
  }else{modelButton(n,14,'Core',60,37);modelButton(n,13,'921B',100,37)}
 }else if(detail[n.kind])modelButton(n,detail[n.kind],badge[n.kind],103,55);
 if(n.kind=='Euclid'){const s=1+R(n.p[0]*15);cells(n,s,i=>(i+R(n.p[2]*15))*R(n.p[1]*s)%s<R(n.p[1]*s))}
 if(n.kind=='Melorhythm')cells(n,16,i=>(i+R(n.p[1]*15))*R(n.p[0]*16)%16<R(n.p[0]*16),107);
 if(n.kind=='Subharm')cells(n,16,i=>i%(1+R(n.p[3]*7))==0||i%(1+R(n.p[4]*7))==0);
 if(n.kind=='Steps'){g.textAlign='right';g.font='11px system-ui';g.fillText(n.view?'notes | VELOCITY':'NOTES | velocity',n.x+158,n.y+15)}
 if(n.kind=='BeatRepeat'){g.textAlign='right';g.font='11px system-ui';g.fillText(n.view?'TONE ⇄':'REPEAT ⇄',n.x+158,n.y+15)}
 if(n.kind=='Wander'){g.textAlign='right';g.fillText(['I','II','III','IV','V','VI','VII'][live[n.id]?.[1]|0],n.x+158,n.y+15)}
 g.font='12px system-ui';
 rows(n).forEach((i,r)=>{
  if(!(rowMask>>r&1))return;
  const y=paramTop(n)+r*rowStep(n);box(n.x+10,y,150,19,3,'#1c2028');const m=live[n.id]?.[4]?.[i];box(n.x+10,y,150*(m==null?amount(n,i):amount(n,i,m,true)),19,3,col(n)+'66');if(m!=null){g.fillStyle='#fff';g.fillRect(n.x+10+150*amount(n,i),y,1.5,19)}g.fillStyle='#fff';g.textAlign='left';g.fillText(DEF[n.kind][1][i][0],n.x+16,y+10);g.textAlign='right';g.fillText(value(n,i),n.x+154,y+10);
  if(pinMask.get(n.id)>>i&1)dot(n.x+5,y+10,2.5,'#fff');
  if(n.kind=='Chords'&&i>1&&i<6)box(n.x+162,y,4,19,2,GRADE[link(chord(n.p,i-2),chord(n.p,(i-1)%4))][0]);
  if(n.kind=='Steps'&&Math.floor(step)%8==r){g.strokeStyle='#fff';g.lineWidth=1;g.strokeRect(n.x+10,y,150,19)}});
 if(n.kind=='Chords')n.view?clip(n):fifths(n);
 if(n.kind=='TimeWarp'){tabs(n,n.y+6,warpNames,n.view||0,91);warpView(n)}
 if(n.kind=='Compressor')grView(n);
 if(n.kind=='BeatRepeat')repeatView(n);
 if(n.kind=='MidiSwitch')switchView(n);
 if(n.kind=='Saturator')satView(n);
 if(n.kind=='TransientShaper')shaperView(n);
 if(n.kind=='Shaper')shapeView(n);
 else if(n.kind=='Expression'){const y=curveTop(n);box(n.x+10,y,150,40,4,'#1c2028');const v=live[n.id]?.[0]||0;box(n.x+85+75*Math.min(0,v),y+16,75*Math.abs(v),8,3,col(n))}
 else if(cat(n)=='mod')preview(n);
 if(n.kind=='EQ')eqPreview(n);
 if(n.kind=='Echo')echoView(n);
 if(n.kind=='Wavetable')wavePreview(n);
 if(n.kind=='Sampler')samplerView(n);
 if(n.kind=='MidiPad')midiPadView(n);
 if(n.kind=='Clip')clipView(n);
 if(n.kind=='MidiMix'){dot(n.x,n.y+34,6,col(n));g.fillStyle='#fff';g.textAlign='right';g.font='10px system-ui';g.fillText('A',n.x-9,n.y+15);g.fillText('B',n.x-9,n.y+34)}
 for(const o of[0,1])if(cat(n)!='note'&&(o||hasIn(n)))dot(n.x+o*W,n.y+15,6,col(n));
}
const scope=new Float32Array(2048),mx=document.getElementById('mixer');
// Store custom names at [object, key]. Clearing the field restores the label.
function nameField(t,label,[obj,key],renamed){
 const show=()=>{t.value=obj[key]||label;renamed?.(t.value)};
 t.type='text';show();t.maxLength=40;t.title=label+' · click to rename';
 t.onfocus=()=>t.select();
 t.onchange=()=>{const v=t.value.trim();if(v&&v!=label)obj[key]=v;else delete obj[key];show()};
 t.onkeydown=e=>{if(e.key=='Escape')show();if(e.key=='Enter'||e.key=='Escape')t.blur()}
}
function slider(box,label,color,val_,set,text,name,target){const row=document.createElement('div'),t=document.createElement(name?'input':'span'),s=document.createElement('input'),o=document.createElement('output');row.className='row';row.style.setProperty('--c',color);
 if(name)nameField(t,label,name);else t.textContent=label;
 s.type='range';s.max=1;s.step=(target?.kind=='Osc'||target?.kind=='Delay') ? .0001 : .005;s.value=val_();o.value=text();ups.push(()=>{s.value=val_();o.value=text()});s.oninput=()=>{set(+s.value);o.value=text();control(target)};row.append(t,o,s);box.append(row);return row}
function dial(box,q){
 const [id,i]=q,n=byId(id),[param]=DEF[n.kind][1][i],d=document.createElement('div'),b=document.createElement('button'),o=document.createElement('output'),t=document.createElement('input'),grip=document.createElement('span');
 const label=param=='reso'?'Resonance':param[0].toUpperCase()+param.slice(1);
 nameField(t,label,[q,2],v=>{b.setAttribute('aria-label',v)});
 t.setAttribute('aria-label','Rename '+label);
 b.setAttribute('role','slider');b.pinTip=[n,i];b.setAttribute('aria-description','Drag vertically. Shift for fine control, double-click to reset, right-click to locate.');
 const locate=()=>{wheelZoom=null;view.x=innerWidth/2-(n.x+W/2)*view.z;view.y=innerHeight/2-(n.y+hh(n)/2)*view.z;repaint=true};
 d.oncontextmenu=locate;
 grip.className='grip';grip.draggable=true;grip.title='Drag to swap knobs';
 grip.ondragstart=e=>{
  box.moving=q;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','');
  e.dataTransfer.setDragImage(d,d.offsetWidth-9,9);d.classList.add('moving')
 };
 grip.ondragend=()=>{hold=0;box.moving=null;d.classList.remove('moving');box.querySelector('.over')?.classList.remove('over')};
 d.ondragover=e=>{if(box.moving){e.preventDefault();e.dataTransfer.dropEffect='move';if(box.moving!=q)d.classList.add('over')}};
 d.ondragleave=e=>{if(!d.contains(e.relatedTarget))d.classList.remove('over')};
 d.ondrop=e=>{
  if(!box.moving)return;
  e.preventDefault();const p=patch.pins,a=p.indexOf(box.moving),z=p.indexOf(q);
  if(a<0||z<0||a==z)return;
  [p[a],p[z]]=[p[z],p[a]];refresh=1;commit()
 };
 const show=()=>{b.style.setProperty('--arc',amount(n,i)*270+'deg');o.value=value(n,i);b.setAttribute('aria-valuenow',R(amount(n,i)*100));b.setAttribute('aria-valuetext',o.value)};
 const set=v=>{setParam(n,i,v);show();control(n)};
 b.onpointerdown=e=>{if(secondary(e))return locate();if(e.button)return;b.setPointerCapture(e.pointerId);let y=e.clientY;
  b.onpointermove=e=>{set(amount(n,i)+(y-e.clientY)/(e.shiftKey?1500:150));y=e.clientY}};
 b.onlostpointercapture=()=>{b.onpointermove=null;hold=0;commit()};
 b.ondblclick=()=>{resetParam(n,i);show();control(n)};
 b.onkeydown=e=>{const direction={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[e.key];if(direction){e.preventDefault();set(amount(n,i)+direction*(e.shiftKey?.001:.01));commit()}};
 show();ups.push(show);d.append(t,grip,b,o);box.append(d)
}
const MASTER=[['Sag','Shared supply · level-dependent pitch and cutoff'],['Circuit','CV response, tracking and output transformer'],['Jitter','Shared output clock · extra DAC colour on FM and Wavetable']];
function mixer(){
 const k=JSON.stringify([patch.nodes.map(n=>n.id),patch.wires,patch.pins,mini]);if(k==sig){ups.forEach(f=>f());return}sig=k;ups=[];mx.innerHTML='';
 const pins=patch.pins.filter(([id,i])=>i!=12||byId(id).kind!='Osc'||freeOsc(byId(id)));const t=mx.appendChild(document.createElement('button'));t.dataset.tip=mini?'Show all output levels and pinned controls.':'Collapse to pinned knobs. Drag a grip to swap knobs.';t.textContent=(mini?'▸':'▾')+' Master';t.onclick=()=>{mini=!mini;refresh=1};if(mini){
  if(pins.length){const d=mx.appendChild(document.createElement('section'));for(const q of pins)dial(d,q)}return
 }
 const outs=patch.nodes.filter(n=>AUD(n)&&!patch.wires.some(w=>w[0]==n.id&&AUD(byId(w[1])))),left=new Set(pins);
 const group=()=>mx.appendChild(document.createElement('div'));
 const main=group();
 MASTER.forEach(([label,hint],i)=>{
  const get=()=>patch.master?.[i]||0,row=slider(main,label,'#aabbd8',get,v=>(patch.master??=[0,0,0])[i]=v,()=>R(get()*100)+'%');
  row.lastChild.dataset.tip=hint;row.lastChild.setAttribute('aria-label',label);
  row.lastChild.ondblclick=()=>{(patch.master??=[0,0,0])[i]=0;control()}
 });
 const knob=(d,q)=>{const n=byId(q[0]),i=q[1];left.delete(q);const row=slider(d,title(n.kind)+' · '+DEF[n.kind][1][i][0],col(n),()=>amount(n,i),v=>setParam(n,i,v),()=>value(n,i),[q,2],n);row.classList.add('pin');row.lastChild.pinTip=[n,i]};
 for(const o of outs){const ids=new Set([o.id]);for(const i of ids)for(const w of patch.wires)if(w[1]==i)ids.add(w[0]);
  const d=group(),src=patch.nodes.find(n=>ids.has(n.id)&&cat(n)=='inst');
  slider(d,(src&&src!=o?title(src.kind)+' → ':'')+title(o.kind),col(o),()=>o.gain??.5,v=>o.gain=v,()=>R((o.gain??.5)*200)+'%',[o,'name'],o).lastChild.dataset.tip='Set the level of this chain in the master mix. Center is unity.';
  for(const q of[...left])if(ids.has(q[0]))knob(d,q)}
 if(left.size){const d=group();for(const q of[...left])knob(d,q)}
}
mx.onpointerdown=()=>hold=1;addEventListener('pointerup',()=>hold=0);addEventListener('pointercancel',()=>hold=0);
// Retain the canvas itself at native resolution. During playback only the
// scope, indicators, CV rows and moving previews need fresh pixels.
// Round the clip outwards in device pixels to avoid accumulating edge alpha.
function playbackRegions(k,w,h){
 const path=new Path2D(),areas=[],visible=[],masks=new Map(),z=view.z;
 function include(x,y,width,height){
  const l=Math.floor(x*k)-1,t=Math.floor(y*k)-1,r=Math.ceil((x+width)*k)+1,b=Math.ceil((y+height)*k)+1;
  path.rect(l,t,r-l,b-t);
  areas.push([l/k,t/k,r/k,b/k])
 }
 include(0,h-180,w,180);
 const modulated=new Set(patch.wires.filter(q=>q[2]>=0).map(q=>q[1]));
 for(const n of patch.nodes){
  const x=view.x+n.x*z,y=view.y+n.y*z,bottom=y+hh(n)*z;
  if(x>w||y>h||x+W*z<-20||bottom<0)continue;
  visible.push(n);
  if(midiIn(n)||['Euclid','Subharm','Wander'].includes(n.kind))include(x,y,W*z,30*z);
  if(modulated.has(n.id)||live[n.id]?.[4]||n.kind=='Steps')include(x,y+30*z,W*z,bottom-y-30*z);
  else if(extraHeight(n)&&!['EQ','Echo','Sampler','Saturator'].includes(n.kind)){
   const top=view.y+(curveTop(n)-6)*z;
   include(x,top,W*z,bottom-top)
  }
 }
 // Include stationary neighbors that overlap a live region. Replay in graph
 // order with audio cables behind the nodes and modulation cables on top.
 const nodes=visible.filter(n=>{
  const x=view.x+n.x*z,y=view.y+n.y*z;
  const right=x+(W+8)*z,bottom=y+(hh(n)+8)*z;
  const touches=(top,end)=>areas.some(([l,t,r,b])=>right>=l&&end>=t&&x-20*z<=r&&top<=b);
  if(!touches(y-8*z,bottom))return false;
  // Skip formatting and drawing static labels outside the clip.
  let mask=0;
  if(n.kind!='Caption')rows(n).forEach((i,r)=>{
   const top=view.y+(paramTop(n)+r*rowStep(n))*z;
   if(touches(top-2*z,top+22*z))mask|=1<<r
  });
  masks.set(n,mask);return true
 });
 return {path,nodes,masks,cables:[]}
}
// Start at full speed. Two busy seconds step down, four comfortable ones
// step back up. Leave room for twice the paint work before increasing FPS.
let meterLevel=0,displayFrames=0,paintMs=0,busy=0,idle=0;
// A background tab has no meaningful frame budget. Keep the last visible
// rate so returning to the patch does not require several recovery windows.
document.addEventListener('visibilitychange',()=>{
 displayFrames=paintMs=busy=idle=0;
 node?.port.postMessage({type:'meters',level:document.hidden?2:meterLevel});
 repaint=true
});
function paceMeters(dsp){
 if(document.hidden)return;
 const fps=60>>meterLevel;
 // Use both audio cost and missed display frames. Hysteresis avoids repeatedly
 // changing the message rate when the load sits near a threshold.
 const slow=dsp>.62||paintMs>400||dsp+paintMs/1000>.85||displayFrames<fps*.72;
 const spare=dsp<.48&&paintMs<160&&dsp+paintMs/500<.72&&displayFrames>fps*1.6;
 busy=slow?busy+1:0;idle=spare?idle+1:0;
 displayFrames=paintMs=0;
 const next=busy>=2?Math.min(2,meterLevel+1):idle>=4?Math.max(0,meterLevel-1):meterLevel;
 if(next==meterLevel)return;
 meterLevel=next;busy=idle=0;
 node.port.postMessage({type:'meters',level:meterLevel})
}
let repaint=true,reports=0,regions;
for(const event of ['pointerdown','pointerup','wheel','keydown','dblclick','resize'])addEventListener(event,()=>repaint=true,{capture:true,passive:true});
function draw(){
 requestAnimationFrame(draw);
 if(ac?.state=='running')displayFrames++;
 if(wheelZoom)advanceZoom();
 const k=devicePixelRatio,w=innerWidth,h=innerHeight;
 const resize=cv.width!=R(w*k)||cv.height!=R(h*k);
 const full=resize||repaint||dirty||refresh||drag||from||marquee||ghosts.length;
 // A display refresh can arrive between worklet reports. Leave the canvas
 // untouched unless a gesture, a new report or the piano roll needs a frame.
 if(!full&&!reports&&!rollId)return;
 const started=performance.now();
 if(!full&&!reports){drawRoll();paintMs+=performance.now()-started;return}
 repaint=false;reports=0;
 if(full)regions=null;
 if(dirty){
  layouts.clear();index.clear();for(const n of patch.nodes)index.set(n.id,n);
  // Use one bit per parameter instead of scanning all pins for every visible row.
  pinMask.clear();for(const [id,i] of patch.pins)pinMask.set(id,(pinMask.get(id)||0)|(1<<i));
  settings.classList.toggle('custom',!!patch.rates);
  if(node&&sentBank!=dspRate(1))for(const n of patch.nodes)prepareOsc(n);
  dirty=0;node?.port.postMessage(patch);if(node)ensureSamples()
 } // Post graph changes before drawing the canvas.
 if(resize){cv.width=R(w*k);cv.height=R(h*k)}
 if(!full){
  regions??=playbackRegions(k,w,h);
  g.save();g.resetTransform();g.clip(regions.path)
 }
 g.setTransform(k,0,0,k,0,0);g.fillStyle='#1c2028';g.fillRect(0,0,w,h);
 if(an){const q=scope;an.getFloatTimeDomainData(q);g.strokeStyle='#4abeb466';g.lineWidth=1;g.beginPath();q.forEach((v,i)=>g.lineTo(i/q.length*w,h-70-v*60));g.stroke()}
 g.setTransform(k*view.z,0,0,k*view.z,k*view.x,k*view.y);g.textBaseline='middle';
 drawCables(false,w,h);
 for(const n of regions?.nodes??patch.nodes){
  const x=view.x+n.x*view.z,y=view.y+n.y*view.z;
  if(!regions&&(x>w||y>h||x+W*view.z<-20||y+hh(n)*view.z<0))continue;
  drawNode(n,regions?.masks.get(n));
  if(sel.has(n.id)){g.strokeStyle='#fff';g.lineWidth=2;g.strokeRect(n.x-4,n.y-4,W+8,hh(n)+8)}
 }
 if(marquee){const[a,b]=marquee;g.strokeStyle='#fff8';g.lineWidth=1;g.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1])}
 drawCables(true,w,h);
 if(!full)g.restore();
 const t=performance.now();if(ghosts.length)ghosts=ghosts.filter(q=>t-q.t<130);
 for(const q of ghosts){const a=(t-q.t)/130;g.save();g.globalAlpha=1-a;
  if(q.n){const x=q.n.x+W/2,y=q.n.y+hh(q.n)/2;g.translate(x,y);g.scale(1+.25*a,1+.25*a);g.translate(-x,-y);drawNode(q.n)}else stroke(q.w,q.c,2.5+10*a);g.restore()}
 if(from){
  const w=target(mouse);
  if(w){const c=cable(w);stroke(c.path,'#fff');dot(c.u,c.v,6,'#fff')}
  else stroke(bez(from.x+W,from.y+15,...mouse),'#fff')
 }
 if(refresh&&!hold){mixer();refresh=0}if(rollId)drawRoll();
 paintMs+=performance.now()-started
}
// Selection, clipboard and project files.
const bpmUI=()=>{const b=document.querySelector('header input[type=range]');b.value=b.nextElementSibling.value=patch.bpm};
addEventListener('keydown',e=>{const mod=e.ctrlKey||e.metaKey;
 if(!rates.hidden||e.target.type=='text'&&e.code!='KeyS')return;
 if(e.code=='Escape'){menu.hidden=true;closeRoll()}if(rollId&&e.code!='KeyS')return;
 if((e.code=='Delete'||e.code=='Backspace')&&sel.size){e.preventDefault();patch.nodes.filter(n=>sel.has(n.id)).forEach(kill);sel.clear();commit()}
 if(mod&&e.code=='KeyC'&&sel.size)buf=copy();
 if(mod&&e.code=='KeyV'&&buf){e.preventDefault();const c=JSON.parse(buf).nodes;paste(buf,mouse[0]-Math.min(...c.map(n=>n.x)),mouse[1]-Math.min(...c.map(n=>n.y)));commit()}
 if(mod&&e.code=='KeyS'){e.preventDefault();save()}});
const copy=()=>JSON.stringify({nodes:patch.nodes.filter(n=>sel.has(n.id)),wires:patch.wires.filter(w=>sel.has(w[0])&&sel.has(w[1])),pins:patch.pins.filter(q=>sel.has(q[0]))});
function paste(json,dx,dy){const c=JSON.parse(json),map={};sel.clear();
 for(const n of c.nodes){map[n.id]=++id;n.id=id;n.x+=dx;n.y+=dy;align(n);sel.add(id);patch.nodes.push(n)}
 for(const n of c.nodes)if(n.bank)for(const slot of Object.values(n.bank))if(slot.sources)slot.sources=slot.sources.map(i=>map[i]).filter(Boolean);
 for(const w of c.wires)patch.wires.push([map[w[0]],map[w[1]],...w.slice(2)]);for(const q of c.pins)patch.pins.push([map[q[0]],...q.slice(1)]);send();return c.nodes}
function save(){const keys=new Set(patch.nodes.map(n=>n.sampleKey).filter(Boolean)),samples=[...keys].map(key=>({key,...sampleAssets.get(key)})).filter(s=>s.data);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'patchbay',version:'/*VERSION*/',patch,samples,view})],{type:'application/json'}));a.download='patch.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),0)}
async function openFile(input){const file=input.files[0];input.value='';if(!file)return;
 try{const d=JSON.parse(await file.text());for(const n of d.patch.nodes){if(n.kind=='Reverse')n.kind='ReverseMod';if(n.kind=='Rhythm')n.kind='Melorhythm';if(n.kind=='Mixer')while(n.p.length<16)n.p.push(.5);
   if(n.kind=='MidiPad'&&!(Array.isArray(n.pad)&&n.pad.length==8&&n.pad.every(v=>Number.isInteger(v)&&v>=0&&v<64)))throw 0;
   if(n.kind=='Shaper'){
    const a=n.shape;
    if(!Array.isArray(a)||a.length<2||a.length>16||a[0][0]!==0||a.at(-1)[0]!==1||
     !a.every((t,i)=>Array.isArray(t)&&t.length==3&&t.every(Number.isFinite)&&(!i||t[0]>a[i-1][0])&&t[1]>=0&&t[1]<=1&&Math.abs(t[2])<=1))throw 0
   }
   if(n.kind=='TimeWarp'&&!(n.curve?.length==2&&n.curve.every(c=>Array.isArray(c)&&c.length==32&&c.every(v=>v>=0&&v<=1))))n.curve=[shape(CURVES[0].Half),shape(CURVES[1].Full)]}
  if(d.app!='patchbay'||!d.patch.nodes.every(n=>DEF[n.kind]))throw 0;for(const n of d.patch.nodes)if(n.kind=='Utility'&&n.p.length==4)n.p=[n.p[0],.5,n.p[1],n.p[2],n.p[3]];
  // A shape cable in an older project must still select the same four ranges.
  for(const n of d.patch.nodes)if(n.kind=='LFO'&&n.p.length<5){
   if(d.patch.wires.some(w=>w[1]==n.id&&w[2]==2))n.legacyShape=true;
   else n.p[2]=R(n.p[2]*3)/3
  }
  // Before 0.9.5 Wavetable shape was morph from sine. Append defaults for new controls.
  for(const n of d.patch.nodes){if(n.kind=='Wavetable'&&n.p.length==5)n.p.push(0);while(n.p.length<DEF[n.kind][1].length)n.p.push(DEF[n.kind][1][n.p.length][1])}
  // Former voice controls share one Master pin. Hidden XMod still plays its old CV.
  const kinds=new Map(d.patch.nodes.map(n=>[n.id,n.kind])),seen=new Set();
  d.patch.pins=(d.patch.pins||[]).filter(q=>{
   const k=kinds.get(q[0]);
   if(k=='Pad'&&q[1]==6)return false;
   if(k=='Osc'&&(q[1]==10||q[1]==11)||k=='Wavetable'&&q[1]==9)q[1]=4;
   if(q[1]!=4||!toneBits[k])return true;
   if(seen.has(q[0]))return false;
   seen.add(q[0]);return true
  });
  if(d.patch.rates!=null&&!validRates(d.patch.rates))throw 0;
  if(d.patch.master!=null&&(!Array.isArray(d.patch.master)||d.patch.master.length!=3||!d.patch.master.every(v=>Number.isFinite(v)&&v>=0&&v<=1)))throw 0;
  // 1.0.0 saved unversioned Master controls with half the current range.
  if((!d.version||d.version=='1.0.0')&&d.patch.master)d.patch.master=d.patch.master.map(v=>v*.5);
  sampleAssets.clear();for(const s of Array.isArray(d.samples)?d.samples:[])if(typeof s.key=='string'&&typeof s.name=='string'&&typeof s.data=='string'&&s.data.length<=45e6&&/^data:[^;,]+;base64,/i.test(s.data))sampleAssets.set(s.key,{name:s.name,data:s.data});sampleReady.clear();samplePending.clear();
  patch=d.patch;for(const n of patch.nodes)if(n.kind=='Sampler'&&n.sampleKey&&!sampleAssets.has(n.sampleKey)){delete n.sampleKey;delete n.sampleName}wheelZoom=null;Object.assign(view,d.view);id=Math.max(0,...patch.nodes.map(n=>n.id));sel.clear();from=sig=null;bpmUI();hist=[JSON.stringify(patch)];hp=0;send()}catch{alert('This is not a Patchbay project')}}
// Clip notes store start in sixteenths, duration, pitch and velocity.
function clipView(n){const x=n.x+10,y=n.y+62,len=16<<R(n.p[0]*3),ns=n.notes||[],ps=ns.map(e=>e[2]),hi=Math.max(...ps),h=52/Math.max(12,hi-Math.min(...ps)+1);
 box(x,y,150,56,4,'#1c2028');for(const[t,d,m]of ns)if(t<len)box(x+t/len*150,y+2+(hi-m)*h,Math.max(2,Math.min(d,len-t)/len*150-1),Math.max(2,h-1),1,col(n));
 if(!ns.length){g.fillStyle='#8a93a6';g.textAlign='center';g.fillText('double-click: notes',x+75,y+28)}
 g.fillStyle='#fff';g.fillRect(x+step%len/len*150,y,1.5,56)}
const rl=document.getElementById('roll'),rc=rl.querySelector('canvas'),rg=rc.getContext('2d'),bars=[...rl.querySelectorAll('[data-b]')],RH=14,KW=44,VH=60;
let hiNote=79,lastLen=2,drawing,timeZoom=1,timeStart=0;
function openRoll(n){wheelZoom=null;timeStart=0;timeZoom=1;rollId=n.id;n.notes??=[];sel.clear();rl.hidden=false;if(n.notes.length)hiNote=Math.min(127,Math.max(...n.notes.map(e=>e[2]))+6)}
function closeRoll(){rollId=drawing=null;rl.hidden=true}
const geo=()=>{const n=byId(rollId),w=rc.clientWidth,h=rc.clientHeight,len=16<<R(n.p[0]*3);return{n,w,h,len,sw:(w-KW)*timeZoom/len,start:timeStart*len,gh:h-VH}};
const pitchAt=y=>Math.min(127,Math.max(0,Math.ceil(hiNote-y/RH)));
const findNote=(n,t,m)=>n.notes.findLast(e=>e[2]==m&&t>=e[0]&&t<e[0]+e[1]);
const erase=(n,e)=>{if(e)n.notes.splice(n.notes.indexOf(e),1)};
bars.forEach(b=>b.onclick=()=>{byId(rollId).p[0]=b.dataset.b/3;send()});
rc.onpointerdown=e=>{rc.setPointerCapture(e.pointerId);const{n,sw,gh,start}=geo(),t=start+(e.offsetX-KW)/sw,m=pitchAt(e.offsetY);
 if(e.offsetX<KW)return;
 if(e.offsetY>gh){drawing={vel:1};rc.onpointermove(e);return}
 const found=findNote(n,t,m);
 if(secondary(e)){drawing={del:1};erase(n,found);send();return}
 if(e.button)return;
 if(found){drawing={note:found,size:(found[0]+found[1]-t)*sw<7,off:t-found[0]};lastLen=found[1]}
 else{const added=[Math.floor(t),lastLen,m,.8];n.notes.push(added);drawing={note:added,off:t-added[0]};send()}};
rc.onpointermove=e=>{if(!drawing)return;const{n,h,len,sw,start}=geo(),t=Math.max(0,Math.min(len-.01,start+(e.offsetX-KW)/sw)),m=pitchAt(e.offsetY),q=drawing.note;
 if(drawing.vel){for(const a of n.notes)if(a[0]==Math.floor(t))a[3]=Math.max(.05,Math.min(1,(h-e.offsetY)/(VH-6)))}
 else if(drawing.del)erase(n,findNote(n,t,m));
 else if(drawing.size)lastLen=q[1]=Math.max(1,Math.round(t-q[0]));
 else{q[0]=Math.max(0,Math.min(len-1,Math.round(t-drawing.off)));q[2]=m}
 send()};
rc.onpointerup=rc.onpointercancel=rc.onlostpointercapture=()=>drawing=null;
const scrollTime=v=>timeStart=Math.max(0,Math.min(1-1/timeZoom,v));
navigation(rc,()=>drawing,(x,y,factor)=>{
 const point=Math.max(0,x-rc.getBoundingClientRect().left-KW)/(rc.clientWidth-KW),t=timeStart+point/timeZoom;
 timeZoom=Math.max(1,Math.min(8,timeZoom*factor));scrollTime(t-point/timeZoom)
},(e,dx,dy)=>{
 const horizontal=e.shiftKey&&!dx;
 scrollTime(timeStart+(horizontal?dy:dx)/((rc.clientWidth-KW)*timeZoom));
 if(!horizontal)hiNote=Math.max(Math.ceil((rc.clientHeight-VH)/RH)-1,Math.min(127,hiNote-(mac&&!e.deltaMode?dy/RH:Math.sign(dy)*3)))
});
function drawRoll(){if(!byId(rollId))return closeRoll();const{n,w,h,len,sw,gh,start}=geo(),k=devicePixelRatio;
 if(rc.width!=R(w*k)||rc.height!=R(h*k)){rc.width=w*k;rc.height=h*k}
 bars.forEach((b,i)=>b.style.background=i==R(n.p[0]*3)?'#4abeb4':'');
 rg.setTransform(k,0,0,k,0,0);rg.textBaseline='middle';rg.fillStyle='#1c2028';rg.fillRect(0,0,w,h);
 for(let m=Math.ceil(hiNote);m>=0;m--){
  const y=(hiNote-m)*RH;if(y>=gh)break;
  const black=[1,3,6,8,10].includes(m%12);rg.fillStyle=black?'#242a35':'#2f3643';rg.fillRect(KW,y,w-KW,RH-1);rg.fillStyle=black?'#11141a':'#dde';rg.fillRect(0,y,KW-2,RH-1);if(m%12==0){rg.fillStyle='#11141a';rg.fillText(note(m),KW-22,y+7)}
 }
 rg.fillStyle='#171a21';rg.fillRect(0,gh,w,VH);
 rg.save();rg.beginPath();rg.rect(KW,0,w-KW,h);rg.clip();
 for(let t=Math.ceil(start);t<len&&t<start+len/timeZoom;t++){rg.fillStyle=t%16==0?'#8a93a6':t%4==0?'#535e75':'#3a4252';rg.fillRect(KW+(t-start)*sw,0,1,h)}
 for(const[t,d,m,v]of n.notes){if(t>=len||t+d<start||t>start+len/timeZoom)continue;const x=KW+(t-start)*sw+1,y=(hiNote-m)*RH;rg.fillStyle=`hsl(95 45% ${35+v*35}%)`;if(y>-RH&&y<gh)rg.fillRect(x,y,Math.min(d,len-t)*sw-1,Math.min(RH-1,gh-y));rg.fillRect(x,h-v*(VH-6),3,v*(VH-6))}
 rg.fillStyle='#fff';rg.fillRect(KW+(step%len-start)*sw,0,1.5,h);rg.restore()}
// Undo stores complete patch snapshots.
let hist=[JSON.stringify(patch)],hp=0;
function pruneSamples(){const used=new Set();for(const h of hist)for(const m of h.matchAll(/"sampleKey":"([^"]+)"/g))used.add(m[1]);for(const key of sampleAssets.keys())if(!used.has(key))sampleAssets.delete(key)}
function commit(){if(sweep)return;const s=JSON.stringify(patch);if(s!=hist[hp]){hist.splice(++hp,hist.length,s);if(hist.length>300){hist.shift();hp--}pruneSamples()}}
function travel(d){commit();if(!hist[hp+d])return;hp+=d;patch=JSON.parse(hist[hp]);from=drag=sig=null;sel.clear();bpmUI();send()}
for(const ev of['pointerup','dblclick','change'])addEventListener(ev,()=>setTimeout(commit));
addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.target.type=='text')return;const d=e.code=='KeyZ'?(e.shiftKey?1:-1):e.code=='KeyY'?1:0;if(d){e.preventDefault();travel(d)}});
draw();
