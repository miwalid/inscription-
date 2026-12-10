import React,{useEffect,useState,useRef} from 'react';import{createRoot}from'react-dom/client';import BrandLogo from './BrandLogo';import App from './App';import{supabase,configured}from './api';import'./styles.css';
function Root(){const [state,setState]=useState<'loading'|'public'|'login'|'admin'|'denied'|'activation'>('loading'),[error,setError]=useState(''),[busy,setBusy]=useState(false);const activation=useRef('');
const [creatingAccount,setCreatingAccount]=useState(false),[notice,setNotice]=useState('');
useEffect(()=>{if(!configured){setState('login');return}let live=true;const fragment=new URLSearchParams(location.hash.slice(1));activation.current=fragment.get('activation')||'';if(activation.current){setState('activation');return}async function check(){const {data:{user},error}=await supabase.auth.getUser();if(!live)return;if(new URLSearchParams(location.search).get('stage')){setState('public');return}if(!user||error){setState(new URLSearchParams(location.search).has('admin')?'login':'public');return}const {data,error:err}=await supabase.from('training_admins').select('user_id').eq('user_id',user.id).maybeSingle();if(live)setState(!err&&data?'admin':'denied')};check();const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{if(!activation.current)setTimeout(check,0)});return()=>{live=false;subscription.unsubscribe()}},[]);
if(state==='loading')return <div className="empty">جارٍ التحقق…</div>;
if(state==='public')return <App admin={false}/>;
if(state==='admin')return <App admin/>;
const signingUp=state==='login'&&creatingAccount;
const choosingPassword=state==='activation'||signingUp;

function switchAccountForm(create:boolean){
  setCreatingAccount(create);
  setError('');
  setNotice('');
}

async function submitAccount(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();
  const fields=new FormData(event.currentTarget);
  const email=String(fields.get('email')??'').trim();
  const password=String(fields.get('password')??'');
  setBusy(true);
  setError('');
  setNotice('');

  try{
    if(!configured)throw Error('لم يتم إعداد الاتصال بعد.');
    if(choosingPassword&&password!==fields.get('confirm'))throw Error('كلمتا المرور غير متطابقتين.');

    if(state==='activation'){
      const {error}=await supabase.auth.verifyOtp({token_hash:activation.current,type:'invite'});
      if(error)throw error;
      const {error:updateError}=await supabase.auth.updateUser({password});
      if(updateError)throw updateError;
      activation.current='';
      history.replaceState(null,'',location.pathname+'?admin=1');
      location.reload();
      return;
    }

    if(signingUp){
      const redirect=new URL(location.pathname,location.origin);
      redirect.searchParams.set('admin','1');
      const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:redirect.href}});
      if(error)throw error;
      setCreatingAccount(false);
      setNotice(data.session
        ? 'تم إنشاء الحساب. يلزم اعتماد حسابك قبل إدارة التربصات.'
        : 'تحقّق من بريدك الإلكتروني وأكّد عنوانك، ثم اطلب اعتماد حسابك من مسؤول المنصة.');
      return;
    }

    const {error}=await supabase.auth.signInWithPassword({email,password});
    if(error)throw error;
  }catch(error){
    const authError=error as {code?:string;status?:number;message?:string};
    if(authError.code==='email_not_confirmed')setError('أكّد عنوان بريدك الإلكتروني قبل تسجيل الدخول.');
    else if(authError.code==='invalid_credentials')setError('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
    else if(authError.status===429)setError('تم إرسال محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.');
    else if(signingUp&&authError.code==='email_address_not_authorized')
      setError('تعذّر إرسال رسالة التأكيد. اطلب رابط تفعيل من مسؤول المنصة.');
    else if(signingUp&&authError.code==='user_already_exists')
      setError('هذا الحساب موجود. ارجع إلى تسجيل الدخول.');
    else if(signingUp&&authError.code==='weak_password')
      setError('اختر كلمة مرور أقوى ثم أعد المحاولة.');
    else if(signingUp&&!/[\u0600-\u06ff]/.test(authError.message??''))
      setError('تعذّر إنشاء الحساب. أعد المحاولة أو اتصل بمسؤول المنصة.');
    else setError(authError.message??'تعذّر إتمام العملية.');
  }finally{
    setBusy(false);
  }
}

return (
  <div className="auth-layout">
    <div className="brand-icon"><BrandLogo/></div>
    <h1>منصة تسجيل المشاركين</h1>
    <p className="muted">{state==='activation'?'تفعيل حساب المنظم وتعيين كلمة المرور':signingUp?'إنشاء حساب منظّم':'دخول المنظم'}</p>
    {!configured&&<div className="alert">لم يتم إعداد الاتصال بعد.</div>}
    {state==='denied'?<>
      <p>يلزم اعتماد هذا الحساب من مسؤول المنصة قبل إدارة التربصات.</p>
      <button className="secondary" onClick={()=>supabase.auth.signOut()}>تسجيل الخروج</button>
    </>:<form key={state==='activation'?'activation':signingUp?'signup':'login'} onSubmit={submitAccount}>
      {state!=='activation'&&<label>البريد الإلكتروني<input name="email" type="email" autoComplete="username" required dir="ltr"/></label>}
      <label>{state==='activation'?'كلمة المرور الجديدة':'كلمة المرور'}<input name="password" type="password" autoComplete={choosingPassword?'new-password':'current-password'} minLength={choosingPassword?12:1} required dir="ltr"/></label>
      {choosingPassword&&<>
        <p className="muted">اختر كلمة مرور من 12 حرفاً على الأقل.</p>
        <label>تأكيد كلمة المرور<input name="confirm" type="password" autoComplete="new-password" minLength={12} required dir="ltr"/></label>
      </>}
      {signingUp&&<p className="muted">يلزم تأكيد بريدك واعتماد حسابك قبل إدارة التربصات.</p>}
      <button className="primary full" disabled={busy||!configured}>{busy?'جارٍ المعالجة…':state==='activation'?'تفعيل الحساب وحفظ كلمة المرور':signingUp?'إنشاء الحساب':'دخول'}</button>
      {state==='login'&&<button type="button" className="secondary full" disabled={busy} onClick={()=>switchAccountForm(!signingUp)}>{signingUp?'العودة إلى تسجيل الدخول':'إنشاء حساب جديد'}</button>}
    </form>}
    {notice&&<p role="status">{notice}</p>}
    {error&&<div className="alert" role="alert">{error}</div>}
    <div className="auth-actions"><a className="text-button" href={location.pathname}>العودة</a><span className="reset-note">فضاء خاص بالمنظم</span></div>
  </div>
);
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><Root/></React.StrictMode>);
