# Die Ballonpost von Paris - Ton-Cue-Sheet

All sound is original: synthesized in numpy/scipy by `sfx_gen.py` / `instruments.py`, placed by `sfx.py` / `music.py`, mixed by `mix.py`.
Voice = `voice/voice.wav`, gain only (no EQ, no compression, no pitch).

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 3,472,000 samples = 72.333 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain (they sum to the mix before the master limiter) |

## Master loudness (own BS.1770-4 meter)
- Integrated **-15.0 LUFS**, true peak **-1.2 dBTP**, LRA 2.4 LU, max momentary -10.3 LUFS, max short-term -13.4 LUFS
- Stems: voice -14.7 LUFS, music -25.4 LUFS, sfx -33.8 LUFS (voice gain +5.38 dB, same gain on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.2 dBTP): max gain reduction 4.88 dB, active (>0.1 dB) on 19.39 % of samples, >0.5 dB on 9.27 %

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -15.0 LUFS
    Threshold: -25.2 LUFS
  Loudness range:
    LRA:         2.4 LU
    Threshold: -35.2 LUFS
    LRA low:   -16.5 LUFS
    LRA high:  -14.0 LUFS
  True peak:
    Peak:       -1.1 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 = median and 10th percentile of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section (shots) | time s | voice | music | sfx | bed | margin LU | speech median LU | speech p10 LU |
|---|---|---|---|---|---|---|---|---|
| Szene 1 | 0.00-4.10 | -14.4 | -23.9 | -27.4 | -23.1 | 8.7 | 13.0 | 1.5 |
| Szene 2 | 4.10-10.67 | -14.6 | -26.6 | -38.2 | -26.3 | 11.7 | 11.3 | 7.0 |
| Szene 3 | 10.67-13.70 | -13.2 | -25.4 | -36.5 | -25.1 | 11.9 | 11.9 | 6.5 |
| Szene 4 | 13.70-19.13 | -13.9 | -24.5 | -35.5 | -24.2 | 10.2 | 10.3 | 5.4 |
| Szene 5 | 19.13-23.93 | -15.1 | -23.9 | -31.8 | -23.2 | 8.1 | 7.3 | 1.4 |
| Szene 6 | 23.93-27.27 | -14.1 | -24.6 | -37.6 | -24.3 | 10.3 | 10.3 | 7.2 |
| Szene 7 | 27.27-30.80 | -14.1 | -23.7 | -27.6 | -23.1 | 9.0 | 8.8 | 4.4 |
| Szene 8 | 30.80-34.73 | -15.1 | -25.1 | -30.0 | -24.2 | 9.1 | 9.9 | 2.0 |
| Szene 9 | 34.73-37.13 | -13.8 | -28.2 | -41.0 | -28.0 | 14.2 | 14.7 | 6.4 |
| Szene 10 | 37.13-39.10 | -15.2 | -27.2 | -36.8 | -26.7 | 11.6 | 11.6 | 4.9 |
| Szene 11 | 39.10-42.17 | -16.1 | -29.9 | -43.5 | -30.0 | 13.9 | 21.6 | 11.9 |
| Szene 12 | 42.17-45.87 | -15.4 | -28.1 | -40.3 | -27.8 | 12.4 | 10.6 | 5.7 |
| Szene 13 | 45.87-49.40 | -15.5 | -26.4 | -28.4 | -26.0 | 10.5 | 11.7 | 7.2 |
| Szene 14 | 49.40-51.83 | -14.5 | - | -39.4 | -39.4 | 24.9 | 29.0 | 19.3 |
| Szene 15 | 51.83-57.53 | -15.6 | -27.4 | -36.8 | -26.9 | 11.3 | 11.5 | 5.1 |
| Szene 16 | 57.53-61.13 | -14.2 | -25.3 | -39.6 | -25.1 | 11.0 | 10.4 | 5.4 |
| Szene 17 | 61.13-65.87 | -14.8 | -23.8 | -38.5 | -23.7 | 8.8 | 8.1 | 3.0 |
| Szene 18 | 65.87-68.87 | -16.8 | -25.0 | -35.4 | -24.6 | 7.7 | 7.4 | 3.8 |
| Szene 19 | 68.87-72.33 | -15.4 | -29.8 | -35.7 | -28.8 | 13.4 | 13.2 | 11.4 |

