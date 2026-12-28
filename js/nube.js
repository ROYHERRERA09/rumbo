/* Rumbo en la nube: cuenta y sincronización con Firebase.
   La configuración es pública por diseño; lo que protege los datos son las reglas de Firestore. */
{
const CFG={apiKey:'AIzaSyC-StY3vody60Ymn4p7xB_7f45YWbpV-kQ',authDomain:'rumbo-ac613.firebaseapp.com',projectId:'rumbo-ac613',storageBucket:'rumbo-ac613.firebasestorage.app',messagingSenderId:'674838862896',appId:'1:674838862896:web:07c941a3aeb8fb415ae1f5'};
const web=/^https?:$/.test(location.protocol);
if(web&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
/* Botón para instalar: aparece solo cuando el navegador lo permite */
let inst=null;const verInst=()=>{for(const b of document.querySelectorAll('[data-inst]'))b.hidden=!inst};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e;verInst()});addEventListener('appinstalled',()=>{inst=null;verInst()});
document.addEventListener('click',e=>{if(e.target.closest?.('[data-inst]')&&inst){inst.prompt();inst=null;verInst()}});
const leer=k=>{try{return localStorage.getItem(k)}catch{return null}},poner=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}};
if(web&&window.firebase){
firebase.initializeApp(CFG);
const auth=firebase.auth(),fs=firebase.firestore(),{FieldPath,FieldValue}=firebase.firestore;
auth.languageCode='es';fs.enablePersistence({synchronizeTabs:true}).catch(()=>{});
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
/* Solo se envía lo que cambió, campo por campo: así dos equipos no se pisan */
function cambios(a,b,ruta,out){
 for(const k of Object.keys(b)){const x=a?.[k],y=b[k];if(obj(y)&&(obj(x)||Object.keys(y).length))cambios(obj(x)?x:{},y,[...ruta,k],out);else if(JSON.stringify(x)!==JSON.stringify(y))out.push([[...ruta,k],y])}
 for(const k of Object.keys(a||{}))if(!(k in b))out.push([[...ruta,k],FieldValue.delete()]);return out}
const N={verInst,user:null,estado:'',onEstado:()=>{},onError:()=>{},
 esperaCambios:ms=>Promise.race([fs.waitForPendingWrites().then(()=>true,()=>false),new Promise(r=>setTimeout(()=>r(false),ms))]),
 async salir(){if(!await N.esperaCambios(6000))return false;await auth.signOut();try{await fs.terminate();await fs.clearPersistence()}catch{}location.reload();return true},
 conCuenta(){poner('rumbo-sin-cuenta',null);location.reload()},
 col(){const c=fs.collection('users').doc(N.user.uid).collection('rumbo'),base=new Map();
  const envia=(id,b)=>{const l=cambios(base.get(id)||{},b,[],[]);if(!l.length)return;const d={};
   for(const[r,v]of l){let o=d;r.slice(0,-1).forEach(k=>o=o[k]??={});o[r.at(-1)]=v}
   c.doc(id).set(d,{mergeFields:l.map(([r])=>new FieldPath(...r))}).catch(e=>N.onError(e?.code))};
  return{doc:id=>({set:async b=>{envia(id,b);base.set(id,b)},delete:async()=>{envia(id,{i:{}});base.delete(id)}}),
   onSnapshot(f,err){let ya=false,t,ult;const da=s=>{ya=true;clearTimeout(t);const ds=s.docs.map(d=>({id:d.id,v:d.data()})).filter(d=>Object.keys(d.v.i||{}).length);base.clear();for(const d of ds)base.set(d.id,d.v);f({metadata:{fromCache:false},docs:ds.map(d=>({id:d.id,data:()=>({i:Object.fromEntries(Object.entries(d.v.i).filter(([,o])=>o?.k&&o.id))})}))})};
    return c.onSnapshot({includeMetadataChanges:true},s=>{ult=s;const m=s.metadata;N.estado=m.hasPendingWrites?'pendiente':m.fromCache?'sinred':'al-dia';N.onEstado();
     if(ya||!m.fromCache||!navigator.onLine)da(s);else{clearTimeout(t);t=setTimeout(()=>da(ult),s.empty?9000:2500)}},e=>err(e))}}}};
/* ---------- pantalla de entrada ---------- */
const MSG={'auth/invalid-email':'Ese correo no es válido.','auth/invalid-credential':'El correo o la contraseña no coinciden.','auth/wrong-password':'El correo o la contraseña no coinciden.','auth/user-not-found':'El correo o la contraseña no coinciden.','auth/email-already-in-use':'Ese correo ya tiene cuenta. Pulsa «Ya tengo cuenta».','auth/weak-password':'Usa una contraseña más larga.','auth/too-many-requests':'Demasiados intentos. Espera unos minutos.','auth/network-request-failed':'No hay conexión. Inténtalo de nuevo.','auth/user-disabled':'Esta cuenta está desactivada.'};
function pantalla(fin){let nueva=false;const d=document.createElement('div');d.id='acceso';
 const pinta=(correo='')=>{d.innerHTML=`<form id="fac"><p class="ma">Rumbo</p><h1>${nueva?'Crea tu cuenta':'Entra en tu cuenta'}</h1><p>${nueva?'Con ella verás lo mismo en tu computadora y en tu celular.':'Tu planificador, igual en todos tus equipos.'}</p>
 <label for="ac-c">Correo<input id="ac-c" type="email" autocomplete="email" required></label><label for="ac-p">Contraseña${nueva?' (8 caracteres o más)':''}<input id="ac-p" type="password" autocomplete="${nueva?'new':'current'}-password" minlength="${nueva?8:1}" required></label>
 <p id="ac-m" role="status"></p><button class="b p" id="ac-ok">${nueva?'Crear cuenta':'Entrar'}</button><button type="button" class="b" id="ac-x">${nueva?'Ya tengo cuenta':'Crear una cuenta'}</button>${nueva?'':'<button type="button" class="lk" id="ac-o">Olvidé mi contraseña</button>'}
 ${nueva?'<p class="pq">Lo que anotes se guarda en Firebase, un servicio de Google. Otras cuentas no pueden verlo, pero quien administra esta página sí podría. No uses la contraseña de tu correo.</p>':''}<button type="button" class="lk" id="ac-s">Usar sin cuenta, solo en este navegador</button><button type="button" class="b" data-inst hidden>Instalar Rumbo en este equipo</button></form>`;verInst();
  const q=s=>d.querySelector(s),di=m=>q('#ac-m').textContent=m;q('#ac-c').value=correo;
  q('#ac-x').onclick=()=>{nueva=!nueva;pinta(q('#ac-c').value)};q('#ac-s').onclick=()=>{poner('rumbo-sin-cuenta','1');d.remove();fin(null)};
  if(!nueva)q('#ac-o').onclick=async()=>{const c=q('#ac-c').value.trim();if(!c)return di('Escribe tu correo arriba y vuelve a pulsar.');try{await auth.sendPasswordResetEmail(c);di('Si ese correo tiene cuenta, te llegará un enlace para cambiar la contraseña. Mira también en spam.')}catch(e){di(MSG[e.code]||'No se pudo enviar el correo.')}};
  q('#fac').onsubmit=async e=>{e.preventDefault();e.stopPropagation();const b=q('#ac-ok');b.disabled=true;di(nueva?'Creando…':'Entrando…');try{const r=await auth[nueva?'createUserWithEmailAndPassword':'signInWithEmailAndPassword'](q('#ac-c').value.trim(),q('#ac-p').value);d.remove();fin(r.user)}catch(x){b.disabled=false;di(MSG[x.code]||'No se pudo entrar. Inténtalo de nuevo.')}}};
 pinta();document.body.append(d);d.querySelector('#ac-c').focus()}
N.entrar=()=>new Promise(ok=>{let hecho=false;const fin=u=>{hecho=true;N.user=u&&{uid:u.uid,correo:u.email};ok(N.user)};
 auth.onAuthStateChanged(u=>{if(hecho){if((u?.uid||null)!==(N.user?.uid||null)&&!document.getElementById('acceso'))setTimeout(()=>location.reload(),300);return}
  if(document.getElementById('acceso'))return;if(u)fin(u);else if(leer('rumbo-sin-cuenta'))fin(null);else pantalla(fin)})});
window.nube=N}
}
