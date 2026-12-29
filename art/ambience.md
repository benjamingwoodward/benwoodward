# Island ambience

Six original sound effects generated with ElevenLabs for this project.
The shipping files live in `public/audio/`. All are mono MP3 at 24 kHz.
Web Audio places each sound in stereo and blends it with the local weather.
The site needs no ElevenLabs connection or credentials.

| Master | ElevenLabs generation IDs | Cut |
| --- | --- | --- |
| shore | HYmH2OWStCtK2r4AvMsk | Close water with quieter wash behind it |
| grove | Xtl8NsaqN3pnQQEiB0cc, zMFa5oE7f17pAEoDQFtI | Apple leaves and distant birds, with wind rumble removed |
| snow | OSf0LN8ZUyZ4LV7MkKQi | Overlapping gusts, softened above 2.3 kHz |
| rain | 2X2MxEXTMfVGkRpcP4qA | Slower patter, with the strongest droplets softened |
| falls | mwgZPxBUjxsuAfKWVKKb, 4A9o9noypd0Ls5gdfCqu, ctvfPLu5SEbHJdqANG7A | Above-water tails of takes 1, 2 and 3 |
| town | XAmbbyQcyyDy2rDewd2R, Y8WvJkpNYc8Ntxr8UFix | Distant café activity and tableware, filtered for the street |

The wash under shore, snow and rain uses the last four seconds of the first
falls take. The cuts have gentle gain compression and equal-power overlaps.
Playback also overlaps the edges after decoding to absorb encoder padding.