## Music map (original march, Bb major, 120 bpm: quarter note = footfall)
Music target per section, LU under the voice (after a -3 dB speech duck keyed from words.json): hook -9.5, siege -12.0, werk -11.0, start -9.5, krupp -10.0, nacht -12.5, wiese -11.5, finale -9.0, coda -11.0. Applied section gains (dB): hook -4.1, siege -8.2, werk -6.9, start -9.0, krupp -9.9, nacht -12.4, wiese -7.3, finale -10.1, coda -10.8, dropout -12.4.

Rides (music only, dB): 47.17-49.40 s +0.0 - so quiet sentence-final words stay on top and the band blooms in the gaps after them. The hook's last two footfalls (3.5, 4.0) are also 3 dB lower in the SFX for '...walking across it.'

| time s | frame | music |
|---|---|---|
| 0.00 | 0 | Hook: Pauken-Herzschlag, Wirbel, Bb-Moll-Schlag + Becken auf den Schuss (Frame 94), Schnitt am Blitz |
| 4.10 | 123 | Belagerung: Gm - Cm/F7 - Gm, leise Trommel, Tuba auf 1 und 3, Flächen |
| 10.67 | 320 | Werkstatt: Pizzicato-Ostinato, Glockenspiel-Thema ab 12.7 s, Triangel aufs Banner, leises Becken auf 'Pilot' |
| 19.13 | 574 | Marsch: Thema A1-A6 auf Querflöte + Glockenspiel, Tuba/Nachschlag, Marschtrommel; Becken auf die Starts und die Salve |
| 30.80 | 924 | Krupp: Gm/Cm/F7 schwer, treibende Trommel, Pauke auf den Amboss, Gm-Blechschlag auf 'Nur für Ballone' |
| 35.00 | 1050 | Nacht: Spieluhr-Thema, Flächen Bb-Gm-Eb-F, Vibraphon-Tritonus 'Oh-oh' auf 'Pech', Wirbel ab 43.4 s, Stopp auf dem Aufprall |
| 51.83 | 1555 | Wiese: Pizzicato + Glockenspiel leicht, Triangel aufs Pusten, Glockenspiel-Arpeggio beim Morph, Wirbel ins Finale |
| 61.13 | 1834 | Finale: Tutti, Thema A5-A7, Becken auf den Einsatz |
| 71.85 | 2156 | Schlussakkord Bb (Vibraphon, Pizzicato-Bass, Triangel) nach dem letzten Wort |

## SFX events
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule) + distance/intensity offsets. BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -14.7 LUFS integrated). Column sounds also get the camera-distance low-pass and more valley reverb.

