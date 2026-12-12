const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('whipBridge', {
  onPlayScene: (callback) => {
    ipcRenderer.on('play-scene', (event, payload) => callback(payload));
  },
  sceneFinished: () => {
    ipcRenderer.send('scene-finished');
  },
  reportPerformance: (summary) => {
    ipcRenderer.send('scene-performance', summary);
  }
});
