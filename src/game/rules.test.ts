import test from 'node:test';
import assert from 'node:assert/strict';
import { HERO_PRESET_ROSTER, NPCS, createDefaultSave } from './catalog';
import {
  commissionNpcCraft,
  exchangeCurrency,
  interactWithFarmPlot,
  purchaseNpcListing,
  tickLivingWorldSimulation,
} from './npcSimulation';
import {
  assembleItchIoBundleEntries,
  assembleTwoFolderPackageEntries,
  buildAllInOneSourceText,
} from './packageBuilder';
import {
  createDefaultTvBindings,
  findNextSpatialFocusable,
  formatShortTvKeyLabel,
  normalizeTvRemoteKey,
  resolveTvActionForKey,
} from './tvRemote';
import {
  addItemToInventory,
  attemptCultivationBreakthrough,
  calculateAerodynamicLift,
  calculateCombatDamage,
  calculateKineticMomentumBonus,
  claimMailReward,
  computeTotalDefense,
  craftRecipe,
  equipItemToSlot,
  evaluateElementalReaction,
  evaluateLandLogicRules,
  getBiomeBiologyProfile,
  getCooldownMultiplier,
  getLifestealGain,
  getTerrainTraction,
  getWeatherVitalModifiers,
  purchaseShopOffer,
  sellInventoryItem,
  setActiveSkillBar,
  sortInventorySlots,
  swapInventorySlots,
  swapMainAndOffHand,
  tickSurvivalVitals,
  upgradeAscensionPower,
  upgradeBuildingPiece,
  upgradeSkillStat,
  validateAndRecoverSave,
} from './rules';
import {
  WATER_LEVEL,
  getBiomeAt,
  getSupportHeightAt,
  getSurfaceMaterialAt,
  groundHeightAt,
  sampleTerrainCalculus,
  waterDepthAt,
} from './worldMath';
import {
  evaluateWaterLocomotion,
  resolveNearestInteractable,
  stepAircraft,
  stepGroundVehicle,
  stepWatercraft,
} from './vehiclePhysics';

test('terrain heightfield keeps verdant plaza flat and classifies all 5 biomes', () => {
  const hCenter = groundHeightAt(0, 0);
  const hNear = groundHeightAt(4, -5);
  assert.ok(Math.abs(hCenter - 1.2) < 0.05);
  assert.ok(Math.abs(hNear - 1.2) < 0.05);

  assert.equal(getBiomeAt(0, 0), 'verdant');
  assert.equal(getBiomeAt(-78, -58), 'frostfall');
  assert.equal(getBiomeAt(78, -55), 'ember');
  assert.equal(getBiomeAt(0, -85), 'celestial');
  assert.equal(getBiomeAt(0, 90), 'abyssal');

  const skyHeight = getSupportHeightAt(0, 15, -78);
  assert.equal(skyHeight, 14.5);
});

test('combat damage scales with cultivation, heavy attacks, boss sovereign power, and elemental synergy', () => {
  const light = calculateCombatDamage({
    weaponType: 'katana',
    cultivationRealm: 0,
    level: 1,
    isHeavy: false,
    isAerial: false,
    comboStep: 0,
    awakeningActive: false,
    primaryElement: 'chakra',
    secondaryElement: 'lightning',
    randomRoll: 0.99,
  });
  const heavyCrit = calculateCombatDamage({
    weaponType: 'katana',
    cultivationRealm: 2,
    level: 5,
    sovereignRank: 5,
    isBossTarget: true,
    isHeavy: true,
    isAerial: true,
    comboStep: 2,
    awakeningActive: true,
    primaryElement: 'chakra',
    secondaryElement: 'lightning',
    randomRoll: 0.01,
  });
  assert.equal(light.isCrit, false);
  assert.equal(heavyCrit.isCrit, true);
  assert.ok(heavyCrit.damage > light.damage * 3);
});

test('cultivation breakthrough upgrades realm and consumes astral cores & qi', () => {
  const save = createDefaultSave();
  save.vitals.qi = 50;
  const failRes = attemptCultivationBreakthrough(save.vitals);
  assert.equal(failRes.success, false);

  save.vitals.qi = 120;
  save.vitals.astralCores = 1;
  const passRes = attemptCultivationBreakthrough(save.vitals);
  assert.equal(passRes.success, true);
  assert.equal(passRes.vitals.cultivationRealm, 1);
  assert.equal(passRes.vitals.astralCores, 0);
  assert.ok(passRes.vitals.maxHp > save.vitals.maxHp);
  assert.equal(passRes.vitals.skillPoints, save.vitals.skillPoints + 3);
});

