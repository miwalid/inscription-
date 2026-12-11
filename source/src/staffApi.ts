import {loadAllRows} from './pagination';
import {supabase} from './api';
import type {BadgeEntry} from './Badge';
import type {BadgeFile} from './badgePhoto';
import {participantGroups,type Workshop} from './workshopAllocation';
export type StaffMember={id:string;stage_id:string;first_name:string;last_name:string;workshop:string;group_index:number|null;photo_key:string|null;photo_type:string|null;deleted_at:string|null};
export type StaffStage={id:string;title:string;description?:string;place:string;start:string;end:string;workshops?:Workshop[]};
export function staffId(){const bytes=crypto.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;const h=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)}
export const newStaff=(stageId=''):StaffMember=>({id:staffId(),stage_id:stageId,first_name:'',last_name:'',workshop:'',group_index:null,photo_key:null,photo_type:null,deleted_at:null});
export const staffPhotoFiles=(person:StaffMember):BadgeFile[]=>person.photo_key?[{key:person.photo_key,type:person.photo_type||'image/jpeg',name:'صورة المسؤول',role:'portrait'}]:[];
export const staffGroup=(person:StaffMember,stage?:StaffStage)=>person.group_index?participantGroups(stage)[person.group_index-1]:undefined;
export function staffBadgeEntry(person:StaffMember,stage:StaffStage):BadgeEntry{return{person:{id:person.id,firstName:person.first_name,lastName:person.last_name,gender:'male',kind:'staff',workshop:person.workshop,assignedWorkshop:staffGroup(person,stage),files:staffPhotoFiles(person)},stage}}
export async function loadStaff(){return loadAllRows<StaffMember>((from,to)=>supabase.from('training_staff').select('*',{count:'exact'}).order('created_at',{ascending:false}).order('id',{ascending:false}).range(from,to))}
export async function saveStaff(person:StaffMember){if(!person.first_name.trim()||!person.last_name.trim()||!person.workshop.trim()||!person.stage_id)throw Error('أكمل الاسم واللقب والورشة واختر التربص.');const {data,error}=await supabase.from('training_staff').upsert({id:person.id,stage_id:person.stage_id,first_name:person.first_name.trim(),last_name:person.last_name.trim(),workshop:person.workshop.trim(),group_index:person.group_index??null}).select('*').single();if(error)throw error;return data as StaffMember}
export async function setStaffDeleted(person:StaffMember,deleted:boolean){let query=supabase.from('training_staff').update({deleted_at:deleted?new Date().toISOString():null}).eq('id',person.id);query=deleted?query.is('deleted_at',null):query.not('deleted_at','is',null);const {error}=await query.select('id').single();if(error)throw error}
const staffPhotoTypes=['image/jpeg','image/png','image/webp'];
const staffPhotoLimit=5*1024*1024;

async function prepareStaffPhoto(file:File):Promise<Blob>{
 const invalid='اختر صورة JPG أو PNG أو WEBP صالحة.';
 if(!file.size)throw Error(invalid);

 let type=file.type;
 if(!staffPhotoTypes.includes(type)){
  const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
  if(bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff)type='image/jpeg';
  else if([137,80,78,71,13,10,26,10].every((value,index)=>bytes[index]===value))type='image/png';
  else if(String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP')type='image/webp';
  else throw Error(invalid);
 }

 const photo=file.type===type?file:file.slice(0,file.size,type);
 const bitmap=await createImageBitmap(photo).catch(()=>{throw Error('تعذر قراءة الصورة. اختر صورة صالحة.')});
 try{
  if(photo.size<=staffPhotoLimit)return photo;

  const scale=Math.min(1,1800/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));
  canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const context=canvas.getContext('2d');
  if(!context)throw Error('تعذر تصغير الصورة.');
  context.fillStyle='#fff';
  context.fillRect(0,0,canvas.width,canvas.height);
  context.drawImage(bitmap,0,0,canvas.width,canvas.height);
  const compressed=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',0.82));
  if(!compressed?.size||compressed.size>staffPhotoLimit)throw Error('تعذر تصغير الصورة إلى أقل من 5 MB.');
  return compressed;
 }finally{
  bitmap.close();
 }
}

export async function uploadStaffPhoto(id:string,file:File){
 const photo=await prepareStaffPhoto(file);
 const key=id+'/'+staffId();
 const {error:uploadError}=await supabase.storage.from('training-staff-photos').upload(key,photo,{contentType:photo.type,upsert:false});
 if(uploadError)throw uploadError;
 let rejected=false;try{
 const {data,error}=await supabase.from('training_staff').update({photo_key:key,photo_type:photo.type}).eq('id',id).is('deleted_at',null).select('*').single();if(error){rejected=!!error.code;throw error}return data as StaffMember;
 }catch(error){
 try{const {data}=await supabase.from('training_staff').select('*').eq('id',id).is('deleted_at',null).single();if(data?.photo_key===key)return data as StaffMember}catch{/* Resolve an ambiguous response conservatively via the DELETE policy. */}
 if(!rejected)throw Error('تعذر تأكيد حفظ الصورة بسبب الاتصال. أعد تحميل الملف للتحقق قبل إعادة المحاولة.');
 // DELETE policy protects any photo already referenced by a saved staff record,
 // including a successful update whose response was lost in transit.
 try{const cleanup=await supabase.storage.from('training-staff-photos').remove([key]);if(cleanup.error)throw cleanup.error}catch{throw Error('تعذر إتمام حفظ الصورة وتنظيف الملف المؤقت. أعد المحاولة أو تحقق من الاتصال.')}throw error;
 }}
export async function downloadStaffPhoto(key:string){const {data,error}=await supabase.storage.from('training-staff-photos').download(key);if(error)throw error;if(!data||!['image/jpeg','image/png','image/webp'].includes(data.type)||data.size>5*1024*1024)throw Error('تعذر تحميل الصورة.');return URL.createObjectURL(data)}
export async function saveStaffBadgePhoto(id:string,source:File|string){if(source instanceof File)return staffPhotoFiles(await uploadStaffPhoto(id,source));const {data,error}=await supabase.from('training_staff').select('*').eq('id',id).is('deleted_at',null).single();if(error)throw error;if(data.photo_key!==source)throw Error('الصورة غير متاحة.');return staffPhotoFiles(data)}

export async function assignStaffGroup(person:StaffMember,index:number|null){const {data,error}=await supabase.from('training_staff').update({group_index:index}).eq('id',person.id).eq('stage_id',person.stage_id).is('deleted_at',null).select('*').single();if(error)throw error;return data as StaffMember}
