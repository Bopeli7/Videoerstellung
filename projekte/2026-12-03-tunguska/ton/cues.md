# Tunguska 1908 - Ton-Cue-Sheet

All sound is original: synthesized in numpy/scipy by `sfx_gen.py` / `instruments.py`, placed by `sfx.py` / `music.py`, mixed by `mix.py`.
Voice = `voice/voice.wav`, gain only (no EQ, no compression, no pitch).

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 3,232,000 samples = 67.333 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain (they sum to the mix before the master limiter) |

## Master loudness (own BS.1770-4 meter)
- Integrated **-15.0 LUFS**, true peak **-1.2 dBTP**, LRA 2.4 LU, max momentary -10.2 LUFS, max short-term -13.6 LUFS
- Stems: voice -14.7 LUFS, music -26.1 LUFS, sfx -31.3 LUFS (voice gain +5.04 dB, same gain on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.2 dBTP): max gain reduction 5.37 dB, active (>0.1 dB) on 17.91 % of samples, >0.5 dB on 8.06 %

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -15.0 LUFS
    Threshold: -25.2 LUFS
  Loudness range:
    LRA:         2.5 LU
    Threshold: -35.2 LUFS
    LRA low:   -16.6 LUFS
    LRA high:  -14.1 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 = median and 10th percentile of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section (shots) | time s | voice | music | sfx | bed | margin LU | speech median LU | speech p10 LU |
|---|---|---|---|---|---|---|---|---|
| Szene 1 | 0.00-4.53 | -14.0 | -26.0 | -41.3 | -25.8 | 11.9 | 11.1 | 5.3 |
| Szene 2 | 4.53-8.70 | -14.2 | -27.5 | -41.3 | -27.3 | 13.2 | 11.7 | 3.7 |
| Szene 3 | 8.70-14.20 | -14.8 | -23.0 | -26.3 | -22.1 | 7.2 | 6.9 | 3.0 |
| Szene 4 | 14.20-17.27 | -14.5 | - | -27.4 | -27.4 | 12.9 | 13.1 | 8.6 |
| Szene 5 | 17.27-21.37 | -15.0 | -25.2 | -39.8 | -25.1 | 10.1 | 10.5 | 6.4 |
| Szene 6 | 21.37-24.37 | -14.6 | -25.1 | -34.5 | -24.6 | 10.0 | 9.2 | 4.8 |
| Szene 7 | 24.37-26.67 | -13.0 | -26.9 | -25.3 | -23.8 | 10.8 | 10.4 | 6.0 |
| Szene 8 | 26.67-28.87 | -15.6 | - | -29.6 | -29.6 | 14.0 | 13.0 | 6.4 |
| Szene 9 | 28.87-31.23 | -15.2 | -28.2 | -41.6 | -28.0 | 12.8 | 12.3 | 4.9 |
| Szene 10 | 31.23-35.13 | -14.7 | -28.2 | -36.9 | -27.6 | 12.9 | 14.7 | 8.2 |
| Szene 11 | 35.13-40.13 | -15.5 | -26.4 | -35.9 | -26.0 | 10.5 | 10.5 | 8.0 |
| Szene 12 | 40.13-41.20 | -18.1 | -29.5 | -38.9 | -29.0 | 10.9 | 8.0 | 6.8 |
| Szene 13 | 41.20-44.40 | -14.3 | -26.5 | -39.4 | -26.2 | 12.0 | 11.0 | 6.7 |
| Szene 14 | 44.40-46.83 | -16.5 | -28.2 | -34.7 | -27.4 | 10.9 | 10.3 | 4.5 |
| Szene 15 | 46.83-49.80 | -14.8 | -25.5 | -28.1 | -24.3 | 9.5 | 8.6 | 2.2 |
| Szene 16 | 49.80-52.10 | -14.6 | -27.4 | -32.9 | -26.3 | 11.7 | 11.2 | 6.8 |
| Szene 17 | 52.10-56.13 | -14.7 | -25.1 | -33.4 | -24.5 | 9.8 | 12.4 | 2.8 |
| Szene 18 | 56.13-61.07 | -14.7 | -26.8 | -44.1 | -26.7 | 12.0 | 11.6 | 6.8 |
| Szene 19 | 61.07-63.53 | -14.6 | -32.3 | -34.7 | -30.6 | 16.0 | 14.2 | 11.8 |
| Szene 20 | 63.53-67.33 | -14.6 | -25.4 | -41.2 | -25.3 | 10.7 | 12.2 | 7.9 |

