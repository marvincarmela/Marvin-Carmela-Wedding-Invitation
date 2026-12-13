export async function api<T=unknown>(url:string, method='GET', data?:object):Promise<T>{
 const res=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined,cache:'no-store'});
 const body=await res.json();if(!res.ok)throw new Error(body.error||'Request failed');return body as T;
}
