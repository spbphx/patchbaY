# patchbaY

**A modular synthesizer in a single HTML file.** Draw a signal path, sequence a bass line, or let a patch play itself. Everything runs locally in your browser.

[Download patchbay.html](https://github.com/spbphx/patchbaY/releases/latest/download/patchbay.html) · [Releases](https://github.com/spbphx/patchbaY/releases) · [Changelog](CHANGELOG.md)

## First sound

Open the downloaded file in a desktop browser with AudioWorklet support and press **Play**. The **Ambient Pad** patch is already connected. Right-click a slider to pin it to **Master**, then collapse the mixer to play the patch with just those knobs.

To try a different arrangement, select the existing blocks and delete them. Right-click the canvas and choose **Patches**. Start with **Dub Techno: Undertow** for rhythm, **Ambient: Solar** for slowly shifting layers, or **FM: Glass** for a brighter, more delicate sound.

## Patch from scratch

```text
Steps ──┬── OSC ────────── SEM Filter ── Delay ── Reverb ── Master
        └── ADSR ──────────┘ cutoff
```

Click an output, then an input. Connect the ADSR output directly to the filter's **cutoff** slider. Set a short attack, lower sustain and bring up **amount**. Move **Mode** from low-pass through notch to high-pass while the sequence plays. The last audio block in each chain feeds Master automatically.

## The rack

50 blocks and 28 built-in patches in v1.0.1.2.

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

- **OSC & Wavetable** use band-limited edges and pitch-dependent tables respectively. Vintage introduces small, repeatable differences between voices. Hi-Res ADSR interpolates filter cutoff within each control block.
- **ZDF** puts saturation inside a four-stage ladder. Feedback returns a filtered portion of the output to the input. **SEM** uses a two-pole state-variable design with a continuous mode sweep and a separate band-pass switch.
- **Delay & Reverb** range from bucket-brigade and tape echoes to spring, plate, modulated tanks and convolution. **Sag**, **Circuit** and **Jitter** add subtle interactions across the patch. Leave them at zero for a neutral master.

## Controls

| Action | Gesture |
| --- | --- |
| Add a block or patch | Right-click empty space |
| Pan / zoom | Space + drag / mouse wheel, or two-finger scroll / pinch on Mac |
| Disconnect a cable | Repeat the connection or right-click the cable |
| Reset a parameter | Double-click its slider |
| Edit notes or load audio | Double-click the MIDI Clip or Sampler body |
| Save / restore | **Save** and **Open** use local JSON files, including samples used by the patch |

## Build

Run `python3 build.py` from the repository root to regenerate `patchbay.html` from `web/` and `VERSION`. Python's standard library is sufficient.

## Credits & permission

Convolution uses public-domain OpenAIR recordings of Purnodes Railroad Tunnel and Saint Lawrence Church. See [LICENSE](LICENSE) for the source credits.

You can make and release music with patchbaY, including commercially. Reusing the code in another project requires [the author's](https://github.com/spbphx) prior written permission. See the [source-available license](LICENSE).
