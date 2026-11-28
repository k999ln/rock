// Score the blinded, paired review-book trial described in docs/noah/next-design-research-20261128.md.
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const choices = new Set(['as_is', 'edited', 'unused'])

function median(values) {
  const sorted = values.toSorted((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

function indexWorks(roster) {
  if (!Array.isArray(roster) || roster.length !== 5) throw new Error('Expected five participants')
  const people = new Set()
  const works = new Map()
  for (const { participant, jobs } of roster) {
    if (typeof participant !== 'string' || !participant.trim() || people.has(participant)) throw new Error('Invalid participant identifier')
    people.add(participant)
    if (!Array.isArray(jobs) || jobs.length !== 6) throw new Error('Expected six paired jobs per participant')
    for (const { job, withBook } of jobs) {
      if (typeof job !== 'string' || !job.trim() || works.has(job) || !['A', 'B'].includes(withBook)) throw new Error('Invalid job or allocation')
      works.set(job, withBook)
    }
  }
  return works
}

function checkRating(row) {
  if (!row || !choices.has(row.decision) || !choices.has(row.prediction) ||
      !Number.isFinite(row.editSeconds) || row.editSeconds < 0) {
    throw new Error('Both blinded ratings require a choice, a prior prediction, and a nonnegative editing time')
  }
}

export function scoreReviewPilot(roster, ratings) {
  const allocation = indexWorks(roster)
  if (!Array.isArray(ratings)) throw new Error('Expected a ratings array')
  const seen = new Set()
  const baseline = [], withBook = []
  for (const { job, A, B } of ratings) {
    if (!allocation.has(job) || seen.has(job)) throw new Error('Unknown or repeated pair')
    checkRating(A)
    checkRating(B)
    seen.add(job)
    const bookIsA = allocation.get(job) === 'A'
    withBook.push(bookIsA ? A : B)
    baseline.push(bookIsA ? B : A)
  }
  const pairs = seen.size
  if (pairs !== allocation.size) return { result: 'incomplete', pairs, expectedPairs: allocation.size }
  const asIs = (rows) => rows.filter(row => row.decision === 'as_is').length
  const agreement = withBook.filter(row => row.prediction === row.decision).length
  const baselineSeconds = median(baseline.map(row => row.editSeconds))
  const withBookSeconds = median(withBook.map(row => row.editSeconds))
  const difference = asIs(withBook) - asIs(baseline)
  const faster = baselineSeconds > 0 && withBookSeconds * 10 <= baselineSeconds * 7
  const benefit = difference * 100 >= 15 * pairs || faster
  const concordant = agreement * 10 >= 7 * pairs
  return {
    result: benefit && concordant ? 'pilot_criteria_met' : 'pilot_criteria_not_met',
    pairs, expectedPairs: allocation.size,
    asIsCount: { baseline: asIs(baseline), withBook: asIs(withBook) },
    asIsChangePercentagePoints: difference * 100 / pairs,
    medianEditSeconds: { baseline: baselineSeconds, withBook: withBookSeconds },
    medianEditReduction: baselineSeconds > 0 ? 1 - withBookSeconds / baselineSeconds : null,
    correctBookPredictions: agreement, evaluatedBookPredictions: pairs,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [, , allocations, ratings] = process.argv
    if (!allocations || !ratings || process.argv.length !== 4) throw new Error('Usage: node scripts/noah-review-pilot.mjs ALLOCATION.json BLIND-RATINGS.json')
    const [roster, results] = await Promise.all([allocations, ratings].map(async file => JSON.parse(await readFile(file, 'utf8'))))
    console.log(JSON.stringify(scoreReviewPilot(roster, results), null, 2))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