| # | time s | frame | cue | what | naive LU | applied LU | mix LUFS | pan |
|---|---|---|---|---|---|---|---|---|
| 1 | 0.000 | 0.0 | amb_lager (bed, integrated) | Lager und Stadtrand: Wind, Spatzen (Szenen 1-2) | -30 | -30.0 | -44.7 | +0.00 |
| 2 | 0.300 | 9.0 | kanone_knarren | Lafette knarrt, Lauf wird gerichtet | -14 | -20.0 | -34.7 | -0.20 |
| 3 | 3.133 | 94.0 | kanone_schuss | Krupp-Kanone feuert ('abzuschiessen', Frame 94) | -1 | -7.0 | -21.7 | +0.00 |
| 4 | 4.100 | 123.0 | blitz | Rück-Swell in den weissen Blitz (Frame 123) | -8 | -14.0 | -28.7 | +0.00 |
| 5 | 5.100 | 153.0 | amb_stadt (bed, integrated) | Paris hinter der Mauer: fernes Stimmengewirr | -34 | -34.0 | -49.0 | +0.00 |
| 6 | 8.800 | 264.0 | klopfen | Briefträger klopft ans geschlossene Tor | -10 | -16.0 | -30.7 | +0.20 |
| 7 | 10.667 | 320.0 | amb_halle (bed, integrated) | Bahnhofshalle als Werkstatt: Stimmen, fernes Hämmern | -30 | -30.0 | -44.7 | +0.00 |
| 8 | 12.000 | 360.0 | banner | Banner rollt sich über das Schild ab | -12 | -18.0 | -32.7 | -0.30 |
| 9 | 13.700 | 411.0 | seile | Matrosen flechten Seile: Knarzen und Reiben | -16 | -22.0 | -36.7 | +0.30 |
| 10 | 15.167 | 455.0 | gas | Leuchtgas zischt in die Hülle | -14 | -20.0 | -34.7 | -0.20 |
| 11 | 18.250 | 547.5 | schreck | der Freiwillige erschrickt ('Pilot') | -12 | -18.0 | -32.7 | +0.15 |
| 12 | 19.133 | 574.0 | abheben | erster Ballon hebt ab: Leinen knarren, Korb ächzt | -14 | -20.0 | -34.7 | +0.00 |
| 13 | 19.133 | 574.0 | amb_platz (bed, integrated) | Platz und Himmel: Wind, Spatzen (Szenen 5-7) | -30 | -30.0 | -44.7 | +0.00 |
| 14 | 19.433 | 583.0 | menge | Zuschauer auf dem Platz: Gemurmel | -14 | -20.0 | -34.9 | +0.00 |
| 15 | 22.000 | 660.0 | jubel | Jubel auf 'noch einer' | -7 | -13.0 | -27.9 | +0.00 |
| 16 | 22.067 | 662.0 | abheben | zweiter Ballon hebt ab: Leinen knarren, Korb ächzt | -14 | -20.0 | -34.7 | +0.00 |
| 17 | 23.033 | 691.0 | abheben | dritter Ballon hebt ab: Leinen knarren, Korb ächzt | -14 | -20.0 | -34.7 | +0.00 |
| 18 | 23.933 | 718.0 | wind_hoch | Wind am Korb in der Höhe | -16 | -22.0 | -36.7 | +0.00 |
| 19 | 27.833 | 835.0 | salve | preussische Gewehrsalve nach oben ('schiessen') | -3 | -9.0 | -23.7 | +0.00 |
| 20 | 30.800 | 924.0 | amb_krupp (bed, integrated) | Werkhalle Krupp: Ofen faucht, fernes Klopfen | -27 | -27.0 | -41.7 | +0.00 |
| 21 | 32.833 | 985.0 | amboss | Hammer auf den Amboss ('bauen') | -4 | -10.0 | -24.7 | -0.30 |
| 22 | 33.333 | 1000.0 | rollen | Ballonkanone rollt auf dem Wagen herein ('Nur für Ballone') | -10 | -16.0 | -30.7 | +0.30 |
| 23 | 34.733 | 1042.0 | amb_nacht (bed, integrated) | Paris bei Nacht: Grillen, leiser Wind (Szenen 9-12) | -30 | -30.0 | -44.7 | +0.00 |
| 24 | 34.733 | 1042.0 | whoosh_xfade | Überblendung in Szene 9 | -14 | -20.0 | -34.7 | +0.00 |
| 25 | 35.233 | 1057.0 | leinen_nacht | Ballon löst sich leise: Leinen knarren | -18 | -24.0 | -38.7 | +0.00 |
| 26 | 37.333 | 1120.0 | eule | ein Waldkauz ruft (der Wachposten sieht nichts) | -15 | -21.0 | -35.8 | +0.50 |
| 27 | 42.333 | 1270.0 | abheben_vo | 'Ville d'Orléans' hebt ab | -15 | -21.0 | -35.7 | +0.00 |
| 28 | 45.867 | 1376.0 | amb_hoch (bed, integrated) | Wind in der Höhe, dann über der Karte (Szenen 13-14) | -28 | -28.0 | -42.7 | +0.00 |
| 29 | 46.267 | 1388.0 | schleifen | Korb schleift über den Schnee | -10 | -16.0 | -30.7 | -0.30 |
| 30 | 47.167 | 1415.0 | aufprall | Aufprall im Schnee ('landet') | -2 | -8.0 | -22.7 | +0.00 |
| 31 | 47.317 | 1419.5 | uff | ein Pilot: 'Uff!' | -9 | -15.0 | -29.7 | +0.20 |
| 32 | 47.467 | 1424.0 | huelle_zusammen | die Hülle fällt seufzend zusammen | -13 | -19.0 | -33.7 | -0.20 |
| 33 | 49.400 | 1482.0 | wind_karte | Wind zieht nach Norden über die Karte | -12 | -18.0 | -32.7 | +0.00 |
| 34 | 51.833 | 1555.0 | amb_wiese (bed, integrated) | Wiese: Wind, Amseln, Grillen | -29 | -29.0 | -43.7 | +0.00 |
| 35 | 51.833 | 1555.0 | whoosh_xfade | Überblendung in Szene 15 | -14 | -20.0 | -34.7 | +0.00 |
| 36 | 54.400 | 1632.0 | pusten | das Kind pustet ('losfliegt') | -9 | -15.0 | -29.7 | +0.10 |
| 37 | 56.567 | 1697.0 | boe | Windböe trägt die Samen quer weg ('wo sie landet') | -10 | -16.0 | -30.7 | +0.00 |
| 38 | 57.733 | 1732.0 | funkeln | der Samen wird zum Ballon | -14 | -20.0 | -34.7 | +0.20 |
| 39 | 61.133 | 1834.0 | amb_finale (bed, integrated) | über den Dächern: Wind, fernes Stimmengewirr | -30 | -30.0 | -44.9 | +0.00 |
| 40 | 61.133 | 1834.0 | jubel_finale | ferner Jubel über Paris | -14 | -20.0 | -35.1 | +0.00 |
| 41 | 61.133 | 1834.0 | whoosh_xfade | Überblendung in Szene 17 | -14 | -20.0 | -34.7 | +0.00 |
| 42 | 65.867 | 1976.0 | amb_norden (bed, integrated) | Norwegen: kalter Wind (Szenen 18-19) | -30 | -30.0 | -44.7 | +0.00 |
| 43 | 65.867 | 1976.0 | whoosh_xfade | Überblendung in Szene 18 | -14 | -20.0 | -34.7 | +0.00 |
| 44 | 66.067 | 1982.0 | schritt | Briefträger stapft durch den Schnee | -14 | -20.0 | -34.7 | -0.10 |
| 45 | 66.627 | 1998.8 | schritt | Briefträger stapft durch den Schnee | -14 | -20.0 | -34.7 | -0.10 |
| 46 | 67.187 | 2015.6 | schritt | Briefträger stapft durch den Schnee | -14 | -20.0 | -34.7 | -0.10 |
| 47 | 67.747 | 2032.4 | schritt | Briefträger stapft durch den Schnee | -14 | -20.0 | -34.7 | -0.10 |
| 48 | 68.307 | 2049.2 | schritt | Briefträger stapft durch den Schnee | -14 | -20.0 | -34.7 | -0.10 |
| 49 | 68.867 | 2066.0 | amb_meer (bed, integrated) | Felsküste: Brandung | -26 | -26.0 | -40.7 | +0.00 |
| 50 | 68.967 | 2069.0 | sack_wasser | nasser Sack aus dem Meer gezogen | -12 | -18.0 | -32.7 | +0.20 |
| 51 | 69.167 | 2075.0 | tropfen | es tropft vom Sack | -18 | -24.0 | -38.7 | +0.15 |
