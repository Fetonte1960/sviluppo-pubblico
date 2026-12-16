"use strict";
// Demo only. GitHub Pages hosts this static frontend; the authorized API URL is configured explicitly.
// No Neon credentials, company identity tokens or internal secrets in the frontend.
const APP_VERSION="1.15.4";
const $ = id => document.getElementById(id);
const escapeHtml = s => String(s ?? "").replace(/[&<>"']/g, c =>
  ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Public API origin is not a secret. Quote calculations and internal costs remain on Render.
const integratedMode=document.documentElement.dataset.integrated==="true";
const defaultApiBase = integratedMode?location.origin+"/preventivi":"https://preventivi-demo-api.onrender.com";
// Ignora configurazioni legacy di API arbitrarie su Pages: non inviare bearer fuori dominio TEST.
let apiBase = integratedMode?defaultApiBase:location.hostname==="fetonte1960.github.io"
 ? defaultApiBase : (localStorage.getItem("preventivi-demo-api") || defaultApiBase);
// In ambiente Pages i bearer possono raggiungere soltanto il backend TEST autorizzato.
function checkApiOrigin(){
 if(integratedMode&&apiBase!==defaultApiBase)throw Error("API integrata non valida.");
 if(location.hostname==="fetonte1960.github.io" && apiBase!==defaultApiBase)
   throw Error("Per sicurezza FastPharma Access consente solo il backend Preventivi TEST.");
}
const accessClientId="fastpharma-preventivi";
const accessTransactionKey="fastpharma.preventivi.pkce.v1";
// One presentation flag for both distribution profiles; release timing is
// controlled by the published commit, never by blocking integrated mode.
// Identical data, APIs and OIDC scopes continue to be used in either view.
const projectMode=(()=>{
 const params=new URLSearchParams(location.search);
 if((params.has("progetti")&&!["0","false","no"].includes(
   String(params.get("progetti")).toLowerCase()))||
   ["progetti"].includes(String(params.get("modalita")||params.get("mode")||"").toLowerCase()))
   return true;
 // Preserve the launch choice across the external OIDC redirect, whose
 // registered redirect_uri cannot contain custom query parameters.
 if(params.has("code")||params.has("error")){
  try{return JSON.parse(sessionStorage.getItem(accessTransactionKey)||"null")
    ?.presentation==="progetti";}catch{return false;}
 }
 return false;
})();
const accessRedirect=integratedMode?location.origin+"/preventivi/":location.origin+location.pathname;
// Purely presentational terminology; API paths, user-entered values and document
// identifiers keep their original, immutable "preventivo" semantics.
function viewText(value){
 if(!projectMode||typeof value!=="string")return value;
 return value.replace(/\bpreventivi\b|\bpreventivo\b/gi,word=>{
  const plural=word.toLowerCase()==="preventivi";
  const translated=plural?"progetti":"progetto";
  return word===word.toUpperCase()?translated.toUpperCase():
    word[0]===word[0].toUpperCase()?
      translated[0].toUpperCase()+translated.slice(1):translated;
 });
}
function viewConfirm(message){return window.confirm(viewText(message));}
function viewAlert(message){window.alert(viewText(message));}
function applyProjectPresentation(){
 if(!projectMode)return;
 document.documentElement.dataset.presentation="progetti";
 document.title=viewText(document.title);
 for(const id of ["tabQuote","tabPrices","bimCadNext","manageIssuer",
                  "issuerApplyToQuote","quoteDirection"]){
  const element=$(id);if(!element)continue;
  element.hidden=true;element.setAttribute("aria-hidden","true");
  if("disabled" in element)element.disabled=true;
 }
 // In the project phase the quote lifecycle, pricing, printing and revision
 // controls must not be presented, even though their archived data remains.
 const directionSelector=document.querySelector(".header-mode");
 if(directionSelector)directionSelector.hidden=true;
 const commercial=document.querySelector(".general-document-actions");
 if(commercial)commercial.hidden=true;
 $("chapterTotalsSection").hidden=true;
 const issuerDialog=$("issuerDialog");
 if(issuerDialog?.open)issuerDialog.close();
 // These nodes contain business-authored titles, descriptions and names:
 // never rewrite their contents merely to change the UI's vocabulary.
 const dataRoots="#quoteList,#templateList,#issuerCards,#bimCadGrid,"+
  "#quoteChapterSummary,#currentQuoteHeader,#chapterCurrentQuote,"+
  "#openedQuote,#openedRecipient,#bimCadQuoteLabel,#selectedIssuerName,"+
  "#chosenIssuer,#company,#ownRecipient,#crmOrganization,#quoteCommessa";
 const forbidden="script,style,noscript,code,pre,textarea";
 function translateText(node){
  if(node.nodeType!==3||!node.parentElement||
     node.parentElement.closest(forbidden)||node.parentElement.closest(dataRoots))return;
  const updated=viewText(node.nodeValue);
  if(updated!==node.nodeValue)node.nodeValue=updated;
 }
 function translateElement(element){
  if(element.nodeType!==1)return;
  if(!element.matches(forbidden)&&!element.closest(dataRoots)){
   for(const name of ["title","aria-label","placeholder"]){
    if(!element.hasAttribute(name))continue;
    const value=element.getAttribute(name),updated=viewText(value);
    if(value!==updated)element.setAttribute(name,updated);
   }
   if(element.matches('input[type="button"],input[type="submit"]')&&element.hasAttribute("value")){
    const value=element.getAttribute("value"),updated=viewText(value);
    if(value!==updated)element.setAttribute("value",updated);
   }
  }
  for(const node of element.querySelectorAll("*")){
   if(node.matches(forbidden)||node.closest(dataRoots))continue;
   for(const name of ["title","aria-label","placeholder"]){
    if(!node.hasAttribute(name))continue;
    const old=node.getAttribute(name),next=viewText(old);
    if(old!==next)node.setAttribute(name,next);
   }
  }
  const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT);
  let current;while((current=walker.nextNode()))translateText(current);
 }
 translateElement(document.body);
 const observer=new MutationObserver(events=>{
  for(const event of events){
   if(event.type==="characterData")translateText(event.target);
   else if(event.type==="attributes")translateElement(event.target);
   else for(const node of event.addedNodes){
    if(node.nodeType===3)translateText(node);
    else if(node.nodeType===1)translateElement(node);
   }
  }
 });
 observer.observe(document.body,{subtree:true,childList:true,characterData:true,
  attributes:true,attributeFilter:["title","aria-label","placeholder"]});
 // In project mode the chapter editor is the final operational step.
 const chapterHint=document.querySelector("#chapterPanel .chapter-admin-layout aside .hint");
 if(chapterHint)chapterHint.textContent=
  "Doppio clic sulla riga desiderata per inserirla nel progetto aperto.";
 const bimHeading=document.querySelector("#bimCadPanel .bimcad-header h2");
 if(bimHeading)bimHeading.textContent="3. BIM-CAD — elaborati del progetto";
}
let accessToken="",accessMeta=null,localDemo=false;
function showServiceVersion(info){
 const v=info?.serviceVersion;
 const label=typeof v==="string"&&/^\d+\.\d+\.\d+$/.test(v)?"Servizio V"+v:"Servizio: n.d.";
 for(const id of ["serviceVersion","infoServiceVersion"])if($(id))$(id).textContent=label;
}
function accessFeedback(message,error=false){
 const label=$("accessStatus");label.textContent=viewText(message);
 label.style.color=error?"#a12727":"#36596a";
}
function showAccess(enabled){
 $("accessGate").hidden=!enabled;
 document.querySelector("main").hidden=enabled;
 document.querySelector("header.compact-header").hidden=enabled;
}
const urlSafe=bytes=>btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(""))
 .replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
async function loadAccessMetadata(){
 if(accessMeta)return accessMeta;
 checkApiOrigin();
 for(let attempt=0;attempt<3;attempt++){
  if(attempt)await new Promise(resolve=>setTimeout(resolve,3000));
  try{
   const res=await fetch(apiBase+"/api/meta",{cache:"no-store",signal:AbortSignal.timeout(25000)});
   if(!res.ok)throw Error("HTTP "+res.status);
   const info=await res.json();
   showServiceVersion(info);
   if(info.authentication==="demo-local" && location.hostname!=="fetonte1960.github.io"){
    localDemo=true;accessMeta=info;return info;
   }
   if(info.authentication!=="openid-connect"||info.oidcClientId!==accessClientId||
      typeof info.oidcAuthorization!=="string"||!info.oidcAuthorization.startsWith("https://")||
      typeof info.oidcToken!=="string"||!info.oidcToken.startsWith("https://")||
      new URL(info.oidcAuthorization).origin!==new URL(info.oidcToken).origin)
     throw Error("Il servizio Preventivi non è configurato per FastPharma Access.");
   accessMeta=info;
   $("storageDescription").textContent=info.storage==="postgres"
     ? "Archivio aziendale PostgreSQL Neon: preventivi e progetti sono persistenti e riapribili dopo un riavvio."
     : "Modalità DEMO: i dati sintetici in RAM possono scomparire dopo il riavvio del servizio.";
   return info;
  }catch(e){if(attempt===2)throw e;}
 }
 throw Error("Provider FastPharma Access non disponibile.");
}
async function beginAccessLogin(){
 const button=$("accessLogin");button.disabled=true;
 accessFeedback("Collegamento al servizio di autenticazione FastPharma…");
 try{
  const info=await loadAccessMetadata();
  if(integratedMode){
   if(localDemo)throw Error("DEMO non consentita nel gestionale integrato.");
   $("accessGate").hidden=true;
   const token=await window.FastPharmaIntegratedAuth.authorize(info,accessClientId,"preventivi",accessRedirect);
   if(!token)return;
   accessToken=token;await request("/api/auth/check");await connect();showAccess(false);return;
  }
  if(localDemo){showAccess(false);await connect();return;}
  const verifier=urlSafe(crypto.getRandomValues(new Uint8Array(32)));
  const state=urlSafe(crypto.getRandomValues(new Uint8Array(32)));
  const nonce=urlSafe(crypto.getRandomValues(new Uint8Array(32)));
  const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier));
  sessionStorage.setItem(accessTransactionKey,JSON.stringify({
   verifier,state,redirect:accessRedirect,at:Date.now(),
   picker:selectForCommesse?commesseNonce:null,
   presentation:projectMode?"progetti":"preventivi"
  }));
  const uri=new URL(info.oidcAuthorization);
  for(const [key,value] of Object.entries({
   client_id:accessClientId,redirect_uri:accessRedirect,
   response_type:"code",response_mode:"query",scope:"openid profile preventivi",
   state,nonce,code_challenge:urlSafe(new Uint8Array(hash)),code_challenge_method:"S256"
  }))uri.searchParams.set(key,value);
  location.assign(uri.href);
 }catch(e){
  showAccess(true);accessFeedback("Autenticazione non avviata: "+e.message,true);button.disabled=false;
 }
}
async function completeAccessLogin(){
 const params=new URLSearchParams(location.search);
 const code=params.get("code"),error=params.get("error");
 if(!code&&!error)return false;
 const raw=sessionStorage.getItem(accessTransactionKey);
 sessionStorage.removeItem(accessTransactionKey);
 let t;try{t=JSON.parse(raw||"null");}catch{t=null;}
 const returned=t?.picker && t.picker===commesseNonce
   ? "?picker=commesse&nonce="+commesseNonce : projectMode?"?progetti":"";
 history.replaceState(null,"",location.pathname+returned+location.hash);
 if(error)throw Error("FastPharma Access: "+error);
 if(!t||t.state!==params.get("state")||t.redirect!==accessRedirect||
    typeof t.verifier!=="string"||!Number.isFinite(t.at)||
    Date.now()-t.at>10*60*1000)
   throw Error("Risposta FastPharma Access non corrispondente o scaduta.");
 const info=await loadAccessMetadata();
 const body=new URLSearchParams({
  grant_type:"authorization_code",client_id:accessClientId,
  code,redirect_uri:accessRedirect,code_verifier:t.verifier
 });
 const res=await fetch(info.oidcToken,{
  method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},
  body,credentials:"omit",cache:"no-store"
 });
 const result=await res.json().catch(()=>({}));
 if(!res.ok||typeof result.access_token!=="string")
   throw Error("Token FastPharma Access non ricevuto ("+(result.error||res.status)+").");
 accessToken=result.access_token;
 await request("/api/auth/check");
 showAccess(false);
 accessFeedback("Sessione FastPharma Access attiva.");
 await connect();
 return true;
}
async function startAccess(){
 showAccess(true);
 if(integratedMode)$("accessGate").hidden=true;
 $("accessLogin").onclick=()=>{void beginAccessLogin();};
 try{
  if(!integratedMode&&await completeAccessLogin())return;
  await beginAccessLogin();
 }catch(e){
  accessToken="";
  showAccess(true);
  accessFeedback("Accesso non riuscito: "+e.message,true);
  $("accessLogin").disabled=false;
 }
}
// Public demo sessions are independent; this ID is not an authentication credential.
let demoSession = localStorage.getItem("preventivi-demo-session");
if(!demoSession || !/^[0-9a-f-]{36}$/i.test(demoSession)){
  demoSession=crypto.randomUUID();
  localStorage.setItem("preventivi-demo-session",demoSession);
}
let companyId = "", quote = null, catalog = [], prices = [], batches = [], allQuotes = [], dossier = [];

/* Selettore opzionale per Gestione Commesse: restituisce solo snapshot COMMERCIALE.
   Nessuna chiave, costo interno o credenziale viene trasferito. */
const importParams=new URLSearchParams(location.search);
const commesseReturnKey="fastpharma.preventivi.commesse-picker.v1";
const requestedNonce=importParams.get("nonce")||"";
const fromCommesse=importParams.get("picker")==="commesse" &&
 /^[a-f0-9]{32}$/.test(requestedNonce) &&
 /^https:\/\/fetonte1960\.github\.io\/sviluppo-pubblico\/commesse\/Fastpharma-Commesse\//.test(document.referrer) &&
 Boolean(window.opener);
if(fromCommesse)sessionStorage.setItem(commesseReturnKey,JSON.stringify({
 nonce:requestedNonce,at:Date.now()
}));
let rememberedPicker;
try{rememberedPicker=JSON.parse(sessionStorage.getItem(commesseReturnKey)||"null");}
catch{rememberedPicker=null;}
const resumingPicker=(importParams.has("code")||importParams.has("error")) &&
 rememberedPicker && /^[a-f0-9]{32}$/.test(rememberedPicker.nonce||"") &&
 Date.now()-rememberedPicker.at<10*60*1000 && Boolean(window.opener);
const commesseNonce=fromCommesse?requestedNonce:
 resumingPicker?rememberedPicker.nonce:"";
const selectForCommesse=Boolean(fromCommesse||resumingPicker);
async function chooseForCommesse(id){
 if(!selectForCommesse||!window.opener||window.opener.closed)return;
 const q=await request('/api/quotes/'+encodeURIComponent(id)+'?companyId='+encodeURIComponent(companyId));
 if(q.nostraOrganizzazione===false)
   throw Error("Un preventivo ricevuto non può essere utilizzato come offerta cliente.");
 const t=await request('/api/quotes/'+encodeURIComponent(id)+'/totals?companyId='+encodeURIComponent(companyId));
 const recipient=(q.draft?.recipient?.name||'').trim();
 const subject=String(q.draft?.subject||q.subject||'').trim();
 const taxable=Number(t.taxable??t.totalExcludingVat??0);
 if(!recipient||!subject||!Number.isFinite(taxable)||taxable<0)
   throw Error('Dati commerciali incompleti: verificare il preventivo e il destinatario.');
 const snapshot={id:String(q.id),reference:String(q.reference||''),subject,
  recipientName:recipient,taxable,source:'Preventivi-DEMO',partial:!!t.partial};
 window.opener.postMessage({type:'fastpharma-commesse.quote-selected',
   nonce:commesseNonce,...snapshot},location.origin);
 status('Preventivo inviato a Gestione Commesse; puoi chiudere questa finestra.');
 window.close();
}

let companies = [], creatingIssuer = false, issuerFormBaseline = "";
let commesseOptions=[];
// Context selector: display only the requested type, never rewrite archived offers.
let quoteDirection = "emessi";
const issuerMode = c => c?.nostraOrganizzazione === false ? "ricevuti" : "emessi";
const quoteMode = q => q?.nostraOrganizzazione === false ? "ricevuti" : "emessi";
// The persisted snapshot determines whether the document was issued/received.
// Projects additionally require an issuer currently registered as one of ours.
// The same archive and API continue to serve the normal quotation mode.
function projectEligibleQuote(q){
  if(!q||q.nostraOrganizzazione===false)return false;
  const issuer=companies.find(c=>c.id===q.companyId);
  return Boolean(issuer&&issuer.nostraOrganizzazione!==false);
}
function availableIssuers(){
  return companies.filter(c=>issuerMode(c)===(projectMode?"emessi":quoteDirection));
}
function updateModeControls(){
  if(projectMode)quoteDirection="emessi";
  $("chapterTotalsSection").hidden=projectMode;
  const incoming=quoteDirection==="ricevuti";
  $("quoteDirection").value=quoteDirection;
  $("crmRecipientWrap").hidden=incoming;
  $("loadFromContacts").hidden=incoming;
  $("openContacts").hidden=incoming;
  $("ownRecipientWrap").hidden=!incoming;
  $("crmLinkStatus").hidden=incoming;
  // The receiving organization is picked from our existing issuer records.
  const ours=companies.filter(c=>c.nostraOrganizzazione!==false);
  const previous=$("ownRecipient").value;
  $("ownRecipient").innerHTML=ours.map(c=>
    '<option value="'+escapeHtml(c.id)+'">'+escapeHtml(c.details.name)+'</option>').join("");
  if(ours.some(c=>c.id===previous))$("ownRecipient").value=previous;
  $("pdf").hidden=incoming;
  renderCostPrintButton();
  $("printSetupDetails").hidden=incoming;
  const originalReady=incoming && quote?.nostraOrganizzazione===false;
  $("receivedPdfPanel").hidden=!originalReady;
  $("receivedPdfUpload").disabled=!originalReady;
  $("newQuote").disabled=!companyId || !issuerSelected() ||
    issuerMode(issuerSelected())!==quoteDirection ||
    (incoming && !ours.length);
}
async function changeQuoteDirection(next){
  if(projectMode){
    $("quoteDirection").value="emessi";
    return; // Projects cannot be switched to received quotations.
  }
  if(next!=="emessi" && next!=="ricevuti")return;
  if(next===quoteDirection)return;
  if((quote || creatingIssuer || issuerIsDirty() || recipientIsDirty()) &&
    !viewConfirm("Cambiare modalità? Le modifiche non salvate al preventivo o alle anagrafiche andranno perse.")){
    $("quoteDirection").value=quoteDirection;
    return;
  }
  if(quote)clearOpenedQuote();
  quoteDirection=next;
  companyId="";
  selectedCrmOrganization=null;
  recipientId="";recipients=[];templateId="";chapterTemplates=[];
  clearCrmPending();
  await loadCompanies("");
  await refresh();
  showStep("general",true);
}
let recipients = [], recipientId = "", creatingRecipient = false, recipientFormBaseline = "";
let chapterTemplates = [], templateId = "", creatingTemplate = false, templateBaseline = "";
let chapterAttachBusy = false;
let pendingCrmImport = null, crmCandidates = [];
let dossierProject = "farmacia-demo", lastImageUrl = null;
let toolMode="line",selectedLineId=null,lineEditBaseline="",lastChapterFilter="all";
let pendingChapterFocus=null;
let bimCadProjects=[],bimCadTypes=[],bimCadWindow=null,bimCadOpen=null;
const BIM_CAD_EDITOR_URL="https://www.termodel.it/termodel-ui-demo/index.html";
const BIM_CAD_EDITOR_ORIGIN=new URL(BIM_CAD_EDITOR_URL).origin;
const fmt = n => n == null ? "DA DEFINIRE" : Number(n).toLocaleString("it-IT",{minimumFractionDigits:2,maximumFractionDigits:2})+" €";
const value = n => n == null ? "" : n;
const number = s => s === "" || s == null ? null : Number(s);
function status(s, fail=false){ $("status").textContent=viewText(s); $("status").style.color=fail?"#b91c1c":"#176c57"; }
async function request(url, opts={}){
  checkApiOrigin();
  if(!localDemo&&!accessToken)
    throw Error("Accedi a FastPharma Access prima di utilizzare Preventivi.");
  const headers={"Content-Type":"application/json","X-Preventivi-Demo-Session":demoSession,...(opts.headers||{})};
  if(accessToken)headers.Authorization="Bearer "+accessToken;
  const method=String(opts.method||"GET").toUpperCase();
  const readOnly=method==="GET";
  const attempts=readOnly?4:1;
  const transient=new Set([408,425,429,502,503,504]);
  for(let attempt=1;attempt<=attempts;attempt++){
    status(readOnly&&attempt>1?
      "Risveglio di Render: tentativo "+attempt+" di "+attempts+"…":
      "Richiesta API in corso (possibile cold start Render)...");
    const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),35000);
    try{
      const response=await fetch(apiBase+url,{
        ...opts,cache:"no-store",signal:ctrl.signal,headers
      });
      if(response.status===401&&!localDemo){
        accessToken="";showAccess(true);$("accessLogin").disabled=false;
        accessFeedback("Sessione Preventivi scaduta. Accedi nuovamente.",true);
        throw Error("Sessione Preventivi scaduta.");
      }
      if(readOnly&&transient.has(response.status)&&attempt<attempts){
        await new Promise(done=>setTimeout(done,1000*attempt));
        continue;
      }
      if(!response.ok){
        let message=await response.text();
        try{message=JSON.parse(message).detail||message}catch{}
        throw Error(response.status+" "+message);
      }
      status("API collegata · "+(accessMeta?.storage==="postgres"?
        "archivio PostgreSQL Neon":"modalità DEMO RAM"));
      return ["application/pdf","image/png","application/octet-stream"].some(t=>response.headers.get("content-type")?.includes(t))
        ? await response.blob():await response.json();
    }catch(error){
      if(readOnly&&attempt<attempts&&
          (error?.name==="AbortError"||error?.name==="TypeError")){
        await new Promise(done=>setTimeout(done,1000*attempt));
        continue;
      }
      throw error;
    }finally{clearTimeout(timeout)}
  }
  throw Error("Servizio Render non disponibile dopo più tentativi.");
}
const json=(method,body)=>({method,body:JSON.stringify(body)});
async function guard(fn){try{await fn()}catch(e){status(e.message,true);viewAlert(viewText("Operazione non completata: "+e.message))}}
async function connect(){
  apiBase=integratedMode?defaultApiBase:$("apiBase").value.trim().replace(/\/$/,"");
  const parsed=new URL(apiBase);
  if(parsed.protocol!=="https:" && !["localhost","127.0.0.1"].includes(parsed.hostname))
    throw Error("Il servizio API deve utilizzare HTTPS.");
  checkApiOrigin();
  if(!integratedMode)localStorage.setItem("preventivi-demo-api",apiBase);
  if(!apiBase && location.hostname.toLowerCase().endsWith(".github.io"))
    throw Error("Inserire l'indirizzo API demo autorizzata: GitHub Pages ospita solo il frontend statico.");
  await loadCompanies(companyId);
  quote=null;
  await refresh();
  showStep("general");
}

