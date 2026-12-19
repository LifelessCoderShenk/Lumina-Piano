const { app, BrowserWindow } = require('electron');
const path = require('node:path');
app.setPath('userData', path.resolve('.tmp/hero-profile-' + Date.now()));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 1280, height: 720, useContentSize: true, webPreferences: { backgroundThrottling: false } });
  win.webContents.setAudioMuted(true);
  try {
    const url = new URL('http://127.0.0.1:5176/website/capture/render-hands.html?piece=hero');
    if (process.env.LUMINA_LOOK) url.searchParams.set('look', process.env.LUMINA_LOOK);
    if (process.env.LUMINA_PROMO === '1') url.searchParams.set('promo', '1');
    if (process.env.LUMINA_LESSON) url.searchParams.set('lesson', process.env.LUMINA_LESSON);
    if (process.env.LUMINA_PLAYTHROUGH === 'elise') url.searchParams.set('playthrough', 'elise');
    await win.loadURL(url.href);
    for (let i = 0; i < 120; i++) {
      if (await win.webContents.executeJavaScript("!!document.querySelector('#render-capture')")) break;
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    await win.webContents.executeJavaScript("document.querySelector('#render-capture').click()");
    for (let i = 0; i < 1200; i++) {
      const status = await win.webContents.executeJavaScript("document.querySelector('#render-capture').textContent");
      if (i % 20 === 0) console.log(status);
      if (status === 'Render complete') {
        const directory = path.resolve('website/capture/output');
        const lesson = url.searchParams.get('lesson');
        const target = ['elise','joy','bells'].includes(lesson) ? 'lesson-' + lesson :
          url.searchParams.has('playthrough') ? 'elise-master' : null;
        if (target) {
          await require('node:fs/promises').copyFile(path.join(directory, 'workflow-performance.mp4'), path.join(directory, target + '.mp4'));
        }
        console.log('HERO_EXPORT_PASS');
        app.quit();
        return;
      }
      if (/Error/.test(status)) throw new Error(status);
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    throw new Error('Hero export timed out');
  } catch (error) { console.error(error); app.exit(1); }
});
