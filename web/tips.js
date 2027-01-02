// Match names in DEF, not visible row numbers. A pin can outlive a page change.
const commonTips={
 level:'Set the volume leaving this instrument.',mix:'Blend the dry input with the processed sound.',
 out:'Trim the output after processing.',output:'Trim the output after processing.',
 amount:'Set modulation depth. Center is zero, left inverts the movement.',
 sync:'Switch between a free rate and divisions of the project tempo.',
 voicing:'Mono plays the first note. Poly plays up to six notes at once.',
 release:'Set how long the sound fades after you release a note.',
 attack:'Set how quickly the sound fades in after a note starts.',
 unison:'Stack detuned voices on each note for a thicker sound.',
 analog:'Add tuning drift and asymmetric saturation for a less uniform tone.',
 vintage:'Give individual voices slightly different tuning and response.',
 detune:'Spread the tuning of the stacked voices around each note.',
 cutoff:'Move the filter edge. Lower it in low-pass mode to soften the highs.',
 reso:'Emphasize frequencies near cutoff. High settings can make the filter ring.',
 drive:'Push the input harder into saturation to add harmonics.',
 spread:'Offset left and right cutoff frequencies for a wider sound.',
 key:'Make cutoff follow incoming notes. At 100% it moves one octave per octave.',
 fm:'Modulate cutoff with the input audio. Patch audio here to replace it, or CV to vary depth.',
 vca:'Apply the voice envelope after filtering. Patch an envelope to amp to replace it.',
 amp:'Set the minimum level with the voice envelope, or add an offset to incoming CV.',
 feedback:'Feed the output back into the effect for a stronger resonance.',
 rate:'Set the speed of the modulation.',
 hold:'Keep the sound running even when no note is held.',
 interval:'Set how often the sequencer checks for a repeat.',
 grid:'Set the length of each repeated slice.',variation:'Randomize the length of repeated slices.',
 gate:'Set how long the repeat lasts.',repeat:'Hold a loop of the current slice. Turn off to resume normal playback.',
 wet:'Set the level of the effect over the dry signal.'
};
const controlTips={
 Euclid:{steps:'Set the number of sixteenths before the pattern wraps.',hits:'Distribute this many hits evenly across the pattern.',shift:'Rotate the rhythm one step at a time.',note:'Transpose the built-in melody by moving its root.'},
 Subharm:{root:'Set the pitch shared by both rhythms.',sub1:'Divide the root frequency for rhythm A. Divide by two for an octave down.',sub2:'Divide the root frequency for rhythm B. Divide by three for a twelfth down.',rhyA:'Trigger A every one to eight sixteenths.',rhyB:'Trigger B every one to eight sixteenths. A wins on shared beats.'},
 Chords:{key:'Choose the tonic along the circle of fifths.',mode:'Build the progression in minor or major.',bars:'Set how many bars each chord lasts.'},
 Wander:{key:'Choose the home key. The progression returns here every eight chords.',mode:'Choose the scale used to build the chords.',bars:'Set how many bars pass before the next chord.',color:'Favor sevenths, seconds and extensions over plain triads.',spread:'Move the upper notes apart while keeping the root in the bass.',move:'Allow a wider choice of scale steps between chords.'},
 Clip:{bars:'Set the loop length. Notes beyond the loop stay in the clip.'},
 Scale:{root:'Set the tonic of the target scale.',mode:'Snap incoming notes down to the nearest scale tone.',pitch:'Transpose after snapping notes to the scale.'},
 Pitch:{semi:'Shift all incoming notes by up to two octaves.'},
 Arp:{rate:'Set the time between notes in sixteenths.',mode:'Play held notes up, down, back and forth or at random.',oct:'Repeat the pattern across one to three octaves.',gate:'Set note length within each step. Lower for staccato.'},
 Melorhythm:{hits:'Spread this many hits across sixteen steps.',shift:'Rotate the rhythm without moving the transport.',chance:'Thin out the pattern by randomly skipping hits.',melody:'Pick notes from the chord in a pattern. Off passes the whole chord.',range:'Set the octave range available to the melody.'},
 MidiMix:{mode:'Combine A and B, prioritize one, or borrow the rhythm of one for the notes of the other.',mix:'Balance the velocities of inputs A and B.',filtA:'Keep all notes from A or select by pitch.',filtB:'Keep all notes from B or select by pitch.',split:'Set the dividing note for the above and below filters.',semi:'Transpose input B before combining the notes.',chance:'Set the chance of letting each new B note through.',pitch:'Transpose both parts together after combining them.'},
 MidiChopper:{rhythm:'Choose a new trigger pattern. Input keeps the original rhythm.',order:'Select how to pick notes from the incoming chord.',rate:'Set the spacing of the trigger pattern.',length:'Set how long each chopped note plays.',octaves:'Extend the note pattern across octaves.',chance:'Set the probability of playing each trigger.',swing:'Delay alternate steps for a looser groove.',accent:'Lower the velocity between accents every four hits.'},
 MidiSwitch:{mode:'Choose an input manually, cycle in order or switch at random.',input:'Choose one of four connected sources in Manual mode.',every:'Set how long to stay on an input in Cycle or Random mode.',chance:'Set the chance of a MIDI repeat on each interval.',pitch:'Transpose each successive repeat by this many semitones.',decay:'Reduce velocity on each repeat.',repeat:'Repeat the first captured division. Patched CV above 50% takes over from Chance.'},
 Expression:{source:'Send velocity, key position or a random value as CV. Input scales incoming CV by velocity.',slew:'Glide between CV values without delaying the notes.',spread:'Randomize note velocity around the incoming value.',accent:'Lower the velocity of notes between accents.',every:'Accent every second to eighth note.'},
 Osc:{sub:'Blend in a square wave one octave below the lowest held note.',wave:'Choose sine, saw, triangle or square as the starting wave.',morph:'Blend into the next wave. Square wraps back to sine.',glide:'Slide between pitches in Mono mode.',circuit:'Bend the saw ramp and soften pulse edges.',tone:'Tune the oscillator in Hz when no note cable is connected.',vco:'Use the 921B output response and gentle solo pitch drift.',core:'Add pitch-dependent saw curvature, subtle flutter and a softer top end.',pw:'Set pulse width. Patch an LFO for PWM on the square wave.',pitch:'Tune continuously over ±1 octave. Patch a shallow LFO for vibrato.',xmode:'Choose how the second oscillator interacts with the voice.',ratio:'Tune the second oscillator from 1× to 8× the note frequency.',amt:'Set cross-modulation depth. Audio replaces the internal modulator. CV changes depth.',model:'Choose the oscillator circuit. Sync always uses the standard wave.',rev:'Randomize starting phase and let each voice drift independently.'},
 Pad:{bright:'Open the internal low-pass filter for brighter chords.',shape:'Blend saw into square waves.',xmod:'Modulate pitch with a sine an octave below each voice.',sub:'Add a sine one octave below each chord tone.'},
 Wavetable:{morph:'Scan from the selected table through the next two waves.',detune:'Detune the right oscillator relative to the left.',table:'Choose the starting waveform for Morph.',spread:'Detune stacked voices around the note.',aa:'Fade out harmonics that would fold back as aliasing on high notes.'},
 FM:{ratio:'Set the modulator frequency relative to the played note.',index:'Raise modulation depth for brighter, more complex harmonics.',feedback:'Feed the modulator into itself for a rougher edge.',fine:'Detune the modulator slightly for evolving overtones.',spread:'Detune a second carrier for stereo width.'},
 Drone:{tune:'Set the base pitch or transpose incoming notes.',chord:'Choose the intervals of the five oscillators.',beat:'Detune the oscillators to set the speed of beating.',volt:'Turn left to lower pitch, right for cross modulation.',shape:'Move from saw to square to narrow pulses.',mod:'Let each oscillator drift slowly in level and tuning.'},
 Papa:{pitch:'Set the pulse pitch. Incoming notes transpose it from C3.',clock:'Set how fast the clock changes pitch and level.',fm:'Let the clock bend the pulse pitch.',am:'Let the clock chop the volume.',noise:'Blend white noise into the pulse.',sh:'Pick a new random pitch offset on each clock cycle.',decay:'Set how long a triggered burst rings out.'},
 Noise:{color:'Open the noise filter from a low rumble to a bright hiss.',decay:'Set how long each noise burst lasts.',tone:'Mix unfiltered white noise back into the filtered sound.'},
 Drum:{hit:'Choose which drum to trigger.',tune:'Shift the pitch of the selected drum.',decay:'Shorten or lengthen the drum tail.',type:'Choose the drum machine that synthesizes this hit.'},
 Sampler:{mode:'Pitch plays the sample chromatically from C3. Slice maps notes to separate cuts.',slices:'Divide the recording into equal slices starting at C3.'},
 Filter:{env:'Sweep cutoff up on each MIDI attack, then let it fall back.',mode:'Switch the ladder between low-pass and high-pass.',ladder:'Match the stereo tuning and invert polarity like a 904A. Check phase in parallel chains.',hw:'Model four coupled transistor stages for a different resonance and drive response.'},
 SEM:{mode:'Sweep from low-pass through a notch to high-pass when Band is off.',band:'Override Mode with a band-pass centered on cutoff.',ota:'Soften sustained resonance with level-dependent damping.',hw:'Drive two nonlinear OTA stages for a different response to peaks.'},
 Polivoks:{mode:'Switch from a low-pass to a narrower band-pass sound.'},
 ZDF:{bass:'Restore low end as resonance rises.',slope:'Choose the steeper 24 dB or gentler 12 dB low-pass slope.',feedback:'Feed a filtered copy of the output back into the ladder for extra bite.'},
 Dist:{tone:'Open the filter after clipping for more top end.'},
 Saturator:{type:'Choose the saturation curve.',tone:'Tilt the tone from dark to bright. Center is neutral.'},
 MultiSat:{serial:'On feeds stage 1 into stage 2. Off blends both stages in parallel.',fb:'Send part of the output back through the filtered delay.',fbTime:'Set the feedback delay, or transpose the resonant pitch in Note mode.',fbFreq:'Choose the frequency band that feeds back.',env:'Turn right for more drive on peaks, left for less. Center is neutral.',note:'Tune the feedback delay to incoming notes instead of milliseconds.'},
 OTT:{depth:'Scale the compression across all three bands.',time:'Stretch the attack and release times together. Turn right for slower action.',up:'Bring out quiet details above the noise floor.',down:'Tame loud peaks in each band.',in:'Drive the signal into the compression thresholds.',low:'Trim the compressed lows below 88 Hz.',mid:'Trim the compressed mids from 88 Hz to 2.5 kHz.',high:'Trim the compressed highs above 2.5 kHz.'},
 Redux:{rate:'Lower the sample rate for gritty digital overtones.',bits:'Reduce bit depth for stronger quantization noise.',jitter:'Randomize the sampling clock for a less tonal crunch.',shape:'Feed quantization error into the next sample to reshape the noise.',pre:'Roll off highs before downsampling to reduce aliasing.',post:'Smooth sharp steps after downsampling.'},
 Erosion:{freq:'Tune the sine or noise band that modulates the delay.',width:'Widen the noise band for a less pitched texture.',amount:'Increase delay modulation for a rougher sound.',noise:'Blend from a pure sine to filtered noise.',stereo:'Use independent noise on each side to widen the effect.'},
 Amp:{type:'Choose Clean, Crunch, Lead or Bass gain staging.',gain:'Drive the tube stages harder for more breakup.',bass:'Boost or cut lows around 120 Hz.',mid:'Shape the body of the sound around 650 Hz.',treble:'Boost or cut the highs above 3 kHz.',presence:'Bring out the bite of the cabinet around 4 kHz.',cab:'Choose a 1×12, 4×12 or bass 8×10 speaker response.',mic:'Move from the bright center of the cone toward the darker edge.'},
 Resonator:{decay:'Set how long the tuned strings ring after each hit.',damp:'Remove more high end with each pass through the resonators.',spread:'Pan the tuned voices apart in stereo.',transpose:'Shift all resonances together by up to two octaves.'},
 EQ:{low:'Cut or boost the low band. Center is unity.',mid:'Cut or boost the midrange. Center is unity.',high:'Cut or boost the high band. Center is unity.'},
 Echo:{time:'Set the spacing between echoes in beats or milliseconds.',feedback:'Return more signal for a longer trail of echoes.',lowcut:'Remove bass from each successive echo.',highcut:'Darken each successive echo.',mod:'Add slow stereo pitch movement to the echoes.',pingpong:'Cross the repeats between left and right.'},
 Chorus:{depth:'Increase the pitch movement of the delayed voices.',width:'Spread the left and right modulation phases apart.'},
 Flanger:{depth:'Sweep the comb filter over a wider range.'},
 Phaser:{depth:'Move the sweeping notches into a higher frequency range.'},
 Delay:{time:'Set the time between repeats in sixteenths or milliseconds.',fback:'Feed repeats back for a longer tail.',type:'Choose the delay character from clean, BBD, tape or 12-bit digital.',analog:'Add model-specific drift and coloration to the repeats.',free:'Switch from tempo divisions to a free delay of 10–2000 ms.'},
 Reverb:{size:'Change the apparent room size and decay.',damp:'Soften the high end of the reverb tail.',type:'Choose a synthesized space or a recorded tunnel or church.',analog:'Introduce movement and coloration in the reverb tail.'},
 Shimmer:{size:'Set the decay time of the reverb.',damp:'Darken the reverb tail.',shimmer:'Feed octave-up reflections back into the reverb.',mod:'Add slow pitch motion to the reverb.',wide:'Spread the reflections across the stereo field.'},
 PitchShift:{semi:'Transpose the sound by up to two octaves.',fine:'Fine-tune the shift by up to one semitone.',grain:'Use short grains for attacks or longer grains for sustained tones.'},
 TimeWarp:{length:'Set the loop length for both curves.',time:'Scale how far back the Time curve reads.',volume:'Set how much the Vol curve shapes the level.',smooth:'Lengthen fades at jumps in the Time curve to soften clicks.'},
 Compressor:{threshold:'Lower the threshold to compress more of the signal.',ratio:'Set how strongly peaks above threshold are reduced.',attack:'Set how quickly compression catches a peak.',release:'Set how quickly gain returns after a peak.',makeup:'Restore level lost to compression.'},
 TransientShaper:{attack:'Soften or accent the initial hit. Center is neutral.',sustain:'Reduce or lift the tail after a hit.',speed:'Turn right for a slower response to attacks.'},
 BeatRepeat:{chance:'Set the chance of capturing audio at each interval.',offset:'Shift the capture point in sixteenths within each interval.',varmode:'Choose how often the slice length can change.',pitch:'Pitch the captured slice down by up to two octaves.',pitchdecay:'Lower the pitch further on each repeat.',filter:'Band-limit the repeats. Drag the pad to set frequency and width.',freq:'Tune the center of the repeat filter.',width:'Set the width of the repeat filter in octaves.',mode:'Mix adds repeats, Insert replaces the input, Gate plays only captured audio.',volume:'Set the level of the repeats.',decay:'Fade the slice with each repeat.'},
 Utility:{gain:'Adjust the overall level. Center is unity.',mid:'Set the level of the mono sum. Cut it to hear the sides.',side:'Set stereo width. Turn fully left for mono.',left:'Pass or mute the left channel.',right:'Pass or mute the right channel.'},
 Pan:{pan:'Balance the left and right channels. Center is unity.'},
 LFO:{rate:'Set the cycle speed in Hz or tempo divisions.',depth:'Set the size of the swing around Offset.',shape:'Choose the modulation wave. Random holds a new value each cycle.',offset:'Shift the modulation up or down. Center adds no offset.'},
 ADSR:{attack:'Set the time from note-on to peak.',decay:'Set how quickly the peak falls to Sustain.',sustain:'Set the level held until note-off.',release:'Set how quickly the envelope falls after note-off.',circuit:'Curve the slopes and let residual charge affect retriggers.',detail:'Send finer envelope steps to filter cutoff and VCA for sharper attacks.'},
 Shaper:{mode:'Loop repeats, Trig plays once per note, Gate holds at the sustain point.',rate:'Set the duration of one pass in Hz or beats.',sustain:'Choose the point to hold while the gate is high.',retrig:'Restart the curve on a new note even if it is still playing.'},
 Drift:{rate:'Set the speed of the smooth random movement.',depth:'Set the range of the random movement.'},
 Follow:{attack:'Set how quickly the envelope follows rising audio levels.',release:'Set how slowly the envelope falls after a peak.',gain:'Raise the detector sensitivity to pick up quieter sounds.'},
 ReverseMod:{gain:'Right of center inverts CV. Left keeps its polarity. Center mutes it.'}
};
const stageTips={type:'Choose soft clipping, folding, hard clipping or rectification',amount:'Set the drive',bias:'Shift the waveform off center for asymmetric distortion',tone:'Open the low-pass filter'};
function paramTip(n,i){
 const k=n.kind,name=DEF[k][1][i][0];
 if(k=='Steps')return i<8?'Set the note on step '+(i+1)+'. Fully left is a rest.':'Set the velocity of step '+(i-7)+'.';
 if(k=='Mixer')return 'Set the level of input '+(i+1)+'. Center is unity. Inputs follow cable order.';
 if(k=='Chords'&&i>=2&&i<=5)return 'Choose the scale degree for chord '+(i-1)+' in the progression.';
 if(k=='MultiSat'&&i>=1&&i<=8)return stageTips[name.slice(0,-1)]+' for stage '+name.at(-1)+'.';
 if(k=='Osc'&&(i==18||i==19)){
  const mode=R(n.p[17]*3),external=patch.wires.some(w=>w[1]==n.id&&w[2]==19&&AUD(byId(w[0])));
  if(!mode)return 'Select Sync, Ring or FM to use this control.';
  if(i==18&&mode==1)return 'Tune the synced oscillator. Sweep this for moving harmonics.';
  if(i==18&&external&&mode>=2)return 'Audio patched to amt replaces the internal modulator, so Ratio is inactive.';
  if(i==19&&mode==1)return external?'Blend in the synced voice. Incoming audio resets it on rising zero crossings. CV controls the blend.':'Blend in the synced voice. Patch audio to set the reset timing or CV to vary the blend.';
 }
 if(name=='vca'&&!canVCA(n))return 'VCA needs one mono OSC or Wavetable feeding only this filter.';
 return controlTips[k]?.[name]||commonTips[name]
}