// Secure browser bridge: the CRM popup owns its credential; Preventivi never reads it.
const CRM_PAGE=integratedMode?location.origin+"/contatti/":"https://fetonte1960.github.io/sviluppo-pubblico/commesse/Contatti-fastpharma/";
let organizationPopup=null,organizationNonce="";
function newOrganizationNonce(){
 const bytes=crypto.getRandomValues(new Uint8Array(16));
 return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
}
function accessPickerOrigin(){
 return accessMeta?.oidcIssuer?new URL(accessMeta.oidcIssuer).origin:"";
}
function loadFromContacts(){
 const origin=accessPickerOrigin();
 if(!accessToken || !origin){
  status("Accedi a FastPharma Access prima di selezionare il destinatario.",true);
  return;
 }
 organizationNonce=newOrganizationNonce();
 const url=new URL("/organization-picker",origin);
 url.searchParams.set("client","preventivi");
 url.searchParams.set("nonce",organizationNonce);
 organizationPopup=window.open(url.href,"fastpharma-preventivi-organizations",
  "width=1100,height=760,resizable=yes,scrollbars=yes");
 if(!organizationPopup){
  organizationNonce="";
  status("Il browser ha bloccato il selettore. Abilita i popup per Preventivi.",true);
 }else{
  organizationPopup.focus();
  $("crmLinkStatus").textContent="Seleziona un'Organizzazione in FastPharma Access; non è necessario aprire il CRM.";
 }
}
window.addEventListener("message",event=>{
 const origin=accessPickerOrigin();
 if(!origin || event.origin!==origin || event.source!==organizationPopup ||
    !organizationNonce)return;
 const data=event.data;
 if(data?.nonce!==organizationNonce)return;
 if(data.type==="fastpharma.organization-picker.ready"){
  organizationPopup.postMessage({
   type:"fastpharma.organization-picker.ack",nonce:organizationNonce
  },origin);
  return;
 }
 if(data.type!=="fastpharma.organization-selected"||
    !crmUuid.test(data.id||"")||typeof data.name!=="string"||
    !data.name.trim()||data.name.length>250)return;
 selectedCrmOrganization={id:data.id,name:data.name.trim()};
 crmOrganizations.set(data.id,selectedCrmOrganization);
 renderCrmOrganizations();
 $("crmLinkStatus").textContent="Destinatario collegato da FastPharma Access: "+
   selectedCrmOrganization.name+". ID Organizzazione associato al nuovo preventivo.";
 organizationNonce="";
 organizationPopup=null;
});
let crmPopup=null,crmNonce="",crmOrganizations=new Map();
let selectedCrmOrganization=null,pendingCrmNote=null;
const crmUuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function renderCrmOrganizations(){
  const select=$("crmOrganization");
  const entries=[...crmOrganizations.values()].sort((a,b)=>a.name.localeCompare(b.name,"it"));
  select.innerHTML='<option value="">— Seleziona Organizzazione —</option>'+
    entries.map(o=>'<option value="'+escapeHtml(o.id)+'">'+escapeHtml(o.name)+'</option>').join("");
  select.value=selectedCrmOrganization?.id||"";
  $("crmLinkStatus").textContent=entries.length
    ? "Destinatario selezionato con FastPharma Access. L'UUID viene collegato al preventivo."
    : "Usa «Carica da Contatti» per cercare un'Organizzazione con FastPharma Access.";
}
// Il CRM completo rimane accessibile per le attività/note storiche.
function openContactsLegacy(){
  if(crmPopup&&!crmPopup.closed){crmPopup.focus();return;}
  crmNonce=crypto.randomUUID().replace(/-/g,"");
  crmPopup=window.open(CRM_PAGE+"?picker=preventivi&nonce="+crmNonce,
    "fastpharma-contatti-preventivi","width=1180,height=760,scrollbars=yes,resizable=yes");
  if(!crmPopup){
    status("Il browser ha bloccato Contatti. Consenti i popup di GitHub Pages.",true);
    return;
  }
  $("crmLinkStatus").textContent="Accedi a Contatti nella finestra aperta. Se un'Organizzazione non esiste, creala lì.";
}
function onCrmMessage(event){
  if(event.origin!==location.origin||event.source!==crmPopup)return;
  const data=event.data;
  if(!data||typeof data!=="object"||data.nonce!==crmNonce)return;
  if(data.type==="fastpharma-preventivi.organizations"){
    if(!Array.isArray(data.organizations)||data.organizations.length>500)return;
    crmOrganizations=new Map(data.organizations.filter(o=>crmUuid.test(o.id)&&
      typeof o.name==="string"&&o.name.length>0&&o.name.length<=300)
      .map(o=>[o.id,{id:o.id,name:o.name}]));
    // Il CRM legacy non elimina la scelta del nuovo selettore Access.
    if(selectedCrmOrganization&&!crmOrganizations.has(selectedCrmOrganization.id))
      crmOrganizations.set(selectedCrmOrganization.id,selectedCrmOrganization);
    renderCrmOrganizations();
  }
  if(data.type==="fastpharma-preventivi.organization-selected"){
    const org=data.organization;
    if(!org||!crmUuid.test(org.id)||typeof org.name!=="string"||
       !org.name.trim()||org.name.length>300)return;
    selectedCrmOrganization=org;
    crmOrganizations.set(org.id,{id:org.id,name:org.name});
    renderCrmOrganizations();
    $("crmLinkStatus").textContent="Destinatario collegato: "+org.name+
      " (Organizzazione Contatti). La finestra CRM resta aperta per registrare la nota quando crei il preventivo.";
  }
  if(data.type==="fastpharma-preventivi.note-result"&&pendingCrmNote&&
     data.quoteId===pendingCrmNote.id){
    const task=pendingCrmNote;pendingCrmNote=null;
    if(data.ok){task.resolve(true);$("crmLinkStatus").textContent=
      "Nota «Iniziato un nuovo preventivo» registrata in Contatti. Categoria da completare.";}
    else {task.reject(Error(data.error||"Nota non registrata da Contatti"));}
  }
}
window.addEventListener("message",onCrmMessage);
function requestCrmSelection(id){
  selectedCrmOrganization=null;
  if(!crmPopup||crmPopup.closed){status("Riapri Contatti per scegliere l'Organizzazione.",true);return;}
  crmPopup.postMessage({type:"fastpharma-preventivi.select-organization",
    nonce:crmNonce,id},location.origin);
  $("crmLinkStatus").textContent="Verifica del destinatario nel CRM in corso…";
}
async function recordCrmNote(created){
  if(!crmPopup||crmPopup.closed)throw Error(
    "Contatti è stato chiuso: la nota non è stata registrata. Il preventivo è stato creato.");
  if(pendingCrmNote)throw Error("Registrazione nota già in corso");
  const note=new Promise((resolve,reject)=>{pendingCrmNote={id:created.id,resolve,reject};});
  crmPopup.postMessage({type:"fastpharma-preventivi.note-request",nonce:crmNonce,
    organizationId:selectedCrmOrganization.id,quoteId:created.id,
    reference:created.reference,subject:created.draft.subject},location.origin);
  const timeout=new Promise((_,reject)=>setTimeout(()=>reject(Error(
    "Contatti non ha confermato la nota. Non ripetere automaticamente la creazione del preventivo.")),50000));
  try {await Promise.race([note,timeout]);}
  finally {pendingCrmNote=null;}
}
function syncQuoteTabs(){
  const hasQuote=Boolean(quote);
  for(const id of ["tabChapters","tabBimCad","tabQuote","tabPrices"]){
    const tab=$(id), blocked=projectMode&&(id==="tabQuote"||id==="tabPrices");
    tab.disabled=!hasQuote||blocked;
    tab.setAttribute("aria-disabled",String(!hasQuote||blocked));
  }
  $("closeQuote").disabled=!hasQuote;
  // Quote-specific actions are unavailable until a quotation is opened.
  for(const id of ["save","revision","previewPrices","pdf","printSaveSetup","goQuote",
                   "issuerApplyToQuote"]){
    $(id).disabled=!hasQuote;
    $(id).setAttribute("aria-disabled",String(!hasQuote));
  }
  $("issuerApplyToQuote").disabled=!hasQuote||
    !issuerSelected()?.details?.print || quote?.nostraOrganizzazione===false;
  updateModeControls();
  document.querySelectorAll(
    "#commercialDetails input,#commercialDetails select,#commercialDetails textarea,"+
    "#printSetupDetails input,#printSetupDetails select,#printSetupDetails textarea"
  ).forEach(field=>{field.disabled=!hasQuote;});
  if(!hasQuote && $("issuerPanel").hidden)showStep("general",true);
}
function updateHeaderQuote(){
  syncQuoteTabs();
  $("infoVersion").textContent="V"+APP_VERSION;
  $("currentQuoteHeader").textContent=quote
    ? quote.reference+" · "+quote.draft.subject
    : viewText("Nessun preventivo aperto");
  $("currentQuoteHeader").title=quote
    ? quote.reference+" — "+quote.draft.subject
    : viewText("Nessun preventivo aperto");
}

const issuerFields = ["issuerName","issuerAddress","issuerTaxId","issuerContact",
  "issuerPrintAddress","issuerPrintContact"];
let issuerLogoData={logoJpegBase64:null,logoWidthPx:null,logoHeightPx:null};
function updateIssuerLogoPreview(){
  const base64=issuerLogoData.logoJpegBase64;
  const preview=$("issuerLogoPreview");
  preview.hidden=!base64;
  preview.removeAttribute("src");
  if(base64)preview.src="data:image/jpeg;base64,"+base64;
  $("issuerLogoStatus").textContent=base64?
    "Logo JPEG: "+issuerLogoData.logoWidthPx+" × "+
    issuerLogoData.logoHeightPx+" px":"Nessun logo associato.";
  $("issuerLogoClear").disabled=!base64;
}
function readIssuer(){
  return {name:$("issuerName").value.trim(),address:$("issuerAddress").value.trim(),
    nostraOrganizzazione:$("issuerNostraOrganizzazione").checked,
    taxId:$("issuerTaxId").value.trim(),contact:$("issuerContact").value.trim(),
    print:{
      footerAddress:$("issuerPrintAddress").value.trim(),
      footerContact:$("issuerPrintContact").value.trim(),
      ...issuerLogoData
    }};
}
function issuerIsDirty(){
  return JSON.stringify(readIssuer()) !== issuerFormBaseline;
}
function issuerSelected(){return companies.find(c=>c.id===companyId)}
function displayIssuer(){
  const current=issuerSelected();
  $("chosenIssuer").textContent=current?.details.name||"Nessun emittente";
  $("company").value=companyId;
  $("selectedIssuerName").textContent=current?.details.name||"Seleziona";
  $("issuerCards").innerHTML=availableIssuers().map(c=>
    '<button type="button" class="issuer-card '+(c.id===companyId?'active':'')+
    '" data-issuer="'+escapeHtml(c.id)+'"><b>'+escapeHtml(c.details.name)+'</b>'+
    '<span>'+escapeHtml(c.details.address)+'</span></button>').join("");
}
function renderIssuerForm(){
  creatingIssuer=false;
  const d=issuerSelected()?.details||{name:"",address:"",taxId:"",contact:""};
  $("issuerName").value=d.name||"";
  $("issuerAddress").value=d.address||"";
  $("issuerTaxId").value=d.taxId||"";
  $("issuerContact").value=d.contact||"";
  $("issuerNostraOrganizzazione").checked=issuerSelected()?.nostraOrganizzazione
    ?? (quoteDirection==="emessi");
  $("issuerPrintAddress").value=d.print?.footerAddress||"";
  $("issuerPrintContact").value=d.print?.footerContact||"";
  issuerLogoData={
    logoJpegBase64:d.print?.logoJpegBase64||null,
    logoWidthPx:d.print?.logoWidthPx||null,
    logoHeightPx:d.print?.logoHeightPx||null
  };
  $("issuerLogoFile").value="";
  updateIssuerLogoPreview();
  issuerFormBaseline=JSON.stringify(readIssuer());
  $("issuerMode").textContent="Dati dell'emittente selezionato";
  $("issuerSave").textContent="Salva modifiche emittente";
  $("issuerNotice").textContent="I preventivi precedenti conservano i dati dell'emittente fotografati alla creazione.";
  displayIssuer();
}
async function loadCompanies(preferred=companyId){
  companies=await request("/api/demo/companies");
  const visible=availableIssuers();
  $("company").innerHTML=visible.map(c=>
    '<option value="'+escapeHtml(c.id)+'">'+escapeHtml(c.details.name)+'</option>').join("");
  companyId=visible.some(c=>c.id===preferred)?preferred:(visible[0]?.id||"");
  renderIssuerForm();
  updateModeControls();
}
function beginNewIssuer(){
  creatingIssuer=true;
  for(const field of issuerFields)$(field).value="";
  $("issuerNostraOrganizzazione").checked=quoteDirection==="emessi";
  issuerLogoData={logoJpegBase64:null,logoWidthPx:null,logoHeightPx:null};
  $("issuerLogoFile").value="";
  updateIssuerLogoPreview();
  issuerFormBaseline=JSON.stringify(readIssuer());
  $("issuerMode").textContent="Nuovo emittente";
  $("issuerSave").textContent="Crea emittente";
  $("issuerNotice").textContent="Al salvataggio verrà creato un emittente distinto con archivio preventivi e prezziario propri.";
  $("issuerName").focus();
}
async function saveIssuer(){
  const details=readIssuer();
  if(!details.name||!details.address)
    throw Error("Ragione sociale e indirizzo dell'emittente sono obbligatori");
  const created=creatingIssuer;
  const quoteToReopen=!created&&quote?.companyId===companyId?quote.id:null;
  const company=await request(created?"/api/demo/companies":
    "/api/demo/companies/"+companyId,json(created?"POST":"PUT",details));
  quote=null;
  // If its classification has been changed, show it in the corresponding mode.
  quoteDirection=issuerMode(company);
  await loadCompanies(company.id);
  await refresh();
  if(quoteToReopen)await openQuote(quoteToReopen);
  status(created?"Emittente creato.":"Emittente aggiornato su Neon. "+
    "Per il preventivo aperto usa «Aggiorna intestazione dal profilo emittente».");
}

const recipientFields=["recipientName","recipientAddress","recipientTaxId","recipientContact"];
function readRecipient(){
  return {name:$("recipientName").value.trim(),address:$("recipientAddress").value.trim(),
    taxId:$("recipientTaxId").value.trim(),contact:$("recipientContact").value.trim()};
}
function recipientIsDirty(){return JSON.stringify(readRecipient())!==recipientFormBaseline}
function selectedRecipient(){return recipients.find(r=>r.id===recipientId)}
function renderRecipientOptions(){
  const options='<option value="">— Seleziona destinatario —</option>'+
    recipients.map(r=>'<option value="'+escapeHtml(r.id)+'">'+
    escapeHtml(r.details.name)+'</option>').join("");
  $("recipientSelect").innerHTML=options;
  $("recipientSelect").value=recipientId||"";
  $("newRecipientSummary").textContent=selectedRecipient()
    ? selectedRecipient().details.name+" — "+selectedRecipient().details.address
    : "Per creare un preventivo, registra e seleziona un destinatario.";
}
function clearCrmPending(){
  pendingCrmImport=null;
  $("crmImportNotice").hidden=true;
  $("crmConfirmRow").hidden=true;
  $("crmImportConfirm").checked=false;
}
function renderRecipientForm(){
  clearCrmPending();
  const d=selectedRecipient()?.details||{name:"",address:"",taxId:"",contact:""};
  creatingRecipient=!selectedRecipient();
  $("recipientName").value=d.name||"";
  $("recipientAddress").value=d.address||"";
  $("recipientTaxId").value=d.taxId||"";
  $("recipientContact").value=d.contact||"";
  recipientFormBaseline=JSON.stringify(readRecipient());
  $("recipientMode").textContent=creatingRecipient?"Nuovo destinatario":"Dati del destinatario selezionato";
  $("recipientSave").textContent=creatingRecipient?"Crea destinatario":"Salva modifiche destinatario";
  renderRecipientOptions();
}
function beginNewRecipient(){
  clearCrmPending();
  recipientId="";
  creatingRecipient=true;
  for(const id of recipientFields)$(id).value="";
  recipientFormBaseline=JSON.stringify(readRecipient());
  $("recipientMode").textContent="Nuovo destinatario";
  $("recipientSave").textContent="Crea destinatario";
  renderRecipientOptions();
  $("recipientName").focus();
}
async function chooseRecipient(nextId){
  if(recipientIsDirty()&&!viewConfirm("Il destinatario ha modifiche non salvate. Scartarle?")){
    $("recipientSelect").value=recipientId||"";return;
  }
  recipientId=recipients.some(r=>r.id===nextId)?nextId:"";
  renderRecipientForm();
}

async function openCrmImport(){
  if(issuerIsDirty()||creatingIssuer)
    throw Error("Salva prima l'anagrafica emittente");
  if(recipientIsDirty()&&!viewConfirm("Scartare le modifiche non salvate al destinatario?"))return;
  $("contattiImportPanel").hidden=false;
  await loadCrmCandidates();
}
async function loadCrmCandidates(){
  const kind=$("crmImportKind").value, query=$("crmImportSearch").value.trim();
  if(query.length>120)throw Error("Ricerca troppo lunga");
  crmCandidates=await request("/api/recipients/contatti-candidates?companyId="+companyId+
    "&kind="+encodeURIComponent(kind)+"&query="+encodeURIComponent(query));
  $("crmImportResults").innerHTML=crmCandidates.map(c=>
    '<button type="button" class="crm-import-result" data-crm-id="'+escapeHtml(c.sourceId)+'">'+
    escapeHtml(c.name)+
    '<span>'+escapeHtml(c.sourceKind==="organization"?"Organizzazione":"Contatto")+
    ' · '+escapeHtml(c.city||"Indirizzo non disponibile")+
    ' · DEMO</span></button>').join("")||
    '<p class="hint">Nessun record dimostrativo corrisponde alla ricerca.</p>';
}
function chooseCrmCandidate(id){
  const item=crmCandidates.find(c=>c.sourceId===id);
  if(!item)throw Error("Selezione CRM non valida");
  if(recipientIsDirty()&&!viewConfirm("Scartare le modifiche non salvate al destinatario?"))return;
  beginNewRecipient();
  pendingCrmImport={sourceId:item.sourceId,sourceKind:item.sourceKind};
  $("recipientName").value=item.name;
  // CRM has a city for organizations, no street, and no tax ID. Never guess these values.
  $("recipientAddress").value="";
  $("recipientTaxId").value="";
  $("recipientContact").value=[item.email,item.phone].filter(Boolean).join(" · ").slice(0,180);
  $("crmImportNotice").textContent="Origine: Contatti FastPharma — "+
    (item.sourceKind==="organization"?"Organizzazione":"Contatto")+
    " DEMO. "+(item.city?"Città indicata nel CRM: "+item.city+". ":"")+
    "Inserisci l'indirizzo completo e verifica i dati fiscali prima di salvare.";
  $("crmImportNotice").hidden=false;
  $("crmConfirmRow").hidden=false;
  $("crmImportConfirm").checked=false;
  $("recipientMode").textContent="Destinatario importato da Contatti (da completare)";
  $("recipientSave").textContent="Conferma e importa destinatario";
  $("recipientName").focus();
}

