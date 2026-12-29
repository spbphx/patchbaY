# patchbaY

**A modular synthesizer in a single HTML file.** Draw a signal path, sequence a bass line, or let a patch play itself. Everything runs locally in your browser.

[Download patchbay.html](https://github.com/spbphx/patchbaY/releases/latest/download/patchbay.html) · [Releases](https://github.com/spbphx/patchbaY/releases) · [Changelog](CHANGELOG.md)

## First sound

Open the downloaded file in a desktop browser with AudioWorklet support and press **Play**. The **Ambient Pad** patch is already connected. Right-click a slider to pin it to **Master**, then collapse the mixer to play the patch with just those knobs.

To try a different arrangement, select the existing blocks and delete them. Right-click the canvas and choose **Patches**. Start with **Dub Techno: Undertow** for rhythm, **Ambient: Solar** for slowly shifting layers, or **IDM: Night Ferry** for a 112 BPM performance with layered oscillators, polyrhythmic percussion and 30 pinned controls.

## Playing a patch · v1.1

In the collapsed **Master** panel, drag a knob vertically to play it. Hold **Shift** for fine adjustment. Click its name to edit it, drag the six dots onto another knob to swap them, or right-click the knob to center its block at the current zoom. Names and order travel with the project.

Try a **saw down** LFO on filter cutoff with **Sync** enabled and **Rate** set to 1/4. Start with **Depth** at 30% and **Offset** at +30% for a sweep that falls back to the cutoff you dialed in. Offset shifts the modulation up or down without changing its speed. The seven shapes are sine, rising saw, triangle, falling saw, square, 25% pulse and sample-and-hold.

## Patch from scratch

```text
Steps ──┬── OSC ────────── SEM Filter ── Delay ── Reverb ── Master
        └── ADSR ──────────┘ cutoff
```

Click an output, then the destination block, or drag a cable between them. Connect the ADSR output directly to the filter's **cutoff** slider. Set a short attack, lower sustain and bring up **amount**. Move **Mode** from low-pass through notch to high-pass while the sequence plays. The last audio block in each chain feeds Master automatically.

## The rack

50 blocks and 29 built-in patches. Switch filter models inside **Filter**, or choose Chorus, Phaser or Flanger inside **Mod FX**.

| Section | Blocks |
| --- | --- |
| Sequencing | MIDI Clip with piano roll, Steps, Euclid, Subharm, Camelot Chords, Wander Chords |
| Note processing | Scale, Pitch, Arp, Melorhythm, MIDI Mix, MIDI Chopper, MIDI Switch |
| Instruments | OSC, FM, Wavetable, Pad, Drone, Papa, Noise, Drum, Sampler |
| Filters | Moog Filter, ZDF Filter, SEM Filter, Polivok Filter |
| Tone & dynamics | EQ, Dist, Saturator, Compressor, Transient Shaper |
| Space & time | Delay, Echo, Reverb, Shimmer, Chorus, Flanger, Phaser, TimeWarp, Pitch Shift, Beat Repeat |
| Modulation | LFO, ADSR, Drift, Follow, Reverse Mod |
| Routing & notes | Mixer, Pan, Utility, Caption |

Drum synthesizes kick, snare, hat, clap, tom and percussion. **Type** selects the original patchbaY sound or one of five models inspired by the TR-606, CR-78, TR-808, TR-909 and SDS-V. The models include interpretations of sounds outside the original machines' kits.

## Sound engine

The JavaScript engine runs inside an AudioWorklet at **96 kHz** with a **48 kHz** output. The nonlinear ZDF and SEM filters, Dist and Saturator run locally at **192 kHz**. A half-band FIR filters the master signal before downsampling.

- **OSC** plays a continuous tone until a note source is connected. Try **Moog: 2 · 904A** to hear the 921B oscillator through a 904A ladder. **Wavetable** offers pitch-dependent tables with AA enabled. **Analog** introduces small differences between voices. Hi-Res ADSR interpolates filter cutoff within each control block.
- **ZDF** puts saturation inside a four-stage ladder. Feedback returns a filtered portion of the output to the input. **SEM** uses a two-pole state-variable design with a continuous mode sweep and a separate band-pass switch.
- **Delay & Reverb** range from bucket-brigade and tape echoes to spring, plate, modulated tanks and convolution. **Sag**, **Circuit** and **Jitter** add subtle interactions across the patch. Leave them at zero for a neutral master.

## Controls

| Action | Gesture |
| --- | --- |
| Add a block or patch | Right-click empty space, or hold the button and release over a block |
| Snap / arrange | Click the magnet for 10 px snapping or right-click it to align the whole patch |
| Undo / redo | Ctrl+Z / Ctrl+Shift+Z (⌘ on Mac) |
| Pan / zoom | Space + drag / mouse wheel, or two-finger scroll / pinch on Mac |
| Disconnect a cable | Repeat the connection or right-click the cable |
| Reset a parameter | Double-click its slider or Master knob |
| Edit notes or load audio | Double-click the MIDI Clip or Sampler body |
| Save / restore | **Save** and **Open** use local JSON files, including samples used by the patch |

## Build

Run `python3 build.py` from the repository root to regenerate `patchbay.html` from `web/` and `VERSION`. Python's standard library is sufficient.

## Credits & permission

Convolution uses public-domain OpenAIR recordings of Purnodes Railroad Tunnel and Saint Lawrence Church. See [LICENSE](LICENSE) for the source credits.

You can make and release music with patchbaY, including commercially. Reusing the code in another project requires [the author's](https://github.com/spbphx) prior written permission. See the [source-available license](LICENSE).
