'use strict';
(()=>{
 const install=document.getElementById('install112'),help=document.getElementById('installHelp112');let promptEvent=null;
 const standalone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;
 const refresh=()=>{install.hidden=standalone();if(standalone())help.hidden=true;};
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;refresh();});
 window.addEventListener('appinstalled',()=>{promptEvent=null;install.hidden=true;help.hidden=true;});
 matchMedia('(display-mode: standalone)').addEventListener?.('change',refresh);
 install.addEventListener('click',async e=>{e.stopPropagation();if(standalone())return;if(promptEvent){const p=promptEvent;promptEvent=null;try{await p.prompt();const choice=await p.userChoice;if(choice?.outcome==='accepted'){install.hidden=true;help.hidden=true;return;}}catch{} }help.hidden=false;help.textContent=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'Safariの共有メニュー → ホーム画面に追加 を選択してください。':'ブラウザのメニューから「アプリをインストール」または「ホーム画面に追加」を選択してください。対応しない場合もURLから遊べます。';});
 refresh();if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>{});
})();
