import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DIRECTOR_STATES,
  DEFAULT_FICTIONAL_ROSTER,
  createSeededRng,
  validateFictionalRole,
  createWaveDirector,
} from '../waveDirector.mjs';

function createMockHarness() {
  const spawns = [];
  const arrivalFx = [];
  const uiUpdates = [];
  const waveCounts = [];
  const defeats = [];
  const rewards = [];
  const cleanups = [];
  const uiCleanups = [];
  const neutralIds = new Set(['npc_neutral_vendor_1', 'npc_pedestrian_42', 'npc_site_staff_7']);

  const adapter = {
    spawnEnemy(payload) {
      spawns.push(payload);
      return { accepted: true, handle: { meshId: `mesh_${payload.instanceId}` } };
    },
    triggerArrivalFx(payload) {
      arrivalFx.push(payload);
    },
    updateHealthStatusUi(payload) {
      uiUpdates.push(payload);
    },
    onWaveCountChanged(payload) {
      waveCounts.push(payload);
    },
    onEnemyDefeated(payload) {
      defeats.push(payload);
    },
    grantScoreReward(payload) {
      rewards.push(payload);
    },
    cleanupEnemy(payload) {
      cleanups.push(payload);
    },
    cleanupEncounterUi(payload) {
      uiCleanups.push(payload);
    },
    isNeutralEntity(instanceId) {
      return neutralIds.has(instanceId);
    },
  };

  return {
    adapter,
    spawns,
    arrivalFx,
    uiUpdates,
    waveCounts,
    defeats,
    rewards,
    cleanups,
    uiCleanups,
    neutralIds,
  };
}

test('starts only in explicit challenge or arena mode and rejects non-arena modes', () => {
  const { adapter } = createMockHarness();
  const director = createWaveDirector({ adapter });

  assert.equal(director.getStatus().state, DIRECTOR_STATES.IDLE);

  for (const invalidMode of [undefined, '', 'story', 'freeroam', 'city_patrol', 'sandbox']) {
    assert.throws(
      () => director.start({ mode: invalidMode }),
      /challenge.*arena/i,
      `Expected mode "${String(invalidMode)}" to be rejected`
    );
  }

  const arenaStatus = director.start({ mode: 'arena', seed: 101 });
  assert.equal(arenaStatus.mode, 'arena');
  assert.equal(arenaStatus.state, DIRECTOR_STATES.WARMUP);
  director.exit();

  const challengeStatus = director.start({ mode: 'CHALLENGE', seed: 202 });
  assert.equal(challengeStatus.mode, 'challenge');
  assert.equal(challengeStatus.state, DIRECTOR_STATES.WARMUP);
});

test('fictional roster policy strictly blocks neutral NPCs, vendors, pedestrians, staff, protestors, ethnicity/real-person tags', () => {
  for (const role of DEFAULT_FICTIONAL_ROSTER) {
    const checked = validateFictionalRole(role);
    assert.ok(
      checked.faction === 'fictional_rival_crew' || checked.faction === 'hostile_arcade_robot'
    );
  }

  const forbiddenCandidates = [
    { roleId: 'city_pedestrian', faction: 'fictional_rival_crew', minWave: 1, budgetCost: 1, scoreValue: 10 },
    { roleId: 'street_vendor_bot', faction: 'hostile_arcade_robot', minWave: 1, budgetCost: 1, scoreValue: 10 },
    { roleId: 'site_staff_guard', faction: 'fictional_rival_crew', minWave: 1, budgetCost: 1, scoreValue: 10 },
    { roleId: 'angry_protestor', faction: 'fictional_rival_crew', minWave: 1, budgetCost: 1, scoreValue: 10 },
    { roleId: 'rival_scout', faction: 'fictional_rival_crew', isNeutral: true, minWave: 1, budgetCost: 1, scoreValue: 10 },
    { roleId: 'rival_scout', faction: 'fictional_rival_crew', ethnicity: 'any', minWave: 1, budgetCost: 1, scoreValue: 10 },
    { roleId: 'rival_scout', faction: 'fictional_rival_crew', realPerson: 'John Doe', minWave: 1, budgetCost: 1, scoreValue: 10 },
    { roleId: 'rival_scout', faction: 'real_world_group', minWave: 1, budgetCost: 1, scoreValue: 10 },
  ];

  for (const badRole of forbiddenCandidates) {
    assert.throws(() => validateFictionalRole(badRole));
  }
});

test('distinguishes neutral NPCs on defeat and status events without altering wave counters or rewards', () => {
  const harness = createMockHarness();
  const director = createWaveDirector({
    adapter: harness.adapter,
    config: { warmupMs: 0, spawnCadenceMs: 0 },
  });

  director.start({ mode: 'arena', seed: 777 });
  const initialActive = director.getStatus().activeCount;
  assert.ok(initialActive > 0);

  const r1 = director.notifyDefeated({ instanceId: 'npc_neutral_vendor_1' });
  assert.equal(r1.handled, false);
  assert.equal(r1.reason, 'neutral_entity_ignored');

  const r2 = director.notifyDefeated({ instanceId: harness.spawns[0].instanceId, isNeutral: true });
  assert.equal(r2.handled, false);
  assert.equal(r2.reason, 'neutral_entity_ignored');

  assert.equal(
    director.reportUnitStatus('npc_neutral_vendor_1', { healthRatio: 0.5 }),
    false
  );
  assert.equal(harness.rewards.length, 0);
  assert.equal(director.getStatus().activeCount, initialActive);
});

