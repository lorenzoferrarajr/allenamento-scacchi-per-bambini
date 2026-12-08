# Crediti e licenze degli asset

## Pezzi degli scacchi (`shared/img/pezzi/`)

Set "cburnett" di **Colin M.L. Burnett**, distribuito dall'autore con licenze libere
(tra cui [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) e GPLv2+).
Qui sono usati secondo la licenza **CC BY-SA 3.0**.

- Originale: https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces
- Copia usata: https://github.com/lichess-org/lila/tree/master/public/piece/cburnett

Le icone dell'app (`icons/`) sono opere derivate dal cavallo bianco di questo set
e sono quindi distribuite anch'esse con licenza CC BY-SA 3.0.

## Regole degli scacchi (`shared/vendor/chess.js`)

[chess.js](https://github.com/jhlywa/chess.js) 1.4.0 di **Jeff Hlywa**, licenza **BSD-2-Clause**
(testo completo in `shared/vendor/chess.js.LICENSE`). Copiato senza modifiche dalla build ESM
del pacchetto npm (rimossa solo la riga `sourceMappingURL`).

## Voci (`shared/audio/voce/`)

Frasi sintetizzate con [Amazon Polly](https://aws.amazon.com/polly/), voci **Beatrice** e
**Lorenzo** (motore generative), generate con `tools/genera-voci.mjs`.
