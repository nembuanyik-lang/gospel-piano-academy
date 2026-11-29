'use strict';
/* At your piano, part 3: Worship and ministry, Songwriting, Music production. */
Object.assign(PIANO_ROUTINES, {

/* ============ Playing for worship ============ */
'w-pads': { f: 'Sustained pad chords that carry a room.', b: [
  [4, 'Wide and still', 'Left hand octave on the root, right hand open voicing (root – 5th – 9th, for C: C G D). Hold each chord 8 beats with the sustain pedal. C – G – Am – F at 60.'],
  [4, 'Smooth changes', 'Change the pedal cleanly: press the new chord, then lift and press the pedal again straight after. No blur and no gap.'],
  [4, 'Dynamics', 'Play the same progression very softly for 4 bars, grow over 4 bars, then fall back. Only the weight of your hands changes.'],
  [3, 'Under prayer', 'Pad for 3 minutes while someone (or a recording) prays. Stay soft and stay in one key.']
], r: 'Three minutes of soft pads with clean pedal changes in two keys.' },

'w-support': { f: 'Support a singer without covering them.', b: [
  [4, 'Find the range', 'Sing a song and notice where your voice sits. Keep the right hand below or around it, never on top of the melody line.'],
  [4, 'Less when they sing', 'Play simple chords on beat 1 while singing; add movement only between lines.'],
  [4, 'Keys for voices', 'Play the song in two keys (for example G and A). Sing both. Choose the key where the high note is comfortable.'],
  [3, 'Follow', 'Record a singer (or yourself) singing freely. Play along and follow their timing, holding chords until they move.']
], r: 'You accompany a sung verse where the voice is always the clearest sound.' },

'w-build': { f: 'Build and release intensity.', b: [
  [4, 'Four levels', 'Play one chorus at four levels: 1 pad only, 2 add bass octaves, 3 add rhythm on 2 and 4, 4 full chords and runs. Move up one level each time.'],
  [4, 'Builds', 'Use a walk-up, a 5 pedal, and a crescendo to move from level 2 to 4 in 2 bars.'],
  [4, 'Release', 'Drop from level 4 to level 1 in one beat: a sudden soft moment. Practise landing it.'],
  [3, 'Map it', 'Plan a song: verse at level 1–2, chorus at 3, bridge build to 4, last chorus at 4, tag at 1. Play it through.']
], r: 'A song that rises and falls on purpose, with clean builds and drops.' },

'w-sus-lift': { f: 'Sus chords and the lift into a chorus.', b: [
  [4, 'Sus to major', 'Gsus4 – G, then Asus4 – A, Dsus4 – D, held 4 beats each.'],
  [4, 'The lift', 'At the end of a verse play 5sus4 – 5 before the chorus: in G, Dsus4 – D – G.'],
  [4, 'Sus2 pads', 'Gsus2 – Csus2 – Dsus4 – D: an open worship sound.'],
  [3, 'Keys', 'The verse-to-chorus lift in C, D and E.']
], r: 'A clean 5sus4 – 5 lift into a chorus in three keys.' },

/* ============ Flow ============ */
'w-spontaneous': { f: 'Vamps for spontaneous worship.', b: [
  [4, 'Two-chord vamp', '1 – 4 (C – F) with a steady pulse, 8 bars at 70. Then 4 – 5 (F – G) and 6m – 4 (Am – F).'],
  [4, 'Change the colour', 'Keep the same vamp but change the voicing every 4 bars: triads, sus2, 7ths, open voicings.'],
  [4, 'Sing over it', 'Sing a simple phrase of praise over the vamp. Repeat it, then answer it with a new phrase.'],
  [3, 'Stay in the flow', 'Play the vamp for 3 minutes without stopping, changing dynamics only.']
], r: 'Three minutes of vamp with changing colour, never losing the pulse.' },

'w-modulate': { f: 'Change key during worship without a bump.', b: [
  [4, 'Up a step', 'G → A via E7: G – Em – E7 – A. Then A → B via F♯7.'],
  [4, 'Up a half step', 'G → A♭ via E♭7: G – E♭7 – A♭.'],
  [4, 'Pivot chord', 'G → C via G7 (the 1 becomes the 5).'],
  [3, 'Song to song', 'Play a chorus in G, modulate, and play a chorus of a second song in A.']
], r: 'Three smooth modulations, each landing on beat 1.' },

'w-transitions': { f: 'Move between songs with no silence.', b: [
  [4, 'Same key', 'End song A on the 1 chord and keep playing a pad; start song B in the same key.'],
  [4, 'Different keys', 'Use the 5 chord of the new key as a bridge: from G to D, play A7sus4 – A7 – D.'],
  [4, 'Tempo change', 'From a fast song to a slow one: play a held chord, let it ring, then start the slow feel.'],
  [3, 'Set of three', 'Plan three songs and play the two transitions between them.']
], r: 'Two clean transitions in a three-song set.' },

/* ============ Ministry ============ */
'w-prayer': { f: 'Play under prayer and spoken ministry.', b: [
  [4, 'Soft bed', 'Low octave and open right hand (sus2 and add9), very soft, 8 beats per chord.'],
  [4, 'Follow the voice', 'Play under a recorded sermon or prayer. When the voice rises, swell gently; when it pauses, hold.'],
  [4, 'Key choice', 'Choose a key that leads into the next song. Practise ending the pad on that song\'s 5 chord.'],
  [3, 'No rhythm', 'Play 3 minutes with no clear rhythm: chords change only when it feels right.']
], r: 'Three minutes of supportive pad that follows a speaking voice.' },

'w-endings': { f: 'End worship songs well.', b: [
  [4, 'Sustained ending', 'Final 1 chord with sus2 – 1, held, slow release.'],
  [4, 'Tag and stop', 'Repeat the last line twice, then a big ♭6 – ♭7 – 1 ending.'],
  [4, 'Into prayer', 'Last chord turns into a soft pad for prayer.'],
  [3, 'Three songs', 'Play the last chorus of three songs with three different endings.']
], r: 'Three different worship endings, each one clear for the band.' },

'm-spontaneous': { f: 'Spontaneous worship at depth: create songs on the spot.', b: [
  [4, 'Vamp choice', 'Choose a vamp (1 – 4, 6m – 4 – 1 – 5, or 1 – 4/1) in a key. Play it with pulse for 2 minutes.'],
  [4, 'Call and response', 'Sing a phrase, then play the same phrase on piano. Then let the piano answer with a new phrase.'],
  [4, 'Build a chorus', 'Find a short repeated line ("You are holy") and make it a chorus over the vamp. Repeat until it sticks.'],
  [3, 'Return', 'Bring the spontaneous section back to the song\'s chorus with a clean transition.']
], r: 'A new short chorus created over a vamp and joined back to a song.' },

'm-reharm-live': { f: 'Reharmonize live without losing the song.', b: [
  [4, 'Plain first', 'Play a well-known chorus with plain chords, singing the melody.'],
  [4, 'One change at a time', 'Second time, change only the 4 chord to a 2m7 or 4maj7. Third time, add a passing diminished. Keep singing.'],
  [4, 'Big moment', 'For the last chorus use a full reharm: 3m7 – 6 7 – 2m7 – ♭2 7 – 1.'],
  [3, 'Safe', 'Keep the melody note on top of each new chord. If it clashes, go back to the plain chord.']
], r: 'Three passes of one chorus, each richer, with the melody always on top.' },

/* ============ Leading and the band ============ */
'w-follow': { f: 'Follow a worship leader.', b: [
  [4, 'Watch and listen', 'Play along with a live worship video. Follow the leader\'s repeats, stops and key changes.'],
  [4, 'Hand signs', 'Practise reacting to signs: one finger = 1 chord, four fingers = 4 chord, fist = stop, hand up = go up a key.'],
  [4, 'Hold the vamp', 'When the leader talks, keep a soft vamp going in the same key.'],
  [3, 'Recover', 'If you get lost, play the 1 chord softly until you hear where they are.']
], r: 'You follow a live recording\'s repeats and key changes the first time.' },

'w-band': { f: 'Play with a band without crowding the sound.', b: [
  [4, 'Leave the bass', 'Right hand only, middle range, while a recording of a band plays: no low notes, the bass player has them.'],
  [4, 'Find a lane', 'If the guitar plays rhythm, play pads. If the guitar is quiet, play rhythm.'],
  [4, 'Lock with the drums', 'Play on the hi-hat pattern: right-hand chords exactly with the drummer\'s 2 and 4.'],
  [3, 'Practise with tracks', 'Play along with a multitrack or a backing track for one whole song.']
], r: 'One whole song with a band track where the keys never clash with bass or guitar.' },

'w-capstone': { f: 'Lead a short worship set.', b: [
  [4, 'Plan', 'Choose three songs, their keys, and how each starts, transitions and ends.'],
  [4, 'Run it', 'Play and sing the whole set, start to finish, with transitions.'],
  [4, 'Fix the joins', 'Repeat only the transitions and endings until they flow.'],
  [3, 'Record', 'Record the full set on your phone and listen through once.']
], r: 'A three-song set played and sung without stopping, with smooth joins.' },

});