test('30-slot inventory stacking, swapping, sorting, crafting, and shop work reliably', () => {
  const save = createDefaultSave();
  const initialWood = save.inventory.find((s) => s?.templateId === 'wood')?.quantity ?? 0;
  const added = addItemToInventory(save.inventory, 'wood', 10);
  assert.equal(added.added, 10);
  const woodSlot = added.slots.find((s) => s?.templateId === 'wood');
  assert.equal(woodSlot?.quantity, initialWood + 10);

  const swapped = swapInventorySlots(added.slots, 0, 29);
  assert.equal(swapped[0], null);
  assert.equal(swapped[29]?.templateId, 'health_elixir');

  const sorted = sortInventorySlots(swapped);
  assert.ok(sorted[0] !== null);

  const crafted = craftRecipe(added.slots, 'rec_elixir');
  assert.equal(crafted.success, true);

  const bought = purchaseShopOffer(crafted.slots, save.currencies, 'shop_feast');
  assert.equal(bought.success, true);
  assert.equal(bought.currencies.gold, save.currencies.gold - 25);

  const sold = sellInventoryItem(bought.slots, bought.currencies, 9);
  assert.equal(sold.success, true);
  assert.ok(sold.currencies.gold > bought.currencies.gold);
});

test('minecraft dual-hand equipment, elytra, skill upgrades, building tier, and mailbox work', () => {
  const save = createDefaultSave();
  // Equip dagger (slot 13) into Off-Hand
  const eqRes = equipItemToSlot(save.inventory, save.equipped, 13, 'offHand');
  assert.equal(eqRes.success, true);
  assert.equal(eqRes.equipped.offHand?.templateId, 'dagger_shadowfang');

  // Swap Main Hand and Off-Hand
  const swappedHands = swapMainAndOffHand(eqRes.equipped);
  assert.equal(swappedHands.weapon?.templateId, 'dagger_shadowfang');
  assert.equal(swappedHands.offHand?.templateId, 'blade_starfall');

  // Defense calculation includes armor + shield + elytra
  const baseDef = computeTotalDefense(save.equipped, 0);
  assert.ok(baseDef >= 50);

  // Skill point upgrade increases maxHp
  const upg = upgradeSkillStat(save.vitals, 'vitality');
  assert.equal(upg.success, true);
  assert.equal(upg.vitals.skillPoints, save.vitals.skillPoints - 1);
  assert.equal(upg.vitals.maxHp, save.vitals.maxHp + 45);

  // Building upgrade Tier 1 -> Tier 2
  const bld = { id: 'b1', kind: 'wood_wall' as const, x: 0, y: 1.2, z: 0, rotationY: 0, tier: 1 as const };
  const bUp = upgradeBuildingPiece(bld, save.currencies, save.inventory);
  assert.equal(bUp.success, true);
  assert.equal(bUp.building.tier, 2);

  // Mailbox claim grants rewards and marks claimed
  const mailId = save.mailbox[0].id;
  const claimed = claimMailReward(save, mailId);
  assert.equal(claimed.success, true);
  assert.equal(claimed.save.mailbox[0].claimed, true);
  assert.ok(claimed.save.currencies.gold > save.currencies.gold);
});

test('ascension powers, 3-slot skill bar, chronos haste, and lifesteal work reliably', () => {
  const save = createDefaultSave();
  const pwUp = upgradeAscensionPower(save.vitals, 'meteor_nova');
  assert.equal(pwUp.success, true);
  assert.equal(pwUp.vitals.powerRanks.meteor_nova, 2);
  assert.equal(pwUp.vitals.skillPoints, save.vitals.skillPoints - 1);

  const barRes = setActiveSkillBar(pwUp.vitals, 2, 'lightning');
  assert.equal(barRes.success, true);
  assert.equal(barRes.vitals.activeSkillBar[2], 'lightning');

  assert.ok(getCooldownMultiplier(5) < 0.85);
  assert.deepEqual(getLifestealGain(4), { hpGain: 12, manaGain: 8 });
});

