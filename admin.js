"use strict";
const cfg=globalThis.ORDER_CONFIG, login=document.querySelector("#login"), panel=document.querySelector("#panel"), status=document.querySelector("#status"), orders=document.querySelector("#orders"), filter=document.querySelector("#filter");
const enter=document.querySelector("#enter"); let token="", cursor=""; const more=document.querySelector("#more");
const labels={new:"Новая",confirmed:"Подтверждена",done:"Выполнена",cancelled:"Отменена"};
try{const u=new URL(cfg.api);enter.disabled=u.protocol!=="https:";if(!enter.disabled)status.textContent="";}catch{}
async function call(path,method="GET",body){
  const headers={};if(body!==undefined)headers["Content-Type"]="application/json";if(token)headers.Authorization="Bearer "+token;
  const r=await fetch(cfg.api.replace(/\/$/,"")+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(12000),cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"});
  const data=await r.json();if(!r.ok){const e=new Error(data.error||"Не удалось загрузить данные.");e.code=r.status;throw e;}return data;
}
function say(s){status.textContent=s;}
function el(tag,txt){const e=document.createElement(tag);e.textContent=txt;return e;}
function reset(){token="";login.hidden=false;panel.hidden=true;orders.replaceChildren();cursor="";more.hidden=true;}
function err(e){if(e.code===401&&token){reset();say("Сессия истекла. Войди снова.");}else say(e.message||"Нет связи с сервером.");}
async function load(append=false){
  const activeToken=token,activeFilter=filter.value;
  if(!activeToken||append&&!cursor)return;const before=append?cursor:"";say("Загрузка…");
  try{
    const data=await call("/admin/orders?status="+encodeURIComponent(activeFilter)+"&before="+encodeURIComponent(before));
    if(activeToken!==token||activeFilter!==filter.value)return;
    const frag=document.createDocumentFragment();
    for(const o of data.orders){
      const box=el("article","");box.className="order-card";
      box.append(el("h2","Заявка №"+o.reference),el("small",new Date(o.created_at).toLocaleString("ru-RU",{timeZone:"Europe/Moscow"})+" МСК"));
      const list=el("ul","");for(const i of o.items)list.append(el("li",i.product+" · "+i.quantity+" "+(i.unit==="kg"?"кг":"шт.")));box.append(list);
      const contact=el("p",""); const tg=el("a",o.telegram);tg.href="https://t.me/"+o.telegram.slice(1);tg.target="_blank";tg.rel="noopener noreferrer";
      const ph=el("a",o.phone);ph.href="tel:"+o.phone;contact.append(tg," · ",ph);box.append(contact);if(o.note)box.append(el("p",o.note));
      const select=el("select","");select.setAttribute("aria-label","Статус заявки "+o.reference);
      for(const [key,name] of Object.entries(labels)){const opt=el("option",name);opt.value=key;opt.selected=key===o.status;select.append(opt);}
      select.onchange=async()=>{select.disabled=true;try{await call("/admin/orders/"+o.reference,"PATCH",{status:select.value});await load();}catch(e){if(token===activeToken){select.value=o.status;err(e);}}finally{select.disabled=false;}};
      box.append(select);frag.append(box);
    }
    if(append){orders.append(frag);}else{orders.replaceChildren(frag);}cursor=data.next||"";more.hidden=!cursor;say(orders.children.length?"":"Здесь пока нет заявок."); 
  }catch(e){if(activeToken===token)err(e);}
}
login.onsubmit=async ev=>{ev.preventDefault();if(enter.disabled)return;enter.disabled=true;try{const d=await call("/admin/login","POST",{password:login.password.value});token=d.token;login.reset();login.hidden=true;panel.hidden=false;await load();}catch(e){login.reset();err(e);}finally{enter.disabled=false;}};
document.querySelector("#refresh").onclick=()=>load();filter.onchange=()=>load();more.onclick=()=>load(true);document.querySelector("#logout").onclick=()=>{if(token)call("/admin/logout","POST",{}).catch(()=>{});reset();say("Ты вышел из кабинета.");};
setInterval(()=>{if(token&&!document.hidden&&orders.children.length<=100)load();},30000);
