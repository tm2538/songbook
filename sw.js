JS
now
// sw.js — keeps a copy of the app on the phone so it works offline.
// When you change any file, change the version number below so phones get the update.
// ("reload" makes sure it downloads fresh files, not old ones the browser kept.)
const CACHE = "songbook-v1.0.2";
const FILES = [
  "./",
  "index.html",
  "style.css",
  "manifest.webmanifest",
  "js/db.js",
  "js/chords.js",
  "js/recorder.js",
  "js/app.js",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png"
];
 
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
 
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
 
// App files come from the phone's copy first; anything else goes to the internet.
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== location.origin) return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((hit) => hit || fetch(event.request))
  );
});
 

i recorderd a voice recording clip. when i'm playing back it only plays first few seconds and stops. what's wrong? i tried 3 recordings

27m ago

First I'll look at how the app records and saves clips on iPhone to find what cuts them off.

Switch voice clips to iPhone-friendly WAV recording?

A
Yes, make the fix
I finish the fix and send you 2 files with short steps to upload them to GitHub and refresh the app.

I'm fairly sure the problem is the iPhone's recording format, not you or your phone. The app saves clips in the iPhone's built-in format, which gets written in small pieces, and when the iPhone plays one back it can stop after the first piece. I couldn't test on a real iPhone, so that last part is my best explanation from how the code works and what other developers report, not something I confirmed.

The fix is to save clips as plain WAV files, which iPhones always play to the end. A draft is ready, and an 8-second test clip played back fully (in a desktop browser). The 3 clips you already made will still cut off, so delete them and record new ones after the update.

26m ago

no i recorderd on the mac. how come i don't see added songs on iphone?

24m ago

Recording on the Mac doesn't change the fix. If you used Safari on the Mac, it records in the same Apple format as the iPhone and has the same cut-off problem. The WAV fix works in any browser, so it covers the Mac too. Which browser did you use on the Mac? That would help me confirm the cause.

About your songs not showing on the iPhone: the app stores everything only on the device you're using, so the Mac and the iPhone each have their own copy, and they don't sync. To move songs over, tap Save backup (under the song list) on the Mac. Then send that file to your iPhone, for example with AirDrop, and tap Restore backup there. Be careful: restoring replaces everything on the iPhone, so anything added only on the iPhone would be lost.

23m ago

i used safari

23m ago

Thanks, Safari fits the cause I described, and the WAV fix covers it. Once you OK the fix on the card above, I'll send you the 2 files and the steps to upload them.

23m ago

yes go ahead with the wav fix

20m ago

The fix is ready. These are the 2 files to upload: recorder.js and sw.js. Download both to your Mac first.

Upload to GitHub (on the Mac)

Open github.com and go to your songbook repo.
Click the js folder, then Add file → Upload files. Drag in recorder.js and click Commit changes.
Go back to the main page of the repo (click songbook at the top). Click Add file → Upload files, drag in sw.js, and click Commit changes.
Wait about 2 minutes for the site to update.

Refresh the app

Mac: open the app in Safari and reload it 2 times.
iPhone: swipe the app closed, then open it again. Do that 2 times.

Then delete your 3 old clips and record a new one. Let me know if it plays all the way through.

js

recorder.js

js

sw.js

20m ago

i couldn't drag the files. i opened the original recorder.js and sw.js and pasted the new version. this should work right?

same thing, it gets cut off

5m ago

Add a version label and fix the app picking up old files?

A
Yes, send the 3 files
You paste 3 files on GitHub (app.js, recorder.js, sw.js), wait 10 minutes, then check that the songs list shows App version 1.0.2.

Pasting the files was fine. My guess is the app is still running the old recorder. GitHub and Safari both keep old copies of files for about 10 minutes, and the app likely saved those old copies under the new version number. The new files make it always download fresh copies, and they add an App version line under Backup, so you can see which version is running.

Can you also send me your site address (it ends in github.io/songbook)? Then I can check that GitHub is serving the new files.

3m ago

update your memory - do not appologize to me

https://tm2538.github.io/songbook/#/song/mxicqha0ib5t5

2m ago

I checked your GitHub repo, and both pasted files are there and correct. So your upload worked. The app was most likely still running the old recorder it had saved earlier.

When you're ready, tap Yes on the card above and I'll send the steps for the 3 files. After that, the App version line under Backup will show 1.0.2 when the new version is running.

2m ago

yes

1m ago

Find why clips stop after a few seconds

Prepare the WAV fix

Give you the files and upload steps

Find why the update didn't show up

Version label + cache fix, files sent

Check your site serves the new files

Here are the files. Your recorder.js is already correct, so you only need to paste 2: app.js and sw.js.

On github.com, open your songbook repo, then the js folder, then app.js.
Click the pencil icon. Select everything (Cmd+A), paste the new app.js (Cmd+V), and click Commit changes.
Do the same for sw.js, which is on the main page of the repo.
Wait 10 full minutes. This step matters.
Mac: reload the app in Safari 2 times. iPhone: swipe the app closed and open it again, 2 times.
Scroll to the bottom of the songs list. Under Backup, it should say App version 1.0.2.
Record a new clip and play it.

Tell me which version it shows if the clip still cuts off.

js

app.js

js

sw.js

now