test('escalates wave budget and produces varied fictional role mix across waves', () => {
  const harness = createMockHarness();
  const director = createWaveDirector({
    adapter: harness.adapter,
    config: {
      warmupMs: 0,
      spawnCadenceMs: 0,
      interWaveDelayMs: 500,
      desktopMaxActive: 30,
      desktopActiveBudget: 60,
      baseWaveBudget: 5,
      waveBudgetStep: 4,
      maxWaves: 4,
    },
  });

  director.start({ mode: 'challenge', seed: 0x16a01 });

  const waveRoleSets = new Map();
  const waveBudgets = new Map();

  for (let w = 1; w <= 4; w += 1) {
    assert.equal(director.getStatus().waveNumber, w);
    const waveSpawns = harness.spawns.filter((s) => s.waveNumber === w);
    assert.ok(waveSpawns.length > 0, `Wave ${w} should spawn enemies`);

    const rolesInWave = new Set(waveSpawns.map((s) => s.roleId));
    const budgetInWave = waveSpawns.reduce((acc, s) => acc + s.budgetCost, 0);
    waveRoleSets.set(w, rolesInWave);
    waveBudgets.set(w, budgetInWave);

    for (const unit of waveSpawns) {
      const res = director.notifyDefeated(unit.instanceId);
      assert.equal(res.handled, true);
    }

    if (w < 4) {
      assert.equal(director.getStatus().state, DIRECTOR_STATES.INTERMISSION);
      director.update(500);
    }
  }

  assert.equal(director.getStatus().state, DIRECTOR_STATES.COMPLETED);
  assert.ok(waveBudgets.get(4) > waveBudgets.get(1), 'Wave 4 budget should exceed Wave 1 budget');
  assert.ok(waveRoleSets.get(2).size >= 2, 'Wave 2 should contain varied roles');
  assert.ok(waveRoleSets.get(3).size >= 2, 'Wave 3 should contain varied roles');
  assert.ok(waveRoleSets.get(4).has('robo_crusher_goliath'), 'Wave 4 should unlock tier-4 Goliath robot');
});

test('enforces maxActive cap and mobile budget, queuing overflow until active slots open', () => {
  const harness = createMockHarness();
  const director = createWaveDirector({
    adapter: harness.adapter,
    config: {
      warmupMs: 0,
      spawnCadenceMs: 100,
      isMobile: true,
      mobileMaxActive: 3,
      mobileActiveBudget: 4,
      baseWaveBudget: 9,
    },
  });

  director.start({ mode: 'arena', seed: 4242 });
  director.update(1000);

  const st = director.getStatus();
  assert.ok(st.activeCount <= 3, `Expected activeCount <= 3 on mobile, got ${st.activeCount}`);
  assert.ok(st.activeBudget <= 4, `Expected activeBudget <= 4 on mobile, got ${st.activeBudget}`);
  assert.ok(st.pendingCount > 0, 'Overflow units should remain queued while mobile cap/budget is full');

  const firstActiveId = st.activeUnitIds[0];
  director.notifyDefeated(firstActiveId);
  director.update(200);

  const afterDefeat = director.getStatus();
  assert.ok(afterDefeat.activeCount <= 3);
  assert.ok(afterDefeat.activeBudget <= 4);
});

test('prevents duplicate spawns and duplicate defeat/wave-clear rewards', () => {
  const harness = createMockHarness();
  const director = createWaveDirector({
    adapter: harness.adapter,
    config: {
      warmupMs: 0,
      spawnCadenceMs: 0,
      baseWaveBudget: 3,
      maxWaves: 1,
    },
  });

  director.start({ mode: 'arena', seed: 9001 });
  const spawnedIds = harness.spawns.map((s) => s.instanceId);
  assert.equal(new Set(spawnedIds).size, spawnedIds.length);

  const firstId = spawnedIds[0];
  const firstDefeat = director.notifyDefeated(firstId);
  assert.equal(firstDefeat.handled, true);

  const scoreAfterFirst = director.getStatus().totalScoreGranted;
  const rewardCountAfterFirst = harness.rewards.length;

  const dupDefeat = director.notifyDefeated(firstId);
  assert.equal(dupDefeat.handled, false);
  assert.equal(dupDefeat.reason, 'duplicate_defeat_ignored');
  assert.equal(director.getStatus().totalScoreGranted, scoreAfterFirst);
  assert.equal(harness.rewards.length, rewardCountAfterFirst);

  for (const id of spawnedIds.slice(1)) {
    director.notifyDefeated(id);
  }
  assert.equal(director.getStatus().state, DIRECTOR_STATES.COMPLETED);
  const waveClearRewards = harness.rewards.filter((r) => r.type === 'wave_clear');
  assert.equal(waveClearRewards.length, 1);
});

