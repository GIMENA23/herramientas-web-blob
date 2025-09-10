// Helpers
const $ = (q, ctx = document) => ctx.querySelector(q);
const $$ = (q, ctx = document) => [...ctx.querySelectorAll(q)];
function toast(msg, t = 2200){ const box = $('#toasts'); const el = document.createElement('div'); el.className='toast'; el.textContent=msg; box.appendChild(el); setTimeout(()=>el.remove(), t); }
function humanSize(b){ if(b<1024) return `${b} B`; if(b<1024*1024) return `${(b/1024).toFixed(1)} KB`; return `${(b/1024/1024).toFixed(1)} MB`; }

// Tabs
$$('.tab').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    $$('.tab').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    const tgt = btn.dataset.target;
    $$('.panel').forEach(p=>p.classList.remove('active'));
    $('#'+tgt).classList.add('active');
  });
});

// 1) TXT (codificación eliminada, siempre UTF-8)
const txtArea = $('#txt-file-content');
const txtName = $('#txt-file-name');
const btnTxt  = $('#download-txt-button');
const txtInfo = $('#txt-info-message');
const copyTxt = $('#copy-txt');

btnTxt.addEventListener('click', ()=>{
  const name = (txtName.value.trim() || 'mi-nota') + '.txt';
  const blob = new Blob([txtArea.value], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 120);
  txtInfo.textContent = `Archivo “${name}” descargado.`;
  toast('📄 TXT descargado');
});
window.addEventListener('keydown', (e)=>{
  if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='s'){
    if(document.activeElement===txtArea || document.activeElement===txtName){ e.preventDefault(); btnTxt.click(); }
  }
});
copyTxt.addEventListener('click', async ()=>{
  try{ await navigator.clipboard.writeText(txtArea.value); toast('📋 Copiado al portapapeles'); }
  catch{ toast('⚠️ No se pudo copiar', 1600); }
});

// (el resto del código de Firma, Archivos y Audio queda igual que en la última versión)


// 2) Firma
const canvas = $('#signature-pad'), ctx = canvas.getContext('2d');
const clearSignatureButton = $('#clear-signature-button');
const previewSignatureButton = $('#preview-signature-button');
const downloadSignatureButton = $('#download-signature-button');
const signaturePreview = $('#signature-preview');
const signatureInfoMessage = $('#signature-info-message');
const penColor = $('#pen-color'), penSize = $('#pen-size');

let drawing=false,lastX=0,lastY=0;
ctx.strokeStyle = penColor.value; ctx.lineWidth = +penSize.value; ctx.lineCap='round';
penColor.addEventListener('input', ()=> ctx.strokeStyle = penColor.value);
penSize.addEventListener('input', ()=> ctx.lineWidth = +penSize.value);

function pos(e){ const r=canvas.getBoundingClientRect(); const cx=(e.touches?e.touches[0].clientX:e.clientX)-r.left; const cy=(e.touches?e.touches[0].clientY:e.clientY)-r.top; return {x:cx*(canvas.width/r.width), y:cy*(canvas.height/r.height)}}
function start(e){ drawing=true; const p=pos(e); lastX=p.x; lastY=p.y; }
function move(e){ if(!drawing) return; e.preventDefault(); const p=pos(e); ctx.beginPath(); ctx.moveTo(lastX,lastY); ctx.lineTo(p.x,p.y); ctx.stroke(); lastX=p.x; lastY=p.y; }
function end(){ drawing=false; }
canvas.addEventListener('mousedown',start); canvas.addEventListener('mousemove',move); window.addEventListener('mouseup',end);
canvas.addEventListener('touchstart',start,{passive:false}); canvas.addEventListener('touchmove',move,{passive:false}); canvas.addEventListener('touchend',end);