test('autonomous NPC living world simulation, farming, crafting commissions, and multi-currency exchange', () => {
  const save = createDefaultSave();
  let world = save.livingWorld;
  const initChatter = world.chatterLog.length;

  // Simulate multiple autonomous steps
  for (let i = 0; i < 6; i++) {
    world = tickLivingWorldSimulation(world, 6.0, i + 1);
  }
  assert.ok(world.chatterLog.length > initChatter);
  assert.ok(world.npcBuildings.length >= save.livingWorld.npcBuildings.length);
  assert.ok(world.marketListings.length >= 1);

  // Interact with ripe farm plot #2 (farm_2 starts at stage 3)
  const farmRes = interactWithFarmPlot(world, save.inventory, 'farm_2', 3);
  assert.ok(farmRes.harvestedFood);

  // Purchase an NPC-crafted market listing
  const listingId = world.marketListings[0].id;
  const buyRes = purchaseNpcListing(world, farmRes.inventory, save.currencies, listingId);
  assert.equal(buyRes.success, true);
  assert.ok(buyRes.currencies.gold < save.currencies.gold);

  // Commission Masterwork forge craft
  const commRes = commissionNpcCraft(buyRes.world, save.currencies, 'blacksmith');
  assert.equal(commRes.success, true);
  assert.equal(commRes.currencies.gold, save.currencies.gold - 75);

  // Multi-currency exchange Gold -> Diamonds
  const exRes = exchangeCurrency(save.currencies, 'gold', 'diamonds', 100);
  assert.equal(exRes.success, true);
  assert.ok(exRes.received >= 3);
  assert.equal(exRes.currencies.gold, save.currencies.gold - 100);
});

test('survival vitals react to cold/heat and save recovery repairs corrupted payloads', () => {
  const save = createDefaultSave();
  const coldTick = tickSurvivalVitals(save.vitals, 'frostfall', 5, {
    isSprinting: false,
    isMeditating: false,
    nearCampfire: false,
  });
  assert.ok(coldTick.temperature < save.vitals.temperature);

  const recovered = validateAndRecoverSave({ broken: true });
  assert.equal(recovered.recovered, true);
  assert.equal(recovered.data.inventory.length, 30);
  assert.ok(recovered.data.mailbox.length > 0);
  assert.ok(recovered.data.livingWorld.farms.length >= 6);
});

test('physics, biology, chemistry, terrain calculus, and boolean land logic evaluate deterministically', () => {
  // Physics: kinetic strike scales up with speed & ice traction drops in Frostfall mirror lake
  assert.equal(calculateKineticMomentumBonus(0), 1);
  assert.ok(calculateKineticMomentumBonus(24) > 1.15);
  const ice = getTerrainTraction('frostfall', -74, -52);
  const loam = getTerrainTraction('verdant', 0, 0);
  assert.ok(ice.traction < loam.traction);
  const emberLift = calculateAerodynamicLift('ember', 18, true);
  assert.ok(emberLift.thermalUpdraft > 1);
  assert.ok(emberLift.airDensity < 1);

  // Biology: homeostasis boosts stamina regen when well-fed & hydrated
  const save = createDefaultSave();
  save.vitals.stamina = 40;
  save.vitals.hunger = 90;
  save.vitals.thirst = 90;
  const wellFed = tickSurvivalVitals(save.vitals, 'verdant', 1, {
    isSprinting: false,
    isMeditating: false,
    nearCampfire: false,
  });
  assert.ok(wellFed.stamina > 53);
  const bio = getBiomeBiologyProfile('verdant', 90, 90);
  assert.equal(bio.metabolicEfficiency, 1.2);

  // Chemistry: elemental synergy & reaction equations
  const rx = evaluateElementalReaction('fire', 'water', 'ember');
  assert.equal(rx.reactionName, 'Thermal Vaporization');
  assert.ok(rx.multiplier > 1.2);

  // Mathematics: terrain partial derivatives & golden spiral harmonic
  const flatCalc = sampleTerrainCalculus(0, 0);
  const hillCalc = sampleTerrainCalculus(78, -55);
  assert.ok(flatCalc.slopeDegrees < 2);
  assert.ok(hillCalc.radialDistance > 90);
  assert.ok(hillCalc.goldenHarmonic >= 0 && hillCalc.goldenHarmonic <= 1);

  // Logic: boolean propositions trigger critical battle & frostfall cooling flags
  const rules = evaluateLandLogicRules({
    biome: 'frostfall',
    hpRatio: 0.25,
    temperature: 8,
    nearCampfire: false,
    isFlying: false,
    bossPhase2: false,
  });
  assert.equal(rules[0].result, true);
  assert.equal(rules[1].result, true);
  assert.equal(rules[2].result, false);
});

