# Changelog

## 2.18.0 — Chord colour

- New `Engine.dressChords`, `Engine.leftHand`, `Engine.COLOUR_LEVELS`; `voiceProgression` leaves the root and fifth out of the right hand for dressed chords. Setting `prefs.colour` ('plain' | 'gospel' | 'full') is saved and cleaned by sanitize. Used by the Songbook backing (`sbBuild`) and the Song Lab loop (`progScript`). Action `colour` in views-learn.js. Tests: unit and course.test.js.

## 2.17.0 — African and Cameroonian styles

- New level F ("Level 4B", after Advanced, before Mastery): lessons f-feel, f-highlife, f-makossa, f-bikutsi, f-assiko, f-rumba, f-worship, f-capstone in five modules, each with a practice routine in routines-4.js. The first lesson needs a-afro-praise.
- Mastery goal text no longer mentions producing songs. Test: course.test.js sweeps every lesson of the track.

## 2.16.0 — Strict lesson proof

- A lesson counts as proven when it is done and its Challenge has been played (or it is mastered, or came from a test-out). The next lesson unlocks only after the earlier ones are proven (`isProven` in notation.js, used by `isUnlocked`).
- Grandfathering: new state field `strictFrom` (set when first created). Lessons finished at or before that time, or records with no date, count as proven.
- Home shows "Play the test", the course list says what is missing, and the locked-lesson message names the lesson whose test is needed. Test: course.test.js.

## 2.15.0 — Learning only: studio removed

- Removed: song projects and their screens (project, perform, grid, timeline), vocal effects, loop tools, mastering, MP3 export, pitch fixing, undo history, the phone remote (lanremote.js and its screens), and the Songwriting (s-*) and Production (p-*) course tracks with lessons m-click and m-release.
- Kept: Song Lab chord loops, Songbook, Learn from a recording, Vocal Studio, checkpoint recorder. New small file app/js/store.js holds the audio store and microphone helpers that the studio used to provide.
- Saved data: old song projects are dropped when the app opens an old save (the state cleaner no longer keeps `songs`).

## 2.14.1 — Whole-app phone remote

- **lanremote.js**: two new commands, `go` (one of eight screens) and `press` (an id of 12 letters or digits); both checked on the server and again in the page.
- **views-remote.js**: `controls()` lists the visible, enabled buttons of the current screen (not form fields, nothing in a danger zone, nothing whose
  action or label says reset / delete / remove / import / restore / erase / clear / quit / log out), each with a short hash id. `press` clicks the
  button whose id matches the list computed at that moment, so a made-up id does nothing. `meta.screen` carries title, status text (exercise phase,
  instruction, note, score, recorder timer) and the button list. Nothing can be pressed while a song is recording.
- Phone page: Song / Whole app switch, Go to grid, status box, grouped buttons. Tests: tests/e2e/remote3.test.js.

## 2.14.0 — Vocal Studio levels, checkpoints, Songbook singing, volume, rhythm, three-part harmony

- **vocalgrade.js** (new, pure, unit-tested): `gradeNotes` (pitch 65% + timing 35% per note against a clock), `gradeDyn` (swell / fade / even
  volume from microphone loudness, compared only with itself), `VLEVELS` (six levels with pass marks), `levelStates`, `placeStart`, `songKey`/`songNotes`.
- **voice2.js** (new): Levels tab, starting test (`runStartTest`: match + five-note scale), checkpoint page (recorder + `vxSignoffHtml`,
  sign-offs stored as `S.signoffs['vx-L1'..'vx-L6']`), Sing songs tab, lesson example buttons (`vxExamples`), `VOICE2_ACTIONS`.
- **voice.js**: runner kinds `dyn`, `phrase`, `three`, `song`; `beginCount`/`gradeRhythm` (clicks, then notes marked on pitch and timing),
  `drawRhythm` (scrolling bars), `finishDyn`; new exercises cresc, steady, phrase, harm3m, harm3l, song; lessons v-volume, v-rhythm.
- **sanitize.js**: `voice.start`, `voice.check`, `voice.songs`, new exercise ids. **reports.js**: title for `vx-L*` sign-offs.
- Tests: unit (7 new), tests/e2e/voice-levels.test.js (8).

## 2.13.0 — Clip timeline for recordings, instrument-style keyboard and tuner

- **Clips** (views-timeline.js, studio.js `recordedAudio`, sanitize.js `cleanGuide`): `T.clips = [{from, to, at, fi?, fo?, src?}]`
  on the lead vocal or any track. Tools: Choose a part / Move pieces / Cut, snap to beat, copy, delete, nudge a beat, trim edges
  by dragging, fades (default 8 ms on every edge, `clipEnv` in audio.js), move to another track (`src` = the track whose
  recording the piece plays; `_guide` for the lead vocal). No clips means "as recorded". Silence/sing-again are blocked on a cut
  track. Listen-alone and Save-this-track still use the original recording. Max 60 pieces per track. Tests: tests/e2e/clips.test.js.
