(function(){
  // Nav scroll state
  var nav = document.getElementById('topnav');
  function onScroll(){ nav.classList.toggle('scrolled', window.scrollY > 24); }
  window.addEventListener('scroll', onScroll, {passive:true}); onScroll();

  // Full-screen mobile menu
  var btn = document.getElementById('menuBtn'),
      menu = document.getElementById('mobileMenu'),
      closeBtn = document.getElementById('menuClose');
  function setMenu(open){
    menu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if(open){ closeBtn.focus(); } else { btn.focus(); }
  }
  btn.addEventListener('click', function(){ setMenu(true); });
  closeBtn.addEventListener('click', function(){ setMenu(false); });
  menu.querySelectorAll('a').forEach(function(a){
    a.addEventListener('click', function(){
      menu.hidden = true;
      document.body.classList.remove('menu-open');
      btn.setAttribute('aria-expanded','false');
    });
  });
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape' && !menu.hidden){ setMenu(false); }
  });

  // Marquee: duplicate track for seamless loop
  var track = document.getElementById('marqueeTrack');
  track.innerHTML += track.innerHTML;

  // Teachings topic filter
  var filterBtns = document.querySelectorAll('#teachFilters .filter-chip');
  var cards = document.querySelectorAll('#teachGrid .teach-card');
  var status = document.getElementById('teachStatus');
  var labels = {
    'all':'Showing the full journey',
    'holy-spirit':'The Holy Spirit',
    'prayer':'Spirit of Prayer',
    'dreams':'Dreams & Vision',
    'knower':'The Knower / Prophetic'
  };
  filterBtns.forEach(function(b){
    b.addEventListener('click', function(){
      var f = b.getAttribute('data-filter');
      filterBtns.forEach(function(x){
        var on = x === b;
        x.classList.toggle('active', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      var shown = 0;
      cards.forEach(function(card){
        var topics = (card.getAttribute('data-topics') || '').split(' ');
        var show = f === 'all' || topics.indexOf(f) !== -1;
        card.hidden = !show;
        if(show){ shown++; }
      });
      status.textContent = labels[f] + ' — ' + shown + (shown === 1 ? ' chapter.' : ' chapters.');
    });
  });

  // Spheres interactive
  var spheres = [
    {n:'01', name:'Religion', short:'Faith & Ministry', text:'Carrying light in faith and ministry — serving God and His people with truth, humility, and a life that preaches before words do.'},
    {n:'02', name:'Finance / Business', short:'Marketplace', text:'Carrying light in business and finance — building with integrity, excellence, and generosity, and proving that God’s ways work in the marketplace.'},
    {n:'03', name:'Government / Military', short:'Public Service', text:'Carrying light in government and public service — standing for justice, order, and righteousness wherever decisions shape people’s lives.'},
    {n:'04', name:'Family / Relationships', short:'Home & Heart', text:'Carrying light at home — building families and relationships on Christ, where the first and deepest discipleship happens.'},
    {n:'05', name:'Arts / Entertainment', short:'Creativity', text:'Carrying light through creativity — art, music, and entertainment that lift hearts and point people to beauty and truth.'},
    {n:'06', name:'Media', short:'Voice & Story', text:'Carrying light in media — telling true stories, shaping culture with honest voices, and filling the airwaves with hope.'},
    {n:'07', name:'Education', short:'Teaching & Learning', text:'Carrying light in education — teaching and raising the next generation with wisdom, character, and knowledge rooted in truth.'}
  ];
  var icons = [
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 3v18M7 8h10"/></svg>',
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/></svg>',
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M4 21V10m4 11V10m4 11V10m4 11V10m4 11V10M2 10l10-6 10 6H2Z"/></svg>',
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M12 20s-3.2-2-3.2-4.4A1.9 1.9 0 0 1 12 14a1.9 1.9 0 0 1 3.2 1.6C15.2 18 12 20 12 20Z"/></svg>',
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3a4.5 4.5 0 0 1 0 9 4.5 4.5 0 0 0 0 9"/></svg>',
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11a8 8 0 0 1 16 0"/><path d="M3 11v3a2 2 0 0 0 2 2h1v-7H5a2 2 0 0 0-2 2Zm18 0a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2v-3Z"/><path d="M19 16v2a3 3 0 0 1-3 3h-3"/></svg>',
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 9 12 4 2 9l10 5 10-5Z"/><path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5M22 9v5"/></svg>'
  ];
  var grid = document.getElementById('sphereGrid');
  var sdNum = document.getElementById('sdNum'), sdTitle = document.getElementById('sdTitle'), sdText = document.getElementById('sdText');
  spheres.forEach(function(s, i){
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'sphere-btn' + (i===0 ? ' active' : '');
    b.setAttribute('role','tab'); b.setAttribute('aria-selected', i===0 ? 'true' : 'false');
    b.innerHTML = '<span class="s-ico">' + icons[i] + '</span><span><strong>' + s.name + '</strong><br><small>' + s.short + '</small></span>';
    b.addEventListener('click', function(){
      grid.querySelectorAll('.sphere-btn').forEach(function(x){ x.classList.remove('active'); x.setAttribute('aria-selected','false'); });
      b.classList.add('active'); b.setAttribute('aria-selected','true');
      sdNum.textContent = s.n; sdTitle.textContent = s.name; sdText.textContent = s.text;
    });
    grid.appendChild(b);
  });

  // Private prayer request form -> /api/prayer-requests (admins read in /admin)
  (function(){
    var form = document.getElementById('prayerRequestForm');
    if(!form){ return; }
    var text = document.getElementById('prayerText');
    var count = document.getElementById('prayerCount');
    var status = document.getElementById('prayerStatus');
    var submit = document.getElementById('prayerSubmit');
    function updateCount(){ if(count && text){ count.textContent = String(text.value.length); } }
    if(text){ text.addEventListener('input', updateCount); updateCount(); }
    form.addEventListener('submit', function(event){
      event.preventDefault();
      var request = text ? text.value.trim() : '';
      if(request.length < 10){
        status.textContent = 'Please write a little more about your prayer request.';
        status.className = 'form-status err';
        if(text){ text.focus(); }
        return;
      }
      var share = form.querySelector('input[name="share"]:checked');
      var payload = {
        name: document.getElementById('prayerName').value.trim(),
        phone: document.getElementById('prayerPhone').value.trim(),
        category: document.getElementById('prayerCategory').value,
        request: request,
        share: share ? share.value : 'admins',
        website: document.getElementById('prayerWebsite').value
      };
      submit.disabled = true;
      submit.textContent = 'Sending…';
      status.textContent = '';
      status.className = 'form-status';
      fetch('/api/prayer-requests', {
        method: 'POST',
        headers: {'Content-Type':'application/json', 'Accept':'application/json'},
        body: JSON.stringify(payload)
      }).then(function(res){
        return res.json().catch(function(){ return {}; }).then(function(data){
          if(!res.ok){ throw new Error(data.error || 'Your request could not be sent. Please try again.'); }
          return data;
        });
      }).then(function(){
        form.reset();
        updateCount();
        status.textContent = 'Received. Thank you for trusting us — the family will stand with you in prayer. 🙏';
        status.className = 'form-status ok';
      }).catch(function(error){
        status.textContent = error.message || 'Your request could not be sent. Please try again.';
        status.className = 'form-status err';
      }).finally(function(){
        submit.disabled = false;
        submit.textContent = 'Send prayer request';
      });
    });
  })();

  // Love Culture countdown: counts to 1 February (the gathering month).
  // Exact gathering dates remain admin-announced through family channels.
  (function(){
    var label = document.getElementById('loveCountdownLabel');
    var note = document.getElementById('loveCountdownNote');
    var daysEl = document.getElementById('loveDays');
    var hoursEl = document.getElementById('loveHours');
    var minutesEl = document.getElementById('loveMinutes');
    var secondsEl = document.getElementById('loveSeconds');
    if(!label || !daysEl || !hoursEl || !minutesEl || !secondsEl){ return; }
    function pad(n){ return String(n).padStart(2, '0'); }
    function tick(){
      var now = new Date();
      if(now.getMonth() === 1){
        label.textContent = 'Love Culture is here';
        daysEl.textContent = '00'; hoursEl.textContent = '00';
        minutesEl.textContent = '00'; secondsEl.textContent = '00';
        if(note){ note.textContent = 'It is February — Love Culture season. Exact gathering dates and details are shared through the family channels.'; }
        return;
      }
      var target = new Date(now.getFullYear(), 1, 1, 0, 0, 0, 0);
      if(now > target){ target = new Date(now.getFullYear() + 1, 1, 1, 0, 0, 0, 0); }
      label.textContent = 'Countdown to February ' + target.getFullYear();
      var diff = Math.max(0, target - now);
      var totalSeconds = Math.floor(diff / 1000);
      var days = Math.floor(totalSeconds / 86400);
      var hours = Math.floor((totalSeconds % 86400) / 3600);
      var minutes = Math.floor((totalSeconds % 3600) / 60);
      var seconds = totalSeconds % 60;
      daysEl.textContent = String(days);
      hoursEl.textContent = pad(hours);
      minutesEl.textContent = pad(minutes);
      secondsEl.textContent = pad(seconds);
    }
    tick();
    setInterval(tick, 1000);
  })();
})();

(function(){
  // Admin-editable content. On the live site /api/content returns the JSON
  // admins save from /admin; anywhere it is missing (preview, offline),
  // the built-in defaults already on the page simply stay.
  function str(v){ return typeof v === 'string' ? v.trim() : ''; }
  function safeUrl(v){
    var u = str(v);
    if(!u){ return ''; }
    try{
      var parsed = new URL(u);
      return (parsed.protocol === 'http:' || parsed.protocol === 'https:') ? parsed.href : '';
    }catch(e){ return ''; }
  }
  function setText(id, value){
    var el = document.getElementById(id);
    if(el && value){ el.textContent = value; }
    return el;
  }
  function setNote(id, value){
    var el = document.getElementById(id);
    if(!el){ return; }
    if(value){ el.textContent = value; el.hidden = false; }
    else{ el.textContent = ''; el.hidden = true; }
  }
  function syncBannerHeight(){
    var banner = document.getElementById('announcementBanner');
    var h = (banner && !banner.hidden) ? banner.offsetHeight : 0;
    document.documentElement.style.setProperty('--banner-h', h + 'px');
  }

  function applyContent(content){
    if(!content || typeof content !== 'object'){ return; }

    // Announcement banner
    var ann = content.announcement || {};
    var banner = document.getElementById('announcementBanner');
    var annText = str(ann.text);
    if(banner && ann.enabled === true && annText){
      document.getElementById('announcementText').textContent = annText;
      var annLink = safeUrl(ann.link);
      var arrow = document.getElementById('announcementArrow');
      if(annLink){
        banner.setAttribute('href', annLink);
        banner.setAttribute('target', '_blank');
        banner.setAttribute('rel', 'noopener');
        if(arrow){ arrow.hidden = false; }
      }else{
        banner.removeAttribute('href');
        banner.removeAttribute('target');
        banner.removeAttribute('rel');
        if(arrow){ arrow.hidden = true; }
      }
      banner.hidden = false;
      syncBannerHeight();
    }

    // Latest teaching
    var lt = content.latestTeaching || {};
    setText('latestTeachingWeek', str(lt.week));
    setText('latestTeachingTitle', str(lt.title));
    setText('latestTeachingSeries', str(lt.series));
    var ltLink = safeUrl(lt.link);
    var ltAnchor = document.getElementById('latestTeachingLink');
    if(ltAnchor && ltLink){ ltAnchor.setAttribute('href', ltLink); }

    // Prayer Stretch + Love Culture lines (empty admin values keep defaults)
    var ps = content.prayerStretch || {};
    setText('prayerStretchDate', str(ps.dateText));
    setNote('prayerStretchNote', str(ps.note));
    var lc = content.loveCulture || {};
    setText('loveCultureDate', str(lc.dateText));
    setNote('loveCultureNote', str(lc.note));

    // Upcoming events
    var section = document.getElementById('upcomingEvents');
    var list = document.getElementById('upcomingEventsList');
    if(section && list && Array.isArray(content.events)){
      var events = content.events.filter(function(ev){
        return ev && (str(ev.title) || str(ev.date));
      });
      if(events.length){
        list.textContent = '';
        events.forEach(function(ev){
          var row = document.createElement('article');
          row.className = 'event-row';
          var date = document.createElement('div');
          date.className = 'event-date';
          date.textContent = str(ev.date);
          var body = document.createElement('div');
          var title = document.createElement('div');
          title.className = 'event-title';
          title.textContent = str(ev.title);
          body.appendChild(title);
          if(str(ev.detail)){
            var detail = document.createElement('p');
            detail.className = 'event-detail';
            detail.textContent = str(ev.detail);
            body.appendChild(detail);
          }
          row.appendChild(date);
          row.appendChild(body);
          list.appendChild(row);
        });
        section.hidden = false;
      }
    }
  }

  window.addEventListener('resize', syncBannerHeight);
  if(window.fetch){
    fetch('/api/content', {cache:'no-store', headers:{'Accept':'application/json'}})
      .then(function(res){
        if(!res.ok){ throw new Error('no content endpoint'); }
        return res.json();
      })
      .then(applyContent)
      .catch(function(){ /* defaults stay */ });
  }
})();
