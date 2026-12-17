import { expect, test } from 'vitest'
import { initPhysics } from '../../src/sim'
import { checkHashes, GOLDEN } from '../../src/sim/golden'

test('all body poses match the three 600-step v1 hashes', async () => {
  await initPhysics()
  expect(checkHashes()).toEqual(GOLDEN)
})
