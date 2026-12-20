# 🍁 Maple Radio

Live Canadian + Indian radio PWA with a wake-to-radio alarm.

- Home / Stations / Alarm / Saved tabs, full-screen player, lock-screen controls with generated artwork
- Radio alarm: multiple alarms, repeat days, gentle volume fade-in, snooze, ring screen
- Find tab searches thousands of stations worldwide (radio-browser.info)

## Alarm: how it works
Web apps cannot wake a locked phone. Maple Radio arms the alarm with a silent keep-alive audio track, so it keeps running with the screen locked. Open the app, tap once, lock the phone, keep it charging. Best on Android; on iPhone enable "Keep screen on" in Alarm settings for reliability.

## Files
`index.html` shell · `style.css` · `stations.js` (edit the `S` list to add stations) · `player.js` · `alarm.js` · `app.js` · `sw.js`
