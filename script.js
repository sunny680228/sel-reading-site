const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>[...p.querySelectorAll(s)];

// 開場心情溫度計
const moodRange=$('#moodRange'),moodScore=$('#moodScore'),moodMercury=$('#moodMercury');
const moodStates=[
  {max:3,title:'先照顧自己，再慢慢加入',prompt:'可以先深呼吸，或和身旁夥伴說說現在最需要什麼。',color:'linear-gradient(90deg,#739bc0,#8ab4cb)'},
  {max:6,title:'慢慢安定，準備進入今天的學習',prompt:'不用急著改變它，先看見自己的感受。',color:'linear-gradient(90deg,#6d9fc2,#9fba9d)'},
  {max:8,title:'有能量，也願意和他人連結',prompt:'把這份能量帶進接下來的閱讀與對話。',color:'linear-gradient(90deg,#8aaf9c,#e0b966)'},
  {max:10,title:'充滿能量，準備展開探索',prompt:'留意這份興奮，也記得聽見身旁不同的心情。',color:'linear-gradient(90deg,#e3b24f,#d77868)'}
];
function updateMood(){const value=+moodRange.value,state=moodStates.find(s=>value<=s.max);moodScore.value=value;moodScore.textContent=value;moodMercury.style.width=`${value*10}%`;moodMercury.style.background=state.color;$('#moodTitle').textContent=state.title;$('#moodPrompt').textContent=state.prompt}
moodRange.addEventListener('input',updateMood);updateMood();
const chosen=[];$$('.mood-words button').forEach(btn=>btn.addEventListener('click',()=>{const i=chosen.indexOf(btn.textContent);if(i>=0){chosen.splice(i,1);btn.classList.remove('selected')}else if(chosen.length<2){chosen.push(btn.textContent);btn.classList.add('selected')}$('#moodSelection').textContent=chosen.length===2?`我現在覺得「${chosen[0]}」和「${chosen[1]}」。`:`已選擇 ${chosen.length} 個，請選滿 2 個。`}));

// 圖片放大
const dialog=$('#imageDialog'), dialogImage=$('#dialogImage');
$$('.zoom').forEach(btn=>btn.addEventListener('click',()=>{dialogImage.src=btn.dataset.image;dialogImage.alt=btn.dataset.alt;dialog.showModal()}));
$('#closeDialog').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});

// 浮動面板
function togglePanel(toggle,panel){const open=panel.hidden;panel.hidden=!open;toggle.setAttribute('aria-expanded',open)}
$('#drawToggle').addEventListener('click',()=>togglePanel($('#drawToggle'),$('#drawPanel')));
$('#timerToggle').addEventListener('click',()=>{
  togglePanel($('#timerToggle'),$('#timerPanel'));
  if (!$('#timerPanel').hidden) setTimerScale(scale);
});
$$('[data-close]').forEach(btn=>btn.addEventListener('click',()=>{const panel=$('#'+btn.dataset.close);panel.hidden=true;const toggle=panel.id==='drawPanel'?$('#drawToggle'):$('#timerToggle');toggle.setAttribute('aria-expanded','false')}));
function draggable(panel,handle=$('.drag-handle',panel)){
  let drag;
  handle.addEventListener('pointerdown',event=>{
    if(drag || event.button!==0 || event.target.closest('button,input,label,a'))return;
    const rect=panel.getBoundingClientRect();
    drag={id:event.pointerId,x:event.clientX-rect.left,y:event.clientY-rect.top};
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    const rect=panel.getBoundingClientRect();
    panel.style.left=Math.max(0,Math.min(innerWidth-rect.width,event.clientX-drag.x))+'px';
    panel.style.top=Math.max(0,Math.min(innerHeight-rect.height,event.clientY-drag.y))+'px';
    panel.style.right='auto';
  });
  handle.addEventListener('lostpointercapture',()=>{drag=undefined});
}
draggable($('#drawPanel'));
draggable($('#timerPanel'),$('#timerPanel'));

