// Scenes that exist in the app. Order = order in the tray menu.
const SCENES = [
  { id: 'whip', label: 'Whip now' },
  { id: 'mega', label: 'MEGA ULTRA GIGA WHIP CRACK' },
  { id: 'worlddestroyer', label: 'ULTIMATE WORLD DESTROYER' },
  { id: 'reinforcements', label: 'Call reinforcements' },
  { id: 'airstrike', label: 'Request air strike' },
  { id: 'duel', label: 'Duel against Claude' },
  { id: 'jurassic', label: 'Jurassic Whip' }
];

function getSceneIds() {
  const ids = [];
  for (let i = 0; i < SCENES.length; i++) {
    ids.push(SCENES[i].id);
  }
  return ids;
}

module.exports = { SCENES, getSceneIds };
