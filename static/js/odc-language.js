// Language choice for the engineering tools, the forum and Studio. The site pages use cms/i18n.js.
// Only the shared menu is translated here. The page keeps its English text, language and direction.
(() => {
  'use strict';
  const host = document.querySelector('.odc-language');
  if (!host) return;
  const names = {
    en:'English',es:'Español',zh:'中文',hi:'हिन्दी',ar:'العربية',pt:'Português',fr:'Français',ru:'Русский',
    ja:'日本語',de:'Deutsch',ko:'한국어',id:'Bahasa Indonesia',it:'Italiano',nl:'Nederlands',sv:'Svenska'
  };
  const html = document.documentElement;
  const skip = 'script,style,[translate=no],.odc-language';
  const attributes = ['aria-label','title','placeholder'];
  const partly = 'Parts of this page are still in English.';
  // The same key as cms/i18n.js, so a choice follows the visitor between both kinds of page.
  const store = {
    get() { try { return localStorage.getItem('dc-lang'); } catch { return null; } },
    set(code) { try { localStorage.setItem('dc-lang',code); } catch {} }
  };
  let language = 'en', words = null, request = 0;

  function look(source) {
    const text = source.replace(/\s+/g,' ').trim();
    if (!words || !/\p{L}/u.test(text)) return null;
    let found = Object.hasOwn(words,text) ? words[text] : null;
    if (found == null && /\d/.test(text)) {
      const number = /\d[\d,.]*\d|\d/g;
      const values = text.match(number), pattern = text.replace(number,'#');
      if (Object.hasOwn(words,pattern)) found = words[pattern].replace(/#/g,() => values.shift() ?? '#');
    }
    return found == null ? null : source.match(/^\s*/)[0] + found + source.match(/\s*$/)[0];
  }

  // Remember the English next to what was written, so a change made by the menu is seen as new text.
  const memory = new WeakMap();
  function put(node,key,current,write) {
    let record = memory.get(node);
    if (!record) memory.set(node,record = {});
    if (!record[key] || record[key].shown !== current) record[key] = {english:current,shown:current};
    const next = look(record[key].english) ?? record[key].english;
    if (next === current) return;
    record[key].shown = next;
    write(next);
  }
  function translate(root) {
    const element = root.nodeType === 1 ? root : root.parentElement;
    if (!element || element.closest(skip)) return;
    const walker = document.createTreeWalker(root,NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
      {acceptNode:n => n.nodeType === 1 && n.matches(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
    for (let node = root; node; node = walker.nextNode()) {
      if (node.nodeType === 3) put(node,'text',node.nodeValue,value => { node.nodeValue = value; });
      else for (const name of attributes) {
        if (node.hasAttribute(name)) put(node,name,node.getAttribute(name),value => node.setAttribute(name,value));
      }
    }
  }

  const parts = () => document.querySelectorAll('body > .odc-ui');
  const watcher = new MutationObserver(records => {
    if (language === 'en') return;
    for (const record of records) {
      if (record.type === 'childList') record.addedNodes.forEach(node => node.isConnected && translate(node));
      else translate(record.target);
    }
  });

  function show(code,dictionary) {
    language = code;
    words = dictionary;
    const direction = code === 'ar' ? 'rtl' : 'ltr';
    html.lang = code;
    html.dir = direction;
    if (code === 'en') {
      document.body.removeAttribute('lang');
      document.body.removeAttribute('dir');
    } else {
      document.body.lang = 'en';
      document.body.dir = 'ltr';
    }
    for (const part of parts()) {
      part.lang = code;
      part.dir = direction;
      translate(part);
    }
    label();
  }
  async function choose(code) {
    const current = ++request;
    if (code === 'en') { show('en',null); return true; }
    try {
      const response = await fetch('/dc/i18n/'+code+'.json',{credentials:'omit'});
      if (!response.ok) throw Error('Unavailable');
      const dictionary = (await response.json()).t;
      if (current !== request) return false;
      show(code,dictionary);
      return true;
    } catch { label(); return false; }
  }

  const make = (tag,className,text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  };
  const box = make('div','dc-lang');
  const button = make('button','dc-lang-btn');
  const code = make('b');
  const list = make('div','dc-lang-list');
  const note = make('p','odc-language-note');
  const ns = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(ns,'svg');
  const globe = document.createElementNS(ns,'path');
  for (const [name,value] of Object.entries({viewBox:'0 0 24 24',width:15,height:15,fill:'none',
    stroke:'currentColor','stroke-width':1.6,'aria-hidden':'true'})) icon.setAttribute(name,value);
  globe.setAttribute('d','M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0zM12 2.5c5 5 5 14 0 19-5-5-5-14 0-19zM2.5 12h19');
  icon.append(globe);
  button.type = 'button';
  button.append(icon,code);
  list.id = 'odc-languages';
  list.hidden = true;
  button.setAttribute('aria-controls',list.id);
  for (const [value,name] of Object.entries(names)) {
    const option = make('button','',name);
    option.type = 'button';
    option.lang = value;
    option.dataset.l = value;
    list.append(option);
  }
  list.append(note);
  box.append(button,list);
  host.replaceChildren(box);

  function label() {
    code.textContent = language.toUpperCase();
    button.setAttribute('aria-label','Language: '+names[language]);
    note.hidden = language === 'en';
    note.textContent = look(partly) ?? partly;
    for (const option of list.querySelectorAll('button')) {
      if (option.dataset.l === language) option.setAttribute('aria-current','true');
      else option.removeAttribute('aria-current');
    }
  }
  function open(value) {
    list.hidden = !value;
    button.setAttribute('aria-expanded',String(value));
  }
  button.addEventListener('click',() => {
    open(list.hidden);
    if (!list.hidden) list.querySelector('[aria-current]').focus();
  });
  list.addEventListener('click',async event => {
    const option = event.target.closest('button[data-l]');
    if (!option) return;
    open(false);
    button.focus();
    if (await choose(option.dataset.l)) {
      store.set(language);
      if (language !== 'en') window.odcWorkbench?.notice(look(partly) ?? partly);
    }
  });
  box.addEventListener('keydown',event => {
    if (list.hidden) return;
    const options = [...list.querySelectorAll('button')], at = options.indexOf(document.activeElement);
    const step = {ArrowDown:1,ArrowUp:-1}[event.key];
    if (step) {
      event.preventDefault();
      options[(at+step+options.length)%options.length].focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      open(false);
      button.focus();
    }
  });
  document.addEventListener('click',event => { if (!box.contains(event.target)) open(false); });
  box.addEventListener('focusout',event => { if (event.relatedTarget && !box.contains(event.relatedTarget)) open(false); });

  open(false);
  label();
  for (const part of parts()) {
    watcher.observe(part,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes});
  }
  const linked = new URLSearchParams(location.search).get('lang');
  const wanted = Object.hasOwn(names,linked ?? '') ? linked : store.get();
  if (wanted !== 'en' && Object.hasOwn(names,wanted ?? '')) choose(wanted);
  window.addEventListener('storage',event => {
    if (event.key === 'dc-lang' && Object.hasOwn(names,event.newValue ?? '')) choose(event.newValue);
  });
})();
