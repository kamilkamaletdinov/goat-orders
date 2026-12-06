"use strict";
const cfg=globalThis.ORDER_CONFIG, form=document.querySelector("#order"), items=document.querySelector("#items");
const add=document.querySelector("#add"), submit=document.querySelector("#submit"), result=document.querySelector("#result");
function addItem(){
  if(items.children.length>=10) return;
  const row=document.querySelector("#row").content.firstElementChild.cloneNode(true);
  row.querySelector(".remove").onclick=()=>{if(items.children.length>1){row.remove(); sync();}};
  items.append(row); sync();
}
function sync(){add.disabled=items.children.length>=10; for(const b of items.querySelectorAll(".remove")) b.disabled=items.children.length===1;}
function show(s){result.textContent=s;result.hidden=false;}
function endpoint(v){try{const u=new URL(v);return u.protocol==="https:"&&u.hostname&&u.username===""&&u.password==="";}catch{return false;}}
if(endpoint(cfg.api)&&endpoint(cfg.privacy)){
  form.hidden=false; document.querySelector("#gate").hidden=true; document.querySelector("#privacy").href=cfg.privacy;
  addItem(); add.onclick=addItem;
}
let pendingKey, previousPayload;
form.onsubmit=async ev=>{
  ev.preventDefault(); if(submit.disabled||form.hidden) return;
  const f=new FormData(form), payload=JSON.stringify({telegram:f.get("telegram"),phone:f.get("phone"),note:f.get("note"),extra:f.get("extra"),consent:f.get("consent")==="on",
      items:Array.from(items.children,row=>Object.fromEntries(Array.from(row.querySelectorAll("input,select"),el=>[el.name,el.value])))});
  if(previousPayload!==payload){pendingKey=crypto.randomUUID();previousPayload=payload;}
  submit.disabled=true; show("Отправляем…");
  try{
    const response=await fetch(cfg.api.replace(/\/$/,"")+"/orders",{method:"POST",headers:{"Content-Type":"application/json","Idempotency-Key":pendingKey},body:payload,signal:AbortSignal.timeout(12000),referrerPolicy:"no-referrer",credentials:"omit",cache:"no-store"});
    const data=await response.json();
    if(!response.ok||!data.reference){show(data.error||"Не удалось отправить. Попробуй ещё раз.");return;}
    form.reset();items.replaceChildren();addItem();previousPayload=null;form.hidden=true;
    show("Заявка №"+data.reference+" отправлена. Продавец свяжется с тобой для подтверждения.");
  }catch{show("Не удалось получить подтверждение. Попробуй ещё раз: повтор с теми же данными не создаст дубль.");}
  finally{submit.disabled=false;}
};