const xTips=['Turn off cross modulation.','Reset the second oscillator each cycle. Sweep Ratio for a biting lead.','Multiply the waves to add sum and difference tones.','Modulate the pitch of the main oscillator at audio rate.'];
const modelTips=['Use the standard oscillator shapes.','Use a pitch-dependent Voyager saw. Sync uses Std.','Model capacitor leakage and pulse switching. Sync uses Std.'];
const modTips={Chorus:'Blend in moving delays to thicken and widen the sound.',Flanger:'Sweep a short delay for a metallic comb-filter effect.',Phaser:'Sweep a series of notches for a swirling sound.'};
const satTips=['Add asymmetric warmth that reacts to peaks.','Round peaks and thicken the low end.','Clip the two halves of the wave at different levels.','Drive a harder upper knee for a sharper edge.'];
const warpTips=[
 ['Remove time displacement.','Play at half speed.','Slow down toward the end of each cycle.','Play forward, then reverse.','Jump back on each quarter of the cycle.','Bend pitch with a smooth time wobble.'],
 ['Keep full volume.','Duck the start of each beat and fade back in.','Chop the signal into alternating steps.','Fade out over each cycle.']
];
function panelTip(n,p){
 if(!n)return '';
 const k=n.kind,u=p[0]-n.x,y=p[1]-n.y,top=curveTop(n),v=p[1]-top;
 if(k=='Caption')return 'Double-click to edit this note.';
 if(y<30){
  const i=headerParam(n,u);
  if(i>=0)return paramTip(n,i);
  if(k=='Osc'&&u>=139&&u<160)return n.view?'Show the main oscillator controls.':'Show pulse width, pitch, cross modulation and oscillator models.';
  if(k=='BeatRepeat'&&u>90&&u<160)return n.view?'Show timing and repeat controls.':'Show pitch, filter and level controls.';
  if(k=='Steps'&&u>70&&u<160)return n.view?'Switch to note pitches and rests.':'Switch to individual step velocities.';
  if(k=='TimeWarp')return ['Edit playback time across the loop.','Draw a volume envelope over the loop.'][tabIndex(n,p,n.y+6,2,91)]||INFO[k];
  return INFO[k]
 }
 const types=family(k);
 if(types&&y<59){
  const tab=types[tabIndex(n,p,n.y+35,types.length)];
  return modTips[tab]||INFO[tab]||''
 }
 const i=row(n,p);
 if(i>=0&&u>=10&&u<=160)return paramTip(n,i);
 if(v<0)return '';
 switch(k){
  case 'Osc':return n.view?xTips[tabIndex(n,p,top,4)]||modelTips[tabIndex(n,p,top+23,3)]:'';
  case 'Saturator':return satTips[tabIndex(n,p,top,4)];
  case 'Chords':return n.view?'Show the progression on the circle of fifths.':'Show the notes in each chord.';
  case 'TimeWarp':return v<=64?n.view?'Draw the volume curve. Higher points play louder.':'Draw playback delay. Lower points reach further into the past.':warpTips[n.view?1:0][tabIndex(n,p,top+68,n.view?4:6)];
  case 'BeatRepeat':return inPad(n,p)?'Drag horizontally for frequency and vertically for bandwidth. Double-click to bypass the filter.':'';
  case 'MidiSwitch':{
   const j=switchCell(n,p);
   if(j>=0)return j<inputs(n).length?'Switch to input '+(j+1)+' and select Manual mode.':'Connect another note source to use this slot.';
   break
  }
  case 'Sampler':return 'Double-click to load an audio file. C3 plays it at its original pitch.';
  case 'Clip':return 'Double-click to edit notes and velocities in the piano roll.';
  case 'MidiPad':case 'Shaper':return INFO[k]
 }
}
function canvasTip(p){
 for(const n of patch.nodes){
  const u=p[0]-n.x,v=p[1]-n.y;
  if(Math.hypot(u-W,v-15)<11&&cat(n)!='note'){
   if(n.kind=='Expression')return 'Patch to a block for notes or to a slider for modulation.';
   return AUD(n)?'Send audio to an effect or patch it to filter fm or OSC amt.':cat(n)=='mod'?'Patch to a slider to modulate it.':'Send notes to an instrument, MIDI effect or envelope.'
  }
  if(Math.abs(u)<11&&hasIn(n)){
   if(n.kind=='MidiMix'&&Math.abs(v-34)<10)return 'Connect the second note source to input B.';
   if(Math.abs(v-15)<11)return hint(n)
  }
 }
 return panelTip(at(p),p)
}

