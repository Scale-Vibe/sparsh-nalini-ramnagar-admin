/* Sparsh Clinic System — Dedicated Root Service Worker (FCM HTTP v1 DATA-ONLY)
 * Place this file at the root of EACH repo alongside index.html and sparshwhite.png.
 * Do NOT mix with firebase-messaging-sw.js on the same scope.
 */
self.addEventListener("install", function (event) {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", function (event) {
  if (!event.data) return;
  var payload = {};
  try {
    payload = event.data.json() || {};
  } catch (e) {
    payload = { data: { title: "स्पर्श क्लिनिक", body: event.data.text() || "नया अपडेट देखने के लिए ऐप खोलें।" } };
  }
  var d = payload.data || payload;
  var title = d.title || "स्पर्श क्लिनिक";
  var body = d.body || "नया अपडेट देखने के लिए ऐप खोलें।";
  var tag = d.tag || (d.type || "sparsh") + "-" + Date.now();
  var targetUrl = d.url || "./";
  var options = {
    body: body,
    icon: d.icon || "./sparshwhite.png",
    badge: d.badge || "./sparshwhite.png",
    tag: tag,
    renotify: false,
    requireInteraction: d.type === "queue_now",
    data: { url: targetUrl, type: d.type || "" }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  var rawUrl = (event.notification.data && event.notification.data.url) || "./";
  var scopeUrl = self.registration.scope || self.location.origin + "/";
  var dest = rawUrl.indexOf("http") === 0 ? rawUrl : (scopeUrl.replace(/\/$/, "") + "/" + rawUrl.replace(/^\.?\//, ""));
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        var client = list[i];
        if (client.url.indexOf(scopeUrl) === 0 && "focus" in client) {
          if (rawUrl.indexOf("#") === 0) client.postMessage({ type: "sparsh:navigate", hash: rawUrl });
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(dest);
    })
  );
});