- **Listen / Save**: `piecesBuffer` and `playableTrack` (studio.js) lay the pieces out into one buffer, with fades.
- **Extra band parts**: `P.extras = { rguitar, horns, strpad }` (sanitize.js), generated in `arrangeSection` as events with
  `part` and `inst` (guitar / brasssec / strings); new `MIX_PARTS` strips, level-table keys, MIDI export tracks (channels 6-8).
  Horn stabs only in sections with energy of 0.7 or more. Tests: tests/e2e/extras.test.js.
- **Beats** (views-grid.js): drum hits have soft / normal / strong strength; "When I click a hit: change its strength" cycles it.
  "My beats" (`S.myBeats`, sanitize.js `cleanState`, backup.js): save the drums of a section, apply it to any section of any song (repeated to fill).
  Tests: tests/e2e/beats.test.js.
- **Course** (curriculum.js, views-main.js, views-lab-practice.js, views-song.js): checkpoint lessons `cp-l1`, `cp-l2`, `cp-g` (timed `perf` challenge, no hints) with
  badges; advanced placement check `DIAG2` (offered at 80% or more, adds modules sev3, lang3, gh-voice, gh-move, w-flow, a-harmony to `profile.diag` and `S.recommend`);
  six new Songbook pieces; "Daily ear" (`earOfDay`, `earStage`, `earStartLevel`) on Home and Practice. Tests: tests/e2e/course.test.js.
- **Build**: the macOS job was removed from the workflow (Windows and Linux only).
- **Look**: realistic keyboard (Piano component CSS) and hardware-style tuner with a piano key strip (`drawKeyStrip` in voice.js).

## 2.12.0 — More bass, edit by hand, levels through the song, and a real mixer EQ

- **Bass**: seven new styles (slow worship, reggae, highlife, funk, Motown, Latin tumbao, Bikutsi/Assiko) as bar patterns
  (`BASS_PATTERNS`, 4/4 only) and seven bass sounds (`BASS_SOUNDS`: finger, pick, upright, fretless, slap, synth, sub; General
  MIDI programs in the library, `P.bassSound`, `e.bassIns`). Fixed: the Gospel, Octave pump and Makossa styles were reset to
  plain when a backup or saved project was loaded (`bassStyle` list in sanitize.js).
- **Edit by hand** (views-grid.js): a click grid for the bass and the drums of one section (`P.edits`, `autoPart`, `cleanEdits`).
  A changed section plays exactly as drawn (moved with key changes); "Back to automatic" restores the generator. Not used on
  a last pass that gets a lead-in, or on tags.
- **Levels through the song**: Mix tab table of part x form item, Silent / -6 / -3 / 0 / +3 / +6 dB (`form[].lv`, `cleanLevels`).
  Band events carry `gx` (silent events are not scheduled at all); recorded tracks and audio loops are cut at the form
  boundaries with their own gain (`levelSegments`, `splitByLevels`). Steps, not fades.
- **Mixer EQ per part**: low cut (60 to 250 Hz), bass shelf, movable middle band and treble shelf (-12 to +12 dB), and "duck under
  the kick" (`lc, el, em, ef, eh, duck`; `partChain`, `route.kick`). Ducking needs the drums to play; stems are made without it.
- Tests: new e2e for bass, edit by hand, levels, EQ, duck (rendered audio measured); the stress song now uses EQ and duck on parts.

## 2.11.0 — A studio mixer, release-ready exports, a real drummer, pitch correction, Stage mode and Perform

- **Studio mixer**: coloured strips with vertical faders and level meters; per part Tone (low/high shelf), Even out
  (compressor) and Extra room (one shared convolver send); "Song at a glance" overview with a moving playhead.
  `mixerOf` gains `tone`, `comp`, `room`; `partChain` and `sharedHall` in audio.js.
- **Ready to upload** (YouTube, Spotify, distributors): `releaseCheck` (loudness in LUFS, true peak, length, silence,
  mono/stereo), `coverNotes` (cover size and type), release export as a ZIP (24-bit WAV, MP3 when available, cover,
  README). Targets: stream −14, gentle −16, loud −10 LUFS.
- **Picture cards** for drum beats and instruments with a "Hear it" button.
- **Drummer**: Busyness, extra percussion, kits (SoundFont drum bank), automatic fills; **human feel** for chords, bass and
  melody (`humanizeKeys`: off / light / loose).
- **Your own sound library**: Profile > Settings can load a .sf2 (up to 350 MB) in place of the built-in sounds;
  "Go back to the built-in sounds" restores them. The piano and organ are unaffected.
- **Pitch correction** (new `pitchfix.js`, also run in the vocal worker): Off / Gentle / Medium / Full, towards the
  song's key or any note. Notes within half a semitone are moved by the chosen amount; vibrato, slides and timing are
  kept; untouched audio stays bit-exact; included in every export. Song field `fx.tune`, `fx.tuneScale`.