// Hit-test only after the pointer settles. Never repaint the audio meters for a hint.
const tipBox=document.getElementById('tip');
let tipTimer;
function hideTip(){
 if(tipTimer){clearTimeout(tipTimer);tipTimer=0}
 if(!tipBox.hidden)tipBox.hidden=true
}
function showTip(target,x,y){
 tipTimer=0;
 if(drag||sweep||marquee||wheelZoom||!target.isConnected||document.elementFromPoint(x,y)!==target)return;
 const text=target===cv?canvasTip(world({clientX:x,clientY:y})):target.pinTip?paramTip(...target.pinTip):target.dataset.tip;
 if(!text)return;
 tipBox.textContent=text;tipBox.hidden=false;
 tipBox.style.left=Math.max(6,Math.min(x+12,innerWidth-tipBox.offsetWidth-6))+'px';
 const h=tipBox.offsetHeight;
 tipBox.style.top=Math.max(6,y+22+h>innerHeight-6?y-h-12:y+22)+'px'
}
addEventListener('pointermove',e=>{
 hideTip();
 if(e.buttons||e.pointerType=='touch'||drag||sweep||marquee)return;
 const t=e.target;
 if(t===cv||t.pinTip||t.dataset?.tip)tipTimer=setTimeout(showTip,480,t,e.clientX,e.clientY)
});
for(const event of ['pointerdown','pointerout','pointercancel','keydown','wheel','scroll','resize','blur'])
 addEventListener(event,hideTip,{capture:true,passive:true});
