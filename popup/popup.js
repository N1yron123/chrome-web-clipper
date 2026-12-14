import { getClips, addClip, removeClip, toggleClipRead, clearReadClips, getSettings } from "../utils/storage.js";
const list=document.querySelector("#clips"), search=document.querySelector("#search"), filter=document.querySelector("#filter"), message=document.querySelector("#message");
let clips=[];
function say(t){message.textContent=t}
function render(){
 const term=search.value.trim().toLocaleLowerCase(), mode=filter.value;
 const shown=clips.filter(c=>[c.text,c.title,c.url].join(" ").toLocaleLowerCase().includes(term)&&(mode==="all"||(mode==="unread"&&!c.read)||(mode==="quotes"&&c.type==="quote")));
 list.replaceChildren();
 if(!shown.length){const p=document.createElement("p");p.className="empty";p.textContent="Записей не найдено";list.append(p);return}
 for(const c of shown){
  const card=document.createElement("article");card.className="clip";
  const top=document.createElement("div");top.className="clip-top";
  const type=document.createElement("span");type.className="type";type.textContent=c.type==="quote"?"Цитата":"Страница";
  const state=document.createElement("span");state.textContent=c.read?"Прочитано":"Новое";top.append(type,state);
  const a=document.createElement("a");a.href=c.url;a.target="_blank";a.rel="noopener noreferrer";a.dataset.action="open";a.dataset.id=c.id;a.textContent=c.title||c.text||c.url;
  const excerpt=document.createElement("p");excerpt.textContent=c.text||c.url;
  const meta=document.createElement("div");meta.className="meta";let host=c.url;try{host=new URL(c.url).hostname}catch{}meta.textContent=host+" · "+new Date(c.createdAt).toLocaleString();
  const actions=document.createElement("div");actions.className="actions";
  for(const [label,action] of [[c.read?"Не прочитано":"Прочитано","toggle"],["Копировать","copy"],["Удалить","delete"]]){const b=document.createElement("button");b.type="button";b.textContent=label;b.dataset.action=action;b.dataset.id=c.id;actions.append(b)}
  card.append(top,a,excerpt,meta,actions);list.append(card);
 }
}
async function refresh(){clips=await getClips();render()}
document.querySelector("#save-current").addEventListener("click",async()=>{
 try{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});if(!tab?.url||/^(chrome|edge|about):\/\//i.test(tab.url)){say("Эту системную страницу браузера сохранить нельзя.");return}
 const r=await addClip({type:"page",text:"",title:tab.title||tab.url,url:tab.url});say(r.added?"Страница сохранена.":"Такая запись уже существует.");await refresh()
 }catch(e){say("Ошибка сохранения: "+e.message)}
});
list.addEventListener("click",async e=>{
 const t=e.target.closest("[data-action]");if(!t)return;const {action,id}=t.dataset,c=clips.find(x=>x.id===id);
 try{if(action==="toggle")await toggleClipRead(id);if(action==="delete")await removeClip(id);
 if(action==="copy"&&c){await navigator.clipboard.writeText(c.type==="quote"?c.text:c.url);say("Скопировано в буфер обмена.")}
 if(action==="open"&&c){const s=await getSettings();if(s.autoMarkRead&&!c.read)await toggleClipRead(id)}
 await refresh()}catch(err){say("Не удалось выполнить действие: "+err.message)}
});
search.addEventListener("input",render);filter.addEventListener("change",render);
document.querySelector("#clear-read").addEventListener("click",async()=>{await clearReadClips();await refresh();say("Прочитанные записи очищены.")});
document.querySelector("#export").addEventListener("click",async()=>{const blob=new Blob([JSON.stringify(await getClips(),null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="web-clipper-export.json";a.click();URL.revokeObjectURL(url)});
document.querySelector("#options").addEventListener("click",()=>chrome.runtime.openOptionsPage());
chrome.storage.onChanged.addListener((c,a)=>{if(a==="local"&&c.clips)refresh()});refresh();