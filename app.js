async function init(){
const $ = s => document.querySelector(s)
const main = $('main'), dialog = $('dialog'), search = $('input[type=search]')
const {policies,runs,editable} = window.archive ?? await fetch('catalog.json').then(r=>r.json())
const policy = id => policies.find(p=>p.id===id)
const unique = items => [...new Set(items)]
const esc = text => String(text??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const clock = sec => [Math.floor(sec/60),Math.floor(sec%60)].map(n=>String(n).padStart(2,'0')).join(':')
const date = r => r.time.slice(0,16).replace('T',' ').replaceAll('-','.')
const theme = p => 'style="--accent:'+p.color+';--tint:'+p.tint+'"'
const results = ['已完成','未完成','待复核']
const status = r => '<span class="status s'+results.indexOf(r.result)+'">'+esc(r.result)+'</span>'
const paths = {
 arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',close:'m6 6 12 12M6 18 18 6',
 play:'M7 5v14l12-7Z', external:'M6 18 18 6M7 6h11v11',
 film:'M3 5h18v14H3zM7 5v14m10-14v14M3 10h4m10 0h4M3 14h4m10 0h4',
 box:'m12 2 9 5v10l-9 5-9-5V7Zm-9 5 9 5 9-5m-9 5v10M7 5l9 5',
 edit:'m15 5 4 4M4 20l5-1L21 7l-4-4L5 15Z'
}
function icon(id){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[id]+'"/></svg>'}
let task='', result='', shown=[]
runs.sort((a,b)=>b.time.localeCompare(a.time))
function card(p){
 const group=runs.filter(r=>r.policy===p.id)
 return `<a class="policy" href="#policy/${p.id}" ${theme(p)}>
 <img src="${p.art}" alt=""><h2>${esc(p.name)}</h2><div class="model">${esc(p.model)}</div>
 <div class="counts">${icon('box')}${unique(group.map(r=>r.task)).length} 类任务<i></i>${icon('film')}${group.length} 段录像</div>
 <span>查看评测 ${icon('arrow')}</span></a>`
}
function tile(r){
 const p=policy(r.policy)
 return `<button class="tile" data-open="${r.id}" ${theme(p)}>
 <div class="thumb"><img loading="lazy" src="${r.poster}" alt=""><span class="play">${icon('play')}</span><time>${clock(r.duration)}</time></div>
 <div class="caption"><div class="row"><h3>${esc(r.task)}</h3>${status(r)}</div>
 <div class="meta"><b>${esc(p.name)}</b><span>${date(r)}</span></div></div></button>`
}
function grid(rows){
 return '<div class="grid">'+rows.map(tile).join('')+'</div>'
}
const options=(values,sel)=>values.map(t=>'<option '+(sel===t?'selected':'')+'>'+esc(t)+'</option>').join('')
function render(){
 const page=location.hash.slice(1)||'home'
 const q=search.value.trim().toLowerCase()
 const home=page==='home'&&!q
 const p=page.startsWith('policy/')?policy(page.slice(7)):null
 document.querySelectorAll('nav a').forEach((a,i)=>a.classList.toggle('active',i===Number(!home&&!p)))
 const all=runs.filter(r=>!p||r.policy===p.id)
 const tasks=unique(all.map(r=>r.task))
 if(home){
   const seen=new Set()
   shown=runs.filter(r=>{
     const key=JSON.stringify([r.policy,r.task])
     if(seen.has(key))return false
     seen.add(key)
     return true
   })
   main.innerHTML=`<div class="intro"><h1>真机评测</h1><div>X1 机器人 <i></i> ${policies.length} 个策略 <i></i> ${tasks.length} 类任务 <i></i> ${runs.length} 段录像</div></div>
   <section class="policies">${policies.map(card).join('')}</section>
   <div class="section"><h2>任务回放</h2><a href="#videos">全部录像 ${icon('arrow')}</a></div>${grid(shown)}`
   return
 }
 shown=all.filter(r=>(!task||r.task===task)&&(!result||r.result===result)&&
   [r.task,r.prompt,policy(r.policy).name,policy(r.policy).model,r.note].some(v=>v?.toLowerCase().includes(q)))
 const group=unique(shown.map(r=>r.task))
 main.innerHTML=`<a class="back" href="#home">${icon('back')} 策略总览</a>
 <div class="intro"><h1>${p?esc(p.name):'实验录像'}</h1><div>${p?esc(p.model)+' <i></i> ':''}${all.length} 段录像 <i></i> ${results.map(s=>s+' '+all.filter(r=>r.result===s).length).join('　')}</div></div>
 <div class="filters">${['',...tasks].map(t=>`<button class="${t===task?'chosen':''}" data-task="${esc(t)}">${esc(t||'全部任务')}</button>`).join('')}
 <select aria-label="筛选结果"><option value="">全部结果</option>${options(results,result)}</select></div>
 ${group.map(t=>{
    const rows=shown.filter(r=>r.task===t)
    return '<div class="section"><h2>'+esc(t)+' <small>'+rows.length+'</small></h2></div>'+grid(rows)
 }).join('')||'<div class="empty">没有匹配的录像　<button data-reset>清除筛选</button></div>'}`
 $('main select').onchange=e=>{result=e.target.value;render()}
}
function reset(){
 search.value=task=result=''
 render()
}
window.onhashchange=()=>{reset();window.scrollTo(0,0)}
$('header').onclick=e=>{if(e.target.closest('a')) reset()}
search.oninput=()=>{task=result='';render()}
document.onkeydown=e=>{
 if(e.key==='/'&&!dialog.open&&document.activeElement!==search){e.preventDefault();search.focus()}
}
main.onclick=e=>{
 const el=e.target.closest('button')
 if(!el)return
 if(el.hasAttribute('data-reset'))return reset()
 if(el.hasAttribute('data-task')){task=el.dataset.task;render();return}
 if(el.dataset.open)openRun(shown.find(r=>r.id===el.dataset.open))
}
function openRun(r){
 const p=policy(r.policy)
 const link=r.link?`<a class="cloud" href="${esc(r.link)}" target="_blank" rel="noopener noreferrer">网盘原片 ${icon('external')}</a>`:''
 dialog.innerHTML=`<div class="playerhead"><strong>${esc(p.name)} · ${esc(r.task)}</strong>${status(r)}
 <button aria-label="关闭" data-close>${icon('close')}</button></div>
 ${r.views.length?'<video controls playsinline autoplay src="'+r.views[0].src+'"></video>':
 '<div class="remote"><img src="'+r.poster+'" alt="">'+(link||'<span>尚未添加网盘链接</span>')+'</div>'}
 <div class="info"><div class="controls">${r.views.map((v,i)=>`<button data-view="${i}" class="${i===0?'chosen':''}">${esc(v.name)}</button>`).join('')}
 ${r.views.length?link:''}${editable?'<button data-edit>'+icon('edit')+' 编辑结果与链接</button>':''}</div>
 <div class="meta">${date(r)}　·　${esc(p.model)}　·　${clock(r.duration)}</div>
 <h3>${esc(r.prompt)}</h3><p>${esc(r.note)}</p>
 <form hidden><label>评测结果<select name="result">${options(results,r.result)}</select></label>
 <label>网盘分享链接<input name="link" type="url" placeholder="粘贴 OneDrive 或其他网盘链接" value="${esc(r.link)}"></label>
 <label>评测备注<textarea name="note" rows="2">${esc(r.note)}</textarea></label><button class="chosen">保存</button><output></output></form></div>`
 if(!dialog.open) dialog.showModal()
 dialog.scrollTop=0
 $('[data-close]').onclick=()=>dialog.close()
 const video=$('video')
 if(video)video.onerror=()=>{video.insertAdjacentHTML('afterend','<p>本地原片无法播放，请检查文件路径。</p>')}
 dialog.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
    if(b.classList.contains('chosen'))return
    const t=video.currentTime,play=!video.paused
    dialog.querySelector('.controls .chosen').classList.remove('chosen')
    b.classList.add('chosen')
    video.autoplay=false
    video.src=r.views[b.dataset.view].src
    video.onloadedmetadata=()=>{video.currentTime=t;if(play)video.play()}
 })
 if(!editable)return
 const form=$('form')
 $('[data-edit]').onclick=()=>{form.hidden=!form.hidden;if(!form.hidden)form.scrollIntoView({block:'nearest'})}
 form.onsubmit=async e=>{
   e.preventDefault()
   const changes=Object.fromEntries(new FormData(form))
   const res=await fetch('/review/'+r.id,{method:'PUT',body:JSON.stringify(changes)})
   if(!res.ok){$('output').textContent='保存失败，请检查链接';return}
   Object.assign(r,changes)
   dialog.close()
   render()
 }
}
dialog.onclose=()=>dialog.replaceChildren()
dialog.onclick=e=>{
 if(e.target!==dialog)return
 const bounds=dialog.getBoundingClientRect()
 if(e.clientX<bounds.left || e.clientX>bounds.right || e.clientY<bounds.top || e.clientY>bounds.bottom)dialog.close()
}
render()
}
init()
