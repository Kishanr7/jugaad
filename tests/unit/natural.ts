// Round fourteen: a board whose cheap answer is the plain first idea its scene suggests may take
// fewer parts than the part-count floor in levels.test.ts, and its obvious build may reuse the
// cheap build's kinds (variety.test.ts). Every other board keeps both rules. Each entry says why.
export const NATURAL: Record<string, string> = {
  rasoi3: 'hinge a bamboo on the brick and drop the tyre on the far end: two parts',
  rasoi5: 'hang the ladoo from a two-bamboo arm on a rope and band it to the floor brick: two parts',
  gali7: 'nail one plank by its end to the wall peg as a shelf under the window: one part',
  chhat5: 'snap a balloon on the chai and tie a rope from the roof peg to the chai: one part, and any obvious build needs the balloon too',
}