clearSignatureButton.addEventListener('click', ()=>{ ctx.clearRect(0,0,canvas.width,canvas.height); signaturePreview.style.display='none'; signatureInfoMessage.textContent='Firma borrada.'; toast('🧹 Firma borrada'); });
previewSignatureButton.addEventListener('click', ()=>{ signaturePreview.src = canvas.toDataURL('image/png'); signaturePreview.style.display='block'; signatureInfoMessage.textContent='Vista previa generada.'; toast('👀 Vista previa'); });
downloadSignatureButton.addEventListener('click', ()=>{ canvas.toBlob((blob)=>{ if(!blob){ signatureInfoMessage.textContent='Dibuja tu firma primero.'; return; } const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='mi-firma.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),120); toast('⬇️ Firma descargada'); }, 'image/png'); });

// 3) Archivos (Blob/ObjectURL, sin limpiar vistas ni opción PDF embebido)
const fileInput = $('#file-viewer-input'), previewGrid = $('#preview-grid');
const dropZone = $('#drop-zone'), fileCount = $('#file-count');

const urlRegistry = new Set();
function makeURL(blobOrFile){ const u=URL.createObjectURL(blobOrFile); urlRegistry.add(u); return u; }
function revokeAll(){ for(const u of urlRegistry){ URL.revokeObjectURL(u); } urlRegistry.clear(); }
window.addEventListener('beforeunload', revokeAll);

function badgeTypeFrom(file){
  const t=(file.type||'').split('/')[0];
  if(t==='image')return'Imagen';
  if(t==='video')return'Video';
  if(t==='audio')return'Audio';
  if(file.type==='application/pdf')return'PDF';
  if(/json|csv|md|plain/.test(file.type)||/\.(txt|json|csv|md|log)$/i.test(file.name))return'Texto';
  return'Archivo';
}

function cardWrap(file, contentEl, url){
  const card=document.createElement('div'); card.className='card';
  const head=document.createElement('header');
  const title=document.createElement('div'); title.className='name'; title.textContent=file.name;
  const meta=document.createElement('div'); meta.className='meta'; meta.textContent=humanSize(file.size);
  head.appendChild(title);
  const right=document.createElement('div'); right.style.display='flex'; right.style.gap='8px'; right.style.alignItems='center';
  const badge=document.createElement('span'); badge.className='badge-type'; badge.textContent=badgeTypeFrom(file);
  right.appendChild(badge); right.appendChild(meta); head.appendChild(right);
  card.appendChild(head);

  const wrap=document.createElement('div'); wrap.className='content'; wrap.appendChild(contentEl);
  card.appendChild(wrap);

  const actions=document.createElement('div'); actions.className='actions';
  const a=document.createElement('a'); a.href=url; a.download=file.name; a.className='btn'; a.textContent='⬇️ Descargar';
  const del=document.createElement('button'); del.className='btn'; del.textContent='🗑️ Eliminar vista';
  del.onclick=()=>{ URL.revokeObjectURL(url); urlRegistry.delete(url); card.remove(); updateFileCount(-1); };
  actions.appendChild(a); actions.appendChild(del);
  card.appendChild(actions);

  return card;
}

function updateFileCount(delta){ fileCount.textContent = String(Math.max(0,(+fileCount.textContent)+delta)); }

function previewFile(file){
  const url = makeURL(file); let el;
  if(file.type.startsWith('image/')){
    const img=document.createElement('img'); img.src=url; img.alt=file.name; img.style.maxWidth='100%'; img.style.maxHeight='240px'; img.loading='lazy'; el=img;
  }
  else if(file.type==='application/pdf'){
    const iframe=document.createElement('iframe'); iframe.src=url; iframe.title=file.name;
    iframe.style.width='100%'; iframe.style.height='260px'; iframe.style.border='1px solid var(--ring)'; el=iframe;
  }
  else if(file.type.startsWith('video/')){
    const v=document.createElement('video'); v.src=url; v.controls=true; v.style.width='100%'; v.style.maxHeight='260px'; el=v;
  }
  else if(file.type.startsWith('audio/')){
    const a=document.createElement('audio'); a.src=url; a.controls=true; a.style.width='100%'; el=a;
  }
  else if(file.type==='text/plain'||file.type==='application/json'||/\.(txt|json|csv|md|log)$/i.test(file.name)){
    const pre=document.createElement('pre'); pre.style.whiteSpace='pre-wrap'; pre.style.maxHeight='220px'; pre.style.overflow='auto'; pre.style.background='var(--panel)'; pre.style.padding='8px'; pre.style.border='1px solid var(--ring)'; pre.style.borderRadius='8px';
    const fr=new FileReader(); fr.onload=()=>{ const t=String(fr.result); pre.textContent=t.length>8000?(t.slice(0,8000)+'\n...'):t; }; fr.readAsText(file); el=pre;
  }
  else if(file.type==='application/vnd.openxmlformats-officedocument.wordprocessingml.document'||/\.docx$/i.test(file.name)){
    const p=document.createElement('p'); p.textContent='Vista previa DOCX no soportada. Descarga para abrir.'; el=p;
  }
  else{
    const p=document.createElement('p'); p.textContent=`Tipo no soportado (${file.type||'desconocido'}).`; el=p;
  }

  const card = cardWrap(file, el, url);
  $('#preview-grid').prepend(card);
  updateFileCount(+1);
}

function handleFiles(list){ [...list].forEach(previewFile); toast('🗂️ Archivos agregados'); }

// Input y drag&drop
fileInput.addEventListener('change', (e)=> handleFiles(e.target.files));
['dragenter','dragover','dragleave','drop'].forEach(evt=>{
  dropZone.addEventListener(evt, ev=>{
    ev.preventDefault(); ev.stopPropagation();
    if(evt==='dragenter'||evt==='dragover') dropZone.classList.add('hover'); else dropZone.classList.remove('hover');
  });
});
dropZone.addEventListener('click', ()=> fileInput.click());
dropZone.addEventListener('drop', (e)=> handleFiles(e.dataTransfer.files));

// 4) Audio
const startRecordButton = $('#start-record'), stopRecordButton = $('#stop-record');
const downloadAudioButton = $('#download-audio'), audioMessage = $('#audio-message');
const audioPlayback = $('#audio-playback'), micDot = $('#mic-dot');
let mediaRecorder, audioChunks=[];

startRecordButton.addEventListener('click', async ()=>{
  audioChunks=[]; audioPlayback.style.display='none';
  startRecordButton.disabled=true; stopRecordButton.disabled=false;
  micDot.classList.add('live'); audioMessage.textContent='Grabando...';
  try{
    const stream = await navigator.mediaDevices.getUserMedia({audio:true});
    mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.ondataavailable = ev => { if(ev.data.size) audioChunks.push(ev.data); };
    mediaRecorder.onstop = ()=>{
      const blob = new Blob(audioChunks, {type: audioChunks[0]?.type || 'audio/webm'});
      const url = URL.createObjectURL(blob);
      audioPlayback.src = url; audioPlayback.style.display='block';
      downloadAudioButton.href = url; downloadAudioButton.download='grabacion.webm'; downloadAudioButton.style.display='inline-block';
      audioMessage.textContent='Grabación finalizada.'; toast('🎧 Audio listo');
    };
    mediaRecorder.start();
  }catch(err){
    audioMessage.textContent = 'Error: '+err.message;
    startRecordButton.disabled=false; stopRecordButton.disabled=true; micDot.classList.remove('live');
  }
});
stopRecordButton.addEventListener('click', ()=>{
  if(mediaRecorder && mediaRecorder.state==='recording'){
    mediaRecorder.stop(); startRecordButton.disabled=false; stopRecordButton.disabled=true; micDot.classList.remove('live');
  }
});