test('pause/resume and snapshot serialize/restore preserve exact deterministic schedule', () => {
  const cfg = {
    warmupMs: 400,
    spawnCadenceMs: 150,
    interWaveDelayMs: 600,
    timedWaveAdvance: true,
    waveIntervalMs: 2500,
    desktopMaxActive: 10,
    desktopActiveBudget: 20,
    seed: 0x5eed1234,
  };

  const harnessA = createMockHarness();
  const directorA = createWaveDirector({ adapter: harnessA.adapter, config: cfg });
  directorA.start({ mode: 'challenge', seed: cfg.seed });
  directorA.update(500);
  directorA.update(700);
  directorA.notifyDefeated(harnessA.spawns[0].instanceId);
  directorA.update(1800);
  directorA.update(1200);

  const harnessB1 = createMockHarness();
  const directorB1 = createWaveDirector({ adapter: harnessB1.adapter, config: cfg });
  directorB1.start({ mode: 'challenge', seed: cfg.seed });
  directorB1.update(500);

  assert.equal(directorB1.pause(), true);
  assert.equal(directorB1.getStatus().state, DIRECTOR_STATES.PAUSED);
  directorB1.update(99999);
  assert.equal(directorB1.getStatus().elapsedActiveMs, 500);
  assert.equal(directorB1.resume(), true);

  directorB1.update(700);
  directorB1.notifyDefeated(harnessB1.spawns[0].instanceId);

  const snapshot = JSON.parse(JSON.stringify(directorB1.serialize()));

  const harnessB2 = createMockHarness();
  const directorB2 = createWaveDirector({ adapter: harnessB2.adapter, config: cfg });
  directorB2.restore(snapshot, { rehydrateActive: true });

  const postRestoreDup = directorB2.notifyDefeated(harnessB1.spawns[0].instanceId);
  assert.equal(postRestoreDup.handled, false);
  assert.equal(postRestoreDup.reason, 'duplicate_defeat_ignored');

  directorB2.update(1800);
  directorB2.update(1200);

  assert.deepEqual(directorB2.getStatus(), directorA.getStatus());

  const nonRehydratedSpawnsB = [
    ...harnessB1.spawns,
    ...harnessB2.spawns.filter((s) => !s.isRehydrated),
  ].map((s) => ({
    instanceId: s.instanceId,
    roleId: s.roleId,
    spawnZoneId: s.spawnZoneId,
    waveNumber: s.waveNumber,
  }));

  const spawnsA = harnessA.spawns.map((s) => ({
    instanceId: s.instanceId,
    roleId: s.roleId,
    spawnZoneId: s.spawnZoneId,
    waveNumber: s.waveNumber,
  }));

  assert.deepEqual(nonRehydratedSpawnsB, spawnsA);
});

test('exit/cancel cleans up all active tracked enemies, clears queue, and ignores late callbacks', () => {
  const harness = createMockHarness();
  const director = createWaveDirector({
    adapter: harness.adapter,
    config: { warmupMs: 0, spawnCadenceMs: 0, baseWaveBudget: 8 },
  });

  director.start({ mode: 'arena', seed: 31337 });
  director.reportUnitStatus(harness.spawns[0].instanceId, {
    healthRatio: 0.45,
    statusTag: 'staggered',
  });

  const activeBeforeExit = director.getStatus().activeCount;
  assert.ok(activeBeforeExit > 0);

  const exitRes = director.cancel();
  assert.equal(exitRes.state, DIRECTOR_STATES.EXITED);
  assert.equal(exitRes.cleanedUnitCount, activeBeforeExit);
  assert.equal(harness.cleanups.length, activeBeforeExit);
  assert.equal(harness.uiCleanups.length, 1);
  assert.equal(harness.uiCleanups[0].reason, 'cancelled');

  const lateDefeat = director.notifyDefeated(harness.spawns[0].instanceId);
  assert.equal(lateDefeat.handled, false);
  assert.equal(director.reportUnitStatus(harness.spawns[0].instanceId, { healthRatio: 0.1 }), false);
});

test('seeded PRNG is strictly deterministic across independent instances', () => {
  const rng1 = createSeededRng('TOTAL_DEMOLITION_016A');
  const rng2 = createSeededRng('TOTAL_DEMOLITION_016A');

  const seq1 = Array.from({ length: 16 }, () => rng1.nextUint32());
  const seq2 = Array.from({ length: 16 }, () => rng2.nextUint32());
  assert.deepEqual(seq1, seq2);
});

test('refused pool reservations remain pending and never score',()=>{
 let allow=false;
 const d=createWaveDirector({adapter:{spawnEnemy:()=>({accepted:allow})}});
 d.start({mode:'arena'});d.update(3000);
 const a=d.getStatus();assert.equal(a.activeCount,0);assert.ok(a.pendingCount>0);assert.equal(a.totalScoreGranted,0);
 allow=true;d.update(600);assert.ok(d.getStatus().activeCount>0);
});