async function saveRecipient(){
  if(creatingIssuer||issuerIsDirty())
    throw Error("Salva prima l'anagrafica emittente.");
  const details=readRecipient();
  if(!details.name||!details.address)throw Error("Nome e indirizzo del destinatario sono obbligatori");
  const isNew=creatingRecipient||!recipientId;
  let item, alreadyImported=false;
  if(pendingCrmImport){
    if(!$("crmImportConfirm").checked)
      throw Error("Conferma la verifica della scheda importata prima di salvare");
    const result=await request("/api/recipients/import-from-contatti",
      json("POST",{companyId,sourceKind:pendingCrmImport.sourceKind,
        sourceId:pendingCrmImport.sourceId,details,confirmed:true}));
    item=result.recipient;
    alreadyImported=result.alreadyImported;
  }else{
    item=await request(isNew?"/api/recipients":"/api/recipients/"+recipientId,
      json(isNew?"POST":"PUT",{companyId,details}));
  }
  const fromCrm=Boolean(pendingCrmImport);
  recipientId=item.id;
  creatingRecipient=false;
  clearCrmPending();
  await refresh();
  status(fromCrm?(alreadyImported?"Scheda Contatti già importata: nessun duplicato creato.":
    "Destinatario DEMO importato da Contatti."):
    (isNew?"Destinatario creato nella demo.":"Destinatario aggiornato."));
}
let economicSummaryState=null, economicSummaryBusy=false, economicSummarySerial=0, economicWarningsOpen=false;
function summaryEnabled(){return !projectMode&&accessMeta?.economicSummary===true;}
function summaryMoney(n){return n==null?"Da definire":fmt(n);}
function summaryPct(n){return n==null?"Da definire":Number(n).toLocaleString("it-IT",{minimumFractionDigits:2,maximumFractionDigits:2})+" %";}
function summaryDate(v){return v?new Date(v).toLocaleString("it-IT"):"Non ancora validato";}
function renderEconomicSummary(){
  const enabled=summaryEnabled();
  $("economicSummaryBox").hidden=!enabled;
  const s=economicSummaryState?.quoteId===quote?.id?economicSummaryState:null;
  const c=s?.current,v=s?.validated;
  $("summaryRevenue").value=c?summaryMoney(c.revenue):"—";
  $("summaryCost").value=c?summaryMoney(c.cost):"—";
  $("summaryProfit").value=c?summaryMoney(c.profit):"—";
  $("summaryMargin").value=c?summaryPct(c.marginPercent):"—";
  $("summaryValidatedAt").value=quote?(s?(v?summaryDate(v.validatedAt):s.storageReady?"Non ancora validato":"Non disponibile"):"—"):"—";
  $("summaryRefresh").disabled=!enabled||!quote||economicSummaryBusy;
  $("summaryValidate").disabled=!enabled||!quote||economicSummaryBusy||!s?.storageReady||!c?.complete;
  const feedback=!quote?"Apri un preventivo.":!s?"Premi Aggiorna per leggere i valori del preventivo salvato.":"";
  $("summaryFeedback").textContent=feedback;
  $("summaryFeedback").hidden=!feedback;
  const warnings=s?[...(c?.missing||[])]:[];
  if(s&&!s.storageReady)warnings.push("Validazione non ancora disponibile: archivio consolidato da abilitare.");
  else if(s?.stale)warnings.push("Preventivo o costi modificati dopo l’ultima validazione.");
  const hasWarnings=enabled&&Boolean(quote)&&warnings.length>0;
  if(!hasWarnings)economicWarningsOpen=false;
  $("summaryWarningsButton").hidden=!hasWarnings;
  $("summaryWarningsButton").textContent="Avvertimenti ("+warnings.length+")";
  $("summaryWarningsButton").setAttribute("aria-expanded",String(economicWarningsOpen&&hasWarnings));
  $("summaryWarningsPanel").hidden=!(hasWarnings&&economicWarningsOpen);
  $("summaryWarningsNote").hidden=!(c?.missing||[]).some(message=>message.includes("conteggiato 0"));
  $("summaryWarningsList").innerHTML=hasWarnings&&economicWarningsOpen
    ? warnings.map(message=>"<li>"+escapeHtml(message)+"</li>").join(""):"";
  $("summaryLastValidated").hidden=!v;
  $("summaryLastValidated").textContent=v?"Ultimi valori consolidati: Ricavi "+summaryMoney(v.revenue)+" · Costi "+summaryMoney(v.cost)+" · Utile "+summaryMoney(v.profit)+" · Margine "+summaryPct(v.marginPercent):"";
}
function openEconomicWarnings(){
  if($("summaryWarningsButton").hidden)return;
  economicWarningsOpen=true;
  renderEconomicSummary();
  $("summaryWarningsClose").focus();
}
function closeEconomicWarnings(){
  economicWarningsOpen=false;
  renderEconomicSummary();
  if(!$("summaryWarningsButton").hidden)$("summaryWarningsButton").focus();
}
function resetEconomicSummary(){
  ++economicSummarySerial; economicSummaryState=null; economicWarningsOpen=false; renderEconomicSummary();
}
async function refreshEconomicSummary(){
  if(!summaryEnabled()||!quote)return;
  const id=quote.id,company=companyId,serial=++economicSummarySerial;
  const result=await request("/api/quotes/"+id+"/economic-summary?companyId="+encodeURIComponent(company));
  if(serial!==economicSummarySerial||quote?.id!==id||companyId!==company)return;
  economicSummaryState={...result,quoteId:id};
  renderEconomicSummary();
}
async function updateEconomicSummary(){
  if(!summaryEnabled()||!quote||economicSummaryBusy)return;
  const id=quote.id;
  economicSummaryBusy=true;renderEconomicSummary();
  try{
    // Use the last saved document; the action is strictly read-only.
    await refreshEconomicSummary();
    if(quote?.id===id)status("Riepilogo ricalcolato dal preventivo e dai costi correnti.");
  }finally{economicSummaryBusy=false;renderEconomicSummary();}
}
async function validateEconomicSummary(){
  if(!summaryEnabled()||!quote||economicSummaryBusy)return;
  const s=economicSummaryState;
  if(s?.quoteId!==quote.id||!s.storageReady||!s.current?.complete)
    throw Error("Aggiorna il riepilogo completo prima di validare.");
  const id=quote.id,company=companyId,hash=s.current.fingerprint;
  economicSummaryBusy=true;renderEconomicSummary();
  try{
    await request("/api/quotes/"+id+"/economic-summary/validate",json("POST",{companyId:company,fingerprint:hash}));
    if(quote?.id===id&&companyId===company){
      await refreshEconomicSummary();
      status("Riepilogo economico validato e consolidato.");
    }
  }finally{economicSummaryBusy=false;renderEconomicSummary();}
}
function renderGeneralQuote(){
  renderCostPrintButton();
  const exists=Boolean(quote);
  if(economicSummaryState?.quoteId!==quote?.id)resetEconomicSummary();
  else renderEconomicSummary();
  // Never leave another issuer's print metadata visible after switching company.
  if(!exists)$("printedArchiveList").innerHTML=
    '<p class="hint">Apri un preventivo per vedere le stampe.</p>';
  $("openedQuote").textContent=exists
    ? quote.reference+" — "+quote.status
    : viewText("Nessun preventivo aperto. Creane uno oppure selezionalo dall'archivio.");
  const r=quote?.draft?.recipient;
  $("openedRecipient").textContent=r
    ? "Destinatario registrato in questa bozza: "+r.name+
        (r.address?" — "+r.address:"")
    : "";
  $("generalSubject").disabled=!exists;
  $("generalSave").disabled=!exists;
  $("generalSubject").value=exists?quote.draft.subject:"";
  const linkedId=quote?.commessaId==null?"":String(quote.commessaId);
  $("quoteCommessa").innerHTML='<option value="">— Da attribuire —</option>'+
    commesseOptions.map(c=>'<option value="'+escapeHtml(c.id)+'">'+
      escapeHtml(c.codice+" — "+c.titolo)+'</option>').join("");
  if(linkedId && !commesseOptions.some(c=>String(c.id)===linkedId))
    $("quoteCommessa").innerHTML+='<option value="'+escapeHtml(linkedId)+
      '">Commessa non più disponibile (#'+escapeHtml(linkedId)+')</option>';
  $("quoteCommessa").value=linkedId;
  $("quoteCommessa").disabled=!exists;
  $("saveQuoteCommessa").disabled=!exists;
  $("applyRecipient").disabled=!exists||!recipientId;
  $("applyRecipient").checked=false;
  updateHeaderQuote();
  document.querySelectorAll("#quoteList [data-open]").forEach(button=>{
    button.setAttribute("aria-current",String(exists&&button.dataset.open===quote.id));
  });
  document.querySelectorAll("#quoteList [data-quote-row]").forEach(row=>{
    row.setAttribute("aria-selected",String(exists&&row.dataset.quoteRow===quote.id));
  });
}
async function saveGeneral(){
  if(!quote)throw Error("Seleziona prima un preventivo dall'archivio");
  if(issuerIsDirty()||recipientIsDirty())
    throw Error("Salva prima le modifiche alle anagrafiche");
  const subject=$("generalSubject").value.trim();
  if(!subject)throw Error("Oggetto del preventivo obbligatorio");
  const apply=$("applyRecipient").checked;
  if(apply&&!recipientId)throw Error("Seleziona un destinatario prima di applicarlo");
  await request("/api/quotes/"+quote.id+"/general",json("PUT",{
    companyId,recipientId:apply?recipientId:null,subject
  }));
  const id=quote.id;
  await refresh();
  await openQuote(id);
  status("Dati generali della bozza salvati.");
}

async function saveCommessaLink(){
  if(!quote)throw Error("Apri un preventivo.");
  const selected=$("quoteCommessa").value;
  if(selected && !commesseOptions.some(c=>String(c.id)===selected))
    throw Error("La commessa indicata non è disponibile nell'archivio.");
  const quoteId=quote.id;
  await request("/api/quotes/"+quoteId+"/commessa",json("PUT",{
    companyId,commessaId:selected?Number(selected):null
  }));
  await refresh();await openQuote(quoteId);
  status(selected?"Preventivo collegato alla commessa.":
    "Collegamento alla commessa rimosso. Il preventivo resta archiviato.");
}
async function chooseIssuer(next, allowHistoric=false){
  const selectedCompany=companies.find(c=>c.id===next);
  if(!selectedCompany)return;
  // Even historical issuer switching cannot introduce an external emitter
  // into the project workflow; received quotations remain available normally.
  if(projectMode&&issuerMode(selectedCompany)!=="emessi")
    throw Error("In Progetti l'emittente deve essere una nostra organizzazione.");
  if(issuerMode(selectedCompany)!==quoteDirection && !allowHistoric)return;
  // An issuer master can be reclassified later; a historical quotation retains
  // its captured direction and must remain openable from the archive.
  if(allowHistoric && !Array.from($("company").options).some(x=>x.value===next))
    $("company").add(new Option(selectedCompany.details.name+" (storico)",next));
  if(next===companyId && !creatingIssuer && !issuerIsDirty())return;
  if((issuerIsDirty()||recipientIsDirty()) &&
    !viewConfirm("Ci sono modifiche anagrafiche non salvate. Vuoi scartarle?")){
      $("company").value=companyId;return;
    }
  if(quote && next!==companyId && !viewConfirm(
    "Cambiare emittente? Eventuali modifiche non salvate al preventivo aperto verranno perse.")){
    $("company").value=companyId;return;
  }
  const changed=next!==companyId;
  if(bimCadWindow&&!bimCadWindow.closed)bimCadWindow.close();
  bimCadWindow=null;bimCadOpen=null;
  companyId=next;quote=null;
  selectedCrmOrganization=null;
  templateId="";chapterTemplates=[];
  recipientId="";recipients=[];
  clearCrmPending();
  $("contattiImportPanel").hidden=true;
  renderIssuerForm();
  if(changed)await refresh();
}

const templateFields=["templateTitle","templateDescription","templateOrder"];
function readTemplate(){
  return {title:$("templateTitle").value.trim(),
    description:$("templateDescription").value.trim(),
    order:Number($("templateOrder").value)};
}
function templateDirty(){return JSON.stringify(readTemplate())!==templateBaseline}
function selectedTemplate(){return chapterTemplates.find(t=>t.id===templateId)}
function renderTemplateForm(){
  const item=selectedTemplate();
  creatingTemplate=!item;
  $("templateTitle").value=item?.title||"";
  $("templateDescription").value=item?.description||"";
  $("templateOrder").value=item?.order??50;
  $("templateMode").textContent=item?"Modifica capitolo dell'archivio":"Nuovo capitolo";
  $("templateSave").textContent=item?"Salva modifiche":"Crea capitolo";
  $("templateStatus").disabled=!item;
  $("templateDelete").disabled=!item||chapterTemplates.length<=1;
  $("templateDelete").title=chapterTemplates.length===1?"L'ultimo capitolo può essere disattivato, ma non cancellato.":"";
  $("templateStatus").textContent=item?.active?"Disattiva capitolo":"Riattiva capitolo";
  templateBaseline=JSON.stringify(readTemplate());
  renderTemplateList();
}
function renderTemplateList(){
  const showInactive=$("templateShowInactive").checked;
  const shown=chapterTemplates.filter(t=>showInactive||t.active);
  $("templateList").innerHTML=shown.map(t=>
    '<button type="button" class="chapter-template '+(t.active?'':'inactive')+
    '" data-template-id="'+escapeHtml(t.id)+'" aria-pressed="'+(t.id===templateId)+'" '+
    'title="Un clic seleziona; doppio clic aggiunge al preventivo">'+
    '<strong>'+escapeHtml(t.title)+'</strong><span>'+
    escapeHtml(t.description||"Capitolo di preventivo")+
    (t.active?"":" · DISATTIVATO")+'</span></button>').join("")||
    '<p class="chapter-preview-empty">Nessun capitolo disponibile. Crea un nuovo capitolo.</p>';
}
async function refreshChapterTemplates(){
  chapterTemplates=await request("/api/chapter-templates?companyId="+companyId+"&includeInactive=true");
  if(!chapterTemplates.some(t=>t.id===templateId)){
    templateId=chapterTemplates.find(t=>t.active)?.id||chapterTemplates[0]?.id||"";
  }
  renderTemplateForm();
}
function newTemplate(){
  templateId="";
  creatingTemplate=true;
  renderTemplateForm();
  $("templateTitle").focus();
}
function chooseTemplate(id){
  if(!chapterTemplates.some(t=>t.id===id))return false;
  if(id===templateId)return true;
  if(templateDirty()&&!viewConfirm("Modifiche al capitolo non salvate. Scartarle?"))return false;
  templateId=id;
  renderTemplateForm();
  return true;
}
async function saveTemplate(){
  if(issuerIsDirty()||creatingIssuer)throw Error("Salva prima l'emittente");
  const payload={companyId,...readTemplate()};
  if(!payload.title)throw Error("Inserisci il titolo del capitolo");
  if(!Number.isInteger(payload.order)||payload.order<0||payload.order>10000)
    throw Error("L'ordine deve essere un numero intero da 0 a 10000");
  const created=creatingTemplate||!templateId;
  const result=await request(created?"/api/chapter-templates":
    "/api/chapter-templates/"+templateId,json(created?"POST":"PUT",payload));
  templateId=result.id;
  await refreshChapterTemplates();
  renderQuoteChapterSummary();
  status(created?"Capitolo creato nell'archivio demo.":"Capitolo dell'archivio aggiornato.");
}
async function toggleTemplateStatus(){
  const item=selectedTemplate();
  if(!item)throw Error("Seleziona un capitolo");
  const next=!item.active;
  if(!next&&!viewConfirm("Disattivare questo capitolo nell'archivio? I preventivi esistenti non saranno modificati."))return;
  await request("/api/chapter-templates/"+item.id+"/status",
    json("PUT",{companyId,active:next}));
  await refreshChapterTemplates();
  status(next?"Capitolo riattivato.":"Capitolo disattivato nell'archivio.");
}
async function deleteTemplate(){
  const item=selectedTemplate();
  if(!item)throw Error("Seleziona un capitolo");
  if(issuerIsDirty()||creatingIssuer)throw Error("Salva prima l'emittente");
  if(chapterTemplates.length<=1)throw Error("L'ultimo capitolo può essere disattivato, ma non cancellato.");
  if(!viewConfirm("Cancellare definitivamente dall'archivio il capitolo «"+item.title+"»? I capitoli già inseriti nei documenti e le revisioni rimarranno invariati. Le modifiche non salvate a questo capitolo saranno scartate."))return;
  const issuer=companyId;
  $("templateDelete").disabled=true;
  try{
    // Warm up through an idempotent read; do not retry the destructive request.
    await request("/api/chapter-templates?companyId="+encodeURIComponent(issuer)+"&includeInactive=true");
    if(companyId!==issuer||templateId!==item.id)throw Error("Selezione cambiata: ripetere l'operazione.");
    await request("/api/chapter-templates/"+encodeURIComponent(item.id)+"?companyId="+encodeURIComponent(issuer),{method:"DELETE"});
    if(companyId===issuer){
      templateId="";
      await refreshChapterTemplates();
      $("chapterToInsert").innerHTML=chapterTemplates.filter(x=>x.active).map(c=>
        '<option value="'+escapeHtml(c.id)+'">'+escapeHtml(c.title)+'</option>').join("");
      status("Capitolo cancellato dall'archivio. I documenti esistenti non sono stati modificati.");
    }
  }finally{
    $("templateDelete").disabled=!selectedTemplate()||chapterTemplates.length<=1;
  }
}
function economicInputsEnabled(){return !projectMode&&accessMeta?.internalEconomics===true;}
function chapterEconomicInputsEnabled(){return !projectMode&&accessMeta?.chapterEconomics===true;}
function inputValue(value){return value==null?"":escapeHtml(value);}
function validOptionalNumber(value,label){
 const raw=String(value??"").trim();
 if(raw==="")return null;
 const n=Number(raw);
 if(!Number.isFinite(n)||n<0)throw Error(label+" deve essere un numero non negativo.");
 return n;
}
function renderQuoteChapterSummary(){
  $("chapterCurrentQuote").textContent=quote
    ? quote.reference+" — "+quote.draft.subject:"Nessuna bozza aperta";
  const host=$("quoteChapterSummary");
  if(projectMode){host.innerHTML="";return;}
  if(!quote||!quote.draft.chapters.length){
    host.innerHTML='<p class="chapter-preview-empty">'+
      viewText("Apri o crea un preventivo con capitoli.")+'</p>';
    return;
  }
  const economics=chapterEconomicInputsEnabled();
  host.innerHTML=(economicInputsEnabled()&&!economics
    ? '<p class="hint">Costo e ricarico dei capitoli non ancora abilitati: protezione archivio in attesa.</p>':'')+
    '<div class="chapter-totals-scroll"><table class="chapter-totals-table">'+
    '<thead><tr><th>Capitolo</th><th>Gruppi</th><th>Voci</th>'+
    (economics?'<th>Costo di acquisto (€)</th><th>Ricarico (%)</th>':'')+
    '<th>'+(economics?'Prezzo vendita esplicito (€)':'Totale autonomo (€)')+'</th>'+
    (economics?'<th>Totale applicato (€)</th>':'')+'<th>Fonte</th><th>Operazione</th>'+
    '</tr></thead><tbody>'+
    [...quote.draft.chapters].sort((a,b)=>a.order-b.order).map(c=>
      '<tr data-chapter-total="'+escapeHtml(c.id)+'">'+
      '<td><strong>'+escapeHtml(c.title)+'</strong></td>'+
      '<td>'+(c.groups||[]).length+'</td><td>'+c.lines.length+'</td>'+
      (economics?'<td><input data-total-cost aria-label="Costo di acquisto" type="number" min="0" step=".01" value="'+inputValue(c.pricing?.internalCost)+'" placeholder="—"></td>'+
        '<td><input data-total-markup aria-label="Ricarico percentuale" type="number" min="0" step=".0001" value="'+inputValue(c.pricing?.markupPercent)+'" placeholder="—"></td>':'')+
      '<td><input data-total-amount type="number" min="0" step=".01" '+
        'value="'+inputValue(economics&&c.pricing?c.pricing.manualSalePrice:c.documentedSubtotal)+
        '" placeholder="Non indicato"></td>'+
      (economics?'<td><strong>'+ (c.documentedSubtotal==null?"—":fmt(c.documentedSubtotal))+'</strong></td>':'')+
      '<td><input data-total-source maxlength="240" value="'+
        escapeHtml(c.documentedSubtotalSource||"")+'" placeholder="Contratto, pagina…"></td>'+
      '<td><button type="button" data-save-chapter-total="'+escapeHtml(c.id)+
        '">Salva totale</button></td></tr>').join('')+
    '</tbody></table></div>'+
    '<p class="hint">Ogni capitolo contiene Gruppi e/o Voci autonome. '+
    'Il totale autonomo del capitolo prevale sul computo dei gruppi senza duplicarlo.</p>';
}