test('ground vehicle braking/reverse never flips 180 degrees and motorcycle banks cleanly', () => {
  // Moving forward (+Z, yaw=0), pressing brake/reverse (throttle=-1) slows smoothly without snapping yaw by PI
  const braking = stepGroundVehicle({
    x: 0,
    y: 1.2,
    z: 0,
    yaw: 0,
    speed: 12,
    steerAngle: 0,
    throttle: -1,
    steer: 0,
    boost: false,
    dt: 0.05,
    kind: 'omega_suv_4x4',
  });
  assert.equal(braking.isBraking, true);
  assert.ok(braking.speed < 12 && braking.speed > 0);
  assert.ok(Math.abs(braking.yaw) < 0.01);

  // From rest, pressing S reverses cleanly with negative speed and preserved heading
  const reversing = stepGroundVehicle({
    x: 0,
    y: 1.2,
    z: 0,
    yaw: 0,
    speed: 0,
    steerAngle: 0,
    throttle: -1,
    steer: 0,
    boost: false,
    dt: 0.05,
    kind: 'omega_m4_coupe',
  });
  assert.ok(reversing.speed < 0);
  assert.ok(reversing.z < 0);
  assert.ok(Math.abs(reversing.yaw) < 0.01);

  // Motorcycle leans into turns
  const motoTurn = stepGroundVehicle({
    x: 0,
    y: 1.2,
    z: 0,
    yaw: 0,
    speed: 16,
    steerAngle: 0,
    throttle: 1,
    steer: 1,
    boost: false,
    dt: 0.05,
    kind: 'aether_moto',
  });
  assert.ok(motoTurn.roll < -0.1);
});

test('aircraft takeoff, watercraft buoyancy, bridge deck support, water swimming, and interactables', () => {
  // Bridge spans the southern river cleanly above water
  const bridgeY = getSupportHeightAt(0, 3.0, 28);
  assert.ok(bridgeY > WATER_LEVEL + 2.5);
  assert.equal(getSurfaceMaterialAt(0, bridgeY, 28), 'wood');

  // Deep river channel away from bridge detects water depth & swimming
  const riverDepth = waterDepthAt(20, 35.5);
  assert.ok(riverDepth > 1.0);
  const swim = evaluateWaterLocomotion({
    x: 20,
    y: WATER_LEVEL - 0.8,
    z: 35.5,
    vy: 0,
    ascendInput: false,
    diveInput: true,
    isMountedOrGliding: false,
    dt: 0.05,
  });
  assert.equal(swim.swimming, true);
  assert.equal(swim.diving, true);

  // Speedboat floats on river water and generates wake
  const boat = stepWatercraft({
    x: 20,
    y: WATER_LEVEL,
    z: 35.5,
    yaw: 0,
    speed: 14,
    throttle: 1,
    steer: 0.5,
    boost: false,
    time: 1.2,
    dt: 0.05,
    kind: 'wave_speedboat',
  });
  assert.equal(boat.isOnWater, true);
  assert.ok(boat.wakeIntensity > 0.4);
  assert.ok(boat.y >= WATER_LEVEL - 0.2);

  // Jet climbs once reaching takeoff speed
  const jet = stepAircraft({
    x: 24,
    y: 2.0,
    z: -26,
    yaw: 0,
    pitch: 0,
    roll: 0,
    speed: 22,
    throttle: 1,
    steer: 0.4,
    climb: 1,
    boost: true,
    dt: 0.05,
    kind: 'storm_jet',
  });
  assert.equal(jet.airborne, true);
  assert.ok(jet.y > 2.0);
  assert.ok(jet.afterburner > 0.5);

  // Universal interactable picks vehicle over distant farm cleanly
  const nearest = resolveNearestInteractable(0, 0, [
    { id: 'farm_1', kind: 'farm', label: 'Wheat', x: 2.1, z: 0, priority: 1 },
    { id: 'veh_1', kind: 'vehicle', label: 'SUV', x: 2.0, z: 0, priority: 3 },
  ]);
  assert.equal(nearest?.id, 'veh_1');

  // Legacy saves unlock new world vehicles cleanly
  const oldSave = createDefaultSave();
  oldSave.unlockedMounts = ['none', 'horse'];
  const migrated = validateAndRecoverSave(oldSave);
  assert.ok(migrated.data.unlockedMounts.includes('omega_suv_4x4'));
  assert.ok(migrated.data.unlockedMounts.includes('storm_jet'));
});

