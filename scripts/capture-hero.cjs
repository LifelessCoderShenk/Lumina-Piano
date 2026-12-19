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
    if (['elise', 'pool'].includes(process.env.LUMINA_PLAYTHROUGH)) url.searchParams.set('playthrough', process.env.LUMINA_PLAYTHROUGH);
    const clip = process.env.LUMINA_CLIP;
    if (clip) {
      if (!/^[a-z0-9-]{1,64}$/.test(clip)) throw new Error('Use a lowercase clip ID with letters, digits and hyphens.');
      url.searchParams.set('clip', clip);
    }
    if (process.env.LUMINA_STUDY === '1') url.searchParams.set('study', '1');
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
        const target = clip ? 'clip-' + clip : url.searchParams.has('study') ? 'study' : ['elise','joy','bells'].includes(lesson) ? 'lesson-' + lesson :
          url.searchParams.has('playthrough') ? url.searchParams.get('playthrough') + '-master' : null;
        if (target) {
          await require('node:fs/promises').copyFile(path.join(directory, 'workflow-performance.mp4'), path.join(directory, target + '.mp4'));
        }
        console.log('HERO_EXPORT_PASS');
        app.quit();
        return;
      }
      if (/Error/.test(status) || await win.webContents.executeJavaScript("!document.querySelector('#render-capture').disabled")) throw new Error(status);
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    throw new Error('Hero export timed out');
  } catch (error) { console.error(error); app.exit(1); }
});
