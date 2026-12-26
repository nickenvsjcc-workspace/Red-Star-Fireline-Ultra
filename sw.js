/* 赤星火線 service worker
   網路優先：有網路時每次都抓最新版，所以「安裝到桌面」的遊戲和網頁永遠是同一個版本；
   沒有網路時才用上次存下來的快取，讓桌面版也能離線打開。
   世界排位（Firebase）和線上對戰（PeerJS）是別的網站，不經過這裡。 */
var CACHE='rsfu-cache-153',MEDIA='rsfu-media-2';   /* v4.2.3 Ultra 的快取名稱改成 rsfu- 開頭，跟大屏版（rsf-）分開：同一個網域的快取是共用的，以前兩個版本更新時會互相刪掉對方的快取 */   /* 開頭動畫和音樂另外存，換版本時不用重新下載（v3.1 影片重新編碼，所以換成 media-2 重新下載一次） */
var CORE=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./apple-touch-icon.png'];
self.addEventListener('install',function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(CORE);}).catch(function(){}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return /^rsfu-/.test(k)&&k!==CACHE&&k!==MEDIA;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));
});
self.addEventListener('fetch',function(e){
  var r=e.request;if(r.method!=='GET')return;
  var u=new URL(r.url);if(u.origin!==self.location.origin||/ai-ack\.json$/.test(u.pathname))return;
  var js=u.pathname.match(/\/js\/([a-z]+\d*)-[0-9a-f]{10}\.js$/);
  if(js||/\.(mp4|m4a|bin)$|\/pt\/[a-z0-9]+\.webp$/i.test(u.pathname)){   /* 影片、音樂、圖、程式：先用存好的，沒有才下載（換圖要換檔名；程式的檔名帶內容編號，內容變了檔名就變） */
    if(r.headers.has('range'))return;
    e.respondWith(caches.open(MEDIA).then(function(c){return c.match(r.url).then(function(m){return m||fetch(r.url).then(function(res){if(res&&res.ok){c.put(r.url,res.clone());if(js)c.keys().then(function(ks){ks.forEach(function(k){var o=k.url.match(/\/js\/([a-z]+\d*)-[0-9a-f]{10}\.js$/);if(o&&o[1]===js[1]&&k.url!==r.url)c.delete(k);});});}return res;});});}));
    return;
  }
  e.respondWith(
    fetch(new Request(r.url,{cache:'no-store',credentials:'same-origin'})).then(function(res){
      if(res&&res.ok){var cp=res.clone();caches.open(CACHE).then(function(c){c.put(r,cp);});}
      return res;
    }).catch(function(){
      return caches.match(r).then(function(m){
        if(m)return m;
        if(r.mode==='navigate')return caches.match('./index.html').then(function(m2){return m2||caches.match('./');});
        return Response.error();
      });
    })
  );
});
