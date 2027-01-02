# patchbaY

**A modular synthesizer in a single HTML file.** Draw a signal path, sequence a bass line, or let a patch play itself. Everything runs locally in your browser.

[Try patchbaY](https://spbphx.github.io/patchbaY/) · [Download patchbay.html](https://github.com/spbphx/patchbaY/releases/latest/download/patchbay.html) · [Releases](https://github.com/spbphx/patchbaY/releases) · [Changelog](CHANGELOG.md)

## First sound

Open the [web app](https://spbphx.github.io/patchbaY/) or download the standalone file, then press **Play**. The **Ambient Pad** patch is already connected. Right-click a slider to pin it to **Master**, then collapse the mixer to play the patch with just those knobs.

To try a different arrangement, select the existing blocks and delete them. Right-click the canvas and choose **Patches**. Start with **Dub Techno: Undertow** for rhythm, **Ambient: Solar** for slowly shifting layers, or **IDM: Night Ferry** for a 112 BPM performance with layered oscillators, polyrhythmic percussion and 30 pinned controls.

## New in v1.1.3

The rack now has **59 block types** and **30 built-in patches**. New OSC controls include PWM, continuous pitch, Sync, Ring, linear FM, a Voyager saw and an experimental hardware-style model. Filters support note tracking, cutoff FM and an optional post-filter VCA. **Expression** shapes velocity and sends CV; **Shaper** draws looping or triggered envelopes. New effects include MultiSat, OTT, Redux, Erosion, Amp & Cabinet and Resonator. OSC Core and SEM OTA are enabled on new blocks; older patches keep their settings.

The **DSP settings** panel offers Original, 96 max and 48 max profiles, plus per-group processing rates. Lower rates reduce CPU use and may add aliasing. Output remains 48 kHz. Contextual tooltips explain parameters, controls and signal routing.

## Playing a patch

In the collapsed **Master** panel, drag a knob vertically to play it. Hold **Shift** for fine adjustment. Click its name to edit it, drag the six dots onto another knob to swap them, or right-click the knob to center its block at the current zoom. Names and order travel with the project.

Try a **saw down** LFO on filter cutoff with **Sync** enabled and **Rate** set to 1/4. Start with **Depth** at 30% and **Offset** at +30% for a sweep that falls back to the cutoff you dialed in. Offset shifts the modulation up or down without changing its speed. The seven shapes are sine, rising saw, triangle, falling saw, square, 25% pulse and sample-and-hold.

## Patch from scratch

Build a four-block bass line at **112 BPM**. Move the cursor to an empty spot and press **Tab** to add each block. Choose **Filter**, then click **SEM**.

<img src="https://github.com/spbphx/patchbaY/releases/download/v1.1.2/patch-from-scratch.png" alt="Steps triggers OSC and ADSR. OSC feeds the SEM filter, and ADSR modulates its cutoff." width="680">

1. Set **Steps** to `C3 · rest · G3 · D#3 · C3 · rest · A#3 · G3`. Connect its output to both **OSC** and **ADSR**.
2. On **OSC**, select **saw**, set **unison** to 1 and **sub** to 23%. Connect the audio output to **SEM**. The filter feeds Master automatically.
3. Drag a cable from the **ADSR** output to the **cutoff** slider on SEM. Start with **attack** at 3%, **decay** at 22%, **sustain** at 14%, **release** at 12% and **amount** at +48%.
4. Set **cutoff** near 320 Hz and **reso** to 68%. Press **Play**. Switch **OTA** off and on to hear how it shapes the attack. Pin cutoff and resonance to Master with a right-click.

## The rack

59 blocks and 30 built-in patches. Switch filter models inside **Filter**, or choose Chorus, Phaser or Flanger inside **Mod FX**.

| Section | Blocks |
| --- | --- |
| Sequencing | MIDI Pad, MIDI Clip with piano roll, Steps, Euclid, Subharm, Camelot Chords, Wander Chords |
| Note processing | Scale, Pitch, Arp, Melorhythm, Expression, MIDI Mix, MIDI Chopper, MIDI Switch |
| Instruments | OSC, FM, Wavetable, Pad, Drone, Papa, Noise, Drum, Sampler |
| Filters | Moog Filter, ZDF Filter, SEM Filter, Polivok Filter |
| Tone & dynamics | EQ, Dist, Saturator, MultiSat, Compressor, OTT, Transient Shaper, Shaper, Amp & Cabinet, Resonator |
| Space & time | Delay, Echo, Reverb, Shimmer, Chorus, Flanger, Phaser, TimeWarp, Pitch Shift, Beat Repeat, Redux, Erosion |
| Modulation | LFO, ADSR, Drift, Follow, Reverse Mod |
| Routing & notes | Mixer, Pan, Utility, Caption |

Drum synthesizes kick, snare, hat, clap, tom and percussion. **Type** selects the original patchbaY sound or one of five models inspired by the TR-606, CR-78, TR-808, TR-909 and SDS-V. The models include interpretations of sounds outside the original machines' kits.

## Sound engine

The JavaScript engine runs inside an AudioWorklet with a **48 kHz** output. The default processing rates are 96 kHz for the mix and synths and 192 kHz for filters and nonlinear stages. Use the DSP settings panel to choose Original, 96 max or 48 max, or adjust six groups independently. A half-band FIR filters the master signal before downsampling.

- **OSC** plays a continuous tone until a note source is connected. Try **Moog: 2 · 904A** to hear the 921B oscillator through a 904A ladder. **Wavetable** offers pitch-dependent tables with AA enabled. **Analog** introduces small differences between voices. Hi-Res ADSR interpolates filter cutoff within each control block.
- **ZDF** puts saturation inside a four-stage ladder. Feedback returns a filtered portion of the output to the input. **SEM** uses a two-pole state-variable design with a continuous mode sweep and a separate band-pass switch.
- **Expression** and **Shaper** provide performance CV and editable envelopes. Connect a Shaper to a parameter for looping, triggered or gated modulation. Audio modulation can replace the internal OSC or filter modulator.
- **Delay & Reverb** range from bucket-brigade and tape echoes to spring, plate, modulated tanks and convolution. **Sag**, **Circuit** and **Jitter** add subtle interactions across the patch. Leave them at zero for a neutral master.

## Controls

| Action | Gesture |
| --- | --- |
| Add a block or patch | Tab at the cursor, or right-click empty space and release over a block |
| Snap / arrange | Click the magnet for 10 px snapping or right-click it to align the whole patch |
| Undo / redo | Ctrl+Z / Ctrl+Shift+Z (⌘ on Mac) |
| Pan / zoom | Space + drag / mouse wheel, or two-finger scroll / pinch on Mac |
| Disconnect a cable | Repeat the connection or right-click the cable |
| Reset a parameter | Double-click its slider or Master knob |
| Edit notes or load audio | Double-click the MIDI Clip or Sampler body |
| Save / restore | **Save** and **Open** use local JSON files, including samples used by the patch |

## Build

Run `python3 build.py` from the repository root to regenerate `patchbay.html` from `web/` and `VERSION`. Python's standard library is sufficient.

For the audio path, start with `PB.process()` and `PB.block()` in [web/engine.js](web/engine.js). The file opens with the sample rates, buffer ownership and rounding rules. Each block keeps its state between render calls.

## Credits & permission

Convolution uses public-domain OpenAIR recordings of Purnodes Railroad Tunnel and Saint Lawrence Church. See [LICENSE](LICENSE) for the source credits.

You can make and release music with patchbaY, including commercially. Reusing the code in another project requires [the author's](https://github.com/spbphx) prior written permission. See the [source-available license](LICENSE).