async function addTemplateToQuote(id){
  if(chapterAttachBusy)return;
  const item=chapterTemplates.find(t=>t.id===id);
  if(!item)throw Error("Capitolo non trovato");
  if(!item.active)throw Error("Capitolo disattivato: riattivalo prima di inserirlo");
  if(!quote){
    status("Crea o apri un preventivo da Generale prima di inserire capitoli.",true);
    return;
  }
  if(templateDirty())throw Error("Salva le modifiche al capitolo prima di inserirlo");
  chapterAttachBusy=true;
  try{
    // Preserve any edits to an already opened body before inserting a new chapter.
    await save();
    const idQuote=quote.id;
    const result=await request("/api/quotes/"+idQuote+"/chapters/from-catalog",
      json("POST",{companyId,templateId:id}));
    pendingChapterFocus=result.chapter.id;
    await openQuote(idQuote);
    renderQuoteChapterSummary();
    status(result.added?"Capitolo «"+item.title+"» aggiunto al preventivo.":
      "Capitolo «"+item.title+"» già presente: nessun duplicato.");
  }finally{
    chapterAttachBusy=false;
  }
}


function bimCadQuoteContext(){
  if(!quote)throw Error("Apri prima un preventivo da Generale");
  return {companyId,quoteId:quote.id};
}
function bimCadFeedback(text,isError=false){
  $("bimCadFeedback").textContent=text;
  $("bimCadFeedback").style.color=isError?"#aa3030":"#236858";
}
let bimCadExcel=[],bimCadExcelEnabled=false,bimCadExcelImportEnabled=false,bimCadImportPlan=null;
let bimCadProperties=[],bimCadChapters=[],bimCadChapterTemplates=[],bimCadRefreshSerial=0,bimCadPropertyBusy=false,bimCadPreviewUrl=null,bimCadPreviewSerial=0;
function bimCadPropertiesEnabled(){return accessMeta?.bimCadProperties===true;}
function bimCadContextMatches(ids){return quote?.id===ids.quoteId&&companyId===ids.companyId;}
function bimCadProjectPath(id,action){return "/api/bim-cad/projects/"+encodeURIComponent(id)+"/"+action;}
function bimCadQuery(ids){return "?companyId="+encodeURIComponent(ids.companyId)+"&quoteId="+encodeURIComponent(ids.quoteId);}
function bimCadPropertiesCells(project){
  if(!bimCadPropertiesEnabled())return '<td>—</td><td>—</td>';
  const prop=bimCadProperties.find(p=>p.projectId===project.id),chapter=prop?.chapterId||"";
  const disabled=bimCadPropertyBusy?" disabled":"";
  const current=bimCadChapters.find(c=>c.id===chapter),selected=chapter?(current?.templateId||""):(prop?.templateId||"");
  const options='<option value="">Non associato</option>'+
    ((chapter||selected)&&!bimCadChapterTemplates.some(c=>c.id===selected)?'<option value="legacy" disabled selected>'+escapeHtml((current?.title||"Capitolo non più presente")+" (associazione precedente)")+'</option>':'')+
    bimCadChapterTemplates.map(c=>'<option value="'+escapeHtml(c.id)+'"'+(selected===c.id?' selected':'')+'>'+escapeHtml(c.title)+'</option>').join("");
  return '<td><select aria-label="Capitolo" data-bimcad-chapter="'+escapeHtml(project.id)+'"'+disabled+'>'+options+'</select></td>'+
    '<td><div class="bimcad-preview-cell">'+
    (prop?.fileName?'<span class="bimcad-preview-name" title="'+escapeHtml(prop.fileName)+'">'+escapeHtml(prop.fileName)+'</span>':'<span class="hint">Nessun PDF</span>')+
    '<div class="bimcad-preview-actions"><button type="button" data-bimcad-upload="'+escapeHtml(project.id)+'"'+disabled+'>'+(prop?.fileName?'Sostituisci PDF':'Carica PDF')+'</button>'+
    '<button type="button" data-bimcad-view="'+escapeHtml(project.id)+'"'+(!prop?.fileName||bimCadPropertyBusy?' disabled':'')+'>Visualizza</button>'+
    '<input type="file" accept="application/pdf,.pdf" data-bimcad-file="'+escapeHtml(project.id)+'" hidden></div></div></td>';
}
function bimCadExcelCell(project){
  if(!bimCadExcelEnabled)return '<td><span class="hint">Non disponibile</span></td>';
  const prop=bimCadExcel.find(p=>p.projectId===project.id),id=escapeHtml(project.id);
  const disabled=bimCadPropertyBusy?' disabled':'';
  return '<td><div class="bimcad-preview-cell">'+
    (prop?.fileName?'<span class="bimcad-preview-name" title="'+escapeHtml(prop.fileName)+'">'+escapeHtml(prop.fileName)+'</span>'+
      '<span class="hint">'+(prop.normalizedRows>0?escapeHtml(prop.normalizedRows)+' voci normalizzate · '+escapeHtml(prop.warningCount||0)+' avvisi':'Da normalizzare: ricarica Excel')+'</span>':'<span class="hint">Nessun Excel</span>')+
    '<div class="bimcad-preview-actions"><button type="button" class="bimcad-excel-upload" data-bimcad-excel-upload="'+id+'"'+disabled+'>'+(prop?.fileName?'Sostituisci Excel':'Carica Excel')+'</button>'+
    '<button type="button" data-bimcad-excel-download="'+id+'"'+(!prop||bimCadPropertyBusy?' disabled':'')+'>Scarica Excel</button>'+
    '<input type="file" accept=".xls,.xlsx,.xlsm,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel.sheet.macroEnabled.12" data-bimcad-excel-file="'+id+'" hidden></div></div></td>';
}
async function uploadBimCadExcel(id,file){
  if(bimCadPropertyBusy||!file||!bimCadExcelEnabled)return;
  const ids=bimCadQuoteContext(),old=bimCadExcel.find(p=>p.projectId===id);
  if(!/\.(xls|xlsx|xlsm)$/i.test(file.name)||file.size<8||file.size>6000000)throw Error("Seleziona un foglio Excel di massimo 6 MB.");
  if(old&&!viewConfirm("Sostituire il foglio Excel «"+old.fileName+"»?"))return;
  bimCadPropertyBusy=true;
  try{
    const bytes=new Uint8Array(await file.arrayBuffer()),segments=[];
    for(let i=0;i<bytes.length;i+=32768)segments.push(String.fromCharCode(...bytes.subarray(i,i+32768)));
    await request("/api/bim-cad/properties"+bimCadQuery(ids));
    if(!bimCadContextMatches(ids))return;
    const saved=await request(bimCadProjectPath(id,"excel"),json("PUT",{...ids,fileName:file.name,base64:btoa(segments.join("")),expectedSha256:old?.sha256||null}));
    if(!saved.normalizedRows)throw Error("Il servizio non ha restituito un computo normalizzato. Verifica la versione del backend.");
  }finally{bimCadPropertyBusy=false;if(bimCadContextMatches(ids))await refreshBimCad();}
  if(bimCadContextMatches(ids))bimCadFeedback("Excel originale e computo JSON normalizzato conservati in PostgreSQL.");
}
async function downloadBimCadExcel(id){
  const ids=bimCadQuoteContext(),p=bimCadExcel.find(p=>p.projectId===id);
  if(!p)throw Error("Nessun foglio Excel disponibile.");
  const blob=await request(bimCadProjectPath(id,"excel")+bimCadQuery(ids));
  if(!bimCadContextMatches(ids))return;
  if(!(blob instanceof Blob)||blob.type!=="application/octet-stream")throw Error("Risposta Excel non valida.");
  const url=URL.createObjectURL(blob),link=document.createElement("a");
  try{link.href=url;link.download=p.fileName;document.body.appendChild(link);link.click();}
  finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
}
async function setBimCadChapter(id,templateId){
  if(bimCadPropertyBusy)return;
  const ids=bimCadQuoteContext();bimCadPropertyBusy=true;
  try{
    await request("/api/bim-cad/properties"+bimCadQuery(ids)); // read-only wake-up before a single write
    if(!bimCadContextMatches(ids))return;
    await request(bimCadProjectPath(id,"chapter-template"),json("PUT",{...ids,templateId:templateId||null}));
    if(bimCadContextMatches(ids))bimCadFeedback("Destinazione associata. Il capitolo sarà inserito con Aggiorna preventivo, se assente.");
  }finally{bimCadPropertyBusy=false;if(bimCadContextMatches(ids))await refreshBimCad();}
}
async function uploadBimCadPreview(id,file){
  if(bimCadPropertyBusy||!file)return;
  const ids=bimCadQuoteContext(),old=bimCadProperties.find(p=>p.projectId===id);
  if(/\.(xls|xlsx|xlsm)$/i.test(file.name))throw Error("Hai selezionato un Excel nel campo PDF. Usa Carica Excel nella colonna accanto al nome del progetto.");
  if(!/\.pdf$/i.test(file.name)||file.size<50||file.size>6000000)throw Error("Seleziona un PDF valido di massimo 6 MB.");
  if(old?.fileName&&!viewConfirm("Sostituire l'anteprima PDF «"+old.fileName+"»?"))return;
  bimCadPropertyBusy=true;
  try{
    const bytes=new Uint8Array(await file.arrayBuffer());
    if(String.fromCharCode(...bytes.subarray(0,5))!=="%PDF-")throw Error("Il file non è un documento PDF.");
    const segments=[];
    for(let i=0;i<bytes.length;i+=32768)segments.push(String.fromCharCode(...bytes.subarray(i,i+32768)));
    await request("/api/bim-cad/properties"+bimCadQuery(ids));
    if(!bimCadContextMatches(ids))return;
    await request(bimCadProjectPath(id,"preview"),json("PUT",{...ids,fileName:file.name,base64:btoa(segments.join("")),expectedSha256:old?.sha256||null}));
    if(bimCadContextMatches(ids))bimCadFeedback("Anteprima PDF conservata in PostgreSQL.");
  }finally{bimCadPropertyBusy=false;if(bimCadContextMatches(ids))await refreshBimCad();}
}
function releaseBimCadPreview(){
  ++bimCadPreviewSerial;
  $("bimCadPdfFrame").removeAttribute("src");
  $("bimCadPdfDownload").removeAttribute("href");
  if(bimCadPreviewUrl){URL.revokeObjectURL(bimCadPreviewUrl);bimCadPreviewUrl=null;}
}
function closeBimCadPreview(){
  if($("bimCadPdfDialog").open)$("bimCadPdfDialog").close();
  releaseBimCadPreview();
}
async function viewBimCadPreview(id){
  const ids=bimCadQuoteContext(),p=bimCadProperties.find(p=>p.projectId===id);
  if(!p?.fileName)throw Error("Nessuna anteprima PDF disponibile.");
  closeBimCadPreview();
  const serial=++bimCadPreviewSerial;
  const pdf=await request(bimCadProjectPath(id,"preview")+bimCadQuery(ids));
  if(!bimCadContextMatches(ids)||serial!==bimCadPreviewSerial)return;
  if(!(pdf instanceof Blob)||pdf.type!=="application/pdf")throw Error("Risposta PDF non valida.");
  bimCadPreviewUrl=URL.createObjectURL(pdf);
  $("bimCadPdfTitle").textContent=p.fileName;
  $("bimCadPdfFrame").src=bimCadPreviewUrl;
  $("bimCadPdfDownload").href=bimCadPreviewUrl;
  $("bimCadPdfDownload").download=p.fileName;
  $("bimCadPdfDialog").showModal();
}
function renderBimExcelUpdateButton(){
  const button=$("bimCadUpdateQuote");
  button.disabled=!quote||!bimCadExcelImportEnabled||!bimCadExcel.length||bimCadExcel.some(x=>!(x.normalizedRows>0))||bimCadPropertyBusy;
}
function closeBimExcelUpdate(){
  bimCadImportPlan=null;
  if($("bimCadUpdateDialog").open)$("bimCadUpdateDialog").close();
}
async function previewBimExcelUpdate(){
  if(!bimCadExcelImportEnabled||!bimCadExcel.length||bimCadExcel.some(x=>!(x.normalizedRows>0))||bimCadPropertyBusy)return;
  const ids=bimCadQuoteContext();bimCadImportPlan=null;bimCadPropertyBusy=true;renderBimExcelUpdateButton();
  try{
    const plan=await request("/api/bim-cad/excel-update/preview",json("POST",ids));
    if(!bimCadContextMatches(ids))return;
    bimCadImportPlan={...ids,fingerprint:plan.fingerprint};
    $("bimCadUpdateDetails").innerHTML=
      '<p><b>'+escapeHtml(plan.added)+'</b> voci da importare · <b>'+escapeHtml(plan.removed)+
      '</b> voci di progetto da sostituire · <b>'+escapeHtml(plan.preserved)+'</b> altre voci conservate.</p>'+
      '<p>Imponibile preventivo: '+escapeHtml(fmt(plan.before))+' → '+escapeHtml(fmt(plan.after))+'</p>'+
      (plan.warnings||[]).map(w=>'<p class="hint">'+escapeHtml(w)+'</p>').join("")+
      (plan.projects||[]).map(p=>'<section class="cardline"><b>'+escapeHtml(p.projectName)+' — '+escapeHtml(p.chapter)+
        '</b><p>'+escapeHtml(p.fileName)+' · '+escapeHtml(p.added)+' voci · Costi noti '+escapeHtml(fmt(p.knownCost))+
        ' · Vendita analitica '+escapeHtml(fmt(p.knownSale))+'</p>'+
        (p.warnings||[]).map(w=>'<p class="hint">'+escapeHtml(w)+'</p>').join("")+'</section>').join("");
    $("bimCadUpdateApply").disabled=false;$("bimCadUpdateDialog").showModal();
  }finally{bimCadPropertyBusy=false;renderBimExcelUpdateButton();}
}
async function applyBimExcelUpdate(){
  const plan=bimCadImportPlan;
  if(!plan||!bimCadContextMatches(plan)||bimCadPropertyBusy)return;
  bimCadPropertyBusy=true;$("bimCadUpdateApply").disabled=true;
  try{
    const result=await request("/api/bim-cad/excel-update/apply",json("POST",plan));
    closeBimExcelUpdate();
    if(!bimCadContextMatches(plan))return;
    await openQuote(plan.quoteId);
    await refreshBimCad();
    bimCadFeedback("Preventivo aggiornato: "+result.added+" voci Excel, "+result.removed+" sostituite, "+result.preserved+" conservate.");
  }finally{bimCadPropertyBusy=false;renderBimExcelUpdateButton();$("bimCadUpdateApply").disabled=false;}
}
async function refreshBimCad(){
  const serial=++bimCadRefreshSerial;
  if(!quote){
    bimCadProjects=[];
    $("bimCadQuoteLabel").textContent=viewText("Apri prima un preventivo da Generale.");
    bimCadProperties=[];bimCadChapters=[];bimCadChapterTemplates=[];bimCadExcel=[];bimCadExcelEnabled=false;bimCadExcelImportEnabled=false;
    renderBimExcelUpdateButton();
    $("bimCadGrid").innerHTML='<tr><td colspan="8">Nessun documento aperto</td></tr>';
    return;
  }
  const ids=bimCadQuoteContext(),query=bimCadQuery(ids);
  const [list,types,metadata]=await Promise.all([
    request("/api/bim-cad/projects"+query),
    request("/api/bim-cad/types"+query),
    bimCadPropertiesEnabled()?request("/api/bim-cad/properties"+query):Promise.resolve(null)
  ]);
  if(serial!==bimCadRefreshSerial||!bimCadContextMatches(ids))return;
  bimCadProjects=list;bimCadTypes=types;
  bimCadProperties=metadata?.properties||[];bimCadChapters=metadata?.chapters||[];
  bimCadChapterTemplates=metadata?.chapterTemplates||[];
  bimCadExcel=metadata?.excel||[];bimCadExcelEnabled=metadata?.excelEnabled===true;
  bimCadExcelImportEnabled=metadata?.excelImportEnabled===true;
  renderBimExcelUpdateButton();
  $("bimCadQuoteLabel").textContent=quote.reference+" · "+quote.draft.subject+
    " · riferimento: "+quote.id;
  const select=$("bimCadNewKind");
  select.innerHTML=types.filter(t=>t.enabled).map(t=>
    '<option value="'+escapeHtml(t.id)+'">'+escapeHtml(t.label)+'</option>').join("");
  $("bimCadNew").disabled=!types.some(t=>t.enabled);
  $("bimCadGrid").innerHTML=list.map(project=>
    '<tr data-bimcad-id="'+escapeHtml(project.id)+'">'+
    '<td><strong>'+escapeHtml(project.name)+'</strong></td>'+
    bimCadExcelCell(project)+
    '<td>'+escapeHtml(project.kind)+'</td>'+
    '<td>R'+project.revision+(project.revision===0?' · mai salvato':'')+'</td>'+
    '<td>'+escapeHtml(project.revision?
      new Date(project.updatedAt).toLocaleString("it-IT"):"—")+'</td>'+
    bimCadPropertiesCells(project)+
    '<td><button type="button" hidden data-bimcad-open="'+escapeHtml(project.id)+
    '">Apri</button> <button type="button" class="button-danger" '+
    'data-bimcad-delete="'+escapeHtml(project.id)+'">Elimina</button></td></tr>'
  ).join("")||'<tr><td colspan="8">Nessun progetto associato. Creane uno dalla riga superiore.</td></tr>';
  bimCadFeedback(bimCadPropertiesEnabled()?"Elaborati e anteprime conservati in PostgreSQL.":accessMeta?.storage==="postgres"?"Elaborati conservati in PostgreSQL; anteprime non disponibili.":"Modalità dimostrativa: elaborati temporanei.");
}
async function createBimCad(){
  const ids=bimCadQuoteContext();
  const name=$("bimCadNewName").value.trim();
  const kind=$("bimCadNewKind").value;
  if(!name)throw Error("Inserisci un nome per il nuovo progetto");
  const project=await request("/api/bim-cad/projects",json("POST",{...ids,name,kind}));
  $("bimCadNewName").value="";
  await refreshBimCad();
  bimCadFeedback("Progetto «"+project.name+"» creato. Associa il capitolo e carica l'anteprima PDF.");
}
async function deleteBimCad(id){
  const row=bimCadProjects.find(p=>p.id===id);
  if(!row)throw Error("Progetto non appartenente al preventivo aperto");
  if(!viewConfirm("Eliminare il progetto «"+row.name+"» da questo preventivo? "+
    "L'eliminazione è logica; le eventuali revisioni esistenti non saranno modificate."))return;
  const ids=bimCadQuoteContext();
  await request("/api/bim-cad/projects/"+encodeURIComponent(id)+"?"+
    "companyId="+encodeURIComponent(ids.companyId)+
    "&quoteId="+encodeURIComponent(ids.quoteId),{method:"DELETE"});
  if(bimCadOpen?.id===id){
    if(bimCadWindow&&!bimCadWindow.closed)bimCadWindow.close();
    bimCadWindow=null;bimCadOpen=null;
  }
  await refreshBimCad();
  bimCadFeedback("Progetto BIM-CAD eliminato dall'elenco.");
}
function openBimCad(id){
  const row=bimCadProjects.find(p=>p.id===id);
  if(!row)throw Error("Progetto non associato al preventivo aperto");
  if(row.kind!=="BIM-CAD-Architettonico")
    throw Error("Non è ancora disponibile un editor per il tipo "+row.kind);
  // One bound editor per Preventivi window: another project must not leave an
  // orphaned editor whose Save cannot receive a confirmation.
  if(bimCadWindow&&!bimCadWindow.closed){
    if(bimCadOpen?.id===id&&bimCadOpen.quoteId===quote.id&&
       bimCadOpen.companyId===companyId){
      bimCadWindow.focus();
      bimCadFeedback("Il progetto è già aperto. Usa la finestra BIM-CAD esistente.");
      return;
    }
    if(!viewConfirm("È già aperto un altro progetto BIM-CAD. Chiuderlo e passare a questo? Salva prima le modifiche."))return;
    bimCadWindow.close();
    bimCadWindow=null;
    bimCadOpen=null;
  }
  // Parameters identify the context only, never grant database write rights.
  const nonce=crypto.randomUUID().replace(/-/g,"");
  const uri=BIM_CAD_EDITOR_URL+"?bimCad=preventivi&bimCadProjectId="+
    encodeURIComponent(row.id)+"&bimCadQuoteId="+encodeURIComponent(quote.id)+
    "&bimCadNonce="+nonce;
  const popup=window.open(uri,"preventivi-bimcad-"+row.id,
    "width=1450,height=900,resizable=yes,scrollbars=yes");
  if(!popup)throw Error("Consenti l'apertura delle finestre popup per BIM-CAD");
  bimCadWindow=popup;
  bimCadOpen={id:row.id,quoteId:quote.id,companyId,nonce};
  bimCadFeedback("BIM-CAD-Architettonico aperto. Il comando Salva dell'editor invierà il progetto alla bozza "+quote.reference+".");
}
async function onBimCadMessage(event){
  const link=bimCadOpen;
  if(!link||!bimCadWindow||event.source!==bimCadWindow||
      event.origin!==BIM_CAD_EDITOR_ORIGIN)return;
  const message=event.data;
  if(!message||message.namespace!=="preventivi-bimcad-v1"||
     message.nonce!==link.nonce||message.projectId!==link.id||
     message.quoteId!==link.quoteId)return;
  if(!quote||quote.id!==link.quoteId||companyId!==link.companyId)return;
  const respond=(payload)=>bimCadWindow&&!bimCadWindow.closed&&
    bimCadWindow.postMessage({namespace:"preventivi-bimcad-v1",
      nonce:link.nonce,projectId:link.id,quoteId:link.quoteId,...payload},
      BIM_CAD_EDITOR_ORIGIN);
  const requestPath="/api/bim-cad/projects/"+encodeURIComponent(link.id);
  try{
    if(message.type==="ready"){
      const project=await request(requestPath+"?companyId="+link.companyId+
        "&quoteId="+link.quoteId);
      respond({type:"load",revision:project.revision,projectText:project.projectText||""});
    }else if(message.type==="save"){
      if(typeof message.projectText!=="string"||
         !Number.isInteger(message.expectedRevision)){
        respond({type:"save-result",ok:false,error:"Contenuto non valido"});return;
      }
      const result=await request(requestPath+"/content",json("PUT",{
        companyId:link.companyId,quoteId:link.quoteId,
        expectedRevision:message.expectedRevision,projectText:message.projectText
      }));
      respond({type:"save-result",ok:true,revision:result.revision});
      await refreshBimCad();
      bimCadFeedback("Disegno BIM-CAD salvato in "+quote.reference+" · revisione R"+result.revision);
    }
  }catch(e){
    respond({type:message.type==="ready"?"load-error":"save-result",
      ok:false,error:e.message});
    bimCadFeedback("Salvataggio BIM-CAD non riuscito: "+e.message,true);
  }
}
window.addEventListener("message",event=>{void onBimCadMessage(event)});

