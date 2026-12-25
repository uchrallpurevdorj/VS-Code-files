/* Supabase: бүртгэл, бодит зар, зураг, QPay. Publishable түлхүүр нийтэд ил байхад зориулагдсан; эрхийг RLS хамгаална. */
const SB_URL='https://zpfudilyctccwiifptwr.supabase.co';
const Cloud={
  sb:window.supabase?window.supabase.createClient(SB_URL,'sb_publishable_bYT617x1g9uzZScdCNdl2g_c3ez02xu',{auth:{flowType:'pkce'}}):null,
  user:null, admin:false, rows:[], failed:false, recovery:false,
  map(r){return {...r,price:+r.price,area:+r.area,photos:r.photos||[],features:[],cloud:true,vip:!!r.vip_until&&new Date(r.vip_until)>new Date()}},
  async load(){
    if(!this.sb){this.failed=true;return}
    try{
      const {data:{session}}=await this.sb.auth.getSession(); this.user=session?.user||null;
      this.admin=!!(this.user&&(await this.sb.from('admins').select('user_id').eq('user_id',this.user.id).maybeSingle()).data);
      const {data,error}=await this.sb.from('listings').select('*').order('created_at',{ascending:false}).limit(300);
      if(error)throw error; this.rows=data.map(r=>this.map(r)); this.failed=false;
    }catch(e){this.failed=true}
  },
  live(){return this.rows.filter(x=>x.status==='approved').sort((a,b)=>b.vip-a.vip)},
  mine(){return this.user?this.rows.filter(x=>x.user_id===this.user.id):[]},
  async upload(dataUrl){
    const blob=await (await fetch(dataUrl)).blob(), path=`${this.user.id}/${crypto.randomUUID()}.jpg`;
    const {error}=await this.sb.storage.from('photos').upload(path,blob,{contentType:'image/jpeg'}); if(error)throw error;
    return this.sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
  },
  files(urls){const p=SB_URL+'/storage/v1/object/public/photos/';return (urls||[]).filter(u=>u.startsWith(p)).map(u=>u.slice(p.length))},
  async remove(x){const {error}=await this.sb.from('listings').delete().eq('id',x.id); if(error)throw error;
    const f=this.files(x.photos); if(f.length)await this.sb.storage.from('photos').remove(f); await this.load()},
  async pay(body){const {data,error}=await this.sb.functions.invoke('qpay',{body}); if(error)throw error; return data}
};
