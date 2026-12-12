// Connects the app (main process) to the scene engine.
(function () {
  const canvas = document.getElementById('scene-canvas');
  window.Whip.engine.init(canvas);
  window.whipBridge.onPlayScene((request) => {
    window.Whip.engine.play(request, () => {
      window.whipBridge.sceneFinished();
    }, (summary) => {
      window.whipBridge.reportPerformance(summary);
    });
  });
})();
