// Nilai animasi yang berubah tiap bingkai. Disimpan di luar React supaya tidak memicu render ulang.
export const animState = {
  time: 0,
  bpm: 70,
  beatPhase: 0,
  breath: 0,
  breathRate: 15,
  holdLeft: 0,
  /** Tahap napas dalam: 0 tarik, 1 tahan sebentar, 2 buang. */
  breathStep: 0,
  digestT: 0,
  digestStage: 0,
  nervePhase: -1,
}