function showStep(which,force=false){
  // Hidden financial steps must not be reachable via buttons or code paths
  // in project-presentation mode, even with force=true.
  if(projectMode&&(which==="quote"||which==="prices")){
    return false;
  }
  if(which!=="general"&&!quote){
    status("Crea o apri un preventivo da Generale prima di utilizzare questa scheda.",true);
    return false;
  }
  if(!force&&which!=="general"){
    if(creatingIssuer){
      status("Completa o annulla la creazione dell'emittente.",true);
      return false;
    }
    if(!companyId){status("Seleziona prima un emittente.",true);return false}
    if(issuerIsDirty()||recipientIsDirty()){
      status("Salva le anagrafiche prima di proseguire.",true);
      return false;
    }
    if(quote&&($("generalSubject").value.trim()!==quote.draft.subject||
       $("applyRecipient").checked)){
      status("Salva i dati generali prima di proseguire.",true);
      return false;
    }
  }
  if(!force&&which!=="chapters" && templateDirty() &&
     !$("chapterPanel").hidden){
    status("Salva o annulla le modifiche al capitolo prima di cambiare scheda.",true);
    return false;
  }
  const general=which==="general",chapters=which==="chapters",
    body=which==="quote",prices=which==="prices",bim=which==="bimCad";
  $("issuerPanel").hidden=!general;
  $("chapterPanel").hidden=!chapters;
  $("bimCadPanel").hidden=!bim;
  $("quotePanel").hidden=!body;
  $("pricesPanel").hidden=!prices;
  for(const [id,selected] of [["tabIssuer",general],
                              ["tabChapters",chapters],["tabBimCad",bim],["tabQuote",body],
                              ["tabPrices",prices]]){
    $(id).classList.toggle("active",selected);
    $(id).setAttribute("aria-selected",String(selected));
  }
  displayIssuer();
  if(chapters)renderQuoteChapterSummary();
  if(bim)guard(refreshBimCad);
  return true;
}

function renderQuoteArchive(){
  const visible=allQuotes.filter(q=>quoteMode(q)===quoteDirection &&
    (!projectMode||projectEligibleQuote(q)));
  $("quoteList").innerHTML=visible.map(q=>
    '<tr data-quote-row="'+escapeHtml(q.id)+'" aria-selected="'+(quote?.id===q.id)+'">'+
    '<td><b>'+escapeHtml(q.reference)+'</b></td>'+
    '<td>'+escapeHtml(q.issuerName||companies.find(c=>c.id===companyId)?.details.name||"—")+'</td>'+
    '<td>'+escapeHtml(q.recipientName||"—")+
    (q.recipientOrganizationId?' <span class="muted">CRM</span>':' <span class="muted">MANUALE</span>')+'</td>'+
    '<td>'+escapeHtml(q.subject)+'</td><td>'+escapeHtml(q.status)+'</td>'+
    '<td>'+escapeHtml(q.revisions)+'</td>'+
    '<td><button type="button" data-open="'+escapeHtml(q.id)+'">Apri</button>'+
    '<button type="button" class="button-danger" data-delete-quote="'+escapeHtml(q.id)+
    '" disabled aria-disabled="true" title="'+
      viewText("Cancellazione preventivi disattivata per sicurezza")+
      '">Cancella (disattivato)</button>'+
    (selectForCommesse && q.nostraOrganizzazione!==false?'<button type="button" data-pick-commesse="'+escapeHtml(q.id)+'">Usa in Commesse</button>':'')+
    '</td></tr>').join("")||
    '<tr><td colspan="7" class="empty">'+
      viewText("Nessun preventivo disponibile per questo emittente.")+'</td></tr>';
  $("demoInfo").textContent=visible.length+
    (projectMode?" progetti · ":" preventivi "+quoteDirection+" · ")+(companyId
      ? (companies.find(c=>c.id===companyId)?.details.name||"—")
      : "Seleziona un emittente")+
    (accessMeta?.storage==="postgres"?" · Neon":" · DEMO");
}

async function refresh(){
  commesseOptions=await request("/api/commesse-options");
  if(!companyId){
    catalog=[];prices=[];batches=[];recipients=[];chapterTemplates=[];
    allQuotes=await request("/api/quotes/overview");
    renderQuoteArchive();
    renderGeneralQuote();renderQuoteChapterSummary();
    return;
  }
  [catalog,prices,batches,allQuotes,recipients,chapterTemplates]=await Promise.all([
    request("/api/catalog?companyId="+companyId),
    request("/api/prices/"+companyId+(economicInputsEnabled()?"/economics":"")),
    request("/api/batches?companyId="+companyId),
    request("/api/quotes/overview"),
    request("/api/recipients?companyId="+companyId),
    request("/api/chapter-templates?companyId="+companyId+"&includeInactive=true")
  ]);
  if(!chapterTemplates.some(t=>t.id===templateId))
    templateId=chapterTemplates.find(t=>t.active)?.id||chapterTemplates[0]?.id||"";
  renderTemplateForm();
  if(!recipients.some(r=>r.id===recipientId))recipientId=recipients[0]?.id||"";
  renderRecipientForm();
  renderQuoteArchive();
  $("batch").innerHTML=batches.map(b=>'<option value="'+escapeHtml(b.batchId)+'">'+escapeHtml(b.sourceProjectId+" / "+b.sourceRevision)+"</option>").join("");
  updateModeControls();
  dossierProject = batches[0]?.sourceProjectId || "farmacia-demo";
  await loadDossier();
  renderCatalog();renderPrices();renderFinancialSettings();
  renderQuote();renderGeneralQuote();renderQuoteChapterSummary();
}
function renderCatalog(){
  const s=$("searchCatalog").value.toLowerCase();
  $("catalog").innerHTML=catalog.filter(x=>(x.code+" "+x.title).toLowerCase().includes(s)).map(w=>
    '<div class="cardline"><b>'+escapeHtml(w.code)+'</b> '+escapeHtml(w.title)+
    '<div class="hint">'+escapeHtml(w.category+" · "+w.unit+" · "+w.scope)+'</div>'+
    '<button data-add="'+w.id+'">Aggiungi riga</button></div>').join("");
}
function renderPrices(){
  const host=$("priceList");
  const search=$("priceSearch").value.trim().toLocaleLowerCase("it");
  const categoryControl=$("priceCategory");
  const previousCategory=categoryControl.value;
  const categories=[...new Set(catalog.map(w=>w.category||"").filter(Boolean))]
    .sort((a,b)=>a.localeCompare(b,"it"));
  categoryControl.innerHTML='<option value="">Tutte le categorie</option>'+
    categories.map(c=>'<option value="'+escapeHtml(c)+'">'+escapeHtml(c)+'</option>').join("");
  categoryControl.value=categories.includes(previousCategory)?previousCategory:"";
  const matches=catalog.filter(w=>{
    if(categoryControl.value&&w.category!==categoryControl.value)return false;
    return !search||[w.code,w.title,w.description,w.category,w.subcategory]
      .some(x=>String(x||"").toLocaleLowerCase("it").includes(search));
  }).sort((a,b)=>
    String(a.category||"").localeCompare(String(b.category||""),"it")||
    String(a.subcategory||"").localeCompare(String(b.subcategory||""),"it")||
    String(a.code||"").localeCompare(String(b.code||""),"it"));
  $("priceCount").textContent=matches.length+" di "+catalog.length+" voci";
  if(!matches.length){
    host.innerHTML='<p class="empty">Nessuna voce del prezziario corrisponde ai filtri.</p>';
    return;
  }
  const priceByWork=new Map(prices.map(p=>[p.workItemId,p]));
  const economics=economicInputsEnabled();
  host.innerHTML='<table class="prices-table"><thead><tr>'+
    '<th>Codice</th><th>Descrizione</th><th>Categoria</th>'+
    '<th>Sottocategoria</th><th>U.M.</th>'+
    (economics?'<th>Costo di acquisto (€)</th><th>Ricarico (%)</th>':'')+
    '<th>'+(economics?'Prezzo vendita esplicito (€)':'Prezzo vendita (€)')+'</th>'+
    (economics?'<th>Prezzo applicato (€)</th>':'')+'<th>Azioni</th></tr></thead><tbody>'+
    matches.map(w=>{
      const p=priceByWork.get(w.id)||{};
      const privateItem=w.scope===1||String(w.scope).toLowerCase()==="private";
      const readonly=privateItem?'':' readonly title="Voce condivisa: classificazione non modificabile dall’emittente"';
      const currentPrice=p.manualSalePrice==null?'':String(p.manualSalePrice);
      return '<tr data-price="'+escapeHtml(w.id)+'">'+
        '<td class="price-code">'+escapeHtml(w.code)+'</td>'+
        '<td class="price-description" title="'+escapeHtml(w.description||w.title)+'">'+
          escapeHtml(w.title)+'</td>'+
        '<td><input data-field="category" aria-label="Categoria '+escapeHtml(w.code)+
          '" maxlength="100" value="'+escapeHtml(w.category||"")+'"'+readonly+'></td>'+
        '<td><input data-field="subcategory" aria-label="Sottocategoria '+escapeHtml(w.code)+
          '" maxlength="120" value="'+escapeHtml(w.subcategory||"")+'"'+readonly+'></td>'+
        '<td>'+escapeHtml(w.unit||"—")+'</td>'+
        (economics?'<td><input data-field="internalCost" aria-label="Costo di acquisto" type="number" min="0" step=".0001" value="'+inputValue(p.internalCost)+'" placeholder="—"></td>'+
          '<td><input data-field="markupPercent" aria-label="Ricarico percentuale" type="number" min="0" step=".0001" value="'+inputValue(p.markupPercent)+'" placeholder="—"></td>':'')+
        '<td><input data-field="manualSalePrice" type="number" step=".0001" min="0" '+
          'aria-label="Prezzo '+escapeHtml(w.code)+'" placeholder="—" value="'+
          escapeHtml(currentPrice)+'"></td>'+
        (economics?'<td><strong>'+(p.effectiveSalePrice==null?"—":fmt(p.effectiveSalePrice))+'</strong></td>':'')+
        '<td><button type="button" data-saveprice="'+escapeHtml(w.id)+
          '">Salva</button></td></tr>';
    }).join('')+'</tbody></table>';
}

function showSelectedChapter(){
  const id=$("chapterFilter").value;
  return quote?.draft.chapters.some(c=>c.id===id)?id:null;
}
function lineById(id){
  if(!quote)return null;
  for(const c of quote.draft.chapters)
    for(const l of c.lines)if(l.id===id)return l;
  return null;
}
function lineEditValues(){
  return {
    quantity:$("editLineQuantity").value,price:$("editLinePrice").value,
    locked:$("editLineLocked").checked,
    chapterId:$("editLineChapter").value,groupId:$("editLineGroup").value
  };
}
function lineEditDirty(){
  return toolMode==="editLine" && selectedLineId &&
    JSON.stringify(lineEditValues())!==lineEditBaseline;
}
function showTool(mode){
  const mapping={chapter:"toolChapter",group:"toolGroup",materials:"toolMaterials",section:"toolSection",
    line:"toolLine",image:"toolImage",editLine:"toolEditLine"};
  if(!mapping[mode])return false;
  if(mode!==toolMode&&lineEditDirty()&&!viewConfirm(
     "La voce contiene modifiche non salvate. Scartarle?"))return false;
  toolMode=mode;
  for(const [key,id] of Object.entries(mapping))$(id).hidden=key!==mode;
  document.querySelectorAll("[data-tool]").forEach(button=>
    button.setAttribute("aria-pressed",String(button.dataset.tool===mode)));
  $("toolStatus").textContent=mode==="editLine"?
    "Modifica la voce selezionata e premi Salva voce.":
    "Operazione: "+({chapter:"Capitolo",group:"Gruppo",materials:"Distinta materiali",
     section:"Sezione esterna",line:"Voce",image:"Immagine"})[mode]+
    ". Prima scegli il capitolo nel filtro quando necessario.";
  if(mode==="group")renderGroupEditor();
  if(mode==="section")renderSectionList();
  if(mode==="image")renderExternalBlocks();
  return true;
}
function renderChapterFilter(){
  const previous=$("chapterFilter").value||"all";
  const chapters=quote?.draft.chapters||[];
  $("chapterFilter").innerHTML='<option value="all">Tutti</option>'+
    chapters.map(c=>'<option value="'+escapeHtml(c.id)+'">'+escapeHtml(c.title)+'</option>').join("");
  $("chapterFilter").value=chapters.some(c=>c.id===previous)?previous:"all";
  if(pendingChapterFocus&&chapters.some(c=>c.id===pendingChapterFocus))
    $("chapterFilter").value=pendingChapterFocus;
  pendingChapterFocus=null;
  lastChapterFilter=$("chapterFilter").value;
  $("chapterToInsert").innerHTML=chapterTemplates.filter(x=>x.active).map(c=>
    '<option value="'+escapeHtml(c.id)+'">'+escapeHtml(c.title)+'</option>').join("");
  const current=$("chapterFilter").value;
  $("sectionChapter").innerHTML='<option value="">Sezione generale</option>'+
    chapters.map(c=>'<option value="'+escapeHtml(c.id)+'">'+escapeHtml(c.title)+'</option>').join("");
  if(current!=="all")$("sectionChapter").value=current;
  $("newLineGroup").innerHTML=groupOptions(chapters.find(c=>c.id===current));
  renderGroupEditor();
}
function groupOptions(chapter,selected=null){
  return '<option value="">Voce autonoma del capitolo</option>'+
    (chapter?.groups||[]).slice().sort((a,b)=>a.order-b.order)
      .map(g=>'<option value="'+escapeHtml(g.id)+'"'+
        (g.id===selected?' selected':'')+'>'+escapeHtml(g.title)+'</option>').join('');
}
function currentGroupChapter(){
  const id=$("chapterFilter").value;
  return quote?.draft.chapters.find(c=>c.id===id)||null;
}
function clearGroupForm(){
  $("editingGroupId").value="";
  $("groupTitle").value="";$("groupQuantity").value="";
  $("groupUnitPrice").value="";$("groupSource").value="";
  $("groupNotes").value="";$("groupOrder").value="10";
  $("groupSave").textContent="Salva gruppo";
}
function loadGroupForm(group){
  $("editingGroupId").value=group.id;
  $("groupTitle").value=group.title;
  $("groupOrder").value=group.order;
  $("groupQuantity").value=group.quantity??"";
  $("groupUnitPrice").value=group.unitSalePrice??"";
  $("groupSource").value=group.unitPriceSource||"";
  $("groupNotes").value=group.notes||"";
  $("groupSave").textContent="Aggiorna gruppo";
}
function renderGroupEditor(){
  const chapter=currentGroupChapter(),host=$("groupList");
  $("groupSave").disabled=!chapter;
  if(!chapter){
    host.innerHTML='<p class="hint">Seleziona un Capitolo nel filtro per gestire i gruppi.</p>';
    return;
  }
  const groups=(chapter.groups||[]).slice().sort((a,b)=>a.order-b.order);
  host.innerHTML=groups.length?groups.map(g=>{
    const count=chapter.lines.filter(l=>l.groupId===g.id).length;
    return '<div class="group-row"><b>'+escapeHtml(g.title)+'</b>'+
      '<span class="hint">'+count+' voci · Quantità: '+
        escapeHtml(g.quantity??"non indicata")+
        (g.unitSalePrice!=null?' · Prezzo: '+fmt(g.unitSalePrice):' · Prezzo non indicato')+
      '</span><button type="button" data-group-edit="'+escapeHtml(g.id)+'">Modifica</button>'+
      '<button type="button" data-group-delete="'+escapeHtml(g.id)+
      '" class="button-danger"'+(count?' disabled title="Sposta prima le voci"':'')+
      '>Elimina</button></div>';
  }).join(""):'<p class="hint">Nessun gruppo. Le voci appartengono direttamente al capitolo.</p>';
}