## Music map (original march, Bb major, 120 bpm: quarter note = footfall)
Music target per section, LU under the voice (after a -3 dB speech duck keyed from words.json): hook -12.0, anflug -10.0, posten -11.0, ende -13.0, kulik -11.0, erklaerung -11.0, nacht -12.0, schluss -12.0. Applied section gains (dB): hook -8.9, anflug -8.9, posten -6.0, ende -7.9, kulik -6.4, erklaerung -4.4, nacht -9.6, schluss -9.5, dropout -8.9, dropout2 -6.0.

Rides (music only, dB): 40.10-41.30 s -6.0 - so quiet sentence-final words stay on top and the band blooms in the gaps after them. The hook's last two footfalls (3.5, 4.0) are also 3 dB lower in the SFX for '...walking across it.'

| time s | frame | music |
|---|---|---|
| 0.00 | 0 | Hook: Spieluhr-Motiv D-F-A-G-F-E-D über leiser d-Moll-Fläche |
| 4.53 | 136 | Anflug: Flächen Dm-Bb-Gm-A, Pauken immer schneller, Wirbel; Stille ab der Explosion (13.07 s) |
| 17.35 | 520 | Handelsposten: Balalaika-Pizzicato Dm-Gm-A-Dm mit Glockenspiel; Stille ab der Druckwelle (25.33 s) |
| 28.90 | 867 | Ende der Welt: einsame Spieluhr, Vibraphon-Tritonus auf 'Pech' |
| 35.15 | 1054 | Kulik: Expeditions-Pizzicato Dm-Bb-A-Gm, Besen, Glockenspiel-Motiv; tiefes Plonk auf 'keinen' |
| 46.90 | 1407 | Erklärung: Pauke in der Rückblende, verspieltes Pizzicato ab dem Föhn, Glockenspiel-Glitzern |
| 56.20 | 1686 | helle Nacht: hohe Flächen, Vibraphon-Arpeggien |
| 66.75 | 2002 | Schlussakkord d-Moll (Vibraphon, Pizzicato-Bass, Triangel) nach dem letzten Wort |

## SFX events
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule) + distance/intensity offsets. BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -14.7 LUFS integrated). Column sounds also get the camera-distance low-pass and more valley reverb.

