/* LITA X MUSIC — community catalogue, no leaderboard. */
(function(){
  'use strict';
  var host=document.getElementById('view-home'); if(!host)return;
  var client=null, channel=null, active=false, queued=false, timer=null, tracksById=new Map();
  var icon='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  var note='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M9 18V5l12-2v13"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="18" cy="16" rx="3" ry="2"/></svg>';
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function image(url,cls){var safe='';try{var u=new URL(url,location.href);if(url && (u.protocol==='https:' || u.origin===location.origin))safe=u.href;}catch(e){}return '<div class="hc-art '+cls+'">'+note+(safe?'<img loading="lazy" decoding="async" alt="" src="'+esc(safe)+'">':'')+'</div>';}
  function section(id,title,link,body){return '<section class="hc-section" id="'+id+'"><div class="hc-head"><h2>'+title+'</h2>'+(link?'<a href="'+link+'">Lihat semua</a>':'')+'</div>'+body+'</section>';}
  function state(msg,retry){return '<div class="home-state" role="status">'+msg+(retry?' <button type="button" data-hc-retry>Cuba semula</button>':'')+'</div>';}
  function rail(cards){return '<div class="hc-rail">'+cards.join('')+'</div>';}
  function track(t,i){return '<article class="hc-tile" style="--i:'+Math.min(i,8)+'">'+image(t.cover_url,'hc-cover')+'<button type="button" class="hc-play" data-hc-play="'+esc(t.id)+'" aria-label="Main '+esc(t.title)+'">'+icon+'</button><strong class="hc-name">'+esc(t.title)+'</strong><span class="hc-muted">'+esc(t.artist_name||'')+'</span></article>';}
  function artist(p,i){return '<a class="hc-tile hc-artist" style="--i:'+Math.min(i,8)+'" href="/music/u-'+encodeURIComponent(p.username)+'">'+image(p.avatar_url,'hc-avatar')+'<div class="hc-name-row"><strong class="hc-name">'+esc(p.display_name||p.username)+'</strong><span class="hc-badges" data-badges-inline="'+esc(p.user_id||p.id)+'"></span></div><span class="hc-muted">@'+esc(p.username)+'</span></a>';}
  function mount(){var wrap=host.querySelector('#hc-community');if(!wrap){wrap=document.createElement('div');wrap.id='hc-community';wrap.innerHTML=state('Memuatkan komuniti…',false);host.appendChild(wrap);}return wrap;}
  function getClient(){if(window.MalzAuth&&window.MalzAuth.client)return window.MalzAuth.client;if(client)return client;if(window.supabase&&window.MALZ_SB_URL&&window.MALZ_SB_ANON)client=window.supabase.createClient(window.MALZ_SB_URL,window.MALZ_SB_ANON);return client;}
  async function safe(q){try{var r=await q;return r&&Array.isArray(r.data)&&!r.error?{data:r.data}:{error:true,data:[]};}catch(e){return {error:true,data:[]};}}
  async function load(){
    if(active){queued=true;return;}active=true;var wrap=mount();
    try{var c=getClient();if(!c){wrap.innerHTML=state('Komuniti belum dapat dimuatkan.',true);return;}
      var results=await Promise.all([
        safe(c.from('tracks').select('id,title,artist_name,cover_url,duration_seconds,user_id,created_at').eq('visibility','public').eq('status','published').order('created_at',{ascending:false}).limit(24)),
        safe(c.from('profiles').select('id,username,display_name,avatar_url,created_at').eq('is_public',true).eq('show_in_global',true).order('created_at',{ascending:false}).limit(12))
      ]);
      var recent=results[0], joined=results[1]; tracksById=new Map(recent.data.map(t=>[String(t.id),t]));
      var html=section('hc-latest','Community Releases',null,recent.error?state('Gagal memuatkan lagu komuniti.',true):recent.data.length?rail(recent.data.map(track)):'<div class="hc-empty"><div class="hc-empty-icon">'+note+'</div><div><h3>Jadikan muzik anda didengari</h3><p>Belum ada lagu komuniti diterbitkan.</p><a class="hc-cta" href="/music/studio/upload/">Upload Music</a></div></div>');
      var members=new Map(); joined.data.forEach(p=>{if(p.username&&!members.has(p.username))members.set(p.username,p);});
      html+=section('hc-discover','Discover Artists',null,members.size?rail(Array.from(members.values()).map(artist)):state(joined.error?'Gagal memuatkan artis.':'Belum ada artis publik.',joined.error));
      wrap=mount();wrap.innerHTML=html;
      wrap.querySelectorAll('img').forEach(img=>img.addEventListener('error',()=>img.remove(),{once:true}));
      if(window.MalzBadges&&typeof MalzBadges.fillInline==='function')try{await MalzBadges.fillInline(wrap);}catch(e){}
      if(!channel&&c.channel){try{channel=c.channel('malz-home-community-r1').on('postgres_changes',{event:'*',schema:'public',table:'tracks'},schedule).on('postgres_changes',{event:'*',schema:'public',table:'profiles'},schedule).subscribe();}catch(e){channel=null;}}
    }catch(e){mount().innerHTML=state('Komuniti gagal dimuatkan.',true);}finally{active=false;if(queued){queued=false;schedule();}}
  }
  function schedule(){clearTimeout(timer);timer=setTimeout(load,180);}
  host.addEventListener('click',function(e){var retry=e.target.closest('[data-hc-retry]');if(retry){load();return;}var btn=e.target.closest('[data-hc-play]');if(!btn)return;var t=tracksById.get(btn.dataset.hcPlay);if(!t||!window.Player||!Player.playIndex){if(window.App&&App.toast)App.toast('Player belum tersedia. Cuba semula.');return;}var list=Array.from(tracksById.values()).map(x=>({id:x.id,videoId:x.id,provider:'community',title:x.title,artist:x.artist_name,cover:x.cover_url,duration:x.duration_seconds}));Player.playIndex(list,list.findIndex(x=>x.id===t.id),'community');});
  function start(){if(!host.querySelector('#home-rows')&&window.Home&&getComputedStyle(host).display!=='none')Home.render();load();new MutationObserver(()=>{if(!host.querySelector('#hc-community')&&host.querySelector('#home-rows'))schedule();}).observe(host,{childList:true});}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
  document.addEventListener('malzauthready',schedule);
  window.addEventListener('pageshow',e=>{if(e.persisted)schedule();});
})();
