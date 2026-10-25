// Share the main website's explicit theme choice without loading its page scripts.
(() => {
 const root=document.documentElement;
 const choice=()=>{try{return localStorage.getItem('vedhem-theme')==='dark'?'dark':'light';}catch{return 'light';}};
 const paint=theme=>{root.dataset.theme=theme;const button=document.getElementById('studioTheme');if(button){button.setAttribute('aria-label',theme==='dark'?'Switch to light mode':'Switch to dark mode');button.title=button.getAttribute('aria-label');}};
 paint(choice());
 addEventListener('DOMContentLoaded',()=>{paint(choice());document.getElementById('studioTheme').addEventListener('click',()=>{const theme=root.dataset.theme==='dark'?'light':'dark';paint(theme);try{localStorage.setItem('vedhem-theme',theme);}catch{}});});
 addEventListener('storage',event=>{if(event.key==='vedhem-theme')paint(choice());});
})();