- **Stage mode**: header button and Settings switch. Black and white, 20% larger, strong outlines (`prefs.stage`).
- **Perform**: full-screen black view (views-perform.js) with big current and next chord, bars, lyrics, part buttons,
  count-in and a big Play/Stop; screen kept awake where supported.
- **Home**: a "Your path" lesson line (last two done, current, next four).
- **Quick theme button** in the header.

## 2.10.1 — Change any chord, and a much stronger phone remote

- **Chord editing**: "When you tap a chord in the lists below" is Replace the chosen chord, Add before it, or Add after
  it (`placeChord`). A replaced chord starts fresh (plain, no push) and keeps its place and length. The chord editor has a
  Root note choice (C to A and so on), and "Any chord, even one outside the key" picks any of the 12 roots with every
  chord type and bass note.
- **Drag and drop** (mouse, pen and touch; touch needs a short hold): drop a chord chip on a chord of the strip (left
  third before, right third after, middle replace), or drag strip chords to reorder (before, after, swap). The page
  scrolls when a drag reaches the top or bottom edge.
- **Phone remote**: new commands part, next, prev, restart, countin, key, mix, mute, solo, unsolo, song, undo. The server
  (`cleanCommand` in lanremote.js) accepts only those names with strictly checked arguments; extra fields are dropped.
  Deleting, overwriting and saving stay on the computer. While recording, only Stop works. The phone page has parts,
  key, mixer, song list, display choices (names or numbers, chords or words, text size) and a level meter.
  Play from a part uses `scriptFrom`; the count-in uses `withCountIn`.

## 2.10.0 — Seeing and fixing recordings, tabs, phone remote, learn from a recording, drums and chords

- **Chords in every flavour**: a "Chord flavour" row (Plain, 7th, 9th, Add9, Sus4, Sus2, 6th, Gospel colour) turns the
  chords of the key into that flavour, with a second list of colour chords outside the key. Any chord can still be
  changed afterwards (type, bass note, length, push).
- **Real drum recording**: "Use a real drum recording…" imports a drum loop or beat as the song's drums (stretched to the
  tempo, pitch kept) and turns the built-in drums off (`beatWas` remembers them); "Go back to the built-in drums" restores them.
- **Drummer's feel** (`P.human`, exact / light / loose): small repeatable timing and loudness differences
  (`E.humanizeDrums`); the first kick of a bar stays on the beat, and a mix and its export match.
- **More grooves**: Bikutsi, Assiko and Ndombolo, labelled as starting points.
- **Fills and endings you choose**: fill kinds per part (snare roll, toms, quick fill, crash only) and two new endings
  (slow down then hold; big finish with a snare roll and a full crash).
- **Saved progressions** (`S.progs`, steps from the key so they fit any key): save a section's chords with a name, use them
  (replace or add) in any song, delete them.
- **Makossa drums**: the groove now has the hi-hat running in sixteenths (soft between the beats), kick pushes, snare on
  2 and 4 with ghost notes and a rim click; a lighter "Makossa, light" groove was added; hi-hat sixteenths are softer in
  every groove. These are starting points to be checked by ear (and changed in "My own beat" if needed).
- **No more slow "whoa, whoa" after you let go of a key**: measured every instrument by rendering a held chord and
  letting go. Strings, choir and the pad hung on for 1.5 to 2.4 seconds with a pulsing wobble. Now the release is capped
  (`MAX_REL`, silent in under a second), each note has its own vibrato level that fades out as the note ends (`v.vibG`),
  looped library sounds get a blended loop join (`SF2.bufferFor`), and the synthetic choir uses three voices and softer
  vowel filters so it pulses less. Test: `tests/e2e/tails.test.js`.
- **Song Lab in tabs** (Write, Arrange, Record, Mix, Share): the player, Undo/Redo, the keep-a-copy reminder and the
  tab bar stay at the top; every card is still rendered, only the tab being looked at is shown (`.ptab`), so all the
  existing behaviour is unchanged. The end-to-end tests tap the tab first through `tests/e2e/tabs.js`, like a person.
- **Phone remote** (`lanremote.js` in the main process, `app/js/views-remote.js` in the page): a small web server that
  runs only while switched on (Record tab). The phone opens `http://<computer>:8787/?k=<6-number code>` on the same
  Wi-Fi (no internet; the page is built in) and sees the chords and words as they are sung, the whole-song chart, and
  Play / Stop / Record buttons. Only those three commands are accepted; wrong codes are refused and 8 wrong tries lock it
  for a minute; it stops when switched off or when the app quits. `liveStart` now builds what the singer sees with
  `stageAt(...)`, which the phone shares.
- **Learn from a recording** (`app/js/chordfinder.js`, `app/js/views-learn.js`, Song Lab › Learn from a recording): choose
  an audio file (up to 25 MB); it is read at 11 kHz and the chords are found with a chroma (note colour) method, a
  tuning correction for out-of-tune tapes and a smoothing step. Plain chords by default; 7th chords on request. Play at
  50–100% speed with the pitch kept, repeat a part, jump by tapping a chord, show the chords in another key, fix a chord.
  The chords (not the file) are kept for the last 12 recordings (`S.learn`, cleaned in `sanitize.js`).

