MORROW — WATER TRACKER + DAILY CHECK-IN UPDATE

This is the complete Morrow web app / installable PWA, based on the latest heart-icon and date-navigation build, with the new daily water tracker and personal check-in added.

WHAT'S INCLUDED
- Today dashboard with calorie summary and the existing food, meal plan, movement and body tracking sections.
- Date navigation: previous day, next day and calendar date picker. Daily food, movement, water and check-ins follow the selected date.
- Food journal with meal breakdown, calorie totals, add/remove food entries and editable daily calorie goal.
- Meal planning and a saved shopping list.
- Movement/activity logging by selected date.
- Fortnightly weigh-in history, weight progress chart and body measurements.
- Visual water tracker with tappable illustrated glasses, 250 mL increments, add/undo controls, editable daily goal and progress indicator.
- Daily check-in for mood, energy, sleep and optional notes. Check-ins can be revisited and edited by changing the selected date.
- Soft blush, mauve and cream styling, larger bottom navigation and the restored heart app icon.
- PWA manifest, service worker and iPhone Home Screen icon assets.

DATA / PRIVACY
Food, movement, goals, measurements, weigh-ins, water logs and daily check-ins are stored in this browser/device's local storage. The app does not send this information to a server and does not currently sync between devices. Clearing browser/site data may remove locally stored app data, so keep your own backup if the information is important.

GITHUB / NETLIFY UPDATE
1. Download and unzip this project.
2. Open your existing Morrow GitHub repository.
3. Upload/replace the files from this ZIP at the repository root (index.html, app.js, style.css, manifest.json, sw.js and the icon files). Do not put them inside an extra nested folder.
4. Commit the changes and wait for Netlify to finish deploying.
5. Reopen the app. The service-worker cache version has been updated to v7 so the new files can replace the older cached version.
6. If the old version still appears, fully close the browser tab and reopen the site. If the iPhone Home Screen icon is stale, remove the old shortcut and add the site to the Home Screen again from Safari.

NOTE
This is a static web app/PWA. It can be hosted on GitHub Pages or Netlify. It is not a native iOS App Store package. The existing local data on your device is not intentionally cleared by this update, but this ZIP itself cannot contain data stored privately in your browser.
