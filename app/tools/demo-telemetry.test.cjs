const assert = require('node:assert/strict');
const { test } = require('node:test');
const { load } = require('./helpers/load-ts.cjs');

const {
  DEMO_CYCLE_SECONDS,
  DEMO_DEVICE_ID,
  demoFrame,
  demoObservations,
  demoPosition,
  demoSeries,
} = load('services/demo-telemetry.ts');
const start = Date.parse('2026-12-03T04:00:00Z');

test('renders both two-second jumps, five seconds of quiet standing and five seconds of barking', () => {
  const repeat = (label, seconds) => Array(seconds).fill(label);
  const expected = [
    ...repeat('walking', 5),
    ...repeat('standing', 5),
    ...repeat('sitting', 5),
    ...repeat('lying down', 5),
    ...repeat('standing', 5),
    ...repeat('walking', 5),
    ...repeat('jumping', 2),
    ...repeat('walking', 5),
    ...repeat('jumping', 2),
    ...repeat('standing', 10),
  ];
  assert.equal(DEMO_CYCLE_SECONDS, 49);
  assert.equal(expected.length, DEMO_CYCLE_SECONDS);
  for (let second = 0; second < expected.length * 2; second++) {
    const justBeforeNextSecond = start + second * 1000 + 999;
    const frame = demoFrame(start, justBeforeNextSecond);
    assert.equal(frame.edge.action.label, expected[second % expected.length], `second ${second}`);
    assert.equal(frame.edge.sound.label, second % expected.length >= 44 ? 'bark' : 'quiet');
  }
});

test('simulated vitals, records and position follow the demo collar clock', () => {
  const frame = (seconds) => demoFrame(start, start + seconds * 1000);
  assert.equal(frame(0).deviceId, DEMO_DEVICE_ID);
  assert.notEqual(frame(0).health.heartRate, frame(8).health.heartRate);
  assert.notEqual(demoPosition(frame(0)).position.x, demoPosition(frame(5)).position.x);
  assert.equal(demoPosition(frame(5)).position.x, demoPosition(frame(20)).position.x);
  assert.equal(demoSeries(start, start).heartRate.at(-1).v, frame(0).health.heartRate);
  const data = demoObservations('day', start, start + 49_000);
  const earlier = demoObservations('day', start, start + 5000);
  assert.ok(data.summary.walkingSeconds > earlier.summary.walkingSeconds);
  assert.equal(data.events[0].startedAt, new Date(start + 44_000).toISOString());
  assert.equal(data.events[0].lastSeenAt, new Date(start + 48_000).toISOString());
  assert.equal(data.events[0].observedSeconds, 5);
  assert.equal(
    data.timeline.runs.reduce((total, run) => total + run.minutes, 0),
    1440,
  );
});
