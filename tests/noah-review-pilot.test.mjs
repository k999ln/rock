import assert from 'node:assert/strict'
import test from 'node:test'
import { scoreReviewPilot } from '../scripts/noah-review-pilot.mjs'

function trial() {
  const roster = Array.from({ length: 5 }, (_, p) => ({
    participant: 'person-' + p,
    jobs: Array.from({ length: 6 }, (_, j) => ({ job: p + '-' + j, withBook: j % 2 ? 'B' : 'A' })),
  }))
  const ratings = roster.flatMap(({ jobs }) => jobs.map(({ job, withBook }) => {
    const a = { decision: 'edited', prediction: 'edited', editSeconds: 10 }
    const b = { decision: 'edited', prediction: 'edited', editSeconds: 7 }
    return { job, A: withBook === 'A' ? b : a, B: withBook === 'A' ? a : b }
  }))
  return { roster, ratings }
}

await test('paired jobs preserve blinded order and score the stated 30% time and 70% agreement boundaries', () => {
  const { roster, ratings } = trial()
  for (let i = 0; i < 9; i++) ratings[i][roster.flatMap(p => p.jobs)[i].withBook].prediction = 'unused'
  const result = scoreReviewPilot(roster, ratings)
  assert.equal(result.correctBookPredictions, 21)
  assert.equal(result.result, 'pilot_criteria_met')
  ratings[9][roster.flatMap(p => p.jobs)[9].withBook].prediction = 'unused'
  assert.equal(scoreReviewPilot(roster, ratings).result, 'pilot_criteria_not_met')
})

await test('does not impute missing pairs or zero baseline; five extra as-is ratings out of 30 reach the other gate', () => {
  const { roster, ratings } = trial()
  assert.deepEqual(scoreReviewPilot(roster, ratings.slice(1)), { result: 'incomplete', pairs: 29, expectedPairs: 30 })
  for (const r of ratings) r.A.editSeconds = r.B.editSeconds = 0
  assert.equal(scoreReviewPilot(roster, ratings).medianEditReduction, null)
  for (const [i, item] of roster.flatMap(p => p.jobs).slice(0, 4).entries()) ratings[i][item.withBook].decision = 'as_is'
  assert.equal(scoreReviewPilot(roster, ratings).result, 'pilot_criteria_not_met')
  ratings[4].A.decision = 'as_is'
  assert.equal(scoreReviewPilot(roster, ratings).result, 'pilot_criteria_met')
  assert.throws(() => scoreReviewPilot(roster, [...ratings, ratings[0]]), /repeated/)
  ratings[0].A.editSeconds = -1
  assert.throws(() => scoreReviewPilot(roster, ratings), /nonnegative/)
})