test('weather conditions apply temporary buffs and debuffs to survival vitals', () => {
  const clearMod = getWeatherVitalModifiers('clear');
  const rainMod = getWeatherVitalModifiers('rain');
  const stormMod = getWeatherVitalModifiers('thunderstorm');
  const snowMod = getWeatherVitalModifiers('snow');
  const auroraMod = getWeatherVitalModifiers('aurora');

  assert.equal(clearMod.tone, 'buff');
  assert.ok(clearMod.qiPerSecBonus > 0);
  assert.ok(auroraMod.qiPerSecBonus > clearMod.qiPerSecBonus);
  assert.ok(rainMod.thirstDeltaPerSec > 0);
  assert.ok(stormMod.hungerDrainMult >= 1.4);
  assert.ok(snowMod.tempOffset < -8);

  const baseSave = createDefaultSave();
  baseSave.vitals.hunger = 80;
  baseSave.vitals.thirst = 60;
  baseSave.vitals.stamina = 50;
  baseSave.vitals.qi = 10;

  const clearTick = tickSurvivalVitals(baseSave.vitals, 'verdant', 4, {
    isSprinting: false,
    isMeditating: false,
    nearCampfire: false,
    weather: 'clear',
  });
  const stormTick = tickSurvivalVitals(baseSave.vitals, 'verdant', 4, {
    isSprinting: false,
    isMeditating: false,
    nearCampfire: false,
    weather: 'thunderstorm',
  });
  const rainTick = tickSurvivalVitals(baseSave.vitals, 'verdant', 4, {
    isSprinting: false,
    isMeditating: false,
    nearCampfire: false,
    weather: 'rain',
  });
  const snowTick = tickSurvivalVitals(baseSave.vitals, 'verdant', 4, {
    isSprinting: false,
    isMeditating: false,
    nearCampfire: false,
    weather: 'snow',
  });

  // Clear skies boost Qi regeneration passively
  assert.ok(clearTick.qi > baseSave.vitals.qi);
  // Storm increases hunger drain relative to clear skies
  assert.ok(stormTick.hunger < clearTick.hunger);
  // Rain actively hydrates the player
  assert.ok(rainTick.thirst > baseSave.vitals.thirst);
  // Snow drops body temperature vs clear skies
  assert.ok(snowTick.temperature < clearTick.temperature);
});

test('expanded playable hero roster and diverse world NPC cast load cleanly', () => {
  assert.ok(HERO_PRESET_ROSTER.length >= 6);
  const genders = new Set(HERO_PRESET_ROSTER.map((h) => h.gender));
  assert.ok(genders.has('male') && genders.has('female'));
  for (const hero of HERO_PRESET_ROSTER) {
    assert.ok(hero.name.length > 0);
    assert.ok(hero.heroId && hero.heroId.length > 0);
  }

  assert.ok(NPCS.length >= 14);
  const save = createDefaultSave();
  assert.equal(Object.keys(save.livingWorld.npcAgents).length, NPCS.length);
});

test('2-folder Mobile & Windows export package strictly creates only src/ and assets/ folders', () => {
  const entries = assembleTwoFolderPackageEntries({
    srcFiles: [
      { relPath: 'src/App.tsx', content: Buffer.from('export default function App() { return null; }', 'utf8') },
      { relPath: 'src/game/rules.ts', content: Buffer.from('export const ok = true;', 'utf8') },
    ],
    configFiles: [
      { relPath: 'package.json', content: Buffer.from('{"name":"aetheria"}', 'utf8') },
    ],
    scriptFiles: [
      { relPath: 'scripts/bundle-html5.ts', content: Buffer.from('// bundler', 'utf8') },
    ],
    serverFile: { relPath: 'server.ts', content: Buffer.from('// express server', 'utf8') },
    iconFiles: [
      { relPath: 'public/icon.svg', content: Buffer.from('<svg/>', 'utf8') },
    ],
    standaloneHtml5: Buffer.from('<!doctype html><html><body>Aetheria</body></html>', 'utf8'),
  });

  const topFolders = new Set(entries.map((e) => e.name.split('/')[0]));
  assert.deepEqual(Array.from(topFolders).sort(), ['assets', 'src']);

  const names = new Set(entries.map((e) => e.name));
  assert.ok(names.has('src/App.tsx'));
  assert.ok(names.has('src/game/rules.ts'));
  assert.ok(names.has('src/server.ts'));
  assert.ok(names.has('src/config/package.json'));
  assert.ok(names.has('src/MODDING_ALL_IN_ONE.md'));
  assert.ok(names.has('src/ALL_CODING_AND_MODDING_ONE_FILE.txt'));
  assert.ok(names.has('assets/Aetheria-Project-Omega-Full-Game.html'));
  assert.ok(names.has('assets/PLAY_ON_WINDOWS.bat'));
  assert.ok(names.has('assets/PLAY_ON_MOBILE_GUIDE.txt'));
  assert.ok(names.has('assets/icons/icon.svg'));

  const oneFile = buildAllInOneSourceText([
    { relPath: 'src/App.tsx', content: 'export default function App() {}' },
  ]);
  assert.ok(oneFile.includes('FILE: src/App.tsx'));
});