function renderFinancialSettings(){
  const d=quote?.draft;
  $("conditions").value=d?.conditions||"";
  const print=d?.printSettings||{};
  $("printProfile").value=print.template||"Standard";
  $("printFirstPage").value=print.firstPageNumber??1;
  $("printCoverTitle").value=print.coverTitle||"";
  $("printCoverRecipient").value=print.coverRecipient||"";
  $("printCoverAddress").value=print.coverAddress||"";
  $("printPaymentTerms").value=print.paymentTerms||"";
  $("printBankReference").value=print.bankReference||"";
  $("printCover").checked=print.cover!==false;
  $("printShowCodes").checked=!!print.showCodes;
  $("printShowQty").checked=!!print.showLineQuantities;
  $("printSections").checked=!!print.includeSections;
  $("printConditions").checked=!!print.includeConditions;
  $("printPoascoPhotos").checked=!!print.usePoascoExampleImages;
  $("vat").value=value(d?.options?.vatRate);
  $("financialFields").innerHTML=[["general","Spese generali"],
    ["contingency","Imprevisti"],["discount","Sconto"]].map(([key,label])=>{
    const adjustment=d?.options?.[key];
    return '<label>'+label+'<select data-adjust="'+key+'">'+
      '<option value="">Non applicato</option>'+
      '<option value="Amount" '+(adjustment?.kind===0?'selected':'')+'>Importo €</option>'+
      '<option value="Percentage" '+(adjustment?.kind===1?'selected':'')+'>Percentuale %</option>'+
      '</select><input data-adjustvalue="'+key+'" type="number" step=".01" min="0" '+
      'placeholder="Valore" value="'+value(adjustment?.value)+'"></label>';
  }).join("");
  $("revisions").innerHTML=(quote?.revisions||[]).map(r=>
    '<div class="rev">Revisione '+r.number+' — '+escapeHtml(r.reason)+
    ' <button type="button" data-historic="'+r.number+'">PDF storico</button></div>').join("")||
    '<p class="hint">Nessuna revisione archiviata.</p>';
  for(const id of ["save","revision","previewPrices","pdf"]){
    $(id).disabled=!quote;
  }
}
function renderSectionList(){
  const host=$("sectionList");
  if(!quote){host.innerHTML='<p class="hint">Apri prima una bozza.</p>';return}
  host.innerHTML='<h4>Sezioni esterne inserite</h4>'+
    [...(quote.draft.sections||[])].sort((a,b)=>a.order-b.order).map(section=>
    '<div class="cardline"><b>'+escapeHtml(section.title)+'</b>'+
    '<div class="hint">'+escapeHtml(section.text.slice(0,90))+'</div>'+
    '<button type="button" data-delete-section="'+escapeHtml(section.id)+'">Rimuovi sezione</button></div>').join("") ;
}
let lineSourceProjectNames=new Map();
function sourceProjectLabel(line){
  if(!line.sourceProjectId)return "Manuale";
  return lineSourceProjectNames.get(line.sourceProjectId)||"Progetto non disponibile";
}
function renderBodyGrid(){
  const host=$("editor");
  if(!quote){
    host.innerHTML='<p class="empty">Apri o crea un preventivo dalla scheda Generale.</p>';
    $("bodyDocumentLabel").textContent="Nessun preventivo aperto";
    $("totals").textContent="";
    return;
  }
  const d=quote.draft,filter=$("chapterFilter").value||"all";
  $("bodyDocumentLabel").textContent=quote.reference+" · "+d.recipient.name;
  const sections=d.sections||[],blocks=d.blocks||[],rows=[],documentRows=[];
  const economics=economicInputsEnabled();
  const extra=economics?3:0;
  const unitMoney=n=>n==null?"—":Number(n).toLocaleString("it-IT",{minimumFractionDigits:2,maximumFractionDigits:6})+" €";
  const percent=n=>n==null?"—":Number(n).toLocaleString("it-IT",{maximumFractionDigits:4})+"%";
  function addDocumentRows(chapterId){
    for(const section of sections.filter(x=>(x.chapterId||null)===(chapterId||null))
        .sort((a,b)=>a.order-b.order))
      documentRows.push('<tr class="document-row"><td><b>Sezione esterna: '+
        escapeHtml(section.title)+'</b><div class="hint">'+
        escapeHtml(section.text.slice(0,220))+'</div></td>'+
        '<td><button type="button" data-show-section>Sezioni</button></td></tr>');
    for(const block of blocks.filter(x=>chapterId?x.chapterId===chapterId:!x.chapterId))
      documentRows.push('<tr class="document-row"><td><b>Immagine: '+
        escapeHtml(block.title||"Allegato")+'</b><div class="hint">'+
        escapeHtml(block.caption||"")+'</div></td>'+
        '<td><button type="button" data-show-image>Immagini</button></td></tr>');
  }
  function lineRow(line,group=null){
    const multiplier=group?.quantity??1;
    const effectiveQty=line.quantity==null?null:Number(line.quantity)*Number(multiplier);
    const value=(effectiveQty!=null&&line.saleUnitPrice!=null)
      ?fmt(effectiveQty*Number(line.saleUnitPrice)):"Da definire";
    const unitCost=line.verify?null:line.internalCost;
    const cost=effectiveQty==null||unitCost==null?"Da definire":fmt(effectiveQty*Number(unitCost));
    rows.push('<tr class="body-line-row '+(group?'group-child ':'')+
      (selectedLineId===line.id?'selected':'')+
      '" data-select-line="'+escapeHtml(line.id)+'" tabindex="0" role="button" '+
      'aria-label="Modifica voce '+escapeHtml(line.code)+'"><td><b>'+
      escapeHtml(line.code)+'</b> — '+escapeHtml(line.description)+
      (line.verify?' <span class="badge">DA VERIFICARE</span>':'')+'</td>'+
      '<td'+(line.sourceProjectId?' title="'+escapeHtml(line.sourceProjectId)+'"':'')+'>'+escapeHtml(sourceProjectLabel(line))+'</td>'+
      '<td class="align-right">'+escapeHtml(effectiveQty??"—")+'</td>'+
      '<td>'+escapeHtml(line.unit)+'</td>'+
      (economics?'<td class="align-right">'+unitMoney(unitCost)+'</td>'+
        '<td class="align-right">'+percent(line.markupPercent)+'</td>':'')+
      '<td class="align-right">'+unitMoney(line.saleUnitPrice)+'</td>'+
      (economics?'<td class="align-right">'+cost+'</td>':'')+
      '<td class="align-right"><b>'+value+'</b></td>'+
      '<td><button type="button" data-edit-line="'+escapeHtml(line.id)+'">Modifica</button></td></tr>');
  }
  if(filter==="all")addDocumentRows(null);
  for(const chapter of [...d.chapters].sort((a,b)=>a.order-b.order)){
    if(filter!=="all"&&filter!==chapter.id)continue;
    const direct=chapter.lines.filter(l=>!l.groupId);
    const groups=(chapter.groups||[]).slice().sort((a,b)=>a.order-b.order);
    const cTotal=chapter.documentedSubtotal;
    const capLabel=cTotal!=null?
      'Totale autonomo · '+fmt(cTotal):
      'Capitolo con '+groups.length+' gruppi e '+direct.length+' voci autonome';
    rows.push('<tr class="body-chapter-row"><td colspan="'+(5+extra)+'"><b>CAPITOLO: '+
      escapeHtml(chapter.title)+'</b> <span class="muted">('+
      groups.length+' gruppi, '+chapter.lines.length+' voci)</span></td>'+
      '<td class="align-right">'+capLabel+'</td>'+
      '<td>'+(chapter.lines.length===0&&groups.length===0&&cTotal==null?
        '<button type="button" data-remove-chapter="'+escapeHtml(chapter.id)+
        '" title="Rimuovi solo se vuoto">Rimuovi</button>':'')+'</td></tr>');
    addDocumentRows(chapter.id);
    direct.forEach(l=>lineRow(l));
    for(const group of groups){
      const members=chapter.lines.filter(l=>l.groupId===group.id);
      const priced=members.filter(l=>l.quantity!=null&&l.saleUnitPrice!=null);
      const analytic=priced.reduce((n,l)=>n+Number(l.quantity)*Number(l.saleUnitPrice)*
        Number(group.quantity??1),0);
      const complete=members.length>0&&priced.length===members.length;
      const ownPrice=group.unitSalePrice!=null&&group.quantity!=null;
      const ownTotal=ownPrice?Number(group.unitSalePrice)*Number(group.quantity):null;
      const description=ownPrice
        ? 'Prezzo gruppo · '+fmt(group.unitSalePrice)+' × '+group.quantity+
          ' = '+fmt(ownTotal)
        :complete?'Computo gruppo · '+fmt(analytic):'Prezzi gruppo non completi';
      rows.push('<tr class="body-group-row"><td colspan="'+(5+extra)+'"><b>GRUPPO: '+
        escapeHtml(group.title)+'</b> <span class="muted">('+
        members.length+' voci · Quantità: '+escapeHtml(group.quantity??"non dichiarata")+
        ')</span></td><td class="align-right">'+description+'</td>'+
        '<td><button type="button" data-group-select="'+escapeHtml(group.id)+
        '" data-group-chapter="'+escapeHtml(chapter.id)+'">Modifica</button></td></tr>');
      members.forEach(l=>lineRow(l,group));
    }
  }
  host.innerHTML=(economics?'<p class="hint">Valori analitici delle voci: costo corrente del Prezziario per le voci collegate, costo registrato per le altre; ricarico registrato, non ricalcolato. Prezzo di vendita del preventivo. I totali autonomi e gli arrotondamenti per gruppo prevalgono nel riepilogo.</p>':'')+
    '<div class="body-grid-scroll"><table class="body-quote-table'+(economics?' body-quote-economics':'')+'">'+
    '<thead><tr><th>Codice / Descrizione</th><th>Progetto</th><th>Quantità effettiva</th>'+
    '<th>U.M.</th>'+
    (economics?'<th>Costo unit. acquisto</th><th>Ricarico %</th>':'')+
    '<th>Prezzo unit. vendita</th>'+
    (economics?'<th>Tot. acquisto</th>':'')+
    '<th>Tot. vendita</th>'+
    '<th>Azioni</th></tr></thead><tbody>'+
    (rows.join("")||'<tr><td colspan="'+(7+extra)+'" class="empty">Nessuna voce inserita.</td></tr>')+
    '</tbody></table></div>'+
    (documentRows.length?'<div class="body-grid-scroll body-document-list"><h4>Sezioni esterne e immagini</h4><table class="body-quote-table" aria-label="Sezioni esterne e immagini"><tbody>'+documentRows.join("")+'</tbody></table></div>':'');
  refreshTotals();
}

function renderQuote(){
  renderChapterFilter();
  renderBodyGrid();
  renderSectionList();
  renderExternalBlocks();
  renderGroupEditor();
}
function selectLine(id){
  const line=lineById(id);
  if(!line)return;
  if(lineEditDirty()&&!viewConfirm("Scartare le modifiche alla voce selezionata?"))return;
  selectedLineId=id;
  if(!showTool("editLine"))return;
  $("editingLineTitle").textContent=line.code+" — "+line.description+" ("+line.unit+")";
  const chapter=quote.draft.chapters.find(c=>c.lines.some(l=>l.id===id));
  $("editLineChapter").innerHTML=quote.draft.chapters.map(c=>
    '<option value="'+escapeHtml(c.id)+'">'+escapeHtml(c.title)+'</option>').join('');
  $("editLineChapter").value=chapter.id;
  $("editLineGroup").innerHTML=groupOptions(chapter,line.groupId||null);
  $("editLineQuantity").value=value(line.quantity);
  $("editLinePrice").value=value(line.saleUnitPrice);
  $("editLineLocked").checked=!!line.lockedPrice;
  lineEditBaseline=JSON.stringify(lineEditValues());
  // Reflect selection without losing the contents of the editor.
  document.querySelectorAll("[data-select-line]").forEach(row=>
    row.classList.toggle("selected",row.dataset.selectLine===id));
}
async function refreshTotals(){
  if(!quote)return;
  try{
    const t=await request("/api/quotes/"+quote.id+"/totals?companyId="+companyId);
    $("totals").innerHTML='<p class="sum">Lavorazioni: '+fmt(t.workBase)+
      ' | Imponibile: '+fmt(t.taxable)+' | '+(t.vatConfigured?'Totale IVA inclusa: '+fmt(t.totalIncludingVat):
        'IVA NON CONFIGURATA · Totale IVA esclusa: '+fmt(t.totalExcludingVat))+
      (t.partial?' <span class="badge">TOTALE PARZIALE</span>':'')+'</p>';
  }catch(e){status(e.message,true)}
}
function collect(){
  if(!quote)throw Error("Nessuna bozza aperta");
  const d=quote.draft;
  d.conditions=$("conditions").value;
  d.printSettings={
    template:$("printProfile").value,
    cover:$("printCover").checked,
    coverTitle:$("printCoverTitle").value.trim()||null,
    coverRecipient:$("printCoverRecipient").value.trim()||null,
    coverAddress:$("printCoverAddress").value.trim()||null,
    showCodes:$("printShowCodes").checked,
    showLineQuantities:$("printShowQty").checked,
    includeSections:$("printSections").checked,
    includeConditions:$("printConditions").checked,
    usePoascoExampleImages:$("printPoascoPhotos").checked,
    paymentTerms:$("printPaymentTerms").value.trim()||null,
    bankReference:$("printBankReference").value.trim()||null,
    firstPageNumber:Number($("printFirstPage").value)
  };
  if(!Number.isInteger(d.printSettings.firstPageNumber)||
     d.printSettings.firstPageNumber<1||d.printSettings.firstPageNumber>9999)
    throw Error("Il numero iniziale delle pagine deve essere compreso tra 1 e 9999.");
  d.options.vatRate=number($("vat").value);
  if(d.options.vatRate!=null && (d.options.vatRate<0||d.options.vatRate>100))
    throw Error("L'IVA deve essere compresa tra 0 e 100");
  for(const key of ["general","contingency","discount"]){
    const kind=document.querySelector('[data-adjust="'+key+'"]').value;
    const val=document.querySelector('[data-adjustvalue="'+key+'"]').value;
    d.options[key]=kind===""?null:{kind:kind==="Amount"?0:1,value:number(val)};
    if(kind!==""&&(val===""||Number(val)<0))throw Error("Valore non valido per "+key);
  }
  if(toolMode==="editLine"&&selectedLineId){
    const l=lineById(selectedLineId);
    if(l){
      const quantity=number($("editLineQuantity").value);
      const salePrice=number($("editLinePrice").value);
      if((quantity!=null&&(!Number.isFinite(quantity)||quantity<0))||
        (salePrice!=null&&(!Number.isFinite(salePrice)||salePrice<0)))
          throw Error("Quantità e prezzo devono essere numeri non negativi");
      const changed=salePrice!==l.saleUnitPrice;
      const selectedGroup=$("editLineGroup").value||null;
      const chapter=d.chapters.find(c=>c.lines.some(x=>x.id===l.id));
      const destination=d.chapters.find(c=>c.id===$("editLineChapter").value);
      if(!destination)throw Error("Capitolo destinazione non valido.");
      if(selectedGroup&&!(destination.groups||[]).some(g=>g.id===selectedGroup))
        throw Error("Il gruppo non appartiene al capitolo scelto.");
      // Changing Chapter uses the dedicated authorized relocation endpoint
      // AFTER this draft has been saved in the original chapter.
      if(destination.id===chapter?.id)l.groupId=selectedGroup;
      l.quantity=quantity;
      l.saleUnitPrice=salePrice;
      l.lockedPrice=$("editLineLocked").checked||changed;
      lineEditBaseline=JSON.stringify(lineEditValues());
    }
  }
  return d;
}
async function save(){await request("/api/quotes/"+quote.id+"/draft?companyId="+companyId,json("PUT",collect())); await openQuote(quote.id)}
function clearOpenedQuote(){
  if(bimCadWindow&&!bimCadWindow.closed)bimCadWindow.close();
  bimCadWindow=null;bimCadOpen=null;bimCadProjects=[];bimCadTypes=[];
  closeBimCadPreview();++bimCadRefreshSerial;bimCadProperties=[];bimCadChapters=[];bimCadChapterTemplates=[];bimCadExcel=[];bimCadExcelEnabled=false;
  quote=null;lineSourceProjectNames.clear();selectedLineId=null;pendingChapterFocus=null;
  if(toolMode==="editLine"){toolMode="line";showTool("line");}
  renderFinancialSettings(); // Clear historic PDF buttons and stale print fields.
  $("printedArchiveList").innerHTML='<p class="hint">Apri un preventivo per vedere le stampe.</p>';
  $("receivedPdfList").innerHTML='<p class="hint">Nessun originale acquisito.</p>';
  $("receivedPdfFile").value="";
  renderQuote();renderGeneralQuote();renderQuoteChapterSummary();
  void refreshBimCad();
  showStep("general",true);
}
function closeCurrentQuote(){
  if(!quote)return;
  if(!viewConfirm("Chiudere il preventivo "+quote.reference+
      "? Le modifiche non salvate e gli eventuali disegni BIM-CAD ancora aperti andranno persi."))return;
  clearOpenedQuote();
  status("Preventivo chiuso. Selezionane uno dalla scheda Generale.");
}
async function openQuote(id){
  // Validate the actual server response, not only the archive row: this also
  // closes deep-link/programmatic access to documents received from outside.
  const opened=await request("/api/quotes/"+id+"?companyId="+companyId+
    (economicInputsEnabled()||chapterEconomicInputsEnabled()?"&includeInternal=true":""));
  if(projectMode&&!projectEligibleQuote(opened))
    throw Error("Questo documento non è un progetto della nostra organizzazione.");
  const sourceNames=new Map(),openedCompany=companyId;
  // No additional request for existing/manual quotes.
  if(opened.draft.chapters.some(c=>c.lines.some(l=>l.sourceProjectId))){
    try{
      const projects=await request("/api/bim-cad/projects"+bimCadQuery({companyId:openedCompany,quoteId:id}));
      for(const project of projects)sourceNames.set(project.id,project.name);
    }catch(error){ /* Keep provenance visible by UUID even if a project is archived/unavailable. */ }
    if(companyId!==openedCompany)return;
  }
  const previousId=quote?.id;
  lineSourceProjectNames=sourceNames;
  quote=opened;
  if(previousId!==id){
    closeBimCadPreview();++bimCadRefreshSerial;
    if(bimCadOpen&&bimCadOpen.quoteId!==id){
      if(bimCadWindow&&!bimCadWindow.closed)bimCadWindow.close();
      bimCadWindow=null;bimCadOpen=null;
    }
    selectedLineId=null;
    if(toolMode==="editLine")toolMode="line";
    $("chapterFilter").value="all";
  }
  resetEconomicSummary();
  renderFinancialSettings();renderQuote();renderGeneralQuote();renderQuoteChapterSummary();
  if(summaryEnabled())void refreshEconomicSummary().catch(e=>{
    if(quote?.id===id){
      $("summaryFeedback").textContent="Riepilogo non disponibile: "+e.message;
      $("summaryFeedback").hidden=false;
    }
  });
  void refreshPrintedArchive();
  void refreshReceivedPdf();
}
let lastPrintRequest=null;
function printRequestKey(revision){
  return quote.id+":"+(revision??"draft");
}
function savePdfToBrowser(pdf,name){
  const url=URL.createObjectURL(pdf),a=document.createElement("a");
  a.href=url;a.download=name;
  a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);
}
async function refreshPrintedArchive(){
  const host=$("printedArchiveList");
  if(!quote){
    host.innerHTML='<p class="hint">Apri un preventivo per vedere le stampe.</p>';
    return;
  }
  const ids={quote:quote.id,company:companyId};
  try{
    const prints=await request("/api/quotes/"+ids.quote+"/prints?companyId="+ids.company);
    if(!quote||quote.id!==ids.quote||companyId!==ids.company)return;
    host.innerHTML=prints.length?prints.map(doc=>
      '<div class="printed-archive-row"><div><b>'+
      escapeHtml(doc.fileName)+'</b><div class="hint">'+
      escapeHtml(new Date(doc.createdAt).toLocaleString("it-IT"))+
      ' · '+escapeHtml(doc.sourceKind==="revision"?
          "Revisione "+doc.revisionNumber:"Bozza al momento della stampa")+
      ' · '+escapeHtml(doc.lengthBytes)+" byte"+
      '</div><div class="hint">ID documento: <code>'+escapeHtml(doc.id)+
      '</code> · SHA-256 '+escapeHtml(doc.pdfSha256.slice(0,16))+'…</div></div>'+
      '<button type="button" data-print-download="'+escapeHtml(doc.id)+
      '" data-print-filename="'+escapeHtml(doc.fileName)+'">Apri PDF archiviato</button>'+
      '<button type="button" data-print-copy="'+escapeHtml(doc.id)+
      '">Copia ID</button></div>').join(""):
      '<p class="hint">Nessuna stampa archiviata per questo preventivo.</p>';
  }catch(error){
    host.textContent="Impossibile leggere le stampe archiviate: "+error.message;
  }
}
async function refreshReceivedPdf(){
  const host=$("receivedPdfList");
  if(!quote || quote.nostraOrganizzazione!==false){
    host.innerHTML='<p class="hint">Nessun preventivo ricevuto aperto.</p>';
    return;
  }
  const ids={quote:quote.id,company:companyId};
  try {
    const originals=await request("/api/quotes/"+ids.quote+
      "/received-pdf?companyId="+ids.company);
    if(!quote||quote.id!==ids.quote||companyId!==ids.company)return;
    host.innerHTML=originals.length?originals.map(doc=>
      '<div class="printed-archive-row"><div><b>'+escapeHtml(doc.fileName)+
      '</b><div class="hint">'+
      escapeHtml(new Date(doc.receivedAt).toLocaleString("it-IT"))+
      ' · Originale ricevuto · '+escapeHtml(doc.lengthBytes)+' byte'+
      '</div><div class="hint">SHA-256 '+escapeHtml(doc.sha256.slice(0,16))+
      '…</div></div><button type="button" data-received-download="'+
      escapeHtml(doc.id)+'" data-received-name="'+escapeHtml(doc.fileName)+
      '">Apri originale</button></div>').join(""):
      '<p class="hint">Nessun PDF originale acquisito.</p>';
  }catch(err){host.textContent="Impossibile consultare i PDF originali: "+err.message;}
}
async function uploadReceivedPdf(){
  if(projectMode)throw Error("L'acquisizione dei preventivi ricevuti non è disponibile in Progetti.");
  if(!quote || quote.nostraOrganizzazione!==false)
    throw Error("Apri un preventivo ricevuto.");
  const file=$("receivedPdfFile").files?.[0];
  if(!file || !/\.pdf$/i.test(file.name) || file.size<50 || file.size>6000000)
    throw Error("Seleziona un PDF valido di massimo 6 MB.");
  const bytes=new Uint8Array(await file.arrayBuffer());
  if(String.fromCharCode(...bytes.subarray(0,5))!=="%PDF-")
    throw Error("Il file non è un documento PDF.");
  const segments=[];
  for(let i=0;i<bytes.length;i+=32768)
    segments.push(String.fromCharCode(...bytes.subarray(i,i+32768)));
  const payload={companyId,requestId:crypto.randomUUID(),fileName:file.name,
    base64:btoa(segments.join(""))};
  $("receivedPdfUpload").disabled=true;
  try {
    const id=quote.id;
    await request("/api/quotes/"+id+"/received-pdf",json("POST",payload));
    $("receivedPdfFile").value="";
    await openQuote(id);
    await refresh();
    status("PDF originale del fornitore acquisito e conservato immutabile.");
  }finally{updateModeControls();}
}
async function downloadStoredPdf(id,fileName){
  if(!quote)throw Error("Apri un preventivo.");
  const path="/api/prints/"+id+"/pdf?companyId="+companyId;
  const pdf=await request(path); // GET with bounded Render wake-up retry
  savePdfToBrowser(pdf,fileName);
}
async function downloadPdf(revision){
  if(projectMode)throw Error("Le stampe commerciali non sono disponibili in Progetti.");
  if(!quote)throw Error("Apri un preventivo.");
  const currentKey=printRequestKey(revision);
  if(!lastPrintRequest||lastPrintRequest.key!==currentKey)
    lastPrintRequest={key:currentKey,id:crypto.randomUUID()};
  const requestedId=lastPrintRequest.id;
  // Never retry POST automatically. The UUID makes a deliberate later retry
  // idempotent even if the original response was lost on Render cold start.
  const doc=await request("/api/quotes/"+quote.id+"/prints",
    json("POST",{companyId,requestId:requestedId,revision:revision??null,
      issue:revision==null}));
  if(doc.requestId!==requestedId || doc.quoteId!==quote.id ||
     doc.companyId!==companyId)
    throw Error("Conferma della stampa non coerente con il preventivo.");
  lastPrintRequest=null;
  status("Stampa salvata su Neon con ID "+doc.id+"; download in corso.");
  await refreshPrintedArchive();
  await downloadStoredPdf(doc.id,doc.fileName);
  if(revision==null){
    const id=quote.id;
    await refresh();
    await openQuote(id);
    status("Preventivo emesso e stampato con riferimento "+quote.reference+
      " · documento "+doc.id);
  }
}