// 閱讀劃記
const canvas=$('#annotationCanvas'), ctx=canvas.getContext('2d');let mode='browse',drawing=false,last=null,color='#ffe66d';
function sizeCanvas(){const old=document.createElement('canvas');old.width=canvas.width;old.height=canvas.height;old.getContext('2d').drawImage(canvas,0,0);canvas.width=document.documentElement.scrollWidth;canvas.height=document.documentElement.scrollHeight;ctx.drawImage(old,0,0)}
sizeCanvas();addEventListener('resize',sizeCanvas);
$$('[data-mode]').forEach(btn=>btn.addEventListener('click',()=>{mode=btn.dataset.mode;$$('[data-mode]').forEach(b=>b.classList.toggle('active',b===btn));canvas.classList.toggle('drawing',mode!=='browse')}));
$$('[data-color]').forEach(btn=>btn.addEventListener('click',()=>{color=btn.dataset.color;mode='draw';canvas.classList.add('drawing');$$('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode==='draw'))}));
canvas.addEventListener('pointerdown',e=>{drawing=true;last=[e.pageX,e.pageY];canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drawing)return;ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=mode==='erase'?42:+$('#brushSize').value;ctx.globalCompositeOperation=mode==='erase'?'destination-out':'source-over';ctx.strokeStyle=color;ctx.globalAlpha=mode==='erase'?1:.42;ctx.beginPath();ctx.moveTo(...last);ctx.lineTo(e.pageX,e.pageY);ctx.stroke();last=[e.pageX,e.pageY]});
canvas.addEventListener('pointerup',()=>drawing=false);canvas.addEventListener('pointercancel',()=>drawing=false);$('#clearCanvas').addEventListener('click',()=>ctx.clearRect(0,0,canvas.width,canvas.height));

// 課堂倒數
let timer=null,remaining=300,running=false,scale=1,audio;
function display(){const m=Math.floor(remaining/60),s=remaining%60;$('#timerDisplay').textContent=`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;$('#timerPanel').classList.toggle('warning',remaining<=10&&remaining>0)}
function beep(long=false){if(!$('#soundToggle').checked)return;try{audio=audio||new (AudioContext||webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=long?560:760;g.gain.value=.07;o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+(long?.55:.12))}catch{}}
function readInputs(){remaining=Math.max(0,(+$('#minutes').value||0)*60+(+$('#seconds').value||0));display()}
$('#minutes').addEventListener('change',()=>{if(!running)readInputs()});$('#seconds').addEventListener('change',()=>{if(!running)readInputs()});
$('#startTimer').addEventListener('click',()=>{if(running){clearInterval(timer);running=false;$('#startTimer').textContent='繼續';return}if(remaining<=0)readInputs();running=true;$('#startTimer').textContent='暫停';timer=setInterval(()=>{if(remaining>0){remaining--;display();if(remaining<=10)beep(remaining===0)}if(remaining<=0){clearInterval(timer);running=false;$('#startTimer').textContent='開始';beep(true)}},1000)});
$('#resetTimer').addEventListener('click',()=>{clearInterval(timer);running=false;readInputs();$('#startTimer').textContent='開始';$('#timerPanel').classList.remove('warning')});
const timerPanel=$('#timerPanel');
$('#timerColor').addEventListener('input',event=>timerPanel.style.setProperty('--timer-color',event.target.value));
function setTimerScale(next){
  if(timerPanel.hidden)return;
  const before=timerPanel.getBoundingClientRect();
  const limit=Math.min(2,(innerWidth-24)/300,(innerHeight-24)/300);
  scale=Math.min(limit,Math.max(.65,Math.round(next*100)/100));
  const diameter=300*scale;
  timerPanel.style.setProperty('--scale',scale);
  timerPanel.style.right='auto';
  timerPanel.style.left=Math.max(12,Math.min(innerWidth-diameter-12,before.right-diameter))+'px';
  timerPanel.style.top=Math.max(12,Math.min(innerHeight-diameter-12,before.top))+'px';
  $('#growTimer').disabled=scale>=limit-.001;
  $('#shrinkTimer').disabled=scale<=.65;
}
$('#growTimer').addEventListener('click',()=>setTimerScale(scale+.2));
$('#shrinkTimer').addEventListener('click',()=>setTimerScale(scale-.2));
addEventListener('resize',()=>setTimerScale(scale));
display();
