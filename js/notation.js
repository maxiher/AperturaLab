const spanishPieces = { K: 'R', Q: 'D', R: 'T', B: 'A', N: 'C' };

// Solo se traducen las letras de pieza: no se alteran casillas, capturas,
// desambiguación, enroques, jaque, mate ni el signo de promoción.
export function spanishSan(san) {
  return san.replace(/[KQRBN]/g, (piece) => spanishPieces[piece]);
}

export function moveCoordinates(move) {
  return `${move.from}${move.to}${move.promotion ?? ''}`;
}