async function pricePreview(){
  if(projectMode)throw Error("L'aggiornamento prezzi non è disponibile in Progetti.");
  await save();
  const plan=await request("/api/quotes/"+quote.id+"/price-preview?companyId="+companyId);
  if(!plan.preview.changes.length){viewAlert("Nessuna differenza. Prezzi manuali bloccati invariati.");return}
  const description=plan.preview.changes.map(c=>c.description+": "+fmt(c.before)+" → "+fmt(c.after)+(c.internalChanged?" · aggiornati anche i dati interni di costo/ricarico":"")).join("\n");
  if(!viewConfirm("Confermi una NUOVA REVISIONE con questi aggiornamenti?\n\n"+description+
    "\n\nTotale prima: "+fmt(plan.preview.previousTotal)+"\nTotale dopo: "+fmt(plan.preview.proposedTotal)))return;
  await request("/api/quotes/"+quote.id+"/apply-prices",json("POST",{
    companyId,confirmationToken:plan.confirmationToken}));await openQuote(quote.id);
}

async function loadDossier(){
  dossier=await request("/api/dossier?companyId="+companyId+"&projectId="+encodeURIComponent(dossierProject));
  $("externalAsset").innerHTML=dossier.map(a=>
    '<option value="'+a.artifactId+'|'+a.version+'">'+escapeHtml(a.title+
      " · "+a.sourceRevision+" (v"+a.version+")")+'</option>').join("");
  $("externalProject").value=dossierProject;
  renderExternalBlocks();
}
function externalOptions(){
  if(!quote)return;
  const chapters=quote.draft.chapters;
  const previous=$("externalChapter").value || showSelectedChapter();
  $("externalChapter").innerHTML=chapters.map(c=>
    '<option value="'+c.id+'">'+escapeHtml(c.title)+'</option>').join("");
  if(chapters.some(c=>c.id===previous))$("externalChapter").value=previous;
  chooseExternalLines();
}
function chooseExternalLines(){
  if(!quote)return;
  const chapter=quote.draft.chapters.find(c=>c.id===$("externalChapter").value);
  $("externalLine").innerHTML=(chapter?.lines||[]).map(l=>
    '<option value="'+l.id+'">'+escapeHtml(l.code+" · "+l.description)+'</option>').join("");
}
function renderExternalBlocks(){
  const host=$("externalList");
  if(!quote){host.innerHTML='<p class="hint">Apri un preventivo.</p>';return}
  externalOptions();
  const places=["Documento","Copertina","Capitolo","Voce","Allegato finale"];
  host.innerHTML=[...(quote.draft.blocks||[])].sort((a,b)=>a.order-b.order).map(b=>
    '<div class="cardline"><b>'+escapeHtml(places[b.placement]||"Elemento")+" · "+escapeHtml(b.title)+
    '</b><div class="hint">'+escapeHtml(b.caption)+" · "+escapeHtml(b.projectId||"")+
    " v"+b.artifactVersion+'</div><button data-delete-external="'+b.id+'">Rimuovi</button></div>'
  ).join("")||'<p class="hint">Nessun elemento esterno inserito.</p>';
}
async function addExternal(){
  if(!quote)throw Error("Apri prima un preventivo");
  if(!dossier.length)throw Error("Nessun elemento nel dossier demo per il progetto");
  const [artifactId,version]=$("externalAsset").value.split("|");
  const placement=Number($("externalPlace").value);
  const chapterId=[2,3].includes(placement)?$("externalChapter").value:null;
  const lineId=placement===3?$("externalLine").value:null;
  if(placement===3&&!lineId)throw Error("Selezionare una voce");
  if([2,3].includes(placement)&&!chapterId)throw Error("Selezionare un capitolo");
  const caption=$("externalCaption").value.trim(),order=Number($("externalOrder").value);
  await save(); // do not lose pending edits in the document
  await request("/api/quotes/"+quote.id+"/external",json("POST",{
    companyId,projectId:dossierProject,artifactId,version:Number(version),
    placement,chapterId,lineId,caption,order
  }));
  await openQuote(quote.id);
}
async function previewExternal(){
  if(!dossier.length)throw Error("Il dossier demo non contiene immagini");
  const [artifactId,version]=$("externalAsset").value.split("|");
  const data=await request("/api/dossier/"+artifactId+"/image?companyId="+companyId+
    "&projectId="+encodeURIComponent(dossierProject)+"&version="+version);
  if(lastImageUrl)URL.revokeObjectURL(lastImageUrl);
  lastImageUrl=URL.createObjectURL(data);
  $("externalImage").src=lastImageUrl;
  $("externalImage").hidden=false;
}
$("externalChapter").onchange=chooseExternalLines;
$("externalProject").onchange=()=>guard(async()=>{dossierProject=$("externalProject").value.trim();await loadDossier()});
$("externalPreview").onclick=()=>guard(previewExternal);
$("externalAdd").onclick=()=>guard(addExternal);
$("externalList").onclick=e=>guard(async()=>{
  const b=e.target.closest("[data-delete-external]");
  if(!b||!quote)return;
  if(!viewConfirm("Rimuovere l'elemento esterno dalla bozza? Le revisioni storiche restano invariate."))return;
  await request("/api/quotes/"+quote.id+"/external/"+b.dataset.deleteExternal+
    "?companyId="+companyId,{method:"DELETE"});
  await openQuote(quote.id);
});

$("infoVersion").textContent="V"+APP_VERSION;
applyProjectPresentation();
$("infoButton").onclick=()=>$("infoDialog").showModal();
$("closeInfo").onclick=()=>$("infoDialog").close();
$("manageIssuer").onclick=()=>{
  if(projectMode)return;
  $("issuerDialog").showModal();
};
$("closeIssuer").onclick=()=>$("issuerDialog").close();
$("openContacts").onclick=openContactsLegacy;
$("loadFromContacts").onclick=loadFromContacts;
$("exitButton").onclick=()=>{
 if(!viewConfirm("Terminare la sessione Preventivi? Le modifiche non salvate non saranno conservate."))return;
 localStorage.removeItem("preventivi-demo-session");
 demoSession=crypto.randomUUID(); // Old in-memory session is abandoned, never deleted in CRM.
 quote=null;updateHeaderQuote();
 if(crmPopup&&!crmPopup.closed)crmPopup.close();
 if(organizationPopup&&!organizationPopup.closed)organizationPopup.close();
 accessToken="";
 sessionStorage.removeItem(accessTransactionKey);
 if(integratedMode){location.assign("/fastpharma-menu");return;}
 showAccess(true);
 $("accessLogin").disabled=false;
 accessFeedback("Sessione Preventivi terminata. FastPharma Access rimane autenticato.");
};
$("reenter").onclick=()=>location.reload();
$("apiBase").value=apiBase;
$("connect").onclick=()=>guard(connect);
$("resetDemo").onclick=()=>guard(async()=>{
  if(!viewConfirm("Ripristinare gli ARCHIVI DEMO ORIGINALI? Le modifiche effettuate ai dati sintetici andranno perse."))return;
  await request("/api/demo/reset",json("POST",{}));await connect();
});
$("company").onchange=()=>guard(()=>chooseIssuer($("company").value));
$("quoteDirection").onchange=()=>guard(()=>changeQuoteDirection($("quoteDirection").value));
$("issuerCards").onclick=e=>{const b=e.target.closest("[data-issuer]");if(b)guard(()=>chooseIssuer(b.dataset.issuer))};
$("issuerNew").onclick=beginNewIssuer;
$("issuerCancel").onclick=renderIssuerForm;
$("issuerForm").onsubmit=e=>{e.preventDefault();guard(saveIssuer)};
$("issuerLogoFile").onchange=()=>guard(async()=>{
  const file=$("issuerLogoFile").files?.[0];
  if(!file)return;
  if(file.type!=="image/jpeg" || file.size>180000 || file.size<60)
    throw Error("Seleziona un logo JPEG valido, massimo 180 KB.");
  const data=await new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(Error("Impossibile leggere il logo."));
    reader.onload=()=>resolve(reader.result);
    reader.readAsDataURL(file);
  });
  const image=new Image();
  await new Promise((resolve,reject)=>{
    image.onload=resolve;
    image.onerror=()=>reject(Error("Immagine JPEG non valida."));
    image.src=data;
  });
  if(image.naturalWidth>3000||image.naturalHeight>3000 ||
     !image.naturalWidth||!image.naturalHeight)
    throw Error("Dimensioni logo non valide (massimo 3000 px).");
  issuerLogoData={
    logoJpegBase64:String(data).split(",")[1],
    logoWidthPx:image.naturalWidth,
    logoHeightPx:image.naturalHeight
  };
  updateIssuerLogoPreview();
});
$("issuerLogoClear").onclick=()=>{
  issuerLogoData={logoJpegBase64:null,logoWidthPx:null,logoHeightPx:null};
  $("issuerLogoFile").value="";
  updateIssuerLogoPreview();
};
$("issuerApplyToQuote").onclick=()=>guard(async()=>{
  if(projectMode)throw Error("Gestione emittente riservata alla modalità Preventivi.");
  if(!quote)throw Error("Seleziona un preventivo.");
  if(creatingIssuer||issuerIsDirty())
    throw Error("Salva prima le modifiche all'anagrafica emittente.");
  const id=quote.id;
  await save();
  await request("/api/quotes/"+id+"/issuer-print-from-master?companyId="+companyId,
    {method:"PUT"});
  await openQuote(id);
  status("Logo e piè di pagina acquisiti dall'emittente nel preventivo aperto. "+
    "Le revisioni storiche non sono state modificate.");
});
$("recipientSelect").onchange=()=>guard(()=>chooseRecipient($("recipientSelect").value));
$("recipientImport").onclick=()=>guard(openCrmImport);
$("crmImportKind").onchange=()=>guard(loadCrmCandidates);
$("crmImportSearchButton").onclick=()=>guard(loadCrmCandidates);
$("crmImportResults").onclick=e=>{
  const button=e.target.closest("[data-crm-id]");
  if(button)guard(()=>chooseCrmCandidate(button.dataset.crmId));
};
$("recipientNew").onclick=()=>guard(async()=>{
  if(recipientIsDirty()&&!viewConfirm("Scartare le modifiche non salvate al destinatario?"))return;
  beginNewRecipient();
});
$("recipientCancel").onclick=renderRecipientForm;
$("recipientForm").onsubmit=e=>{e.preventDefault();guard(saveRecipient)};
$("generalSave").onclick=()=>guard(saveGeneral);
$("summaryRefresh").onclick=()=>guard(updateEconomicSummary);
$("summaryValidate").onclick=()=>guard(validateEconomicSummary);
$("summaryWarningsButton").onclick=openEconomicWarnings;
$("summaryWarningsClose").onclick=closeEconomicWarnings;
$("saveQuoteCommessa").onclick=()=>guard(saveCommessaLink);
$("quoteChapterSummary").onclick=e=>{
  if(projectMode)return; // Commercial chapter totals are edited only in Preventivi.
  const button=e.target.closest("[data-save-chapter-total]");
  if(!button||!quote)return;
  guard(async()=>{
    const chapterId=button.dataset.saveChapterTotal;
    const row=button.closest("[data-chapter-total]");
    const amount=validOptionalNumber(row.querySelector("[data-total-amount]").value,"Prezzo di vendita");
    const source=row.querySelector("[data-total-source]").value.trim();
    if(amount!==null&&!source)throw Error("Indica la fonte dell'importo autonomo.");
    const payload={companyId,amount,source:source||null};
    if(chapterEconomicInputsEnabled()){
      payload.updateEconomics=true;
      payload.internalCost=validOptionalNumber(row.querySelector("[data-total-cost]").value,"Costo di acquisto");
      payload.markupPercent=validOptionalNumber(row.querySelector("[data-total-markup]").value,"Ricarico");
    }
    const id=quote.id;
    button.disabled=true;
    try{
      await save();
      const saved=await request("/api/quotes/"+id+"/chapters/"+chapterId+"/total",json("PUT",payload));
      await openQuote(id);
      status(saved.documentedSubtotal==null?"Dati del capitolo salvati; totale autonomo non definito.":"Totale autonomo del capitolo salvato.");
    }finally{button.disabled=false;}
  });
};
$("templateList").onclick=e=>{
  const button=e.target.closest("[data-template-id]");
  if(button)chooseTemplate(button.dataset.templateId);
};
$("templateList").ondblclick=e=>{
  const button=e.target.closest("[data-template-id]");
  if(button)guard(()=>addTemplateToQuote(button.dataset.templateId));
};
$("templateForm").onsubmit=e=>{e.preventDefault();guard(saveTemplate)};
$("templateNew").onclick=()=>guard(async()=>{
  if(templateDirty()&&!viewConfirm("Scartare le modifiche non salvate?"))return;
  newTemplate();
});
$("templateStatus").onclick=()=>guard(toggleTemplateStatus);
$("templateDelete").onclick=()=>guard(deleteTemplate);
$("templateShowInactive").onchange=renderTemplateList;
$("tabIssuer").onclick=()=>showStep("general");
$("tabChapters").onclick=()=>showStep("chapters");
$("tabBimCad").onclick=()=>showStep("bimCad");
$("bimCadNext").onclick=()=>showStep("quote");
$("tabQuote").onclick=()=>showStep("quote");
$("tabPrices").onclick=()=>showStep("prices");
$("goQuote").onclick=()=>showStep("chapters");
$("goBody").onclick=()=>showStep("bimCad");
$("backGeneralFromChapters").onclick=()=>showStep("general");
$("backIssuer").onclick=()=>showStep("bimCad");
$("bimCadRefresh").onclick=()=>guard(refreshBimCad);
$("bimCadUpdateQuote").onclick=()=>guard(previewBimExcelUpdate);
$("bimCadUpdateApply").onclick=()=>guard(applyBimExcelUpdate);
$("bimCadUpdateClose").onclick=closeBimExcelUpdate;
$("bimCadUpdateDialog").addEventListener("close",()=>{bimCadImportPlan=null;});
$("bimCadCreateForm").onsubmit=e=>{e.preventDefault();guard(createBimCad)};
$("bimCadGrid").onchange=e=>{
 const chapter=e.target.closest("[data-bimcad-chapter]");
 if(chapter){chapter.disabled=true;guard(()=>setBimCadChapter(chapter.dataset.bimcadChapter,chapter.value));return;}
 const excel=e.target.closest("[data-bimcad-excel-file]");
 if(excel){const selected=excel.files?.[0];excel.value="";guard(()=>uploadBimCadExcel(excel.dataset.bimcadExcelFile,selected));return;}
 const file=e.target.closest("[data-bimcad-file]");
 if(file){const selected=file.files?.[0];file.value="";guard(()=>uploadBimCadPreview(file.dataset.bimcadFile,selected));}
};
$("bimCadPdfClose").onclick=closeBimCadPreview;
$("bimCadPdfDialog").addEventListener("close",()=>{if(!$("bimCadPdfDialog").open&&bimCadPreviewUrl)releaseBimCadPreview();});
$("bimCadGrid").onclick=e=>{
 const excelUpload=e.target.closest("[data-bimcad-excel-upload]");
 if(excelUpload){if(!bimCadPropertyBusy)excelUpload.closest("td").querySelector("input[data-bimcad-excel-file]").click();return;}
 const excelDownload=e.target.closest("[data-bimcad-excel-download]");
 if(excelDownload){guard(()=>downloadBimCadExcel(excelDownload.dataset.bimcadExcelDownload));return;}
 const upload=e.target.closest("[data-bimcad-upload]");
 if(upload){if(!bimCadPropertyBusy)upload.closest("td").querySelector("input[data-bimcad-file]").click();return;}
 const view=e.target.closest("[data-bimcad-view]");
 if(view){guard(()=>viewBimCadPreview(view.dataset.bimcadView));return;}
 const open=e.target.closest("[data-bimcad-open]");
 if(open){guard(()=>openBimCad(open.dataset.bimcadOpen));return;}
 const remove=e.target.closest("[data-bimcad-delete]");
 if(remove)guard(()=>deleteBimCad(remove.dataset.bimcadDelete));
};
$("reload").onclick=()=>guard(refresh);
$("closeQuote").onclick=closeCurrentQuote;
$("newQuote").onclick=()=>guard(async()=>{
  if(projectMode&&(quoteDirection!=="emessi"||issuerMode(issuerSelected())!=="emessi"))
    throw Error("Un progetto può essere creato solo dalla nostra organizzazione.");
  if(creatingIssuer||issuerIsDirty())
    throw Error("Salva o annulla le modifiche dell'emittente.");
  if(!companyId)throw Error("Seleziona un emittente in Gestione emittenti.");
  if(issuerMode(issuerSelected())!==quoteDirection)
    throw Error("L'emittente non appartiene alla modalità selezionata.");
  if(quoteDirection==="emessi" &&
     (!selectedCrmOrganization||$("crmOrganization").value!==selectedCrmOrganization.id))
    throw Error("Seleziona un'Organizzazione tramite «Carica da Contatti».");
  if(quoteDirection==="ricevuti" && !$("ownRecipient").value)
    throw Error("Registra un'organizzazione nostra per il destinatario.");
  const subject=$("newSubject").value.trim();
  if(!subject)throw Error("Inserire l'oggetto del nuovo preventivo.");
  $("newQuote").disabled=true;
  try{
    const incoming=quoteDirection==="ricevuti";
    const created=await request(incoming
      ? "/api/quotes/from-internal-organization"
      : "/api/quotes/from-organization",json("POST",incoming
        ? {companyId,internalCompanyId:$("ownRecipient").value,subject}
        : {companyId,organization:selectedCrmOrganization,subject}));
    quote=created;await refresh();await openQuote(created.id);
    $("newSubject").value="";
    showStep("chapters");
    // Il nuovo selettore SSO non può creare note CRM: non trasferiamo cookie
    // né credenziali. Se il CRM legacy è già aperto, manteniamo il flusso
    // storico; altrimenti segnaliamo che la nota va registrata manualmente.
    if(!incoming && crmPopup && !crmPopup.closed){
      try {
        await recordCrmNote(created);
        status("Preventivo "+created.reference+" creato; nota registrata in Contatti.");
      }catch(noteError){
        status("Preventivo creato, ma "+noteError.message,true);
        $("crmLinkStatus").textContent="Preventivo creato; nota CRM non confermata. Verifica lo storico Attività in Contatti.";
      }
    }else if(incoming){
      status("Preventivo ricevuto "+created.reference+" registrato. Acquisisci il PDF originale.");
    }else{
      status("Preventivo "+created.reference+" creato. Nessuna nota CRM automatica.");
      $("crmLinkStatus").textContent="Preventivo collegato all'Organizzazione. Per annotare l'attività apri Contatti.";
    }
  }finally{updateModeControls();}
});
$("quoteList").onclick=e=>{
 const selected=e.target.closest("[data-pick-commesse]");
 if(selected){guard(()=>chooseForCommesse(selected.dataset.pickCommesse));return;}
 const b=e.target.closest("[data-open]");if(b)guard(async()=>{
  if(issuerIsDirty()||recipientIsDirty())
    throw Error("Salva le anagrafiche prima di aprire un preventivo");
  const choice=allQuotes.find(x=>x.id===b.dataset.open);
  if(!choice)throw Error("Preventivo non trovato");
  if(projectMode&&!projectEligibleQuote(choice))
    throw Error("I documenti ricevuti non sono accessibili dalla modalità Progetti.");
  if(choice.companyId!==companyId){
    await chooseIssuer(choice.companyId,true);
    if(companyId!==choice.companyId)return; // issuer switch cancelled
  }
  await openQuote(b.dataset.open);
  showStep(projectMode?"bimCad":"quote");
})};
$("searchCatalog").oninput=renderCatalog;
$("catalog").onclick=e=>guard(async()=>{
  const btn=e.target.closest("[data-add]");if(!btn||!quote)return;
  const chapterId=showSelectedChapter();
  if(!chapterId)throw Error("Seleziona un capitolo nel filtro a sinistra (non «Tutti»).");
  await save();
  await request("/api/quotes/"+quote.id+"/lines",json("POST",{
    companyId,chapterId,workId:btn.dataset.add,quantity:1,
    groupId:$("newLineGroup").value||null}));
  await openQuote(quote.id);
});
$("addWork").onclick=()=>guard(async()=>{
  await request("/api/catalog",json("POST",{companyId,code:$("newCode").value,title:$("newTitle").value,
    unit:$("newUnit").value,category:$("newCategory").value,
    subcategory:$("newSubcategory").value,description:""}));
  await refresh();
});
$("priceSearch").oninput=renderPrices;
$("priceCategory").onchange=renderPrices;
$("priceList").onclick=e=>guard(async()=>{
  const b=e.target.closest("[data-saveprice]");if(!b)return;
  const row=b.closest("[data-price]");
  const work=catalog.find(w=>w.id===b.dataset.saveprice);
  if(!work)throw Error("Voce non trovata nel catalogo.");
  const isPrivate=work.scope===1||String(work.scope).toLowerCase()==="private";
  const payload={manualSalePrice:validOptionalNumber(row.querySelector('[data-field="manualSalePrice"]').value,"Prezzo di vendita")};
  if(economicInputsEnabled()){
    payload.updateEconomics=true;
    payload.internalCost=validOptionalNumber(row.querySelector('[data-field="internalCost"]').value,"Costo di acquisto");
    payload.markupPercent=validOptionalNumber(row.querySelector('[data-field="markupPercent"]').value,"Ricarico");
  }
  if(isPrivate){
    payload.category=row.querySelector('[data-field="category"]').value.trim();
    payload.subcategory=row.querySelector('[data-field="subcategory"]').value.trim();
    if(!payload.category)throw Error("La categoria è obbligatoria.");
  }
  b.disabled=true;
  try{
    if(quote)await save();
    await request("/api/prices/"+companyId+"/"+b.dataset.saveprice,json("PUT",payload));
    await refresh();
    if(quote)await openQuote(quote.id);
    status("Voce "+work.code+" aggiornata nel prezziario dell'emittente.");
  }finally{b.disabled=false;}
});
$("editor").onclick=e=>guard(async()=>{
  const groupButton=e.target.closest("[data-group-select]");
  if(groupButton){
    $("chapterFilter").value=groupButton.dataset.groupChapter;
    renderChapterFilter();renderBodyGrid();
    const chapter=currentGroupChapter();
    const group=(chapter?.groups||[]).find(g=>g.id===groupButton.dataset.groupSelect);
    if(group){showTool("group");loadGroupForm(group);}
    return;
  }
  const row=e.target.closest("[data-select-line]");
  if(row){selectLine(row.dataset.selectLine);return;}
  if(e.target.closest("[data-show-section]")){showTool("section");return}
  if(e.target.closest("[data-show-image]")){showTool("image");return}
  const chapterButton=e.target.closest("[data-remove-chapter]");
  if(chapterButton){
    const chapter=quote.draft.chapters.find(c=>c.id===chapterButton.dataset.removeChapter);
    if(!chapter||chapter.lines.length||(chapter.groups||[]).length)
      throw Error("Puoi rimuovere solo capitoli senza gruppi e voci.");
    if(!viewConfirm("Rimuovere il capitolo vuoto «"+chapter.title+"» dal preventivo? L'archivio non cambia."))return;
    collect();
    quote.draft.chapters=quote.draft.chapters.filter(c=>c.id!==chapter.id);
    await save();
    renderQuoteChapterSummary();
    return;
  }
});
$("editor").onkeydown=e=>{
  if((e.key==="Enter"||e.key===" ")&&e.target.matches("[data-select-line]")){
    e.preventDefault();selectLine(e.target.dataset.selectLine);
  }
};
$("chapterFilter").onchange=()=>{
  if(lineEditDirty()&&!viewConfirm("Scartare le modifiche non salvate alla voce?")){
    $("chapterFilter").value=lastChapterFilter;return;
  }
  lastChapterFilter=$("chapterFilter").value;
  selectedLineId=null;clearGroupForm();renderChapterFilter();
  if(toolMode==="editLine")showTool("line");
  renderBodyGrid();externalOptions();
};
$("insertChosenChapter").onclick=()=>guard(async()=>{
  if(!quote)throw Error("Crea o apri un preventivo prima di inserire capitoli");
  const id=$("chapterToInsert").value;
  if(!id)throw Error("Non ci sono capitoli attivi nell'archivio");
  await addTemplateToQuote(id);
});
document.querySelectorAll("[data-tool]").forEach(button=>
  button.onclick=()=>showTool(button.dataset.tool));
