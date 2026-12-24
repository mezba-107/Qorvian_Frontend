function initHeroSlideshow() {
  const root = document.querySelector('.showcase');
  const stage = root.querySelector('#hero-gadget');
  const dots = root.querySelector('.slider-controls');
  const toggle = root.querySelector('[data-pause]');
  let active = 0, timer, startX;
  let paused = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function restart() {
    clearInterval(timer);
    if (!paused && !document.hidden && stage.children.length > 1) timer = setInterval(() => show(active + 1), 8000);
    toggle.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
    toggle.querySelector('path').setAttribute('d', paused ? 'M6 4L20 12L6 20Z' : 'M5 5H10V19H5ZM14 5H19V19H14Z');
  }
  function show(index) {
    const count = stage.children.length;
    active = (index + count) % count;
    Array.from(stage.children).forEach((slide,i) => {
      slide.classList.toggle('current', i === active);
      slide.setAttribute('aria-hidden', String(i !== active));
      dots.children[i].setAttribute('aria-current', String(i === active));
    });
    restart();
  }
  function add(item,custom=false) {
    const slide = document.createElement('picture');
    slide.className = custom ? 'banner custom' : 'banner';
    if(item.mobileImage){
      const source = document.createElement('source');
      source.media = '(max-width:720px)';
      source.srcset = item.mobileImage;
      slide.append(source);
    }
    const img = document.createElement('img');
    img.alt = item.alt || 'Qorvian featured gadgets';
    img.draggable = false;
    img.src = item.image;
    slide.append(img);
    const dot = document.createElement('button');
    dot.setAttribute('aria-label',`Slide ${stage.children.length+1}`);
    dot.onclick = () => show([...stage.children].indexOf(slide));
    stage.append(slide);
    dots.append(dot);
    img.onerror = () => {
      if (!custom) return;
      const current = stage.children[active];
      slide.remove(); dot.remove();
      show(Math.max(0,[...stage.children].indexOf(current)));
    };
  }
  add({image:'/assets/sound.webp',alt:'Black wireless headphones'});
  add({image:'/assets/watch.webp',alt:'Sports smartwatch with orange strap'});
  show(0);
  loadHeroSlides().then(() => HERO_SLIDES.filter(s=>s.image).forEach(s => add(s,true))).catch(()=>{});
  root.querySelector('[data-next]').onclick = () => show(active+1);
  root.querySelector('[data-prev]').onclick = () => show(active-1);
  toggle.onclick = () => { paused = !paused; restart(); };
  root.addEventListener('pointerdown', e => {
    if(e.target.closest('button,a')) return;
    clearInterval(timer); startX=e.clientX; root.setPointerCapture(e.pointerId);
  });
  root.addEventListener('pointerup', e => {
    if(startX == null) return;
    const delta=e.clientX-startX;
    startX=null;
    if(Math.abs(delta)>40) show(active+(delta>0?-1:1)); else restart();
  });
  root.addEventListener('pointercancel',()=>{startX=null;restart()});
  document.addEventListener('visibilitychange',restart);
}
initHeroSlideshow();