| # | time s | frame | cue | what | naive LU | applied LU | mix LUFS | pan |
|---|---|---|---|---|---|---|---|---|
| 1 | 0.000 | 0.0 | amb_irland (bed, integrated) | Hof der Sternwarte: Grillen, leiser Wind | -30 | -30.0 | -44.7 | +0.00 |
| 2 | 0.600 | 18.0 | zeitung | Zeitung raschelt | -16 | -22.0 | -36.7 | -0.10 |
| 3 | 3.533 | 106.0 | motten | Motten an der dunklen Laterne | -20 | -26.0 | -40.7 | +0.30 |
| 4 | 4.533 | 136.0 | amb_taiga_morgen (bed, integrated) | Taiga im Morgengrauen: Vögel, Wind, Fluss an der Furt | -30 | -30.0 | -44.7 | +0.00 |
| 5 | 4.533 | 136.0 | blitz | Rück-Swell in den weissen Blitz | -8 | -14.0 | -28.7 | +0.00 |
| 6 | 4.667 | 140.0 | feuerball | Feuerball grollt heran (wird lauter bis zur Explosion) | -6 | -12.0 | -26.7 | +0.00 |
| 7 | 13.067 | 392.0 | explosion | Explosion über der Taiga ('zerreisst', Frame 392) | +0 | -6.0 | -20.7 | +0.00 |
| 8 | 14.333 | 430.0 | druckring | Druckwelle fegt über den Wald: Stämme brechen | -6 | -12.0 | -26.7 | +0.00 |
| 9 | 17.267 | 518.0 | amb_posten (bed, integrated) | Handelsposten am Morgen: Vögel, Wind, Samowar brodelt | -29 | -29.0 | -43.7 | +0.00 |
| 10 | 17.667 | 530.0 | tasse | Teelöffel klirrt in der Tasse | -16 | -22.0 | -36.7 | -0.20 |
| 11 | 21.433 | 643.0 | hitze | Hitzewelle: Zischen, das Hemd raucht | -12 | -18.0 | -32.7 | -0.20 |
| 12 | 25.333 | 760.0 | druckwelle | Druckwelle trifft den Posten | -2 | -8.0 | -22.7 | +0.00 |
| 13 | 25.383 | 761.5 | glas | Fensterscheiben zersplittern | -6 | -12.0 | -26.7 | +0.10 |
| 14 | 25.483 | 764.5 | uff | Semjonow: 'Uff!' | -8 | -14.0 | -28.7 | -0.30 |
| 15 | 25.633 | 769.0 | hund | der Hund bellt erschrocken | -10 | -16.0 | -30.7 | +0.40 |
| 16 | 25.833 | 775.0 | aufprall_planken | Semjonow landet auf den Planken | -10 | -16.0 | -30.7 | -0.40 |
| 17 | 26.667 | 800.0 | amb_wald_leer (bed, integrated) | Wind über dem umgestürzten Wald | -28 | -28.0 | -42.7 | +0.00 |
| 18 | 27.067 | 812.0 | wald_faellt | der Wald fällt in Wellen um | -5 | -11.0 | -25.7 | +0.00 |
| 19 | 31.233 | 937.0 | amb_1927 (bed, integrated) | Taiga 1927: Wind, wenige Vögel | -30 | -30.0 | -44.7 | +0.00 |
| 20 | 31.233 | 937.0 | whoosh_xfade | Überblendung in Szene 10 | -15 | -21.0 | -35.7 | +0.00 |
| 21 | 31.667 | 950.0 | kalender | Kalenderblätter flattern | -14 | -20.0 | -34.7 | +0.20 |
| 22 | 35.133 | 1054.0 | muecken | Mückenschwarm um Kulik und die Träger | -18 | -24.0 | -38.7 | +0.20 |
| 23 | 35.433 | 1063.0 | schritt | Schritte über Äste und Moos | -14 | -20.0 | -34.7 | -0.10 |
| 24 | 35.983 | 1079.5 | schritt | Schritte über Äste und Moos | -14 | -20.0 | -34.7 | -0.10 |
| 25 | 36.533 | 1096.0 | schritt | Schritte über Äste und Moos | -14 | -20.0 | -34.7 | -0.10 |
| 26 | 37.083 | 1112.5 | schritt | Schritte über Äste und Moos | -14 | -20.0 | -34.7 | -0.10 |
| 27 | 37.300 | 1119.0 | bleistift | Kulik notiert | -16 | -22.0 | -36.7 | +0.00 |
| 28 | 44.600 | 1338.0 | klopfen | Kulik klopft an einen kahlen Stamm | -12 | -18.0 | -32.7 | +0.20 |
| 29 | 45.500 | 1365.0 | klopfen | Kulik klopft an einen kahlen Stamm | -12 | -18.0 | -32.7 | +0.20 |
| 30 | 46.400 | 1392.0 | klopfen | Kulik klopft an einen kahlen Stamm | -12 | -18.0 | -32.7 | +0.20 |
| 31 | 48.000 | 1440.0 | explosion2 | Rückblende: die Explosion von oben | -4 | -10.0 | -24.7 | +0.00 |
| 32 | 49.800 | 1494.0 | amb_wiese (bed, integrated) | Wiese: Wind, Vögel | -31 | -31.0 | -45.7 | +0.00 |
| 33 | 50.300 | 1509.0 | foehn | Föhn läuft | -13 | -19.0 | -33.7 | +0.00 |
| 34 | 56.133 | 1684.0 | amb_nacht2 (bed, integrated) | helle Nacht: Grillen | -30 | -30.0 | -44.7 | +0.00 |
| 35 | 56.133 | 1684.0 | whoosh_xfade | Überblendung in Szene 18 | -15 | -21.0 | -35.7 | +0.00 |
| 36 | 61.067 | 1832.0 | amb_moor (bed, integrated) | Moor 1927: Wind, Mücken | -30 | -30.0 | -44.7 | +0.00 |
| 37 | 61.367 | 1841.0 | graben | Kulik gräbt im Moor | -12 | -18.0 | -32.7 | -0.20 |
| 38 | 62.087 | 1862.6 | graben | Kulik gräbt im Moor | -12 | -18.0 | -32.7 | -0.20 |
| 39 | 62.807 | 1884.2 | graben | Kulik gräbt im Moor | -12 | -18.0 | -32.7 | -0.20 |
| 40 | 63.533 | 1906.0 | amb_irland2 (bed, integrated) | Hof der Sternwarte: Grillen | -30 | -30.0 | -44.7 | +0.00 |
| 41 | 63.533 | 1906.0 | whoosh_xfade | Überblendung in Szene 20 | -15 | -21.0 | -35.7 | +0.00 |
| 42 | 63.733 | 1912.0 | umblaettern | der Herr blättert um | -14 | -20.0 | -34.7 | -0.10 |