- **Undo and Redo** for everything in a song (`app/js/history.js`, Node-tested): pictures of the song's own data are
  kept when it is saved; a slider drag is one step, every button press is its own; buttons and Ctrl+Z / Ctrl+Y (not
  while typing in a text box). The recordings themselves are never copied. `GuideStore.del` keeps a deleted recording
  until the song is left (`GuideStore.hold`), then `GuideStore.purge` removes what nothing points to, so Undo can
  bring back a deleted take, and no orphan audio is left behind.
- **Timeline** (`app/js/views-timeline.js`): a waveform for each recorded track along the song (peaks from
  `VocalFX.peaks`, cached in `GuideStore.peaks`), the parts of the song and bars above, zoom, a moving cursor; drag
  across a track or pick a part to choose a range.
- **Fixing** without changing the recording: `g.mutes` (silenced ranges) and `g.patches` (ranges sung again), applied
  by `VocalFX.applyEdits` with 15 to 20 ms crossfades before the vocal chain (`GuideStore.editedPcm`). **Punch-in**:
  the band counts you in from a bar or two before (`scriptFrom`), only the chosen part is kept (a small WAV, level
  matched with `VocalFX.matchGain`), saved and sanitised like a take, included in song packages. A new full take
  starts clean (the old take's fixes are put away; Undo brings them back). Only the takes that are used are decoded.
- **Keep a copy**: after recording, a reminder to save a song package (`P.recAt` / `P.pkgAt`, left out of Undo), on the
  song and in the Song Lab list; asks the system to keep the storage (`navigator.storage.persist`) and refuses to
  record when less than 150 MB is free.
- **Words and chords on screen** while you play, record or sing a part again: big chord, next chord, the lines of
  the part (the current line follows the song); can be hidden or switched off.
- **Audio interface and microphone**: the device lists refresh when something is plugged in; input socket choice
  (automatic, 1, 2 or both mixed); the output device can be chosen (`AudioContext.setSinkId`); the timing is measured
  and kept for each microphone and output pair (`S.prefs.micLatencyById`); the recording rate is shown; the timing
  slider reaches 500 ms.
- Tests: 4 new unit tests, 7 new end-to-end tests (`tests/e2e/fixing.test.js`).

## 2.9.0 — The Song Lab becomes a gospel writing room

- `app/js/songcraft.js` (pure, Node-tested): song chords stored relative to the key `{ r, q, b, beats, push }` with
  any `CHORD_TYPES` quality and an optional bass; names, Roman numerals and Nashville numbers spelled in any key;
  the diatonic palette plus gospel colours (secondary dominants, borrowed iv/♭VII/♭VI/♭III, passing °7 chords,
  slash chords, ♭II7); next-chord suggestions; voice-led right-hand voicings (root left to the bass in big chords);
  `fromHit` for chords played on the keyboard (no chord is rejected any more); `framesToNotes` (sung pitch to
  notes, half-beat grid, steady-note and syllable-dip splitting, optional pull to the key); `choirParts` (alto and
  tenor on chord tones under the melody, smooth, thirds and sixths under passing notes); syllables for lyrics.
- Studio: per-chord lengths and pushes (comping patterns follow the bar grid and play every change; kick and crash on
  pushes), new comping styles (12/8 triplets, gospel ballad, shout stabs) and bass styles (gospel approach notes,
  octave pump, makossa). The song form (`P.form`): repeats, key change with V7 lead-in, tags (last two bars), vamps,
  band stop on the last bar, energy. Older projects migrate (`v: 3`), `degs`/`structure` stay in step for lessons
  and the Songbook. Changing the time signature keeps bar-long chords a bar long.
- Sing it in (Pitch tracker during the section's backing or the click only), words under the melody (shown in the
  note editor), choir parts in playback, MIDI (Soprano/Alto/Tenor tracks) and rehearsal WAVs with one part forward.
- Exports: lead sheet (staff with ties, chord symbols and syllables; key changes respelled), number chart and chord
  chart (bars, pushes, form notes). Staff notation gained ties and lyrics.
- Vocal studio (`app/js/vocalfx.js`, pure, plus `app/workers/vocalfx-worker.js`): 4th-order low-cut, STFT spectral
  noise reduction (profile from the room check, or the take's quietest frames), RBJ EQ, soft-knee compressor with
  make-up, zero-phase split-band de-esser, limiter, the app's modelled room (OfflineAudioContext); presets Natural,
  Worship lead, Warm ballad, Choir, Speaking and preaching; non-destructive, cached, run in a worker. Takes are 24-bit
  WAV (up to six, `P.guide.takes`, main take, per-part comping with 15 ms equal-power crossfades). Input monitoring
  through a live chain. Level and room check (noise floor, peak, clipping, voice-to-room) with advice; it also saves
  the noise profile. Microphone timing from 8 clicks (speakers) or claps (headphones) -> `prefs.micLatencyMs`, used
  by the guide recorder and Sing it in.
- Loops and beats (`app/js/looptools.js`, pure, plus `app/workers/loop-worker.js`): tempo from the file name, the
  loop's length (whole bars) or onset autocorrelation; key and role from the name; WSOLA time-stretch (pitch kept),
  resampling and pitch shift; MIDI file reader (format 0/1, tempo, notes, GM drums to the app's kit). `P.loops`:
  audio loops repeat in the chosen sections and follow key changes; a beat runs under the whole song from its
  first sound (bar-1 offset), with buttons to take its tempo and key; MIDI loops become events (and a MIDI track).
  Audio placements play on the beat grid each pass (`script.audio`) and in the WAV render, dry. `P.mix` switches
  the app's chords, bass, drums or melody off.
- Finishing a song: multitrack (`P.tracks`, up to 8 beside the guide; takes stored as `<pid>:t<id>:<n>`; each with
  takes, comping, vocal chain, gain, pan, mute, solo; recording plays the loops and every other track for overdubs).
  Mixer (`P.mixer` for chords/bass/drums/melody/choir/loops: volume, pan, mute, solo; per-part buses in live play
  and the render; master meter). Mastering (`app/js/mastering.js`, pure, in the worker): BS.1770 loudness with
  gating, 4x true peak, stereo-linked glue compressor, look-ahead limiter, targets −14/−16/−10 LUFS at −1 dBTP.
  MP3 through LAME (lamejs 1.2.1, LGPL), copied to `app/vendor` by `prepare.js` and loaded on demand, with an ID3v2
  tag (`app/js/mp3.js`); `scripts/check-mp3.js` loads the real encoder as the app does, encodes with the app's code
  and parses the result (ID3, Layer III frames, rate, length, bitrate), failing the GitHub build if it is broken;
  Profile > About shows whether the MP3 maker is present; WAV files carry a RIFF INFO list. Stems: every part, loop and track as 24-bit WAV of equal length in a stored
  ZIP with a README. Arrangement: per-part drum fills (snare and toms) with a crash into the next part, swells,
  endings (hold, ritardando by warping the last two bars, fade); loops and beats follow the ritardando through a
  time-varying WSOLA stretch (`LoopTools.stretchVar`) of their last two bars. Song details (`P.info`), copyright line on the
  charts and lead sheet, and a lyrics sheet.
- Song packages (`.gmasong`): a ZIP with manifest, the song JSON, every take of every track and every imported loop;
  opening one sanitises the song, gives it a new id when the same song is present (take keys rewritten), and stores
  the audio. The reader handles stored and deflated ZIPs (DecompressionStream), so re-zipped packages open too.
- Gospel ear training and licks (`app/js/gospel.js`, pure; `app/js/views-gospel.js`): four levels of progressions
  named with the app's Nashville numbering, cadence first, random key, level up/down from the last answers
  (`S.gear`); 17 licks and runs relative to the key, drilled round the circle of fourths, played back on the keys
  (note order checked by longest common subsequence) or sung (pitch tracker, octave-free), tempo rising by 4 BPM
  per clean take; a key counts once it is clean at 80% of the goal tempo (`S.licks`).
- Pre-release testing fixes: the offline render adds notes to the audio graph one second ahead and removes them
  when finished (Chromium processes every connected node each quantum, so whole-song scheduling made long exports
  quadratic: a 4-minute song went from over 10 minutes to about 30 seconds); stems and song packages are built as
  Blob-backed ZIPs (a 4-minute song's 600 MB of stems no longer sits in memory twice); recorded tracks and loops
  play on the computer when the song plays through the keyboard; Restore a backup on the welcome screen; the song
  page has a heading for screen readers; the release build tries both lamejs browser builds. New test suites:
  desktop policy walkthrough (`desktop.test.js`, the exact CSP and MIME types of main.js, every screen at two
  widths), upgrades from 2.0/2.7 backups and a 2.9 round trip (`upgrade.test.js`), and a four-minute session with
  three tracks, loops and choir (`stress.test.js`, with stand-in recorded piano and library sounds).
- Memory on 4 GB laptops (measured as proportional memory of every browser process, sampled twice a second through
  a four-minute, three-track session; `stress.test.js` now fails above 1400 MB): peak 1726 MB → about 1050 MB.
  - In the desktop app, stems and song packages are written straight to disk piece by piece (8 MB at a time) after
    choosing where to save (`file:save-open/-write/-close` in main.js: only .zip/.gmasong/.wav/.mp3, written to a
    `.part` file and renamed when complete; the browser keeps the download). The ZIP is written entry by entry.
  - Mastering measures loudness one channel at a time through one working buffer and limits in place, and the
    worker masters its own copies in place; the export lets go of the raw render and keeps the master as plain
    channels.
  - The vocal and loop workers are closed three seconds after their last job, so their memory returns at once.
  - Leaving a song frees its decoded and processed audio; unprocessed takes are dropped once processed.
  - Memory saver (Settings > Sound: Automatic, On, Off; automatic turns on when a song's recordings and loops would
    use more than about 15% of the computer's memory): tracks play through a live vocal chain instead of being
    processed ahead (playback starts in about 2 s instead of about 30 s), and exports mix one track at a time.
- Drums: 12/8 gospel ballad, Sunday slow gospel, praise break, shout, makossa feel; ghost snares, claps and crash.
- Tests: Songcraft unit tests (spelling in every key, suggestions, voicing, singing to notes, choir, syllables) and
  `tests/e2e/songlab.test.js` (chord editing, form, exports, choir, singing in through a fake microphone).

## 2.8.0 — Studio-quality sound

- Instrument library: `app/js/sf2.js` is a SoundFont 2 player (presets and instruments with global/local zones, key and
  velocity ranges, offsets, loops incl. until-release, root key, coarse/fine/scale tuning, attenuation ×0.4, the
  standard velocity curve, volume envelope with key scaling, low-pass filter, pan, exclusive classes).
  `scripts/get-sounds.js` downloads GeneralUser GS on GitHub Actions (several mirrors, retries, refuses web pages and
  truncated files) into `app/sounds` with `manifest.json`. Electric piano, guitar, strings, trumpet, choir and flute map
  to General MIDI programs; new Church pipe organ (19), Brass section (61), Warm pad (89); the Song Lab bass part uses
  GM 33 and its drums the standard kit. The grand piano keeps Salamander, then the library piano, then the synth.
  Without the library every sound falls back to its synthesised version.
- Gospel organ: nine-drawbar tonewheel model (88 8800 000), single-trigger second-harmonic percussion, key click,
  waveshaper overdrive, Leslie with separate horn and drum rotors (Doppler delay, tremolo, stereo pan) and inertia;
  the sustain pedal or Shift switches it fast while held; Leslie button next to the sound picker.
- Rooms: modelled stereo impulse responses (early reflections, RT60 decay, frequency-dependent damping, width);
  Church (default), Large hall, Studio room, Dry; `prefs.room`; also used by the offline render (WAV export).
- Tests: SoundFont parsing (unit), the library downloader against a local server, and browser renders checking pitch,
  zone pan and tuning, loops, velocity, drums with exclusive classes, organ tuning and Leslie speed, and room tails.

## 2.7.0 — Accurate, clear and authentic

- Sound: `scripts/prepare.js` downloads the Salamander Grand Piano samples on GitHub Actions (the release build runs
  `npm run prepare-fonts`), with retries; `get-piano-samples.js` exports `download()`/`haveSamples()` (tested against a
  local server). The synthesised piano switches to fewer partials when four or more notes sound, and long pedalled
  passages release their oldest notes past 24, so slower computers no longer crackle.
- Chord recognition rewritten (`E.identifyChord`): required and optional tones per chord type (35 types), root-in-bass
  and simplicity preferences, triad inversions, sus-type bass chords named as gospel slash chords with the full name as
  `alt`, `E.nameInterval` for two notes. Tests: 30 everyday voicings and all root-position chords in 12 keys.
- Piano Lab: detector follows held notes (plus sustain and a 450 ms roll window), keeps the last chord on screen,
  Hold notes mode for mouse input; 61-key keyboard (C2–C7); staff notation removed from all three tabs.
- Vocal Studio: per-exercise directions and Start; room-noise calibration sets the voice gate; a settle phase waits
  for the reference to fade before listening (speaker bleed could otherwise pass a note); LISTEN / WAIT / YOUR TURN
  banner; microphone level meter; notes must be held 0.5 s; brief octave slips are ignored by the tracker.
- `howTo()` panels (remember open/closed) on Piano Lab, Practice, Song Lab, song projects, routines, keyboard tasks,
  Settings > MIDI keyboard and the Vocal Studio.

## 2.6.2 — The piano sounds right from the first note

- Fixed: the recorded piano samples were fetched and decoded only when the first note was played, so notes played
  during loading used the synthesised stand-in piano and sounded different. The audio context and the samples now
  load 300 ms after start-up. `Snd.info().state` reports the sample state.

## 2.6.1 — MIDI keyboards connect again

- Fixed: recent Chromium requests all Web MIDI access as the `midiSysex` permission, which the permission handlers
  refused, so `requestMIDIAccess` failed with "The keyboard could not be opened". Both `midi` and `midiSysex` are
  now allowed for the app's own page (the page still never requests or sends SysEx). The error now names the cause.

## 2.6.0 — The Vocal Studio

- Pitch tracking (`app/js/pitch.js`): YIN with parabolic interpolation, 65–1250 Hz, loudness gate, clarity > 0.8,
  5-frame median against octave slips. Unit test: within 10 cents from C2 to C6, including a weak fundamental; noise rejected.
- Vocal Studio (`app/js/voice.js`, route `voice`, nav "Voice"): range finder and voice-type guide; live note, cents needle
  and pitch trace; ten exercises (match, five-note, arpeggio, major scale, minor five-note, intervals, sustain, echo,
  gospel runs timed with a speed ladder, harmony a diatonic third below), all pitched from the singer's range,
  call-and-response so the reference does not leak into the microphone; octave-free grading (score 100 within 10 cents,
  "in tune" within 25); summary with sharp/flat tendency. Daily warm-up (Home > Today's practice), eight lessons,
  My voice (range, in-tune rate, tendency, longest note, best scores, recent sessions) and best key per Song Lab song.
- `S.voice` saved and cleaned by the sanitiser. Browser tests sing to the app through a fake microphone
  (`tests/fixtures/make-voice.py`): in tune scores ≥ 85, 40 cents flat is measured as about −40 and called flat.
- Fixed: routine listening now uses `Input.always` (survives redraws); a redraw no longer stops the routine metronome.

## 2.5.0 — Your keyboard, everywhere

- Routines listen (`app/js/routine-ui.js`): per block, notes, playing seconds, chords heard (`E.identifyChord`), and
  timing against the routine metronome (nearest beat or half beat, within 70 ms or 22 % of the grid). Rolling window of
  32 notes; at 90 % in time over 24+ notes a "Try +5 BPM" button appears. A tempo named in a block ("metronome 60",
  "80 BPM", "at 72") sets the metronome when the block starts. Sessions store `lastPlayed`, `played` and `lastTiming`.
- My keyboard (`Settings`): `prefs.keyboard` (`ypt240` / `touch`) and `prefs.midiSound` (`both` / `keyboard`).
  With the YPT-240, routine blocks that mention dynamics get a note on practising them without touch-sensitive keys;
  with "Only the keyboard", MIDI notes no longer sound in the app.
- Song Lab chord entry from the keyboard: a played chord (3+ notes, added on release) becomes the matching diatonic
  chord number; chords outside the key are explained and not added.
- Song Lab MIDI out (`MidiOut` in `app/js/input.js`): chords on channel 2 (choice of GM sound), bass on 3 (GM 33),
  melody on 4, drums on 10, scheduled 300 ms ahead with timestamps; Stop sends note-offs, sustain off and all notes off.
  Bass events are tagged `part: 'bass'` in the arrangement. Melody recording keeps the computer sound for exact timing.
- Settings and backups clean the new preferences and routine fields.

## 2.4.0 — Level 0: Your keyboard (Yamaha YPT-240)

- New Level 0 (6 modules, 17 lessons, `BATCH K` in `app/js/curriculum.js`) built from the YPT-240 / PSR-E243 owner's
  manual and MIDI reference: setup, panel, USB connection and Local Control, voices and worship sounds, effects,
  metronome and tempo, transpose and tuning, sustain pedal, styles, ACMP and Sync Start, intro/fill/ending,
  songs and lesson modes, Chord Dictionary, church sound system, recording into FL Studio, and a mastery check.
- New exercise type `kbd` (`app/js/lesson.js`): a list of keyboard tasks checked from MIDI — notes, chords
  (including left-hand chords below the split point), voice changes by General MIDI family, sustain pedal presses,
  legato pedalling (pedal changed after the new chord), style start/stop (FA/FC), and tempo from MIDI clock or keys
  played on the clicks. Self-ticked steps are reported as not heard. If the app hears nothing for 15 seconds a
  "tick it myself" button appears; without a keyboard connected, steps offer Connect.
- `Midi` (`app/js/input.js`) now reports program change with bank, sustain pedal changes, start/stop and clock tempo
  via `Midi.on()`; `gmFamily()` names the sound family.
- At your piano routines for all Level 0 lessons (`app/js/routines-5.js`); the content validator checks `kbd` tasks.
- Level 0 is first in the course order but does not gate Level 1.

## 2.3.0 — At your piano

- A 20-minute routine for the learner's own piano in every one of the 151 piano lessons (`app/js/routines-1.js` to
  `routines-4.js`): a 3-minute warm-up (five-finger patterns in Level 1, otherwise the key of the day), four
  lesson-specific blocks totalling 15 minutes, a 2-minute close, and a "ready to move on when" check.
- New lesson step "At your piano" (`app/js/routine-ui.js`): block timer with chimes, pause, next block, reset,
  a metronome, and a log (`routines` in progress and backups, cleaned by the sanitiser). Timer time counts as practice.
  Optional: mastery rules are unchanged.
- Home > Today's practice offers the routine for the current lesson.
- Fixed: chord, performance and note exercises (159 of 210 chord exercises) and lesson diagrams drew a keyboard
  too short for some chords (for example G or A major, inversions, sevenths in C4–C5). The keyboard now widens to
  include every key the exercise asks for. Browser test covers every exercise and diagram.

## 2.2.1 — Clearer guide recordings

- Guide recording uses music capture settings: echo cancellation, noise suppression and automatic gain off
  (echo cancellation was chopping or muting singing over the backing).
- Microphone picker (remembered), Test the microphone with advice, live level bar while recording.
- Takes are normalised (peak 0.9, at most 12x boost); a silent take is not saved and the earlier guide is kept,
  with Windows microphone-privacy guidance.
- Listen to the guide alone; guide volume up to 200 %.

## 2.2.0 — The Song Lab studio

- One arrangement engine (`app/js/studio.js`) drives playback, MIDI, WAV and the chord chart, so they always match.
- Each section type has its own chords (up to 8; one, two or half a bar per chord); copy chords between sections.
- Melodies per section, as long as the section; held note lengths are recorded; up to three earlier takes are kept;
  a piano-roll note editor (mouse or keyboard) fixes notes.
- Whole-song player with a position bar; section energy (gentle intro and outro, full chorus).
- 4/4, 3/4 and 6/8 songs (with waltz and 6/8 drum patterns); tempo 40–200 BPM; bass styles: root, root and fifth,
  octaves, walking.
- Guide track: record voice or instrument through the microphone in sync with the song (calibrated, with a
  timing nudge and volume); kept in this computer's audio store and savable as a file.
- Audio export (44.1 kHz stereo WAV) rendered faster than real time: full song, backing only, or with the guide track.
- Older projects open unchanged: their four chords become every section's chords and their melody the chorus melody.


## 2.1.0 — From beginner to mastery

Curriculum
- Level 4 · Advanced keyboard (17 lessons): ii – V – I in all 12 keys, the turnaround in the church keys, numbers at speed,
  altered dominants, upper-structure triads, diminished and whole-tone runs, the 12/8 ballad, shout and praise break,
  walking bass, African praise grooves, four-part hymn playing, hymn reharmonization, leading congregational singing,
  playing by ear, soloing over changes, technique, and a recorded project with a key change.
- Level 5 · Mastery (9 lessons): musical direction, arranging for band and choir, medleys across keys, spontaneous worship,
  reharmonizing live, your signature sound, recording to a click, releasing your music, and the mastery recital.
- The course order is now: Levels 1–3 with Gospel piano and Gospel harmony, Worship and ministry, Level 4, Songwriting,
  Music production, Level 5.

Performance and practice
- New timed performance test: play a progression in time with the click through a tempo ladder, optionally in several keys.
  Every Level 4 and Level 5 challenge uses it, so mastery means playing in time, in any key, at church tempo.
- Save a performance take as a MIDI file; record yourself through the microphone; teacher or music director sign-off.
- Daily technique in the key of the day (round the circle of fourths), remembered per key.
- Play it back: an adaptive play-by-ear drill with six levels.
- Guitar: microphone chord recognition ticks off chords in each lesson and can count changes in the one-minute drill.
- Reports and the class summary show performance tests and sign-offs.

Fixes
- Spelled scales with C♭ or B♯ (for example G♭ major) no longer drop an octave in the middle.


## 2.0.0

**Renamed to Gospel Music Academy.** Existing installs update in place; progress, the data folder and backups are kept.

Security and data safety
- Fixed: a crafted backup file could run its own code inside the app (song ids were written into the page unescaped).
  Every state object read from storage or a backup is now cleaned field by field (`app/js/sanitize.js`).
- Content-Security-Policy on every page, sent by the app's protocol handler.
- Microphone only (no camera), no MIDI SysEx, and only for the app's own page. External links limited to an allow-list.
- Progress is also written to `progress/state.json` (atomic writes, last good copy kept) with daily snapshots
  and snapshots before every import, restore or reset.
- A warning banner appears whenever a save fails, with Export and Try again.
- Undo import, restore any snapshot, and a typed confirmation (RESET) before erasing progress.

Desktop
- About screen with version and update status, Check for updates, What is new after an update, release notes in the update prompt.
- Menu with zoom (larger and smaller text), full screen, Settings, Open progress folder.
- The window no longer opens off-screen after a monitor is unplugged; its size and position are saved while you work.
- Mouse back button and Alt + Left go back a screen.
- Small log file for support.

Learning
- Choose piano, guitar or both at the start; Home follows your choice.
- Guitar lessons unlock one by one (module tests skip ahead); guitar XP and progress are included in backups.
- Lesson search and an "only unfinished" filter on Course; finished modules fold away. The outdated "Coming next" panel is gone.
- Compact lesson stepper ("Step 3 of 10") with Back and Continue always in reach.
- Practice: a Today card and tabs. New Timing calibration applied to tap-along and play-along scoring.
- Profile split into Profile, Settings (theme, text size, sound, MIDI), Your data and About.
- Printable progress report and Class summary for teachers and music directors.
- Clearer level and XP labels; friendlier error screen with Copy details.
- Computer-keyboard notes follow key position, so AZERTY keyboards work; no more stuck notes after switching windows.

Engineering
- The single 788 KB `index.html` is split into a CSS file and 20 script files.
- Unit tests, main-process tests and browser tests; `npm run check`; CI runs them on every push.
- Tag-triggered releases for Windows, macOS and Linux, with optional code signing.
- Exact dependency versions and a lockfile (`npm run pin`).

## 1.9.0

- Choosing a sound: grand piano, electric piano, organ, strings, trumpet, choir and flute.
