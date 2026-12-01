(function(){
  var store={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
  var top=document.querySelector('.top'),hero=document.querySelector('.hero'),heroAny=document.querySelector('.hero, .hm, .ph-hero'),mbar=document.querySelector('.mbar');
  var burger=document.querySelector('.burger'),nav=document.getElementById('nav');
  var menuOpen=false;

  // Hlavička: průhledná nad fotkou, bílá po posunu
  var heroH=null; // výška hero se změří až při prvním posunu, ne při načtení
  window.addEventListener('resize',function(){heroH=null},{passive:true});
  function onScroll(){
    var y=window.scrollY;
    if(heroAny&&heroH===null&&y>0)heroH=heroAny.offsetHeight;
    var limit=heroAny?(heroH||0)-80:0;
    top.classList.toggle('solid',menuOpen||!heroAny||y>20);
    if(mbar)mbar.classList.toggle('show',y>(heroAny?limit*0.6:200));
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  if(!heroAny)top.classList.add('solid');
  if(window.scrollY>0)requestAnimationFrame(onScroll);

  // Mobilní menu
  if(burger&&nav){
    function setMenu(open){menuOpen=open;burger.setAttribute('aria-expanded',open);burger.setAttribute('aria-label',open?'Zavřít menu':'Otevřít menu');nav.classList.toggle('open',open);document.body.style.overflow=open?'hidden':'';onScroll()}
    burger.addEventListener('click',function(){setMenu(!menuOpen)});
    nav.addEventListener('click',function(e){if(e.target.closest('a'))setMenu(false)});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&menuOpen)setMenu(false)});
  }


  // ---------- Mozaika v hero: paralaxa (počítač) a balíček karet (mobil) ----------
  var mosaic=document.querySelector('.mosaic');
  if(mosaic){
    var reduce=window.matchMedia('(prefers-reduced-motion: reduce)'),mobile=window.matchMedia('(max-width: 920px)');
    var hm=document.querySelector('.hm');
    // paralaxa
    hm.addEventListener('pointermove',function(e){
      if(mobile.matches||reduce.matches||e.pointerType!=='mouse')return;
      var r=hm.getBoundingClientRect();
      mosaic.style.setProperty('--mx',((e.clientX-r.left)/r.width-.5).toFixed(3));
      mosaic.style.setProperty('--my',((e.clientY-r.top)/r.height-.5).toFixed(3));
    });
    hm.addEventListener('pointerleave',function(){mosaic.style.setProperty('--mx',0);mosaic.style.setProperty('--my',0)});

    // balíček karet
    (function(){var imgs=[].slice.call(mosaic.querySelectorAll('img'));var done=false;function go(){if(done)return;done=true;requestAnimationFrame(function(){mosaic.classList.add('is-ready')})}
      Promise.all(imgs.map(function(im){return im.decode?im.decode().catch(function(){}):Promise.resolve()})).then(go);setTimeout(go,1500)})();
    var cards=[].slice.call(mosaic.querySelectorAll('.mc')),order=[2,0,1,3,4]; // dřevostavba nahoře
    var chips=[].slice.call(document.querySelectorAll('.deck-chips button'));
    var timer=null,userTouched=false,pageInteracted=false;
    function render(){
      order.forEach(function(ci,pos){cards[ci].setAttribute('data-pos',pos);var im=cards[ci].querySelector('img');if(pos===0&&im.dataset.sizesTop&&im.sizes!==im.dataset.sizesTop)im.sizes=im.dataset.sizesTop;cards[ci].setAttribute('aria-hidden',pos===0?'false':'true');cards[ci].querySelector('a').tabIndex=pos===0?0:-1});
      chips.forEach(function(c){c.setAttribute('aria-pressed',+c.dataset.i===order[0])});
      var act=chips.filter(function(c){return +c.dataset.i===order[0]})[0];if(act&&mobile.matches&&pageInteracted){var row=act.parentNode;row.scrollTo({left:act.offsetLeft-row.offsetLeft-18,behavior:reduce.matches?'auto':'smooth'})}
    }
    function next(dir){
      var top=cards[order[0]];
      top.classList.add(dir<0?'fly-left':'fly-right');
      setTimeout(function(){top.classList.remove('fly-left','fly-right');order.push(order.shift());render()},380);
    }
    function goTo(i){while(order[0]!==i)order.push(order.shift());render()}
    function auto(){stop();if(!userTouched&&!reduce.matches&&mobile.matches)timer=setInterval(function(){if(!document.hidden)next(1)},4200)}
    function stop(){if(timer){clearInterval(timer);timer=null}}
    function enable(){
      if(mobile.matches){render();
        // automatické přepínání až po prvním posunu nebo dotyku (nemění nic během načítání stránky)
        var startAuto=function(){pageInteracted=true;auto()};
        window.addEventListener('touchstart',startAuto,{passive:true,once:true});
      }
      else{stop();cards.forEach(function(c){c.removeAttribute('data-pos');c.removeAttribute('aria-hidden');c.querySelector('a').removeAttribute('tabindex')})}
    }
    chips.forEach(function(c){c.addEventListener('click',function(){userTouched=true;pageInteracted=true;stop();goTo(+c.dataset.i)})});
    // tažení prstem
    var sx=0,sy=0,dx=0,drag=false,moved=false,active=null;
    mosaic.addEventListener('pointerdown',function(e){
      if(!mobile.matches)return;
      active=cards[order[0]];if(!active.contains(e.target))return;
      drag=true;moved=false;sx=e.clientX;sy=e.clientY;dx=0;userTouched=true;stop();
    });
    window.addEventListener('pointermove',function(e){
      if(!drag)return;dx=e.clientX-sx;var dy=e.clientY-sy;
      if(!moved&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)){moved=true;active.classList.add('dragging')}
      if(moved)active.style.transform='translateX('+dx+'px) rotate('+(dx/22)+'deg)';
    });
    window.addEventListener('pointerup',function(){
      if(!drag)return;drag=false;active.classList.remove('dragging');active.style.transform='';
      if(moved&&Math.abs(dx)>70)next(dx<0?-1:1);
    });
    mosaic.addEventListener('click',function(e){if(mobile.matches&&moved){e.preventDefault();moved=false}},true);

    // výměna fotek v mozaice (počítač)
    cards.forEach(function(card){
      card.querySelector('a').addEventListener('click',function(e){
        if(mobile.matches)return;
        if(card.getAttribute('data-slot')==='c')return; // prostřední vede na stránku
        e.preventDefault();
        var center=cards.filter(function(c){return c.getAttribute('data-slot')==='c'})[0];
        var sl=card.getAttribute('data-slot');
        card.classList.add('swapping');mosaic.classList.add('swapping');
        center.setAttribute('data-slot',sl);card.setAttribute('data-slot','c');
        setTimeout(function(){card.classList.remove('swapping');mosaic.classList.remove('swapping')},720);
        card.querySelector('a').focus({preventScroll:true});
      });
    });
    if(mobile.addEventListener)mobile.addEventListener('change',enable);
    enable();
  }


  // Rozbalovací menu (Reference, Naše služby)
  var dds=[].slice.call(document.querySelectorAll('.dd'));
  dds.forEach(function(dd){
    var btn=dd.querySelector('.dd-btn');
    btn.addEventListener('click',function(e){
      e.stopPropagation();var open=!dd.classList.contains('open');
      dds.forEach(function(o){o.classList.remove('open');o.querySelector('.dd-btn').setAttribute('aria-expanded','false')});
      dd.classList.toggle('open',open);btn.setAttribute('aria-expanded',open);
    });
  });
  document.addEventListener('click',function(e){if(!e.target.closest('.dd')&&window.innerWidth>920)dds.forEach(function(o){o.classList.remove('open');o.querySelector('.dd-btn').setAttribute('aria-expanded','false')})});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')dds.forEach(function(o){o.classList.remove('open');o.querySelector('.dd-btn').setAttribute('aria-expanded','false')})});


  // Fotogalerie – zvětšení přes celou obrazovku
  var lb=document.getElementById('lb');
  if(lb){
    var items=[].slice.call(document.querySelectorAll('.gal-item button')),lbImg=lb.querySelector('img'),cap=lb.querySelector('.lb-cap'),num=lb.querySelector('.lb-num'),idx=0,lastFocus=null;
    function show(i){
      idx=(i+items.length)%items.length;var b=items[idx],im=b.querySelector('img');
      lbImg.classList.add('swap');
      var tmp=new Image();tmp.onload=function(){lbImg.src=b.dataset.full;lbImg.alt=im.alt;lbImg.classList.remove('swap')};tmp.src=b.dataset.full;
      cap.textContent=b.parentNode.querySelector('figcaption').textContent;num.textContent=(idx+1)+' / '+items.length;
    }
    function openLb(i){lastFocus=document.activeElement;lb.hidden=false;document.body.style.overflow='hidden';show(i);lb.querySelector('.lb-close').focus()}
    function closeLb(){lb.hidden=true;document.body.style.overflow='';if(lastFocus)lastFocus.focus()}
    items.forEach(function(b,i){b.addEventListener('click',function(){openLb(i)})});
    lb.querySelector('.lb-close').addEventListener('click',closeLb);
    lb.querySelector('.lb-prev').addEventListener('click',function(){show(idx-1)});
    lb.querySelector('.lb-next').addEventListener('click',function(){show(idx+1)});
    lb.addEventListener('click',function(e){if(e.target===lb||e.target.classList.contains('lb-fig'))closeLb()});
    document.addEventListener('keydown',function(e){if(lb.hidden)return;if(e.key==='Escape')closeLb();if(e.key==='ArrowLeft')show(idx-1);if(e.key==='ArrowRight')show(idx+1);
      if(e.key==='Tab'){var f=[].slice.call(lb.querySelectorAll('button'));var first=f[0],last=f[f.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
    var tx=0,ty=0;
    lb.addEventListener('touchstart',function(e){tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
    lb.addEventListener('touchend',function(e){var dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy))show(idx+(dx<0?1:-1))},{passive:true});
  }

  // Jemné objevení vybraných prvků
  var els=document.querySelectorAll('[data-reveal]');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(entries){entries.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target)}})},{rootMargin:'0px 0px -10% 0px'});
    els.forEach(function(el){io.observe(el)});
  }else{els.forEach(function(el){el.classList.add('in')})}

  // Google Analytics – spustí se jen po souhlasu (náhled: ID zatím není vyplněné)
  var GA_ID=null; // po spuštění webu doplnit např. 'G-XXXXXXXXXX'
  function applyConsent(v){
    if(v==='all'){
      if(!GA_ID||window.__skwGa)return;window.__skwGa=1;
      var sc=document.createElement('script');sc.async=true;sc.src='https://www.googletagmanager.com/gtag/js?id='+GA_ID;document.head.appendChild(sc);
      window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config',GA_ID,{anonymize_ip:true});
    }else{
      document.cookie.split(';').forEach(function(c){var n=c.split('=')[0].trim();if(/^_ga/.test(n))document.cookie=n+'=; Max-Age=0; path=/; domain=.'+location.hostname.replace(/^www\./,'')});
    }
  }
  // Cookie lišta
  var bar=document.getElementById('cookie');
  function showBar(){bar.classList.add('show');document.body.classList.add('has-cookie')}
  function hideBar(v){store.set('skw-consent',v);bar.classList.remove('show');document.body.classList.remove('has-cookie');applyConsent(v)}
  if(bar){
    if(!store.get('skw-consent'))showBar();else applyConsent(store.get('skw-consent'));
    bar.querySelector('[data-c="all"]').addEventListener('click',function(){hideBar('all')});
    bar.querySelector('[data-c="need"]').addEventListener('click',function(){hideBar('necessary')});
    document.querySelectorAll('[data-cookie-settings]').forEach(function(b){b.addEventListener('click',showBar)});
  }

  // Mapa v okně až po kliknutí
  var dlg=document.getElementById('mapdlg');
  if(dlg){
    var mapOpener=null;
    function closeMap(){dlg.hidden=true;document.body.style.overflow='';if(mapOpener)mapOpener.focus()}
    document.querySelectorAll('[data-map]').forEach(function(btn){btn.addEventListener('click',function(){
      mapOpener=btn;var fr=dlg.querySelector('.mapdlg-frame');
      if(!fr.firstChild){var f=document.createElement('iframe');f.src='https://www.google.com/maps?q=SK+WOOD+%C5%98et%C3%ADzkov%C3%A1+3195%2F20+Jablonec+nad+Nisou&output=embed';f.title='Mapa – SK Wood, Řetízková 3195/20, Jablonec nad Nisou';f.referrerPolicy='no-referrer-when-downgrade';fr.appendChild(f)}
      dlg.hidden=false;document.body.style.overflow='hidden';dlg.querySelector('.mapdlg-close').focus();
    })});
    dlg.querySelector('.mapdlg-close').addEventListener('click',closeMap);
    dlg.addEventListener('click',function(e){if(e.target===dlg)closeMap()});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!dlg.hidden)closeMap()});
  }

  // Formulář: rostoucí popis, další pole na mobilu, Odeslat ve spodní liště
  document.querySelectorAll('.form textarea').forEach(function(t){function fit(){t.style.height='auto';t.style.height=t.scrollHeight+3+'px'}t.addEventListener('input',fit)});
  document.querySelectorAll('.more-btn').forEach(function(b){b.addEventListener('click',function(){var f=b.closest('.form');f.classList.add('show-more');b.setAttribute('aria-expanded','true');var m=f.querySelector('#f-mail');if(m)m.focus()})});
  var inq=document.getElementById('poptavka'),mform=inq&&inq.querySelector('.form');
  if(mbar&&mform){
    // spodní lišta „Odeslat“ jen když uživatel sám doscrolluje k formuláři
    window.addEventListener('scroll',function(){var r=mform.getBoundingClientRect();mbar.classList.toggle('form-mode',r.top<innerHeight*0.75&&r.bottom>innerHeight*0.25)},{passive:true});
    var ms=mbar.querySelector('.m-send');if(ms)ms.addEventListener('click',function(){mform.requestSubmit?mform.requestSubmit():mform.querySelector('.btn-send').click()});
  }
  // Enter v poli = přejít na další pole (mobil)
  document.querySelectorAll('.form input[enterkeyhint="next"]').forEach(function(inp){inp.addEventListener('keydown',function(e){
    if(e.key!=='Enter')return;e.preventDefault();var f=[].slice.call(inp.form.querySelectorAll('input:not([type=radio]):not([type=file]):not([tabindex="-1"]),textarea')).filter(function(x){return x.offsetParent!==null});var i=f.indexOf(inp);if(f[i+1])f[i+1].focus();
  })});

  // Formulář – v náhledu se neodesílá, jen ukáže stav odeslání
  document.querySelectorAll('.form').forEach(function(form){
    form.addEventListener('submit',function(e){
      e.preventDefault();
      var main=form.querySelector('.btn-send');
      if(!main||main.classList.contains('is-loading')||main.classList.contains('is-done'))return;
      if(!form.reportValidity())return;
      var btns=[main];var ms=mbar&&mbar.querySelector('.m-send');if(ms&&form.closest('#poptavka'))btns.push(ms);
      var live=form.querySelector('[role="status"]');
      btns.forEach(function(btn){if(!btn.closest('.mbar')&&btn.offsetParent)btn.style.width=btn.offsetWidth+'px';btn.classList.add('is-loading');btn.setAttribute('aria-disabled','true')});
      setTimeout(function(){
        btns.forEach(function(btn){
          if(!btn.closest('.mbar')&&btn.offsetParent){var done=btn.querySelector('.bs-done');var pad=parseFloat(getComputedStyle(btn).paddingLeft)*2+4;btn.style.width=(done.scrollWidth+pad)+'px'}
          btn.classList.remove('is-loading');btn.classList.add('is-done');
        });
        if(live)live.textContent='Poptávka odeslána (náhled). Formulář se v náhledu zatím nikam neodesílá.';
      },900);
    });
  });
})();