$("groupNew").onclick=()=>{clearGroupForm();renderGroupEditor();};
$("groupList").onclick=e=>guard(async()=>{
  const chapter=currentGroupChapter();
  if(!chapter)return;
  const edit=e.target.closest("[data-group-edit]");
  if(edit){
    const group=(chapter.groups||[]).find(g=>g.id===edit.dataset.groupEdit);
    if(group)loadGroupForm(group);
    return;
  }
  const remove=e.target.closest("[data-group-delete]");
  if(!remove)return;
  const group=(chapter.groups||[]).find(g=>g.id===remove.dataset.groupDelete);
  if(!group)return;
  if(chapter.lines.some(l=>l.groupId===group.id))
    throw Error("Prima sposta tutte le voci direttamente nel capitolo o in un altro gruppo.");
  if(!viewConfirm("Eliminare il gruppo vuoto «"+group.title+"»?"))return;
  await save();
  await request("/api/quotes/"+quote.id+"/chapters/"+chapter.id+"/groups/"+group.id+
      "?companyId="+companyId,{method:"DELETE"});
  clearGroupForm();await openQuote(quote.id);
  status("Gruppo vuoto eliminato; le voci del capitolo non sono state modificate.");
});
$("groupSave").onclick=()=>guard(async()=>{
  if(!quote)throw Error("Apri un preventivo.");
  const chapter=currentGroupChapter();
  if(!chapter)throw Error("Seleziona un Capitolo nel filtro a sinistra.");
  const id=$("editingGroupId").value;
  const title=$("groupTitle").value.trim();
  const order=Number($("groupOrder").value);
  const qtyText=$("groupQuantity").value.trim();
  const priceText=$("groupUnitPrice").value.trim();
  const quantity=qtyText?Number(qtyText):null;
  const unitSalePrice=priceText?Number(priceText):null;
  const source=$("groupSource").value.trim(),notes=$("groupNotes").value.trim();
  if(!title||title.length>140||!Number.isInteger(order)||order<0||order>10000)
    throw Error("Titolo del gruppo obbligatorio e ordine 0–10000.");
  if(quantity!==null&&(!Number.isFinite(quantity)||quantity<=0))
    throw Error("La quantità del gruppo deve essere positiva.");
  if(unitSalePrice!==null&&(!Number.isFinite(unitSalePrice)||unitSalePrice<0))
    throw Error("Il prezzo del gruppo deve essere non negativo.");
  if(unitSalePrice!==null&&(quantity===null||!source))
    throw Error("Il prezzo autonomo richiede quantità e fonte.");
  const payload={companyId,title,order,quantity,unitSalePrice,source,notes};
  const quoteId=quote.id,chapterId=chapter.id;
  await save();
  const endpoint="/api/quotes/"+quoteId+"/chapters/"+chapterId+"/groups"+
    (id?"/"+id:"");
  const result=await request(endpoint,json(id?"PUT":"POST",payload));
  await openQuote(quoteId);
  $("chapterFilter").value=chapterId;
  renderChapterFilter();renderBodyGrid();
  showTool("group");loadGroupForm(result);
  status(id?"Gruppo aggiornato su Neon.":"Nuovo gruppo creato su Neon.");
});
$("editLineChapter").onchange=()=>{
  const destination=quote?.draft.chapters.find(c=>c.id===$("editLineChapter").value);
  $("editLineGroup").innerHTML=groupOptions(destination);
};
$("editLineSave").onclick=()=>guard(async()=>{
  if(!quote||!selectedLineId)throw Error("Seleziona una voce del preventivo");
  const lineId=selectedLineId,quoteId=quote.id;
  const source=quote.draft.chapters.find(c=>c.lines.some(l=>l.id===lineId));
  const chapterId=$("editLineChapter").value;
  const groupId=$("editLineGroup").value||null;
  await save();
  if(source.id!==chapterId){
    await request("/api/quotes/"+quoteId+"/lines/"+lineId+"/location",
      json("PUT",{companyId,chapterId,groupId}));
    await openQuote(quoteId);
    $("chapterFilter").value=chapterId;
    renderChapterFilter();renderBodyGrid();
  }
  selectLine(lineId);
  status("Capitolo, gruppo e dati della voce salvati su Neon.");
});
$("editLineDelete").onclick=()=>guard(async()=>{
  const id=selectedLineId;
  if(!quote||!id)throw Error("Seleziona una voce");
  const line=lineById(id);
  if(!viewConfirm("Rimuovere la voce «"+line.code+"» dal preventivo?"))return;
  selectedLineId=null;toolMode="line";
  for(const chapter of quote.draft.chapters)
    chapter.lines=chapter.lines.filter(l=>l.id!==id);
  await save();
  showTool("line");
  status("Voce rimossa dalla bozza. Le revisioni archiviate restano invariate.");
});
$("sectionAdd").onclick=()=>guard(async()=>{
  if(!quote)throw Error("Apri prima un preventivo");
  const title=$("sectionTitle").value.trim(),text=$("sectionText").value.trim();
  if(!title||!text)throw Error("Compila titolo e testo della sezione esterna");
  const chapterId=$("sectionChapter").value||null;
  const order=Number($("sectionOrder").value);
  if(!Number.isInteger(order)||order<0||order>10000)
    throw Error("Ordine della sezione non valido");
  await save();
  await request("/api/quotes/"+quote.id+"/sections",json("POST",{
    companyId,title,text,chapterId,order}));
  $("sectionTitle").value="";$("sectionText").value="";
  await openQuote(quote.id);
  showTool("section");
  status("Sezione esterna aggiunta al documento e al PDF.");
});
$("sectionList").onclick=e=>guard(async()=>{
  const button=e.target.closest("[data-delete-section]");
  if(!button||!quote)return;
  if(!viewConfirm("Rimuovere la sezione esterna dalla bozza? Le revisioni storiche restano invariate."))return;
  await request("/api/quotes/"+quote.id+"/sections/"+button.dataset.deleteSection+
    "?companyId="+companyId,{method:"DELETE"});
  await openQuote(quote.id);
  showTool("section");
});
// Commercial actions remain available to Preventivi and unavailable to
// Progetti. save() itself stays shared: chapter/BIM operations depend on it.
function ensureCommercialMode(){
  if(projectMode)throw Error("Operazione commerciale non disponibile in Progetti.");
}
$("save").onclick=()=>guard(async()=>{ensureCommercialMode();await save();});
$("revision").onclick=()=>guard(async()=>{
  ensureCommercialMode();await save();
  await request("/api/quotes/"+quote.id+
  "/revisions",json("POST",{companyId,reason:"Revisione manuale"}));
  await openQuote(quote.id);
});
$("previewPrices").onclick=()=>guard(async()=>{ensureCommercialMode();await pricePreview();});
$("printSaveSetup").onclick=()=>guard(async()=>{
  ensureCommercialMode();
  if(!quote)throw Error("Seleziona un preventivo da configurare.");
  await save();
  status("Impostazioni di stampa salvate sul preventivo.");
});
// Internal preview. Never submit the commercial print or draft endpoints.
function canPrintCosts(){
  return summaryEnabled() && economicInputsEnabled() && quoteDirection==="emessi" &&
    !!quote && quoteMode(quote)==="emessi" && quote.companyId===companyId;
}
function renderCostPrintButton(){
  const b=$("printCosts");
  b.hidden=!canPrintCosts();
  b.disabled=b.hidden;
}
function costPrintHtml(q,t,s){
  const e=escapeHtml,d=q.draft,c=s.current;
  const indexed=(items,key)=>new Map((items||[]).map(x=>[x[key],x]));
  const chapters=indexed(t.chapters,"chapterId"),groups=indexed(t.groups,"groupId"),lines=indexed(t.lines,"lineId");
  const ordered=xs=>[...(xs||[])].sort((a,b)=>a.order-b.order);
  const number=v=>v==null?"—":Number(v).toLocaleString("it-IT",{maximumFractionDigits:6});
  const money=v=>v==null?"—":fmt(v);
  const round=v=>Math.round((v+Number.EPSILON*Math.max(1,v))*100)/100;
  const rows=[];
  const banner=(cls,name,cost,sale)=>'<tr class="'+cls+'"><td colspan="5">'+name+'</td><td>'+money(cost)+'</td><td>'+money(sale)+'</td></tr>';
  function detail(l){
    const a=lines.get(l.id);
    const cost=l.verify?null:l.internalCost;
    const value=cost==null||a.effectiveQuantity==null?null:cost*a.effectiveQuantity;
    rows.push('<tr><td>'+e(l.code)+' · '+e(l.description)+(l.verify?' <b>Da verificare</b>':'')+
      '</td><td>'+e(l.unit)+'</td><td>'+number(a.effectiveQuantity)+'</td><td>'+number(cost)+
      '</td><td>'+number(l.saleUnitPrice)+'</td><td>'+money(value)+'</td><td>'+money(a.amount)+'</td></tr>');
    return value??0;
  }
  for(const ch of ordered(d.chapters)){
    const a=chapters.get(ch.id);
    let cost=0;
    rows.push(banner("chapter",e(ch.title),null,null));
    for(const l of ch.lines.filter(l=>!l.groupId))cost+=round(detail(l));
    for(const g of ordered(ch.groups)){
      const group=groups.get(g.id),pos=rows.length;
      rows.push("");
      let subtotal=0;
      for(const l of ch.lines.filter(l=>l.groupId===g.id))subtotal+=detail(l);
      cost+=round(subtotal);
      rows[pos]=banner("group",e(g.title)+" × "+number(g.quantity??1)+
        (group.independentPrice?" · prezzo autonomo":group.detailComplete?"":" · parziale"),round(subtotal),group.subtotal);
    }
    const own=ch.pricing?.internalCost;
    rows.push(banner("sum","Totale "+e(ch.title)+(a.includedInGroupTotal?" · già incluso":"")+
      (own!=null?" · costo a corpo":"")+(a.independentSubtotal!=null?" · vendita a corpo":"")+
      (a.isGroupTotal&&own==null?" · costi nei capitoli inclusi":""),own??(a.isGroupTotal?null:round(cost)),a.subtotal));
  }
  const metrics=[["Imponibile",money(t.taxable)],["Costi",money(c.cost)],["Utile",money(c.profit)],["Margine",summaryPct(c.marginPercent)]];
  const warnings=[...new Set([...(t.partial||!c.complete?["Preventivo parziale. L’imponibile comprende solo gli importi calcolabili."]:[]),...(c.missing||[])])];
  return '<!doctype html><html lang="it"><meta charset="utf-8"><title>USO INTERNO · '+e(q.reference)+'</title>'+
    `<style>@page{size:A4 landscape;margin:12mm}body{font:10pt Arial;color:#18324b;margin:18px}
    header,section{display:flex;justify-content:space-between;gap:12px}section{margin:12px 0}
    section div{flex:1;padding:8px;border:1px solid #9ab}strong{display:block;font-size:14pt;margin-top:4px}
    h1{font-size:16pt;margin:5px 0}button{background:#145994;color:white;border:0;border-radius:4px;padding:10px;cursor:pointer}
    table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:9pt}
    td,th{padding:5px;text-align:right;border-bottom:1px solid #cbd6df;overflow-wrap:anywhere}
    td:first-child,th:first-child{text-align:left}th,.group,.sum{background:#edf3f7;font-weight:bold}
    .chapter{background:#204463;color:white;font-weight:bold}.chapter,.group{break-after:avoid}
    .sum{border-top:2px solid #53718b}tr,li{break-inside:avoid}.private,li{color:#982b18}
    @media print{body{margin:0}header{display:none}thead{display:table-header-group}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
    </style><body><header><b>Bozza salvata · Non emette il preventivo</b><button>Stampa / Salva PDF</button></header>`+
    '<h1>'+e(q.reference)+' · '+e(d.subject)+'</h1>'+e(d.issuer.name)+' → '+e(d.recipient.name)+' · '+new Date().toLocaleDateString("it-IT")+
    '<section>'+metrics.map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join("")+'</section>'+
    'Lavorazioni '+money(t.workBase)+' · Generali '+money(t.general)+' · Imprevisti '+money(t.contingency)+' · Sconto '+money(t.discount)+
    '<p>Importi in euro, IVA esclusa. Quantità comprensive del moltiplicatore di gruppo. Il trattino indica un dato assente o non applicabile. I totali a corpo sostituiscono il dettaglio.</p>'+
    (warnings.length?'<ul>'+warnings.map(w=>'<li>'+e(w)+'</li>').join("")+'</ul>':'')+
    '<table><colgroup><col style="width:40%"><col style="width:6%"><col style="width:8%"><col span="4" style="width:11.5%"></colgroup>'+
    '<thead><tr><th colspan="7" class="private">RISERVATO · USO INTERNO · NON INVIARE AL CLIENTE · '+e(q.reference)+'</th></tr>'+
    '<tr><th>Capitolo / gruppo / voce</th><th>U.M.</th><th>Quantità</th><th>Costo unit.</th><th>Prezzo unit.</th><th>Costo</th><th>Vendita</th></tr></thead>'+
    '<tbody>'+rows.join("")+'</tbody></table></body></html>';
}
async function printWithCosts(){
  if(!canPrintCosts())throw Error("Apri un preventivo emesso con accesso ai costi.");
  const w=window.open("","_blank");
  if(!w)throw Error("Consenti le finestre a comparsa per la stampa interna.");
  w.opener=null;
  const doc=w.document;
  doc.body.textContent="Preparazione stampa interna della bozza salvata…";
  const id=quote.id,company=companyId,path="/api/quotes/"+id,params="?companyId="+encodeURIComponent(company);
  try{
    const before=await request(path+"/economic-summary"+params);
    const [q,t]=await Promise.all([request(path+params+"&includeInternal=true"),request(path+"/totals"+params)]);
    const s=await request(path+"/economic-summary"+params);
    if(w.closed||w.document!==doc)return;
    if(!canPrintCosts()||quote.id!==id||companyId!==company||q.id!==id||q.companyId!==company||
        quoteMode(q)!=="emessi"||!s.current.fingerprint||s.current.fingerprint!==before.current.fingerprint||
        (s.current.revenue!=null&&s.current.revenue!==t.taxable))
      throw Error("Preventivo cambiato. Riapri la bozza e riprova.");
    const html=costPrintHtml(q,t,s);
    doc.open();doc.write(html);doc.close();
    doc.querySelector("button").onclick=()=>w.print();
    status("Anteprima interna aperta sulla bozza salvata. Nessuna emissione.");
  }catch(err){if(!w.closed)w.close();throw err;}
}
$("printCosts").onclick=()=>guard(printWithCosts);
$("pdf").onclick=()=>guard(async()=>{ensureCommercialMode();await save();await downloadPdf();});
$("receivedPdfUpload").onclick=()=>guard(uploadReceivedPdf);
$("receivedPdfList").onclick=e=>guard(async()=>{
  if(projectMode)throw Error("Preventivi ricevuti non disponibili in Progetti.");
  const b=e.target.closest("[data-received-download]");
  if(!b||!quote)return;
  const blob=await request("/api/received-pdf/"+b.dataset.receivedDownload+
    "/pdf?companyId="+companyId);
  savePdfToBrowser(blob,b.dataset.receivedName);
});
$("revisions").onclick=e=>{
  if(projectMode)return;
  const b=e.target.closest("[data-historic]");
  if(b)guard(()=>downloadPdf(Number(b.dataset.historic)));
};
$("printedArchiveList").onclick=e=>guard(async()=>{
  if(projectMode)throw Error("Archivio delle stampe commerciali non disponibile in Progetti.");
  const download=e.target.closest("[data-print-download]");
  if(download){
    await downloadStoredPdf(download.dataset.printDownload,
      download.dataset.printFilename);return;
  }
  const copy=e.target.closest("[data-print-copy]");
  if(copy)await navigator.clipboard.writeText(copy.dataset.printCopy);
});
showTool("line");
$("import").onclick=()=>guard(async()=>{
  if(!quote)throw Error("Apri una bozza");
  const chapterId=showSelectedChapter();
  if(!chapterId)throw Error("Seleziona un capitolo nel filtro a sinistra (non «Tutti»).");
  await save();
  const result=await request("/api/quotes/"+quote.id+"/imports/"+encodeURIComponent($("batch").value),
    json("POST",{companyId,chapterId}));await openQuote(quote.id);
  viewAlert("Importazione: "+result.added+" inserite, "+result.skipped+" già presenti, "+
    result.unresolved+" da verificare");
});
if(integratedMode){$("integratedMenuLink").hidden=false;document.querySelector(".connection-settings").hidden=true;}
if(integratedMode){
 $("integratedMenuLink").onclick=e=>{e.preventDefault();if(viewConfirm("Tornare al Menu generale? Le modifiche non salvate non saranno conservate."))location.assign("/fastpharma-menu");};
}
const onGitHubPages=location.hostname.toLowerCase().endsWith(".github.io");
$("resetDemo").hidden=onGitHubPages||integratedMode; // Reset is available only for private localhost testing.
void startAccess();
