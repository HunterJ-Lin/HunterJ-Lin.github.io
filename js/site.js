(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const root = document.documentElement;
  const nav = $('#nav');
  const menu = $('#menu');
  const dialog = $('#detail');
  const search = $('#query');
  const publications = $('#publications');
  const papers = $$('.paper');
  const more = $('#more');
  const previewCount = 6;
  let chinese = false;
  let area = '';
  let kind = 'all';
  let expanded = false;
  let citation = '';

  // The same hand-traced outline defines the hit area, mask and bounding box.
  const specimen = $('#specimen');
  const targets = $$('.targets button');
  const modes = $$('.modes button');
  let selectedFin = 'near';
  function illustrate(view, fin = selectedFin) {
    selectedFin = fin;
    specimen.dataset.mode = view;
    const annotated = view !== 'original';
    $('#specimen figcaption').hidden = !annotated;
    for (const button of modes) button.setAttribute('aria-pressed', String(button.dataset.view === view));
    for (const button of targets) {
      const active = annotated && button.dataset.fin === fin;
      button.setAttribute('aria-pressed', String(active));
      $('#' + button.dataset.fin).classList.toggle('active', active);
    }
    if (view === 'box') {
      const bounds = $('#' + fin + ' .mask').getBBox();
      for (const key of ['x','y','width','height']) $('.labels .box').setAttribute(key, bounds[key]);
    }
  }
  for (const button of modes) button.onclick = () => illustrate(button.dataset.view);
  for (const button of targets) {
    const fin = button.dataset.fin;
    const group = $('#' + fin);
    button.onclick = () => {
      const mode = specimen.dataset.mode;
      if (mode !== 'original' && selectedFin === fin) illustrate('original');
      else illustrate(mode === 'original' ? 'mask' : mode, fin);
    };
    group.querySelector('.mask').onclick = () => button.click();
  }

  // Use the same memberships for the cards, search index and publication filters.
  const areaLinks = $$('[data-area]');
  const topics = papers.map(el => new Set(el.dataset.topics?.match(/\S+/g)));
  const areaCounts = areaLinks.map(link => topics.filter(set => set.has(link.dataset.area)).length);
  const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[-–.,·:()]/g, ' ');
  const papersIndex = papers.map((el, i) => {
    const venue = el.querySelector('.venue span').title;
    const terms = areaLinks.filter(link => topics[i].has(link.dataset.area))
      .flatMap(link => [link.querySelector('h3').textContent, link.dataset.aliases]);
    return normalize([el.textContent, el.dataset.keywords, venue, ...terms].join(' '));
  });
  const speak = (en, zh) => chinese ? zh : en;

  function filter() {
    const terms = normalize(search.value).trim().split(/\s+/);
    let count = 0;
    const limit = !expanded && kind === 'all' && !area && !search.value.trim();
    papers.forEach((el, i) => {
      const typeOK = kind === 'all' || kind === el.dataset.kind
        || (kind === 'selected' && el.hasAttribute('data-selected'))
        || (kind === 'oral' && el.querySelector('.oral'));
      const match = typeOK && (!area || topics[i].has(area))
        && terms.every(term => papersIndex[i].includes(term));
      if (match) count++;
      el.hidden = !match || (limit && count > previewCount);
    });
    for (const button of $$('#kinds button')) {
      button.setAttribute('aria-pressed', String(kind === button.dataset.kind));
    }
    $('#count').textContent = count;
    $('#result').textContent = speak(count + ' matching publications', '共 ' + count + ' 项研究成果');
    $('.empty').hidden = count !== 0;
    $('#topic').hidden = !area;
    if (area) {
      const label = $(`[data-area="${area}"] h3 .${chinese ? 'zh' : 'en'}`).textContent;
      $('#clear-topic span').textContent = label;
      $('#clear-topic').setAttribute('aria-label', speak('Remove filter: ', '取消筛选：') + label);
    }
    more.hidden = count <= previewCount || kind !== 'all' || !!area || !!search.value.trim();
    more.setAttribute('aria-expanded',String(expanded));
    $('#more span').textContent = expanded ? speak('Show fewer', '收起列表')
      : speak('Show all ' + count + ' publications', '查看全部 ' + count + ' 项研究成果');
  }

  function reset(nextArea = '', showAll = false) {
    search.value = '';
    kind = 'all';
    expanded = showAll;
    area = nextArea;
    filter();
  }

  for (const button of $$('#kinds button')) button.onclick = () => {
    kind = button.dataset.kind;
    expanded = false;
    filter();
  };
  for (const link of areaLinks) link.onclick = () => reset(link.dataset.area);
  $('#all-papers').onclick = () => reset('', true);
  $('#nav a[href="#publications"]').onclick = () => reset();
  // Unhide the destination before following an in-page link, even on repeated visits.
  for (const link of $$('a[href^="#p-"]')) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if ($(link.hash)?.hidden) reset('', true);
    });
  }
  $('.primary').onclick = () => reset();
  $('#reset').onclick = () => { reset(); search.focus(); };
  $('#clear-topic').onclick = () => { area = ''; expanded = true; filter(); search.focus(); };
  search.oninput = () => { expanded = false; filter(); };
  more.onclick = () => {
    expanded = !expanded;
    filter();
    if (expanded) {
      papers[previewCount].querySelector('h3 button').focus({preventScroll:true});
      papers[previewCount].scrollIntoView({block:'start'});
    } else {
      publications.scrollIntoView();
    }
  };

  function showPaper(el) {
    const metadata = el.querySelector('.metadata').cloneNode(true);
    const title = metadata.querySelector('h3');
    title.textContent = title.textContent;
    title.id = 'paper-name';
    const authors = metadata.querySelector('.authors').textContent.replace(/[*✉]/g, '');
    const venue = metadata.querySelector('.venue span').title;
    const ref = venue.replace(/, Oral(, 1.76%)?/, '');
    citation = authors + '. ' + title.textContent + '. ' + ref + '.';
    metadata.querySelector('.venue').textContent = venue;
    const figure = el.querySelector('img').cloneNode(true);
    figure.loading = 'eager';
    const original = document.createElement('a');
    original.href = figure.src;
    original.target = '_blank';
    original.rel = 'noopener';
    original.title = speak('Open full-size figure', '查看原图');
    original.append(figure);
    $('.detail-body').replaceChildren(metadata, original);
    $('#copy-status').textContent = '';
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  for (const el of papers) {
    const heading = el.querySelector('h3');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = heading.textContent;
    button.setAttribute('aria-haspopup', 'dialog');
    button.onclick = () => showPaper(el);
    heading.replaceChildren(button);
    el.querySelector('.thumbnail').onclick = event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      showPaper(el);
    };
  }
  $('.copy-cite').onclick = async () => {
    try {
      await navigator.clipboard.writeText(citation);
      $('#copy-status').textContent = speak('Citation copied', '已复制引用');
    } catch {
      $('#copy-status').textContent = citation;
      const range = new Range();
      range.selectNodeContents($('#copy-status'));
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
    }
  };
  $('.close').onclick = () => dialog.close();
  dialog.onclose = () => {
    if (!dialog.open) $('.detail-body').replaceChildren();
  };
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  };

  function language(zh) {
    chinese = zh;
    root.lang = zh ? 'zh-CN' : 'en';
    $('#language').setAttribute('aria-label', speak('中文 · 切换到中文', 'EN · Switch to English'));
    menu.setAttribute('aria-label', speak('Menu', '菜单'));
    $('.close').setAttribute('aria-label', speak('Close', '关闭'));
    search.placeholder = speak('Title, author, venue, year', '标题、作者、会议、年份');
    search.setAttribute('aria-label', speak('Search publications', '检索论文'));
    $('#kinds').setAttribute('aria-label', speak('Publication type', '成果类型'));
    areaLinks.forEach((link, i) => {
      const count = areaCounts[i];
      link.querySelector('.area-count').textContent = speak(count + ' publications', count + ' 项成果');
    });
    specimen.setAttribute('aria-label', speak('Humpback whale', '座头鲸'));
    $('.whale').alt = speak('A blue humpback whale with light tracing its throat and outstretched fins', '蓝色座头鲸，光纹沿着喉沟与舒展的双鳍延伸');
    $('.targets').setAttribute('aria-label', speak('Select a fin', '选择鲸鳍'));
    $('.modes').setAttribute('aria-label', speak('Illustration modes', '标注方式'));
    filter();
    document.dispatchEvent(new Event('site-language'));
  }
  $('#language').onclick = () => {
    language(!chinese);
    try {localStorage.setItem('language',root.lang);} catch { /* Storage is optional. */ }
  };

  function openMenu(visible) {
    nav.classList.toggle('open', visible);
    menu.setAttribute('aria-expanded',String(visible));
  }
  menu.onclick = () => openMenu(!nav.classList.contains('open'));
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) openMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      openMenu(false);
      menu.focus();
    }
  });
  const links = $$('#nav a');
  const sections = links.map(link => $(link.hash));
  let current = nav.querySelector('[aria-current]');
  function activeLink() {
    const marker = $('.mast').offsetHeight + 110;
    const bottom = Math.ceil(window.scrollY + innerHeight) >= root.scrollHeight - 2;
    const active = bottom ? links.at(-1) : links[sections.findLastIndex(el => el.getBoundingClientRect().top <= marker)];
    if (active === current) return;
    current?.removeAttribute('aria-current');
    active?.setAttribute('aria-current','location');
    current = active;
  }
  function jumpToPaper() {
    const el = document.getElementById(location.hash.slice(1));
    if (!el?.matches('.paper')) return;
    if (el.hidden) reset('',true);
    el.scrollIntoView();
  }

  // Keep the dated snapshot visible when offline or if the live counter is blocked.
  if (location.protocol === 'https:' || location.protocol === 'http:') {
    const counter = new Image(363, 55);
    counter.alt = $('#flag img').alt;
    counter.referrerPolicy = 'no-referrer';
    counter.onload = () => {
      if (counter.naturalWidth <= 1) return;
      $('#flag img').replaceWith(counter);
      $('#flag time').remove();
    };
    counter.src = 'https://s11.flagcounter.com/count/nOqi/bg_050910/txt_CAD9E9/border_050910/columns_5/maxflags_10/viewers_3/labels_0/pageviews_0/flags_0/percent_0/';
  }
  root.classList.add('js');
  try {chinese = localStorage.getItem('language') === 'zh-CN';} catch {}
  language(chinese);
  jumpToPaper();
  activeLink();
  window.addEventListener('scroll', activeLink, {passive:true});
  window.addEventListener('resize', activeLink);
  window.addEventListener('hashchange', jumpToPaper);
})();
