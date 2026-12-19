// Project a shallow rippling surface into the lower edge of the hero.
(() => {
  const canvas = document.querySelector('#field');
  const context = canvas.getContext('2d');
  const toggle = document.querySelector('#motion');
  if (!context) { toggle.hidden = true; return; }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches;
  let visible = true;
  let frame = 0, previous = 0, elapsed = 0;
  let width, height;
  let pointerX = -2000, pointerY = -2000;
  const {sin, cos} = Math;

  function draw(t) {
    const ctx = context;
    ctx.clearRect(0,0,width,height);
    const narrow = width < 741;
    const baseline = height - (narrow ? 85 : 94);
    const amplitude = narrow ? 18 : 31;
    // Layer continuous curves beneath the artwork, with a wider swell near the cursor.
    const rows = narrow ? 10 : 16;
    const current = ctx.createLinearGradient(0,0,width,0);
    current.addColorStop(0,'#3379fc');
    current.addColorStop(.4,'#4192f8');
    current.addColorStop(.68,'#5ad9ff');
    current.addColorStop(1,'#696aff');
    ctx.strokeStyle = current;
    ctx.lineWidth = .85;
    for (let i=0; i<rows; i++) {
      const depth = i/(rows-1);
      ctx.beginPath();
      ctx.globalAlpha = .04 + .12 * sin(depth * Math.PI);
      for (let x=0; x<width+6; x+=6) {
        const u = x/width;
        const tide = .78 * sin(8*u + depth*2.9 - t*.41) + .43 * cos(15*u - depth*1.2 + t*.32);
        const dx = x-pointerX;
        const ripple = Math.max(0, 1-Math.abs(dx)/210) ** 2 * Math.min(1, (height-pointerY)/height);
        const y = baseline + amplitude*(tide + (depth-.5)*1.6 - ripple);
        ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (pointerX > 0) {
      const light = ctx.createRadialGradient(pointerX,pointerY,0,pointerX,pointerY,190);
      light.addColorStop(0,'#187dc329');
      light.addColorStop(1,'#10579500');
      ctx.fillStyle = light;
      ctx.fillRect(pointerX-190,pointerY-190,380,380);
    }
  }

  function size() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = width*dpr;
    canvas.height = height*dpr;
    context.setTransform(dpr,0,0,dpr,0,0);
    draw(elapsed);
  }
  function tick(now) {
    if (now - previous >= 1000/30) {
      elapsed += Math.min(now - previous, 65)/1000;
      previous = now;
      draw(elapsed);
    }
    frame = requestAnimationFrame(tick);
  }
  function update() {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden && !paused) frame = requestAnimationFrame(tick);
    toggle.classList.toggle('stopped',paused);
    const zh = document.documentElement.lang === 'zh-CN';
    toggle.title = paused ? (zh ? '开启动效' : 'Play motion') : (zh ? '暂停动效' : 'Pause motion');
    toggle.setAttribute('aria-label',toggle.title);
  }
  function clearPointer() { pointerX = pointerY = -2000; }
  canvas.parentNode.addEventListener('pointermove', event => {
    if (paused || event.pointerType !== 'mouse') return;
    const bounds = canvas.getBoundingClientRect();
    pointerX = event.clientX - bounds.x;
    pointerY = event.clientY - bounds.y;
  });
  canvas.parentNode.addEventListener('pointerleave',clearPointer);
  toggle.onclick = () => { paused = !paused; clearPointer(); draw(elapsed); update(); };
  reduced.addEventListener('change',()=>{paused = reduced.matches; update();});
  document.addEventListener('visibilitychange',update);
  document.addEventListener('site-language',update);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting; update();}).observe(canvas);
  new ResizeObserver(size).observe(canvas);
  size();
  update();
})();