test('universal TV remote normalization, spatial D-Pad focus, and itch.io root bundle work cleanly', () => {
  // Samsung Tizen Back (10009), LG webOS Back (461), Android TV Back (4) & DPAD_CENTER (23)
  assert.equal(normalizeTvRemoteKey({ keyCode: 10009 }), 'Backspace');
  assert.equal(normalizeTvRemoteKey({ keyCode: 461 }), 'Backspace');
  assert.equal(normalizeTvRemoteKey({ keyCode: 4 }), 'Backspace');
  assert.equal(normalizeTvRemoteKey({ keyCode: 23 }), 'Enter');

  // Smart TV Color Keys, Media Keys, Channel Up/Down & Digits
  assert.equal(normalizeTvRemoteKey({ keyCode: 403 }), 'ColorF0Red');
  assert.equal(normalizeTvRemoteKey({ keyCode: 404 }), 'ColorF1Green');
  assert.equal(normalizeTvRemoteKey({ keyCode: 405 }), 'ColorF2Yellow');
  assert.equal(normalizeTvRemoteKey({ keyCode: 406 }), 'ColorF3Blue');
  assert.equal(normalizeTvRemoteKey({ keyCode: 179 }), 'MediaPlayPause');
  assert.equal(normalizeTvRemoteKey({ keyCode: 427 }), 'ChannelUp');
  assert.equal(normalizeTvRemoteKey({ code: 'Digit5', key: '5' }), 'Digit5');
  assert.equal(formatShortTvKeyLabel('Digit8'), 'Num 8');
  assert.equal(formatShortTvKeyLabel('ChannelUp'), 'Ch+');
  assert.equal(formatShortTvKeyLabel('ColorF1Green'), 'Green');

  // Action resolution with custom adjusted bindings
  const bindings = createDefaultTvBindings('smart_tv_color');
  assert.equal(resolveTvActionForKey('ColorF3Blue', bindings), 'jump');
  bindings.jump = 'Digit9';
  assert.equal(resolveTvActionForKey('Digit9', bindings), 'jump');

  // 2D spatial focus geometry navigates grid cleanly
  const btns = [
    { id: 'a', left: 20, top: 20, width: 100, height: 40 },
    { id: 'b', left: 160, top: 20, width: 100, height: 40 },
    { id: 'c', left: 20, top: 100, width: 100, height: 40 },
  ];
  assert.equal(findNextSpatialFocusable(btns[0], btns, 'right')?.id, 'b');
  assert.equal(findNextSpatialFocusable(btns[0], btns, 'down')?.id, 'c');
  assert.equal(findNextSpatialFocusable(btns[1], btns, 'left')?.id, 'a');

  // Save recovery preserves custom TV remote settings & bindings
  const customSave = createDefaultSave();
  customSave.settings.tvMode = true;
  customSave.settings.tvRemotePreset = 'numpad_tv';
  customSave.settings.tvBindings = { ...createDefaultTvBindings('numpad_tv'), attack: 'ColorF0Red' };
  const recovered = validateAndRecoverSave(customSave);
  assert.equal(recovered.data.settings.tvMode, true);
  assert.equal(recovered.data.settings.tvRemotePreset, 'numpad_tv');
  assert.equal(recovered.data.settings.tvBindings?.attack, 'ColorF0Red');

  // itch.io bundle places index.html directly at root of archive
  const itchEntries = assembleItchIoBundleEntries({
    standaloneHtml5: Buffer.from('<!doctype html><html><body>Game</body></html>', 'utf8'),
    iconFiles: [{ relPath: 'public/icon.svg', content: Buffer.from('<svg/>', 'utf8') }],
  });
  const itchNames = new Set(itchEntries.map((e) => e.name));
  assert.ok(itchNames.has('index.html'));
  assert.ok(itchNames.has('ITCH_IO_PUBLISHING_STEPS.txt'));
  assert.ok(itchNames.has('assets/icons/icon.svg'));
});





