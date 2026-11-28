import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
export type AuthUser={id:string;name:string;email:string};
export type Organization={id:string;name:string;slug:string;role:string};
type AuthContextValue={user:AuthUser|null;accessToken:string|null;organizations:Organization[];activeOrganizationId:string;activeOrganization:Organization|null;loading:boolean;error:string;login:(email:string,password:string)=>Promise<void>;register:(name:string,email:string,password:string)=>Promise<void>;logout:()=>Promise<void>;createOrganization:(name:string)=>Promise<void>;setActiveOrganizationId:(id:string)=>void;clearError:()=>void};
const API=(import.meta.env.VITE_API_BASE_URL as string|undefined)??'http://localhost:4000/api/v1';
const AuthContext=createContext<AuthContextValue|null>(null);
async function read<T>(response:Response):Promise<T>{const body=await response.json().catch(()=>({}));if(!response.ok)throw new Error(body.error?.message??'Authentication request failed.');return body.data as T;}
export function AuthProvider({children}:{children:ReactNode}){
 const [user,setUser]=useState<AuthUser|null>(null),[accessToken,setAccessToken]=useState<string|null>(null),[organizations,setOrganizations]=useState<Organization[]>([]);
 const [activeOrganizationId,setActiveOrganizationId]=useState(''),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const refreshSession=useCallback(async()=>{
  try{
   const response=await fetch(API+'/auth/refresh',{method:'POST',credentials:'include'});
   const data=await read<{user:AuthUser;accessToken:string}>(response);
   setUser(data.user);setAccessToken(data.accessToken);
   const orgResponse=await fetch(API+'/organizations',{headers:{Authorization:'Bearer '+data.accessToken},credentials:'include'});
   const orgData=await read<Organization[]>(orgResponse);setOrganizations(orgData);setActiveOrganizationId(current=>orgData.some(org=>org.id===current)?current:orgData[0]?.id??'');
   return true;
  }catch{setUser(null);setAccessToken(null);setOrganizations([]);setActiveOrganizationId('');return false;}
 },[]);
 useEffect(()=>{let mounted=true;void refreshSession().finally(()=>{if(mounted)setLoading(false);});const interval=window.setInterval(()=>{void refreshSession();},12*60*1000);return()=>{mounted=false;window.clearInterval(interval);};},[refreshSession]);
 const accept=useCallback(async(data:{user:AuthUser;accessToken:string})=>{
  setUser(data.user);setAccessToken(data.accessToken);
  const response=await fetch(API+'/organizations',{headers:{Authorization:'Bearer '+data.accessToken},credentials:'include'});
  const orgs=await read<Organization[]>(response);setOrganizations(orgs);setActiveOrganizationId(orgs[0]?.id??'');
 },[]);
 const login=useCallback(async(email:string,password:string)=>{
  setError('');const response=await fetch(API+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify({email,password})});
  const data=await read<{user:AuthUser;accessToken:string}>(response);await accept(data);
 },[accept]);
 const register=useCallback(async(name:string,email:string,password:string)=>{
  setError('');const response=await fetch(API+'/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify({name,email,password})});
  const data=await read<{user:AuthUser;accessToken:string}>(response);await accept(data);
 },[accept]);
 const logout=useCallback(async()=>{
  try{await fetch(API+'/auth/logout',{method:'POST',credentials:'include'});}finally{setUser(null);setAccessToken(null);setOrganizations([]);setActiveOrganizationId('');}
 },[]);
 const createOrganization=useCallback(async(name:string)=>{
  if(!accessToken)throw new Error('Sign in first.');
  const response=await fetch(API+'/organizations',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+accessToken},credentials:'include',body:JSON.stringify({name})});
  await read(response);
  const list=await fetch(API+'/organizations',{headers:{Authorization:'Bearer '+accessToken},credentials:'include'});
  const orgs=await read<Organization[]>(list);setOrganizations(orgs);setActiveOrganizationId(orgs[orgs.length-1]?.id??orgs[0]?.id??'');
 },[accessToken]);
 const clearError=()=>setError('');
 const activeOrganization=useMemo(()=>organizations.find(org=>org.id===activeOrganizationId)??null,[organizations,activeOrganizationId]);
 return <AuthContext.Provider value={{user,accessToken,organizations,activeOrganizationId,activeOrganization,loading,error,login,register,logout,createOrganization,setActiveOrganizationId,clearError}}>{children}</AuthContext.Provider>;
}
export function useAuth(){const value=useContext(AuthContext);if(!value)throw new Error('useAuth must be used inside AuthProvider.');return value;}
