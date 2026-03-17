// ============================================================
// ÉLISE BEAUTÉ — BOOKING APP
// ============================================================
import { useState, useEffect, useRef, useMemo } from "react";

// ─── FORMAT HELPERS ──────────────────────────────────────────
const clp = (n) => new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(n);
const fmtDate = (ds) => { if (!ds) return ""; return new Date(ds + "T12:00:00").toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); };
const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const fromMin = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

// ─── EMAIL SERVICE ────────────────────────────────────────────
// Calls /api/send-email (Vercel serverless function using Resend)
// Only fires for "confirmed" and "cancelled" status changes
async function sendBookingEmail(type, booking, businessEmail) {
  if (!booking.email || booking.email === "—") return { success: true, skipped: true };
  try {
    const res = await fetch("/api/send-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, booking, businessEmail }),
    });
    const data = await res.json();
    if (!res.ok) { console.error("[email]", data); return { success: false, error: data.error }; }
    return { success: true, ...data };
  } catch (err) {
    console.error("[email] network error:", err);
    return { success: false, error: err.message };
  }
}

// ─── COLOR PALETTES ───────────────────────────────────────────
const PALETTES = {
  feminino: {
    id: "feminino", label: "Femenino Rosa",
    rose: "#C8818A", roseLight: "#E8B4B8", blush: "#F5E6E8",
    cream: "#FBF7F4", beige: "#EDE0D4", dark: "#3D2B2B", mid: "#7A5C5C",
    heroOverlay: "rgba(251,247,244,0.97)",
    btnGrad: "linear-gradient(135deg,#C8818A,#A86070)",
    btnShadow: "rgba(200,129,138,0.35)",
    navBg: "rgba(251,247,244,0.9)",
    footerBg: "#F5E6E8",
    darkSection: "#3D2B2B",
  },
  masculino: {
    id: "masculino", label: "Masculino Carbón",
    rose: "#4A6FA5", roseLight: "#7A9CC7", blush: "#EAF0F8",
    cream: "#F5F7FA", beige: "#DDE4EE", dark: "#1A2332", mid: "#3D5068",
    heroOverlay: "rgba(245,247,250,0.97)",
    btnGrad: "linear-gradient(135deg,#4A6FA5,#2D4A72)",
    btnShadow: "rgba(74,111,165,0.35)",
    navBg: "rgba(245,247,250,0.92)",
    footerBg: "#EAF0F8",
    darkSection: "#1A2332",
  },
  elegante: {
    id: "elegante", label: "Elegante Dorado",
    rose: "#B8953A", roseLight: "#D4B86A", blush: "#FAF5E8",
    cream: "#FDFAF3", beige: "#EDE6D0", dark: "#2C2415", mid: "#6B5A2A",
    heroOverlay: "rgba(253,250,243,0.97)",
    btnGrad: "linear-gradient(135deg,#B8953A,#8B6E20)",
    btnShadow: "rgba(184,149,58,0.35)",
    navBg: "rgba(253,250,243,0.92)",
    footerBg: "#FAF5E8",
    darkSection: "#2C2415",
  },
  moderno: {
    id: "moderno", label: "Moderno Violeta",
    rose: "#7C5CBF", roseLight: "#A98DD6", blush: "#F2EEFB",
    cream: "#FAF9FE", beige: "#EAE4F4", dark: "#221545", mid: "#5A3D8A",
    heroOverlay: "rgba(250,249,254,0.97)",
    btnGrad: "linear-gradient(135deg,#7C5CBF,#5A3D8A)",
    btnShadow: "rgba(124,92,191,0.35)",
    navBg: "rgba(250,249,254,0.92)",
    footerBg: "#F2EEFB",
    darkSection: "#221545",
  },
  natural: {
    id: "natural", label: "Natural Verde",
    rose: "#5A8A6A", roseLight: "#8AB49A", blush: "#EAF3EC",
    cream: "#F5FAF6", beige: "#DCEEE0", dark: "#1A3020", mid: "#3D6B4A",
    heroOverlay: "rgba(245,250,246,0.97)",
    btnGrad: "linear-gradient(135deg,#5A8A6A,#3A6A4A)",
    btnShadow: "rgba(90,138,106,0.35)",
    navBg: "rgba(245,250,246,0.92)",
    footerBg: "#EAF3EC",
    darkSection: "#1A3020",
  },
};

// ─── INITIAL DATA ─────────────────────────────────────────────
const DAYS_ES  = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
const MONTHS   = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const MONTHS_S = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];

const INIT_SERVICES = [
  {id:1,active:true,name:"Facial Premium",description:"Tratamiento facial de alta gama. Limpieza profunda, exfoliación, mascarilla y sérum.",price:69000,duration:75,image:"https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=600&q=80",depositType:"percentage",depositValue:30},
  {id:2,active:true,name:"Masaje Relajante",description:"Masaje corporal con aceites esenciales de lavanda y rosas. Libera tensiones.",price:52000,duration:60,image:"https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=600&q=80",depositType:"fixed",depositValue:15000},
  {id:3,active:true,name:"Manicura & Pedicura",description:"Cuidado completo con esmaltado semipermanente, hidratación y diseño.",price:44000,duration:90,image:"https://images.unsplash.com/photo-1604654894610-df63bc536371?w=600&q=80",depositType:"none",depositValue:0},
  {id:4,active:true,name:"Depilación Láser",description:"Tecnología de última generación. Indolora, resultados desde la primera sesión.",price:95000,duration:45,image:"https://images.unsplash.com/photo-1612278675615-7b093b07772d?w=600&q=80",depositType:"percentage",depositValue:50},
  {id:5,active:true,name:"Extensiones de Pestañas",description:"Extensiones individuales premium. Efecto natural o volumen ruso.",price:60000,duration:120,image:"https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=600&q=80",depositType:"fixed",depositValue:20000},
  {id:6,active:true,name:"Tratamiento Capilar",description:"Queratina y proteínas. Cabello brillante y sin frizz durante semanas.",price:78000,duration:90,image:"https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=600&q=80",depositType:"none",depositValue:0},
];

// Base schedule — used as default for all days when no override exists
const INIT_SCHEDULE = {
  lunes:    {open:true, start:"09:00",end:"18:00",breaks:[{start:"13:00",end:"14:00"}]},
  martes:   {open:true, start:"09:00",end:"18:00",breaks:[{start:"13:00",end:"14:00"}]},
  miércoles:{open:true, start:"09:00",end:"18:00",breaks:[{start:"13:00",end:"14:00"}]},
  jueves:   {open:true, start:"09:00",end:"18:00",breaks:[{start:"13:00",end:"14:00"}]},
  viernes:  {open:true, start:"09:00",end:"17:00",breaks:[{start:"13:00",end:"14:00"}]},
  sábado:   {open:true, start:"10:00",end:"15:00",breaks:[]},
  domingo:  {open:false,start:"10:00",end:"14:00",breaks:[]},
};

// dateOverrides: { "2025-07-15": { open, start, end, breaks } }
// Only set when admin explicitly edits a specific date

const INIT_BOOKINGS = [
  {id:1,client:"María González",email:"maria@gmail.com",phone:"+56 9 6112 3456",service:"Facial Premium",date:"2025-06-18",time:"10:00",duration:75,status:"confirmed",comment:"",seen:true},
  {id:2,client:"Laura Martínez",email:"laura@gmail.com",phone:"+56 9 6223 4567",service:"Masaje Relajante",date:"2025-06-18",time:"11:30",duration:60,status:"pending",comment:"Primera vez",seen:true},
  {id:3,client:"Ana Rodríguez",email:"ana@gmail.com",phone:"+56 9 6334 5678",service:"Manicura & Pedicura",date:"2025-06-19",time:"09:00",duration:90,status:"confirmed",comment:"",seen:true},
  {id:4,client:"Carmen López",email:"carmen@gmail.com",phone:"+56 9 6445 6789",service:"Extensiones de Pestañas",date:"2025-06-20",time:"15:00",duration:120,status:"cancelled",comment:"",seen:true},
  {id:5,client:"Valentina Ruiz",email:"vale@gmail.com",phone:"+56 9 6556 7890",service:"Depilación Láser",date:"2025-06-21",time:"14:00",duration:45,status:"pending",comment:"",seen:false},
];

const INIT_SETTINGS = {
  wspNumber:    "+56912345678",
  siteName:     "Élise Beauté",
  logoImage:    "",          // base64 or URL; empty = show name only
  paletteId:    "feminino",
  tagline:      "Tu belleza, nuestra pasión",
  businessEmail: "hola@elisebeaute.cl",  // receives admin notifications
};

// ─── SLOT GENERATOR ───────────────────────────────────────────
// Correctly blocks: breaks, existing bookings (by range), AND past times for today
function genSlots(schedule, dateOverrides, date, bookings, serviceDuration) {
  const d   = new Date(date + "T12:00:00");
  const dn  = DAYS_ES[d.getDay()];
  // Use date override if it exists for this specific date, otherwise use base schedule
  const cfg = (dateOverrides && dateOverrides[date]) ? dateOverrides[date] : schedule[dn];
  if (!cfg || !cfg.open) return [];

  const dur    = serviceDuration || 60;
  const dayEnd = toMin(cfg.end);

  // Build blocked intervals
  const blocked = [];
  cfg.breaks.forEach(b => blocked.push({ start: toMin(b.start), end: toMin(b.end) }));
  bookings.filter(b => b.date === date && b.status !== "cancelled").forEach(b => {
    const bStart = toMin(b.time);
    blocked.push({ start: bStart, end: bStart + (b.duration || 60) });
  });

  // For today: block past times (current time + 30 min buffer)
  const today = new Date();
  const isToday = date === `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;
  const nowMin  = isToday ? today.getHours() * 60 + today.getMinutes() + 30 : 0;

  const slots = [];
  let cur = toMin(cfg.start);

  while (cur + dur <= dayEnd) {
    const slotEnd = cur + dur;
    const isPast  = isToday && cur < nowMin;
    const blocked_ = blocked.some(bl => cur < bl.end && slotEnd > bl.start);
    slots.push({ time: fromMin(cur), available: !isPast && !blocked_ });
    cur += 30;
  }
  return slots;
}

function getAllowedMonths(extra) {
  const now = new Date();
  const base = [];
  for (let i = 0; i < 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    base.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`);
  }
  return [...new Set([...base, ...(extra||[])])];
}

// ─── ICONS ────────────────────────────────────────────────────
const P = {
  calendar:"M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  clock:"M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
  grid:"M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z",
  settings:"M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z",
  check:"M5 13l4 4L19 7", x:"M6 18L18 6M6 6l12 12", plus:"M12 4v16m8-8H4",
  edit:"M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z",
  trash:"M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16",
  logout:"M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1",
  map:"M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z M15 11a3 3 0 11-6 0 3 3 0 016 0z",
  phone:"M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 8V5z",
  mail:"M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
  chart:"M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
  scissors:"M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z",
  users:"M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z",
  dollar:"M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  chev_l:"M15 19l-7-7 7-7", chev_r:"M9 5l7 7-7 7",
  upload:"M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12",
  bell:"M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9",
  lock:"M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z",
  palette:"M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01",
  image:"M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z",
  store:"M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z",
};
const Ic = ({ n, s = 18, c }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c||"currentColor"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {(P[n]||"").split(" M").map((d,i) => <path key={i} d={(i===0?"":"M")+d}/>)}
  </svg>
);

// ─── TOAST ────────────────────────────────────────────────────
function Toast({ msg, type, onClose }) {
  useEffect(()=>{const t=setTimeout(onClose,3400);return()=>clearTimeout(t);},[]);
  return (
    <div style={{position:"fixed",bottom:28,right:28,padding:"14px 22px",borderRadius:12,fontSize:13,zIndex:3000,fontFamily:"Inter",maxWidth:320,fontWeight:500,
      background:type==="adm"?"#4F46E5":"#1A1A2E",color:"#fff",
      boxShadow:type==="adm"?"0 8px 30px rgba(79,70,229,0.35)":"0 8px 30px rgba(0,0,0,0.3)",
      animation:"fadeUp 0.35s ease"
    }}>{msg}</div>
  );
}

// ─── SPARKLINE ────────────────────────────────────────────────
function Spark({ data, color="#4F46E5", h=36 }) {
  const max=Math.max(...data), min=Math.min(...data);
  const pts=data.map((v,i)=>{
    const x=(i/(data.length-1))*100;
    const y=h-((v-min)/(max-min||1))*(h-6)-3;
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg viewBox={`0 0 100 ${h}`} style={{width:"100%",height:h}} preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
      <polyline points={`0,${h} ${pts} 100,${h}`} fill={color} fillOpacity="0.08" stroke="none"/>
    </svg>
  );
}

// ─── IMAGE UPLOAD ─────────────────────────────────────────────
function ImageUpload({ value, onChange, label = "Subir imagen" }) {
  const fileRef = useRef(null);
  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => onChange(ev.target.result);
    reader.readAsDataURL(file);
  };
  return (
    <div>
      <input ref={fileRef} type="file" accept="image/*" style={{display:"none"}} onChange={handleFile}/>
      {value ? (
        <div style={{position:"relative",borderRadius:10,overflow:"hidden",aspectRatio:"16/9",background:"#f0f0f0"}}>
          <img src={value} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/>
          <div style={{position:"absolute",top:8,right:8,display:"flex",gap:6}}>
            <button onClick={()=>fileRef.current.click()} style={{background:"rgba(0,0,0,0.6)",border:"none",color:"#fff",borderRadius:7,padding:"5px 10px",cursor:"pointer",fontSize:11,fontFamily:"Inter"}}>Cambiar</button>
            <button onClick={()=>onChange("")} style={{background:"rgba(220,38,38,0.8)",border:"none",color:"#fff",width:28,height:28,borderRadius:"50%",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
              <Ic n="x" s={12}/>
            </button>
          </div>
        </div>
      ) : (
        <div onClick={()=>fileRef.current.click()} style={{border:"2px dashed #CBD2E0",borderRadius:10,padding:"22px",textAlign:"center",cursor:"pointer",background:"#FAFAFA",transition:"all 0.2s"}}
          onMouseEnter={e=>{e.currentTarget.style.borderColor="#4F46E5";e.currentTarget.style.background="#EEF2FF";}}
          onMouseLeave={e=>{e.currentTarget.style.borderColor="#CBD2E0";e.currentTarget.style.background="#FAFAFA";}}>
          <Ic n="upload" s={26} c="#9CA3AF"/>
          <p style={{fontSize:13,color:"#374151",marginTop:10,fontFamily:"Inter",fontWeight:500}}>{label}</p>
          <p style={{fontSize:11,color:"#9CA3AF",marginTop:3,fontFamily:"Inter"}}>JPG, PNG, WEBP — desde tu galería o PC</p>
        </div>
      )}
    </div>
  );
}

// ─── WSP BUTTON ───────────────────────────────────────────────
function WspBtn({ number }) {
  if (!number) return null;
  const clean = number.replace(/[^0-9]/g,"");
  const msg   = encodeURIComponent("Hola, necesito hacer una reserva");
  return (
    <a href={`https://wa.me/${clean}?text=${msg}`} target="_blank" rel="noopener noreferrer"
      style={{position:"fixed",bottom:28,left:28,width:56,height:56,background:"#25D366",borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 4px 20px rgba(37,211,102,0.4)",zIndex:500,transition:"all 0.3s",border:"none",textDecoration:"none"}}
      onMouseEnter={e=>e.currentTarget.style.transform="scale(1.1)"}
      onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}>
      <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
      </svg>
    </a>
  );
}

// ─── GLOBAL STYLES (dynamic palette injected via CSS vars) ────
function GlobalStyles({ palette }) {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400&family=Jost:wght@300;400;500;600&family=Inter:wght@300;400;500;600;700&display=swap');
      *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
      :root{
        --rose:${palette.rose};
        --rose-light:${palette.roseLight};
        --blush:${palette.blush};
        --cream:${palette.cream};
        --beige:${palette.beige};
        --dark:${palette.dark};
        --mid:${palette.mid};
        --shadow:0 4px 24px rgba(0,0,0,0.09);
        --shadow-lg:0 12px 48px rgba(0,0,0,0.14);
        --btn-grad:${palette.btnGrad};
        --btn-shadow:${palette.btnShadow};
        --nav-bg:${palette.navBg};
        --footer-bg:${palette.footerBg};
        --dark-section:${palette.darkSection};
        --hero-overlay:${palette.heroOverlay};
        /* Admin */
        --a-bg:#F0F2F7;--a-surface:#FFFFFF;--a-surface2:#F8F9FC;
        --a-border:#E2E6EF;--a-border2:#CBD2E0;
        --a-text:#1A1F36;--a-muted:#6B7280;
        --a-accent:#4F46E5;--a-green:#059669;--a-green-bg:#ECFDF5;
        --a-warn:#D97706;--a-warn-bg:#FFFBEB;--a-red:#DC2626;--a-red-bg:#FEF2F2;
        --a-blue:#2563EB;--a-blue-bg:#EFF6FF;--a-purple:#7C3AED;--a-purple-bg:#F5F3FF;
        --a-pink:#DB2777;--a-pink-bg:#FDF2F8;
      }
      html{scroll-behavior:smooth;}
      body{font-family:'Jost',sans-serif;background:var(--cream);color:var(--dark);min-height:100vh;}
      h1,h2,h3,h4{font-family:'Cormorant Garamond',serif;}
      ::-webkit-scrollbar{width:5px;height:5px;}
      ::-webkit-scrollbar-track{background:#F0F2F7;}
      ::-webkit-scrollbar-thumb{background:#CBD2E0;border-radius:4px;}
      /* Public */
      .btn-primary{background:var(--btn-grad);color:#fff;border:none;padding:14px 36px;border-radius:50px;font-family:'Jost';font-size:14px;font-weight:500;letter-spacing:2px;text-transform:uppercase;cursor:pointer;transition:all 0.3s;box-shadow:0 4px 20px var(--btn-shadow);}
      .btn-primary:hover{transform:translateY(-2px);box-shadow:0 8px 28px var(--btn-shadow);}
      .btn-primary:disabled{opacity:0.4;cursor:not-allowed;transform:none;}
      .btn-outline{background:transparent;color:var(--rose);border:1.5px solid var(--rose);padding:12px 32px;border-radius:50px;font-family:'Jost';font-size:13px;font-weight:500;letter-spacing:2px;text-transform:uppercase;cursor:pointer;transition:all 0.3s;}
      .btn-outline:hover{background:var(--rose);color:#fff;}
      .btn-ghost{background:transparent;color:var(--mid);border:none;padding:10px 20px;font-family:'Jost';font-size:13px;cursor:pointer;transition:color 0.2s;}
      .btn-ghost:hover{color:var(--rose);}
      .pub-card{background:#fff;border-radius:20px;box-shadow:var(--shadow);overflow:hidden;transition:all 0.3s;}
      .pub-card:hover{transform:translateY(-6px);box-shadow:var(--shadow-lg);}
      .pub-input{width:100%;padding:13px 16px;border:1.5px solid var(--beige);border-radius:12px;font-family:'Jost';font-size:14px;color:var(--dark);background:var(--cream);outline:none;transition:border-color 0.2s;}
      .pub-input:focus{border-color:var(--rose);}
      .pub-input::placeholder{color:rgba(0,0,0,0.3);}
      .pub-label{display:block;font-size:12px;font-weight:500;letter-spacing:1.5px;text-transform:uppercase;color:var(--mid);margin-bottom:6px;}
      .pub-modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.5);backdrop-filter:blur(4px);z-index:1000;display:flex;align-items:center;justify-content:center;padding:20px;animation:fadeIn 0.3s;}
      .pub-modal-box{background:#fff;border-radius:28px;box-shadow:var(--shadow-lg);max-width:720px;width:100%;max-height:92vh;overflow-y:auto;animation:scaleIn 0.35s;}
      .cal-day{aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13px;cursor:pointer;transition:all 0.2s;font-family:'Jost';}
      .cal-day.avail:hover{background:var(--blush);color:var(--rose);}
      .cal-day.sel{background:var(--rose);color:#fff;font-weight:600;}
      .cal-day.off{color:#CCC;cursor:default;}
      .cal-day.tod{border:1.5px solid var(--rose-light);}
      .tslot{padding:9px 10px;border-radius:10px;border:1.5px solid var(--beige);font-size:12px;cursor:pointer;transition:all 0.2s;text-align:center;font-family:'Jost';}
      .tslot:hover{border-color:var(--rose);color:var(--rose);}
      .tslot.tsel{background:var(--rose);border-color:var(--rose);color:#fff;}
      .tslot.tunavail{opacity:0.3;text-decoration:line-through;cursor:default;pointer-events:none;}
      .sdot{width:10px;height:10px;border-radius:50%;background:var(--beige);transition:all 0.3s;}
      .sdot.active{background:var(--rose);transform:scale(1.3);}
      .sdot.done{background:var(--rose-light);}
      /* Admin */
      .ab{font-family:'Inter';font-size:13px;font-weight:600;border:none;padding:8px 16px;border-radius:8px;cursor:pointer;transition:all 0.18s;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;}
      .ab-p{background:var(--a-accent);color:#fff;}.ab-p:hover{background:#4338CA;}
      .ab-g{background:#fff;color:var(--a-text);border:1.5px solid var(--a-border2);}.ab-g:hover{border-color:var(--a-accent);color:var(--a-accent);}
      .ab-s{background:var(--a-green-bg);color:var(--a-green);border:1.5px solid #A7F3D0;}.ab-s:hover{background:#D1FAE5;}
      .ab-d{background:var(--a-red-bg);color:var(--a-red);border:1.5px solid #FECACA;}.ab-d:hover{background:#FEE2E2;}
      .ab-warn{background:var(--a-warn-bg);color:var(--a-warn);border:1.5px solid #FDE68A;}
      .adm-sidebar{width:230px;min-height:100vh;background:var(--a-accent);padding:28px 14px;position:fixed;left:0;top:0;z-index:50;display:flex;flex-direction:column;}
      .adm-main{margin-left:230px;min-height:100vh;background:var(--a-bg);}
      .adm-topbar{background:#fff;border-bottom:1px solid var(--a-border);padding:15px 32px;display:flex;align-items:center;justify-content:space-between;}
      .adm-content{padding:28px 32px;}
      .anav{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;color:rgba(255,255,255,0.75);font-size:13px;font-weight:500;cursor:pointer;transition:all 0.2s;margin-bottom:3px;font-family:'Inter';}
      .anav:hover{background:rgba(255,255,255,0.15);color:#fff;}
      .anav.act{background:#fff;color:var(--a-accent);}
      .anavg{font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:rgba(255,255,255,0.45);padding:14px 14px 6px;font-family:'Inter';}
      .adm-card{background:#fff;border:1px solid var(--a-border);border-radius:14px;}
      .adm-input{width:100%;padding:9px 13px;border:1.5px solid var(--a-border2);border-radius:8px;font-family:'Inter';font-size:13px;color:var(--a-text);background:#fff;outline:none;transition:border-color 0.2s;}
      .adm-input:focus{border-color:var(--a-accent);}
      .adm-input::placeholder{color:#9CA3AF;}
      .adm-label{display:block;font-size:11px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;color:var(--a-muted);margin-bottom:5px;font-family:'Inter';}
      .adm-toggle{position:relative;width:42px;height:23px;border-radius:12px;background:#D1D5DB;cursor:pointer;transition:background 0.2s;flex-shrink:0;}
      .adm-toggle.on{background:var(--a-green);}
      .adm-toggle::after{content:'';position:absolute;width:17px;height:17px;border-radius:50%;background:#fff;top:3px;left:3px;transition:transform 0.2s;box-shadow:0 1px 3px rgba(0,0,0,0.2);}
      .adm-toggle.on::after{transform:translateX(19px);}
      .kpi{background:#fff;border:1px solid var(--a-border);border-radius:14px;padding:22px;}
      .badge{padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;font-family:'Inter';}
      .bg{background:var(--a-green-bg);color:var(--a-green);}
      .by{background:var(--a-warn-bg);color:var(--a-warn);}
      .br{background:var(--a-red-bg);color:var(--a-red);}
      .bpu{background:var(--a-purple-bg);color:var(--a-purple);}
      .scal-day{min-height:84px;border:1px solid var(--a-border);border-radius:8px;padding:7px;cursor:pointer;transition:all 0.15s;display:flex;flex-direction:column;}
      .scal-day:hover{border-color:var(--a-accent);background:#EEF2FF;}
      .scal-day.scal-closed{background:#FEF2F2;border-color:#FECACA;}
      .scal-day.scal-override{background:#FFF7ED;border-color:#FED7AA;}
      .scal-day.scal-sel{border-color:var(--a-accent);background:#EEF2FF;}
      .scal-day.scal-today{border-color:var(--a-green);border-width:2px;}
      .scal-day.scal-past{opacity:0.35;pointer-events:none;}
      .scal-day.scal-disabled{background:#F9FAFB;cursor:not-allowed;}
      .scal-day.scal-disabled:hover{background:#F9FAFB;border-color:var(--a-border);}
      .bk-adm-day{min-height:76px;border:1px solid var(--a-border);border-radius:8px;padding:7px;transition:background 0.15s;display:flex;flex-direction:column;cursor:pointer;}
      .bk-adm-day:hover{background:#F5F7FF;}
      .bk-adm-day.bk-today{border-color:var(--a-accent);border-width:2px;}
      .bk-evt{font-size:10px;border-radius:4px;padding:2px 6px;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:'Inter';font-weight:500;}
      .bk-evt-c{background:#D1FAE5;color:#065F46;}
      .bk-evt-p{background:#FEF3C7;color:#92400E;}
      .bk-evt-x{background:#FEE2E2;color:#991B1B;}
      .view-tab{padding:7px 14px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;border:1.5px solid var(--a-border2);font-family:'Inter';transition:all 0.2s;color:var(--a-muted);background:#fff;}
      .view-tab.active{background:var(--a-accent);color:#fff;border-color:var(--a-accent);}
      select.adm-input option{background:#fff;color:var(--a-text);}
      @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
      @keyframes fadeIn{from{opacity:0}to{opacity:1}}
      @keyframes scaleIn{from{opacity:0;transform:scale(0.93)}to{opacity:1;transform:scale(1)}}
      .fadeUp{animation:fadeUp 0.65s ease both;}
      .fadeIn{animation:fadeIn 0.4s ease both;}
      .scaleIn{animation:scaleIn 0.35s ease both;}
      @media(max-width:900px){.adm-sidebar{display:none;}.adm-main{margin-left:0;}}
    `}</style>
  );
}

// ═══════════════════════════════════════════════════════════════
// BOOKING MODAL (PUBLIC)
// ═══════════════════════════════════════════════════════════════
function BookingModal({ service, onClose, bookings, setBookings, schedule, dateOverrides, enabledMonths, palette }) {
  const [step,setStep]   = useState(1);
  const [date,setDate]   = useState("");
  const [time,setTime]   = useState("");
  const [form,setForm]   = useState({name:"",lastname:"",email:"",phone:"",comment:""});
  const [cy,setCy]       = useState(new Date().getFullYear());
  const [cm,setCm]       = useState(new Date().getMonth());
  const [err,setErr]     = useState({});

  const today  = new Date(); today.setHours(0,0,0,0);
  const dim    = new Date(cy,cm+1,0).getDate();
  const fd     = new Date(cy,cm,1).getDay();
  const slots  = date ? genSlots(schedule, dateOverrides, date, bookings, service.duration) : [];
  const allowed= getAllowedMonths(enabledMonths);
  const curKey = `${cy}-${String(cm+1).padStart(2,"0")}`;
  const prevKey= cm===0?`${cy-1}-12`:`${cy}-${String(cm).padStart(2,"0")}`;
  const nextKey= cm===11?`${cy+1}-01`:`${cy}-${String(cm+2).padStart(2,"0")}`;

  const validate=()=>{
    const e={};
    if(!form.name.trim()) e.name="Requerido";
    if(!form.lastname.trim()) e.lastname="Requerido";
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email="Correo inválido (ej: nombre@gmail.com)";
    if(form.phone.length<9) e.phone="Inválido";
    setErr(e); return Object.keys(e).length===0;
  };

  const confirm=()=>{
    if(!validate()) return;
    setBookings(p=>[...p,{id:Date.now(),client:`${form.name} ${form.lastname}`,email:form.email,phone:form.phone,service:service.name,date,time,duration:service.duration,status:"pending",comment:form.comment,seen:false}]);
    setStep(4);
  };

  const dep= service.depositType==="percentage"?(service.price*service.depositValue/100)
    :service.depositType==="fixed"?service.depositValue:null;

  return (
    <div className="pub-modal-overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="pub-modal-box">
        <div style={{padding:"26px 30px 0",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div>
            <p style={{fontSize:11,letterSpacing:2,textTransform:"uppercase",color:"var(--mid)",marginBottom:4,fontFamily:"Jost"}}>Reservar servicio</p>
            <h2 style={{fontSize:24,fontWeight:400}}>{service.name}</h2>
          </div>
          <button onClick={onClose} style={{background:"var(--cream)",border:"none",width:38,height:38,borderRadius:"50%",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--mid)"}}>
            <Ic n="x" s={16}/>
          </button>
        </div>

        {step<4&&(
          <div style={{padding:"16px 30px",display:"flex",alignItems:"center",gap:8}}>
            {[1,2,3].map(s=>(
              <div key={s} style={{display:"flex",alignItems:"center",gap:8}}>
                <div className={`sdot ${s<step?"done":s===step?"active":""}`}/>
                {s<3&&<div style={{width:30,height:1,background:s<step?"var(--rose-light)":"var(--beige)"}}/>}
              </div>
            ))}
            <span style={{fontSize:12,color:"var(--mid)",marginLeft:8,fontFamily:"Jost"}}>{step===1?"Fecha y hora":step===2?"Tus datos":"Confirmación"}</span>
          </div>
        )}

        <div style={{padding:"0 30px 30px"}}>
          {step===1&&(
            <div className="fadeIn">
              <div style={{marginBottom:20}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
                  <button className="btn-ghost" style={{padding:"4px 10px",opacity:allowed.includes(prevKey)?1:0.3}} onClick={()=>{if(!allowed.includes(prevKey))return;if(cm===0){setCm(11);setCy(y=>y-1);}else setCm(m=>m-1);setDate("");setTime("");}}>‹</button>
                  <span style={{fontFamily:"Cormorant Garamond",fontSize:19,fontWeight:500}}>{MONTHS[cm]} {cy}</span>
                  <button className="btn-ghost" style={{padding:"4px 10px",opacity:allowed.includes(nextKey)?1:0.3}} onClick={()=>{if(!allowed.includes(nextKey))return;if(cm===11){setCm(0);setCy(y=>y+1);}else setCm(m=>m+1);setDate("");setTime("");}}>›</button>
                </div>
                {!allowed.includes(curKey)?(
                  <p style={{textAlign:"center",color:"var(--mid)",padding:"20px 0",fontSize:13,fontFamily:"Jost"}}>Este mes no está disponible para reservas</p>
                ):(
                  <>
                    <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:3,marginBottom:6}}>
                      {["Do","Lu","Ma","Mi","Ju","Vi","Sá"].map(d=><div key={d} style={{textAlign:"center",fontSize:11,color:"var(--mid)",fontWeight:500,padding:"3px 0",fontFamily:"Jost"}}>{d}</div>)}
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:3}}>
                      {Array.from({length:fd}).map((_,i)=><div key={`e${i}`}/>)}
                      {Array.from({length:dim}).map((_,i)=>{
                        const day=i+1;
                        const ds=`${cy}-${String(cm+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
                        const d=new Date(cy,cm,day);
                        const past=d<today;
                        const dn=DAYS_ES[d.getDay()];
                        const cfg=(dateOverrides&&dateOverrides[ds])?dateOverrides[ds]:schedule[dn];
                        const open=cfg?.open;
                        const isSel=ds===date, isToday=d.getTime()===today.getTime();
                        return (
                          <div key={day} className={`cal-day ${(past||!open)?"off":"avail"} ${isSel?"sel":""} ${isToday&&!isSel?"tod":""}`}
                            onClick={()=>!past&&open&&(setDate(ds),setTime(""))}>
                            {day}
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
              {date&&(
                <div className="fadeIn">
                  <p style={{fontSize:12,letterSpacing:1.5,textTransform:"uppercase",color:"var(--mid)",marginBottom:8,fontFamily:"Jost"}}>
                    Horarios · <span style={{color:"var(--rose)"}}>{fmtDate(date)}</span>
                  </p>
                  <p style={{fontSize:11,color:"var(--mid)",marginBottom:10,fontFamily:"Jost"}}>Duración: <strong>{service.duration} min</strong> — solo se muestran horarios disponibles</p>
                  {slots.length===0
                    ?<p style={{color:"var(--mid)",fontSize:14,textAlign:"center",padding:"18px 0",fontFamily:"Jost"}}>Sin disponibilidad este día</p>
                    :<div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:6}}>
                      {slots.map(s=>(
                        <div key={s.time} className={`tslot ${!s.available?"tunavail":time===s.time?"tsel":""}`} onClick={()=>s.available&&setTime(s.time)}>{s.time}</div>
                      ))}
                    </div>
                  }
                </div>
              )}
              <div style={{marginTop:22,display:"flex",justifyContent:"flex-end"}}>
                <button className="btn-primary" disabled={!date||!time} onClick={()=>setStep(2)}>Continuar →</button>
              </div>
            </div>
          )}

          {step===2&&(
            <div className="fadeIn">
              <div style={{background:"var(--blush)",borderRadius:14,padding:"12px 16px",marginBottom:18,display:"flex",gap:20,flexWrap:"wrap"}}>
                {[["Fecha",fmtDate(date)],["Hora",time],["Duración",`${service.duration} min`],["Precio",clp(service.price)]].map(([l,v])=>(
                  <div key={l}><span style={{fontSize:11,color:"var(--mid)",display:"block",fontFamily:"Jost"}}>{l}</span><strong style={{fontSize:13,color:l==="Precio"?"var(--rose)":undefined,fontFamily:"Jost"}}>{v}</strong></div>
                ))}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
                {[["name","Nombre","María"],["lastname","Apellido","García"]].map(([k,l,p])=>(
                  <div key={k}>
                    <label className="pub-label">{l}</label>
                    <input className="pub-input" placeholder={p} value={form[k]} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))}/>
                    {err[k]&&<span style={{fontSize:11,color:"var(--rose)",display:"block",marginTop:3}}>{err[k]}</span>}
                  </div>
                ))}
              </div>
              <div style={{marginTop:14}}>
                <label className="pub-label">Email</label>
                <input className="pub-input" type="email" placeholder="nombre@gmail.com" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))}/>
                {err.email&&<span style={{fontSize:11,color:"var(--rose)",display:"block",marginTop:3}}>{err.email}</span>}
                <p style={{fontSize:11,color:"var(--mid)",marginTop:4,fontFamily:"Jost"}}>Recibirás confirmación en este correo</p>
              </div>
              <div style={{marginTop:14}}>
                <label className="pub-label">Teléfono</label>
                <input className="pub-input" placeholder="+56 9 0000 0000" value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))}/>
                {err.phone&&<span style={{fontSize:11,color:"var(--rose)",display:"block",marginTop:3}}>{err.phone}</span>}
              </div>
              <div style={{marginTop:14}}>
                <label className="pub-label">Comentario (opcional)</label>
                <textarea className="pub-input" rows={3} placeholder="Alergias, preferencias..." value={form.comment} onChange={e=>setForm(f=>({...f,comment:e.target.value}))} style={{resize:"none"}}/>
              </div>
              {dep&&(
                <div style={{marginTop:14,padding:"12px 16px",background:"var(--blush)",borderRadius:12,borderLeft:"3px solid var(--rose)"}}>
                  <p style={{fontSize:13,fontFamily:"Jost"}}>💳 Abono requerido: <strong style={{color:"var(--rose)"}}>{clp(dep)}</strong> — el pago online estará disponible próximamente.</p>
                </div>
              )}
              <div style={{marginTop:22,display:"flex",justifyContent:"space-between"}}>
                <button className="btn-ghost" onClick={()=>setStep(1)}>← Atrás</button>
                <button className="btn-primary" onClick={()=>{if(validate())setStep(3);}}>Revisar →</button>
              </div>
            </div>
          )}

          {step===3&&(
            <div className="fadeIn">
              <h3 style={{fontSize:22,fontWeight:400,marginBottom:18}}>Confirma tu reserva</h3>
              <div style={{background:"var(--cream)",borderRadius:18,padding:20,border:"1px solid var(--beige)"}}>
                <div style={{display:"flex",gap:14,marginBottom:16}}>
                  <img src={service.image} alt="" style={{width:68,height:68,borderRadius:12,objectFit:"cover"}}/>
                  <div>
                    <h4 style={{fontSize:19,fontWeight:500,marginBottom:3}}>{service.name}</h4>
                    <p style={{color:"var(--mid)",fontSize:14,fontFamily:"Jost"}}>{service.duration} min · <span style={{color:"var(--rose)",fontWeight:600}}>{clp(service.price)}</span></p>
                  </div>
                </div>
                <div style={{height:1,background:"var(--beige)",margin:"12px 0"}}/>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                  {[["Fecha",fmtDate(date)],["Hora",`${time} (${service.duration} min)`],["Nombre",`${form.name} ${form.lastname}`],["Email",form.email],["Teléfono",form.phone]].map(([l,v])=>(
                    <div key={l}><span style={{fontSize:10,color:"var(--mid)",display:"block",marginBottom:2,letterSpacing:1,fontFamily:"Jost"}}>{l.toUpperCase()}</span><span style={{fontSize:13,fontWeight:500,fontFamily:"Jost"}}>{v}</span></div>
                  ))}
                </div>
              </div>
              <div style={{marginTop:16,padding:"12px 16px",background:"var(--blush)",borderRadius:12}}>
                <p style={{fontSize:12,color:"var(--mid)",fontFamily:"Jost"}}>📧 Próximamente recibirás un correo con la confirmación de tu reserva.</p>
              </div>
              <div style={{marginTop:22,display:"flex",justifyContent:"space-between"}}>
                <button className="btn-ghost" onClick={()=>setStep(2)}>← Atrás</button>
                <button className="btn-primary" onClick={confirm}>Confirmar cita ✓</button>
              </div>
            </div>
          )}

          {step===4&&(
            <div className="fadeIn" style={{textAlign:"center",padding:"20px 0 8px"}}>
              <div style={{width:72,height:72,borderRadius:"50%",background:"var(--btn-grad)",margin:"0 auto 20px",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff"}}>
                <Ic n="check" s={30}/>
              </div>
              <h2 style={{fontSize:30,fontWeight:300,marginBottom:10}}>¡Reserva realizada!</h2>
              <p style={{color:"var(--mid)",fontSize:15,lineHeight:1.65,marginBottom:6,fontFamily:"Jost"}}>
                Tu solicitud para <strong>{service.name}</strong> fue recibida.<br/>Pronto te confirmaremos tu cita.
              </p>
              <p style={{color:"var(--mid)",fontSize:13,marginBottom:28,fontFamily:"Jost"}}>{fmtDate(date)} · {time} · {service.duration} min</p>
              <button className="btn-primary" onClick={onClose}>Cerrar</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// SERVICE CARD
// ═══════════════════════════════════════════════════════════════
function SvcCard({ service, onBook }) {
  return (
    <div className="pub-card fadeUp" style={{display:"flex",flexDirection:"column"}}>
      <div style={{position:"relative",paddingTop:"60%",overflow:"hidden"}}>
        <img src={service.image} alt={service.name} style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover",transition:"transform 0.5s"}}
          onMouseEnter={e=>e.target.style.transform="scale(1.06)"}
          onMouseLeave={e=>e.target.style.transform="scale(1)"}/>
        <div style={{position:"absolute",top:14,right:14,background:"rgba(255,255,255,0.95)",borderRadius:50,padding:"5px 14px",fontSize:14,fontWeight:700,color:"var(--rose)",backdropFilter:"blur(8px)",fontFamily:"Jost"}}>
          {clp(service.price)}
        </div>
      </div>
      <div style={{padding:"22px 24px",display:"flex",flexDirection:"column",flex:1}}>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
          <h3 style={{fontSize:21,fontWeight:500,flex:1}}>{service.name}</h3>
          <span style={{display:"flex",alignItems:"center",gap:4,color:"var(--mid)",fontSize:12,whiteSpace:"nowrap",fontFamily:"Jost"}}>
            <Ic n="clock" s={13}/>{service.duration} min
          </span>
        </div>
        <p style={{color:"var(--mid)",fontSize:14,lineHeight:1.65,flex:1,marginBottom:18,fontFamily:"Jost"}}>{service.description}</p>
        {service.depositType!=="none"&&<p style={{fontSize:12,color:"var(--mid)",marginBottom:14,fontFamily:"Jost"}}>Abono: {service.depositType==="percentage"?`${service.depositValue}%`:clp(service.depositValue)}</p>}
        <button className="btn-primary" onClick={()=>onBook(service)} style={{width:"100%"}}>Reservar cita</button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// PUBLIC PAGE
// ═══════════════════════════════════════════════════════════════
function PublicPage({ services, bookings, setBookings, schedule, dateOverrides, enabledMonths, settings, palette, onAdmin }) {
  const [bSvc,setBSvc] = useState(null);
  const svcRef = useRef(null);

  const Logo = () => (
    settings.logoImage
      ? <img src={settings.logoImage} alt={settings.siteName} style={{height:40,objectFit:"contain"}}/>
      : <div style={{fontFamily:"Cormorant Garamond",fontSize:22,fontWeight:500,letterSpacing:2,color:"var(--dark)"}}>
          <span style={{color:"var(--rose)"}}>◈</span> {settings.siteName}
        </div>
  );

  return (
    <div>
      {/* NAV — only logo + "Ingresar" */}
      <nav style={{position:"fixed",top:0,left:0,right:0,zIndex:200,padding:"18px 40px",display:"flex",alignItems:"center",justifyContent:"space-between",background:"var(--nav-bg)",backdropFilter:"blur(20px)",borderBottom:"1px solid rgba(0,0,0,0.06)"}}>
        <Logo/>
        <button onClick={onAdmin} style={{display:"flex",alignItems:"center",gap:8,background:"transparent",border:`1.5px solid var(--rose)`,color:"var(--rose)",borderRadius:50,padding:"9px 22px",cursor:"pointer",fontSize:13,fontWeight:500,letterSpacing:1.5,textTransform:"uppercase",fontFamily:"Jost",transition:"all 0.3s"}}
          onMouseEnter={e=>{e.currentTarget.style.background="var(--rose)";e.currentTarget.style.color="#fff";}}
          onMouseLeave={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.color="var(--rose)";}}>
          <Ic n="lock" s={14}/> Ingresar
        </button>
      </nav>

      {/* HERO */}
      <div style={{minHeight:"100vh",display:"flex",alignItems:"center",position:"relative",overflow:"hidden",paddingTop:80}}>
        <div style={{position:"absolute",inset:0,background:"url(https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1800&q=80) center/cover no-repeat"}}/>
        <div style={{position:"absolute",inset:0,background:`linear-gradient(105deg,${palette.heroOverlay} 0%,${palette.heroOverlay.replace("0.97","0.85")} 50%,${palette.heroOverlay.replace("0.97","0.25")} 100%)`}}/>
        <div style={{position:"absolute",top:"15%",right:"12%",width:320,height:320,borderRadius:"50%",border:"1px solid rgba(0,0,0,0.07)",pointerEvents:"none"}}/>
        <div style={{position:"relative",maxWidth:700,padding:"0 60px"}}>
          <p className="fadeUp" style={{fontSize:12,letterSpacing:4,textTransform:"uppercase",color:"var(--rose)",marginBottom:20,animationDelay:"0.1s",fontFamily:"Jost"}}>Centro de Estética Premium</p>
          <h1 className="fadeUp" style={{fontSize:"clamp(52px,7vw,86px)",fontWeight:300,lineHeight:1.05,color:"var(--dark)",marginBottom:24,animationDelay:"0.2s"}}>
            {settings.tagline.includes(",")?(
              <>{settings.tagline.split(",")[0]},<br/><em style={{color:"var(--rose)"}}>{settings.tagline.split(",")[1]?.trim()}</em></>
            ):(
              <em style={{color:"var(--rose)"}}>{settings.tagline}</em>
            )}
          </h1>
          <p className="fadeUp" style={{fontSize:18,color:"var(--mid)",lineHeight:1.7,maxWidth:460,marginBottom:40,fontWeight:300,animationDelay:"0.35s",fontFamily:"Jost"}}>
            Tratamientos exclusivos diseñados para realzar tu bienestar. Reserva tu momento.
          </p>
          <div className="fadeUp" style={{display:"flex",gap:16,flexWrap:"wrap",animationDelay:"0.5s"}}>
            <button className="btn-primary" onClick={()=>svcRef.current?.scrollIntoView({behavior:"smooth"})}>Reservar cita</button>
            <button className="btn-outline" onClick={()=>svcRef.current?.scrollIntoView({behavior:"smooth"})}>Ver servicios</button>
          </div>
          <div className="fadeUp" style={{display:"flex",gap:40,marginTop:56,animationDelay:"0.65s"}}>
            {[["8+","Años de experiencia"],["2.400+","Clientas satisfechas"],["100%","Productos premium"]].map(([n,l])=>(
              <div key={n}>
                <div style={{fontFamily:"Cormorant Garamond",fontSize:32,fontWeight:500,color:"var(--rose)"}}>{n}</div>
                <div style={{fontSize:12,color:"var(--mid)",fontFamily:"Jost"}}>{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SERVICES */}
      <div ref={svcRef} style={{padding:"96px 60px",maxWidth:1200,margin:"0 auto"}}>
        <div style={{textAlign:"center",marginBottom:60}}>
          <p style={{fontSize:11,letterSpacing:3,textTransform:"uppercase",color:"var(--rose)",marginBottom:16,fontFamily:"Jost"}}>Nuestros tratamientos</p>
          <h2 style={{fontSize:"clamp(36px,5vw,56px)",fontWeight:300,color:"var(--dark)",lineHeight:1.1}}>Servicios exclusivos</h2>
          <div style={{width:60,height:1.5,background:"var(--rose-light)",margin:"22px auto 0"}}/>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))",gap:26}}>
          {services.filter(s=>s.active).map((s,i)=>(
            <div key={s.id} style={{animationDelay:`${i*0.1}s`}}><SvcCard service={s} onBook={setBSvc}/></div>
          ))}
        </div>
      </div>

      {/* DARK SECTION */}
      <div style={{background:"var(--dark-section)",padding:"80px 60px",color:"#fff"}}>
        <div style={{maxWidth:1100,margin:"0 auto",display:"grid",gridTemplateColumns:"1fr 1fr",gap:80,alignItems:"center"}}>
          <div>
            <p style={{fontSize:11,letterSpacing:3,color:"var(--rose-light)",marginBottom:16,textTransform:"uppercase",fontFamily:"Jost"}}>¿Por qué elegirnos?</p>
            <h2 style={{fontSize:"clamp(36px,4vw,52px)",fontWeight:300,color:"#fff",marginBottom:32,lineHeight:1.1}}>La experiencia<br/><em style={{color:"var(--rose-light)"}}>que mereces</em></h2>
            {[["Profesionales certificadas","Formación internacional y años de experiencia."],["Productos de lujo","Exclusivamente marcas premium y cosméticos de alta gama."],["Ambiente exclusivo","Diseñado para tu bienestar total."]].map(([t,d])=>(
              <div key={t} style={{display:"flex",gap:16,marginBottom:22}}>
                <div style={{width:8,height:8,borderRadius:"50%",background:"var(--rose)",marginTop:6,flexShrink:0}}/>
                <div>
                  <h4 style={{fontSize:17,fontWeight:500,marginBottom:4,fontFamily:"Cormorant Garamond"}}>{t}</h4>
                  <p style={{fontSize:14,color:"rgba(255,255,255,0.55)",lineHeight:1.6,fontFamily:"Jost"}}>{d}</p>
                </div>
              </div>
            ))}
          </div>
          <div style={{position:"relative"}}>
            <img src="https://images.unsplash.com/photo-1515377905703-c4788e51af15?w=700&q=80" alt="" style={{width:"100%",borderRadius:24,objectFit:"cover",aspectRatio:"4/5"}}/>
            <div style={{position:"absolute",bottom:24,left:24,background:"rgba(255,255,255,0.12)",backdropFilter:"blur(16px)",borderRadius:16,padding:"13px 20px",border:"1px solid rgba(255,255,255,0.2)"}}>
              {[...Array(5)].map((_,i)=><span key={i} style={{color:"#FFD700"}}>★</span>)}
              <span style={{color:"#fff",fontSize:14,marginLeft:6,fontFamily:"Jost"}}>4.9 / 5 · Google</span>
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div style={{background:"var(--footer-bg)",padding:"60px"}}>
        <div style={{maxWidth:1100,margin:"0 auto",display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:40}}>
          <div>
            {settings.logoImage
              ? <img src={settings.logoImage} alt={settings.siteName} style={{height:48,objectFit:"contain",marginBottom:12}}/>
              : <div style={{fontFamily:"Cormorant Garamond",fontSize:24,fontWeight:500,marginBottom:14}}><span style={{color:"var(--rose)"}}>◈</span> {settings.siteName}</div>
            }
            <p style={{fontSize:14,color:"var(--mid)",lineHeight:1.7,fontFamily:"Jost"}}>Tu centro de confianza para el cuidado y la belleza.</p>
          </div>
          <div>
            <h4 style={{fontSize:12,letterSpacing:2,textTransform:"uppercase",color:"var(--mid)",marginBottom:18,fontFamily:"Jost"}}>Contacto</h4>
            {[["map","Santiago, Chile"],["phone",settings.wspNumber||"+56 9 0000 0000"],["mail","hola@elisebeaute.cl"]].map(([ic,text])=>(
              <div key={text} style={{display:"flex",alignItems:"center",gap:10,marginBottom:11,fontSize:14,color:"var(--mid)",fontFamily:"Jost"}}>
                <span style={{color:"var(--rose)"}}><Ic n={ic} s={13}/></span>{text}
              </div>
            ))}
          </div>
          <div>
            <h4 style={{fontSize:12,letterSpacing:2,textTransform:"uppercase",color:"var(--mid)",marginBottom:18,fontFamily:"Jost"}}>Horario</h4>
            {[["Lun – Vie","09:00 – 18:00"],["Sábado","10:00 – 15:00"],["Domingo","Cerrado"]].map(([d,h])=>(
              <div key={d} style={{display:"flex",justifyContent:"space-between",marginBottom:9,fontSize:14,color:"var(--mid)",fontFamily:"Jost"}}>
                <span>{d}</span><span style={{fontWeight:500}}>{h}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{textAlign:"center",marginTop:44,color:"var(--mid)",fontSize:12,fontFamily:"Jost"}}>© 2025 {settings.siteName} · Todos los derechos reservados</div>
      </div>

      <WspBtn number={settings.wspNumber}/>
      {bSvc&&<BookingModal service={bSvc} onClose={()=>setBSvc(null)} bookings={bookings} setBookings={setBookings} schedule={schedule} dateOverrides={dateOverrides} enabledMonths={enabledMonths} palette={palette}/>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// ADMIN LOGIN
// ═══════════════════════════════════════════════════════════════
function AdminLogin({ onLogin, onBack }) {
  const [e,setE]=useState(""), [p,setP]=useState(""), [err,setErr]=useState("");
  const login=()=>{ if(e==="admin@elise.cl"&&p==="admin123") onLogin(); else setErr("Credenciales incorrectas. Demo: admin@elise.cl / admin123"); };
  return (
    <div style={{minHeight:"100vh",background:"#EEF2FF",display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div className="scaleIn" style={{background:"#fff",border:"1px solid #E2E6EF",borderRadius:20,padding:"44px 36px",maxWidth:400,width:"100%",boxShadow:"0 8px 40px rgba(79,70,229,0.1)"}}>
        <div style={{textAlign:"center",marginBottom:32}}>
          <div style={{width:52,height:52,background:"#4F46E5",borderRadius:14,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 16px"}}>
            <Ic n="scissors" s={24} c="#fff"/>
          </div>
          <div style={{fontFamily:"Cormorant Garamond",fontSize:24,fontWeight:500,color:"#1A1F36",marginBottom:4}}>Élise Beauté</div>
          <p style={{fontSize:11,color:"#6B7280",letterSpacing:2,fontFamily:"Inter"}}>PANEL DE ADMINISTRACIÓN</p>
        </div>
        <div style={{marginBottom:14}}><label className="adm-label">Email</label><input className="adm-input" type="email" placeholder="admin@elise.cl" value={e} onChange={ev=>setE(ev.target.value)}/></div>
        <div style={{marginBottom:20}}><label className="adm-label">Contraseña</label><input className="adm-input" type="password" placeholder="••••••••" value={p} onChange={ev=>setP(ev.target.value)} onKeyDown={ev=>ev.key==="Enter"&&login()}/></div>
        {err&&<p style={{fontSize:12,color:"#DC2626",marginBottom:14,textAlign:"center",fontFamily:"Inter"}}>{err}</p>}
        <button className="ab ab-p" style={{width:"100%",justifyContent:"center",padding:"12px",fontSize:14}} onClick={login}>Acceder al panel</button>
        <button onClick={onBack} style={{width:"100%",marginTop:10,background:"transparent",border:"none",color:"#6B7280",fontSize:13,cursor:"pointer",fontFamily:"Inter"}}>← Volver al sitio</button>
        <p style={{textAlign:"center",marginTop:14,fontSize:11,color:"#9CA3AF",fontFamily:"Inter"}}>Demo: admin@elise.cl / admin123</p>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// ADMIN CALENDAR VIEWS
// ═══════════════════════════════════════════════════════════════
function AdminCalendar({ bookings }) {
  const [view,setView] = useState("month");
  const [curDate,setCurDate] = useState(new Date());
  const [selDay,setSelDay] = useState(null);

  const getFor=(ds)=>bookings.filter(b=>b.date===ds);
  const ec=(s)=>s==="confirmed"?"bk-evt-c":s==="pending"?"bk-evt-p":"bk-evt-x";

  const MonthView=()=>{
    const yr=curDate.getFullYear(),mo=curDate.getMonth();
    const dim=new Date(yr,mo+1,0).getDate(), fd=new Date(yr,mo,1).getDay();
    const now=new Date(); now.setHours(0,0,0,0);
    return (
      <div>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
          <button className="ab ab-g" style={{padding:"6px 12px"}} onClick={()=>setCurDate(new Date(yr,mo-1,1))}>‹</button>
          <span style={{fontFamily:"Inter",fontSize:15,fontWeight:700,color:"var(--a-text)"}}>{MONTHS[mo]} {yr}</span>
          <button className="ab ab-g" style={{padding:"6px 12px"}} onClick={()=>setCurDate(new Date(yr,mo+1,1))}>›</button>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:3,marginBottom:4}}>
          {["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"].map(d=><div key={d} style={{textAlign:"center",fontSize:11,color:"var(--a-muted)",fontWeight:700,padding:"5px 0",fontFamily:"Inter"}}>{d}</div>)}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:4}}>
          {Array.from({length:fd}).map((_,i)=><div key={`e${i}`} style={{minHeight:70}}/>)}
          {Array.from({length:dim}).map((_,i)=>{
            const day=i+1, ds=`${yr}-${String(mo+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
            const d=new Date(yr,mo,day), isToday=d.getTime()===now.getTime(), isSel=selDay===ds;
            const evts=getFor(ds);
            return (
              <div key={day} className={`bk-adm-day ${isToday?"bk-today":""} ${isSel?"bk-sel":""}`} onClick={()=>setSelDay(isSel?null:ds)}>
                <div style={{fontSize:12,fontWeight:isToday?700:500,color:isToday?"var(--a-accent)":"var(--a-text)",fontFamily:"Inter",marginBottom:3}}>{day}</div>
                {evts.slice(0,2).map(b=><div key={b.id} className={`bk-evt ${ec(b.status)}`}>{b.time} {b.service.split(" ")[0]}</div>)}
                {evts.length>2&&<div style={{fontSize:9,color:"var(--a-muted)",marginTop:2,fontFamily:"Inter"}}>+{evts.length-2}</div>}
              </div>
            );
          })}
        </div>
        {selDay&&(
          <div style={{marginTop:16,padding:"18px",background:"#EFF6FF",borderRadius:12,border:"1px solid #BFDBFE"}}>
            <p style={{fontSize:13,fontWeight:700,color:"var(--a-blue)",marginBottom:12,fontFamily:"Inter"}}>{fmtDate(selDay)}</p>
            {getFor(selDay).length===0
              ?<p style={{fontSize:13,color:"var(--a-muted)",fontFamily:"Inter"}}>Sin reservas este día</p>
              :getFor(selDay).map(b=>(
                <div key={b.id} style={{display:"flex",gap:12,padding:"10px 0",borderBottom:"1px solid #DBEAFE",alignItems:"center"}}>
                  <div style={{width:38,height:38,borderRadius:"50%",background:"var(--a-accent)",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:11,fontWeight:700,fontFamily:"Inter",flexShrink:0}}>{b.time}</div>
                  <div style={{flex:1}}>
                    <div style={{fontSize:13,fontWeight:700,color:"var(--a-text)",fontFamily:"Inter"}}>{b.service}</div>
                    <div style={{fontSize:12,color:"var(--a-muted)",fontFamily:"Inter"}}>{b.client} · {b.duration} min</div>
                  </div>
                  <span className={`badge ${b.status==="confirmed"?"bg":b.status==="pending"?"by":"br"}`}>
                    {b.status==="confirmed"?"Confirmada":b.status==="pending"?"Pendiente":"Cancelada"}
                  </span>
                </div>
              ))
            }
          </div>
        )}
      </div>
    );
  };

  const WeekView=()=>{
    const sw=new Date(curDate); sw.setDate(curDate.getDate()-curDate.getDay());
    const days=Array.from({length:7},(_,i)=>{const d=new Date(sw);d.setDate(sw.getDate()+i);return d;});
    const now=new Date(); now.setHours(0,0,0,0);
    const wdN=["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];
    return (
      <div>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
          <button className="ab ab-g" style={{padding:"6px 12px"}} onClick={()=>{const d=new Date(curDate);d.setDate(d.getDate()-7);setCurDate(d);}}>‹ Anterior</button>
          <span style={{fontFamily:"Inter",fontSize:14,fontWeight:700,color:"var(--a-text)"}}>
            {days[0].getDate()} {MONTHS_S[days[0].getMonth()]} — {days[6].getDate()} {MONTHS_S[days[6].getMonth()]} {days[6].getFullYear()}
          </span>
          <button className="ab ab-g" style={{padding:"6px 12px"}} onClick={()=>{const d=new Date(curDate);d.setDate(d.getDate()+7);setCurDate(d);}}>Siguiente ›</button>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:6}}>
          {days.map((d,i)=>{
            const ds=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
            const isToday=d.getTime()===now.getTime();
            const evts=getFor(ds);
            return (
              <div key={i} style={{background:isToday?"#EEF2FF":"#fff",border:`${isToday?"2":"1"}px solid ${isToday?"var(--a-accent)":"var(--a-border)"}`,borderRadius:10,padding:"10px 8px",minHeight:110}}>
                <div style={{fontSize:10,fontWeight:700,color:"var(--a-muted)",textTransform:"uppercase",fontFamily:"Inter",marginBottom:3}}>{wdN[i]}</div>
                <div style={{fontSize:18,fontWeight:isToday?700:400,color:isToday?"var(--a-accent)":"var(--a-text)",fontFamily:"Inter",marginBottom:8}}>{d.getDate()}</div>
                {evts.map(b=><div key={b.id} className={`bk-evt ${ec(b.status)}`} style={{marginBottom:3}}>{b.time} {b.service.split(" ")[0]}</div>)}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const DayView=()=>{
    const ds=`${curDate.getFullYear()}-${String(curDate.getMonth()+1).padStart(2,"0")}-${String(curDate.getDate()).padStart(2,"0")}`;
    const evts=getFor(ds);
    const now=new Date(); now.setHours(0,0,0,0);
    const isToday=curDate.getTime()===now.getTime();
    const hours=Array.from({length:11},(_,i)=>i+8);
    return (
      <div>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
          <button className="ab ab-g" style={{padding:"6px 12px"}} onClick={()=>{const d=new Date(curDate);d.setDate(d.getDate()-1);setCurDate(d);}}>‹ Anterior</button>
          <span style={{fontFamily:"Inter",fontSize:14,fontWeight:700,color:"var(--a-text)"}}>
            {isToday?"Hoy · ":""}{curDate.toLocaleDateString("es-CL",{weekday:"long",day:"numeric",month:"long"})}
          </span>
          <button className="ab ab-g" style={{padding:"6px 12px"}} onClick={()=>{const d=new Date(curDate);d.setDate(d.getDate()+1);setCurDate(d);}}>Siguiente ›</button>
        </div>
        {evts.length===0?(
          <div style={{textAlign:"center",padding:"40px 0",color:"var(--a-muted)",fontFamily:"Inter",fontSize:14}}>Sin reservas este día</div>
        ):(
          <div style={{border:"1px solid var(--a-border)",borderRadius:12,overflow:"hidden"}}>
            {hours.map(h=>{
              const t1=`${String(h).padStart(2,"0")}:00`, t2=`${String(h).padStart(2,"0")}:30`;
              const e1=evts.filter(b=>b.time===t1), e2=evts.filter(b=>b.time===t2);
              return (
                <div key={h} style={{display:"flex",borderBottom:"1px solid var(--a-border)"}}>
                  <div style={{width:56,fontSize:11,color:"var(--a-muted)",padding:"10px 8px",flexShrink:0,fontFamily:"Inter",fontWeight:600,borderRight:"1px solid var(--a-border)",background:"var(--a-surface2)"}}>{t1}</div>
                  <div style={{flex:1,padding:"4px 8px"}}>
                    {[...e1,...e2].map(b=>(
                      <div key={b.id} style={{background:b.status==="confirmed"?"#D1FAE5":b.status==="pending"?"#FEF3C7":"#FEE2E2",border:`1px solid ${b.status==="confirmed"?"#A7F3D0":b.status==="pending"?"#FDE68A":"#FECACA"}`,borderRadius:8,padding:"8px 12px",marginBottom:4}}>
                        <div style={{fontSize:13,fontWeight:700,color:"var(--a-text)",fontFamily:"Inter"}}>{b.time} · {b.service}</div>
                        <div style={{fontSize:11,color:"var(--a-muted)",fontFamily:"Inter"}}>{b.client} · {b.phone} · {b.duration} min</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="adm-card" style={{padding:"22px 24px"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20}}>
        <h3 style={{fontSize:16,fontWeight:700,color:"var(--a-text)",fontFamily:"Inter"}}>Vista de calendario</h3>
        <div style={{display:"flex",gap:6}}>
          {[["month","Mensual"],["week","Semanal"],["day","Diaria"]].map(([v,l])=>(
            <button key={v} className={`view-tab ${view===v?"active":""}`} onClick={()=>setView(v)}>{l}</button>
          ))}
        </div>
      </div>
      {view==="month"&&<MonthView/>}
      {view==="week"&&<WeekView/>}
      {view==="day"&&<DayView/>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// MANUAL BOOKING FORM (admin creates booking manually)
// ═══════════════════════════════════════════════════════════════
function ManualBookingForm({ services, bookings, setBookings, schedule, dateOverrides, onClose, showToast }) {
  const [form, setForm] = useState({ client:"", email:"", phone:"", service:"", date:"", time:"", comment:"", status:"confirmed" });
  const [err, setErr]   = useState({});
  const today = new Date(); today.setHours(0,0,0,0);
  const [cy,setCy]=useState(new Date().getFullYear());
  const [cm,setCm]=useState(new Date().getMonth());
  const dim=new Date(cy,cm+1,0).getDate(), fd=new Date(cy,cm,1).getDay();

  const selSvc = services.find(s=>s.name===form.service);
  const slots  = form.date && selSvc ? genSlots(schedule, dateOverrides, form.date, bookings, selSvc.duration) : [];

  const validate=()=>{
    const e={};
    if(!form.client.trim()) e.client="Requerido";
    if(!form.service) e.service="Requerido";
    if(!form.date) e.date="Requerido";
    if(!form.time) e.time="Requerido";
    setErr(e); return Object.keys(e).length===0;
  };

  const save=()=>{
    if(!validate()) return;
    setBookings(p=>[...p,{
      id:Date.now(), client:form.client, email:form.email||"—", phone:form.phone||"—",
      service:form.service, date:form.date, time:form.time,
      duration:selSvc?.duration||60, status:form.status, comment:form.comment, seen:true,
    }]);
    showToast("✅ Reserva registrada manualmente");
    onClose();
  };

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.45)",backdropFilter:"blur(4px)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div className="scaleIn" style={{background:"#fff",border:"1px solid var(--a-border)",borderRadius:18,padding:"30px",maxWidth:620,width:"100%",maxHeight:"92vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(0,0,0,0.15)"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:22}}>
          <div>
            <h2 style={{fontSize:20,fontWeight:700,color:"var(--a-text)",fontFamily:"Inter"}}>Registrar reserva manual</h2>
            <p style={{fontSize:12,color:"var(--a-muted)",fontFamily:"Inter",marginTop:2}}>Para reservas tomadas por teléfono o WhatsApp</p>
          </div>
          <button onClick={onClose} style={{background:"var(--a-bg)",border:"1px solid var(--a-border)",color:"var(--a-muted)",width:34,height:34,borderRadius:"50%",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="x" s={14}/></button>
        </div>

        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:14}}>
          <div>
            <label className="adm-label">Nombre completo *</label>
            <input className="adm-input" placeholder="María García" value={form.client} onChange={e=>setForm(f=>({...f,client:e.target.value}))}/>
            {err.client&&<p style={{fontSize:11,color:"var(--a-red)",marginTop:3,fontFamily:"Inter"}}>{err.client}</p>}
          </div>
          <div>
            <label className="adm-label">Teléfono</label>
            <input className="adm-input" placeholder="+56 9 0000 0000" value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))}/>
          </div>
        </div>
        <div style={{marginBottom:14}}>
          <label className="adm-label">Email</label>
          <input className="adm-input" placeholder="email@ejemplo.com (opcional)" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))}/>
        </div>
        <div style={{marginBottom:14}}>
          <label className="adm-label">Servicio *</label>
          <select className="adm-input" value={form.service} onChange={e=>setForm(f=>({...f,service:e.target.value,time:""}))}>
            <option value="">— Seleccionar servicio —</option>
            {services.filter(s=>s.active).map(s=><option key={s.id} value={s.name}>{s.name} ({s.duration} min · {clp(s.price)})</option>)}
          </select>
          {err.service&&<p style={{fontSize:11,color:"var(--a-red)",marginTop:3,fontFamily:"Inter"}}>{err.service}</p>}
        </div>

        {/* Calendar */}
        <div style={{marginBottom:14}}>
          <label className="adm-label">Fecha *</label>
          <div style={{border:"1.5px solid var(--a-border2)",borderRadius:10,padding:"14px"}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
              <button className="ab ab-g" style={{padding:"5px 10px"}} onClick={()=>{if(cm===0){setCm(11);setCy(y=>y-1);}else setCm(m=>m-1);}}>‹</button>
              <span style={{fontFamily:"Inter",fontSize:13,fontWeight:700,color:"var(--a-text)"}}>{MONTHS[cm]} {cy}</span>
              <button className="ab ab-g" style={{padding:"5px 10px"}} onClick={()=>{if(cm===11){setCm(0);setCy(y=>y+1);}else setCm(m=>m+1);}}>›</button>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:2,marginBottom:6}}>
              {["Do","Lu","Ma","Mi","Ju","Vi","Sá"].map(d=><div key={d} style={{textAlign:"center",fontSize:10,color:"var(--a-muted)",fontWeight:700,padding:"2px 0",fontFamily:"Inter"}}>{d}</div>)}
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:2}}>
              {Array.from({length:fd}).map((_,i)=><div key={`e${i}`}/>)}
              {Array.from({length:dim}).map((_,i)=>{
                const day=i+1;
                const ds=`${cy}-${String(cm+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
                const d=new Date(cy,cm,day);
                const past=d<today;
                const dn=DAYS_ES[d.getDay()];
                const cfg=(dateOverrides&&dateOverrides[ds])?dateOverrides[ds]:schedule[dn];
                const open=cfg?.open;
                const isSel=form.date===ds;
                const isToday=d.getTime()===today.getTime();
                return (
                  <div key={day} onClick={()=>!past&&open&&setForm(f=>({...f,date:ds,time:""}))}
                    style={{aspectRatio:"1",borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,cursor:(past||!open)?"default":"pointer",fontFamily:"Inter",fontWeight:500,
                      background:isSel?"var(--a-accent)":"transparent",
                      color:isSel?"#fff":(past||!open)?"#D1D5DB":isToday?"var(--a-accent)":"var(--a-text)",
                      border:isToday&&!isSel?"2px solid var(--a-accent)":"none",
                      transition:"all 0.15s",
                    }}
                    onMouseEnter={e=>{if(!past&&open&&!isSel)e.currentTarget.style.background="#EEF2FF";}}
                    onMouseLeave={e=>{if(!isSel)e.currentTarget.style.background="transparent";}}>
                    {day}
                  </div>
                );
              })}
            </div>
          </div>
          {err.date&&<p style={{fontSize:11,color:"var(--a-red)",marginTop:3,fontFamily:"Inter"}}>{err.date}</p>}
        </div>

        {/* Time slots */}
        {form.date&&selSvc&&(
          <div style={{marginBottom:14}}>
            <label className="adm-label">Hora *</label>
            {slots.length===0
              ?<p style={{fontSize:13,color:"var(--a-muted)",fontFamily:"Inter",padding:"10px 0"}}>Sin horarios disponibles este día</p>
              :<div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:6}}>
                {slots.map(s=>(
                  <div key={s.time} onClick={()=>s.available&&setForm(f=>({...f,time:s.time}))}
                    style={{padding:"8px 6px",borderRadius:8,border:`1.5px solid ${form.time===s.time?"var(--a-accent)":s.available?"var(--a-border2)":"#F3F4F6"}`,textAlign:"center",fontSize:12,fontFamily:"Inter",fontWeight:500,cursor:s.available?"pointer":"default",
                      background:form.time===s.time?"var(--a-accent)":"#fff",color:form.time===s.time?"#fff":s.available?"var(--a-text)":"#D1D5DB",
                      opacity:s.available?1:0.4,textDecoration:s.available?"none":"line-through",transition:"all 0.15s",
                    }}>
                    {s.time}
                  </div>
                ))}
              </div>
            }
            {err.time&&<p style={{fontSize:11,color:"var(--a-red)",marginTop:3,fontFamily:"Inter"}}>{err.time}</p>}
          </div>
        )}

        <div style={{marginBottom:14}}>
          <label className="adm-label">Estado inicial</label>
          <select className="adm-input" value={form.status} onChange={e=>setForm(f=>({...f,status:e.target.value}))}>
            <option value="confirmed">Confirmada</option>
            <option value="pending">Pendiente</option>
          </select>
        </div>
        <div style={{marginBottom:14}}>
          <label className="adm-label">Comentario (opcional)</label>
          <textarea className="adm-input" rows={2} placeholder="Notas, alergias, preferencias..." value={form.comment} onChange={e=>setForm(f=>({...f,comment:e.target.value}))} style={{resize:"none"}}/>
        </div>
        <div style={{display:"flex",gap:10,marginTop:20}}>
          <button className="ab ab-g" style={{flex:1,justifyContent:"center"}} onClick={onClose}>Cancelar</button>
          <button className="ab ab-p" style={{flex:2,justifyContent:"center",padding:"11px"}} onClick={save}>Guardar reserva</button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// SCHEDULE SECTION (ADMIN) — dateOverrides per specific date
// ═══════════════════════════════════════════════════════════════
function ScheduleSection({ schedule, setSchedule, dateOverrides, setDateOverrides, enabledMonths, setEnabledMonths, showToast }) {
  const now = new Date();
  const [yr,setYr]=useState(now.getFullYear());
  const [mo,setMo]=useState(now.getMonth());
  const [sel,setSel]=useState(null);   // { dateStr, dayName }
  const [modal,setModal]=useState(false);
  const [ec,setEc]=useState(null);
  const [editMode,setEditMode]=useState("day"); // "day" | "base"

  const dim=new Date(yr,mo+1,0).getDate(), fd=new Date(yr,mo,1).getDay();
  const curKey=`${yr}-${String(mo+1).padStart(2,"0")}`;
  const isAuto=getAllowedMonths([]).includes(curKey);
  const isEnabled=getAllowedMonths(enabledMonths).includes(curKey);
  const wds=["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];

  const toggleMonth=()=>{
    if(isAuto) return;
    setEnabledMonths(p=>p.includes(curKey)?p.filter(m=>m!==curKey):[...p,curKey]);
  };

  // Open edit modal for a SPECIFIC DATE — uses its override or base schedule as starting point
  const openDayEdit=(day)=>{
    const ds=`${yr}-${String(mo+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
    const d=new Date(yr,mo,day);
    const dn=DAYS_ES[d.getDay()];
    const existing=dateOverrides[ds];
    // Start from existing override, or from base schedule for that day name
    const base=existing?{...existing,breaks:[...existing.breaks.map(b=>({...b}))]}:{...schedule[dn],breaks:[...schedule[dn].breaks.map(b=>({...b}))]};
    setSel({dateStr:ds,dayName:dn,day,mode:"day"});
    setEc(base);
    setEditMode("day");
    setModal(true);
  };

  // Open edit for BASE schedule for a day name
  const openBaseEdit=(dn)=>{
    setSel({dateStr:"base",dayName:dn,day:"—",mode:"base"});
    setEc({...schedule[dn],breaks:[...schedule[dn].breaks.map(b=>({...b}))]});
    setEditMode("base");
    setModal(true);
  };

  const saveEdit=()=>{
    if(!sel) return;
    if(editMode==="day") {
      // Save as override for THIS DATE ONLY — does NOT touch base schedule
      setDateOverrides(prev=>({...prev,[sel.dateStr]:{...ec}}));
      showToast(`✅ Horario del ${sel.dateStr} guardado (solo este día)`);
    } else {
      // Save as base schedule for this day name
      setSchedule(s=>({...s,[sel.dayName]:{...ec}}));
      showToast(`✅ Horario base de ${sel.dayName} actualizado`);
    }
    setModal(false);
  };

  const removeOverride=(dateStr)=>{
    setDateOverrides(prev=>{const n={...prev};delete n[dateStr];return n;});
    showToast("Override eliminado — vuelve al horario base");
  };

  return (
    <div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20}}>
        <div>
          <h1 style={{fontSize:24,fontWeight:700,color:"var(--a-text)",fontFamily:"Inter",marginBottom:3}}>Gestión de Horarios</h1>
          <p style={{fontSize:13,color:"var(--a-muted)",fontFamily:"Inter"}}>Clic en un día para editar <strong>solo ese día</strong> sin afectar los demás</p>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          <button className="ab ab-g" onClick={()=>{if(mo===0){setMo(11);setYr(y=>y-1);}else setMo(m=>m-1);}}>‹</button>
          <span style={{fontFamily:"Inter",fontSize:14,fontWeight:700,color:"var(--a-text)",minWidth:130,textAlign:"center"}}>{MONTHS[mo]} {yr}</span>
          <button className="ab ab-g" onClick={()=>{if(mo===11){setMo(0);setYr(y=>y+1);}else setMo(m=>m+1);}}>›</button>
          <button className="ab ab-g" style={{fontSize:12}} onClick={()=>{setMo(now.getMonth());setYr(now.getFullYear());}}>Hoy</button>
        </div>
      </div>

      {/* Month enable */}
      <div style={{marginBottom:18,padding:"14px 18px",background:"#fff",border:`2px solid ${isEnabled?"#A7F3D0":"#E5E7EB"}`,borderRadius:12,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div>
          <div style={{fontSize:14,fontWeight:700,color:"var(--a-text)",fontFamily:"Inter",marginBottom:2}}>
            {MONTHS[mo]} {yr}
            {isAuto&&<span style={{marginLeft:8,fontSize:11,background:"#EEF2FF",color:"var(--a-accent)",padding:"2px 8px",borderRadius:20,fontWeight:700}}>Automático</span>}
          </div>
          <div style={{fontSize:12,color:"var(--a-muted)",fontFamily:"Inter"}}>
            {isAuto?"Habilitado automáticamente (mes actual + 2 siguientes)":isEnabled?"Habilitado manualmente":"Deshabilitado — clientes no pueden reservar"}
          </div>
        </div>
        {!isAuto&&(
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontSize:12,fontWeight:700,fontFamily:"Inter",color:isEnabled?"var(--a-green)":"var(--a-red)"}}>{isEnabled?"Habilitado":"Deshabilitado"}</span>
            <div className={`adm-toggle ${isEnabled?"on":""}`} onClick={toggleMonth}/>
          </div>
        )}
      </div>

      {/* Legend */}
      <div style={{display:"flex",gap:16,marginBottom:12,flexWrap:"wrap"}}>
        {[["#059669","#ECFDF5","Abierto (base)"],["#DC2626","#FEF2F2","Cerrado (base)"],["#D97706","#FFFBEB","Modificado (solo ese día)"],["#4F46E5","#EEF2FF","Seleccionado"],["#059669","transparent","Hoy"]].map(([c,bg,l])=>(
          <div key={l} style={{display:"flex",alignItems:"center",gap:5}}>
            <div style={{width:9,height:9,borderRadius:3,background:bg,border:`1.5px solid ${c}`}}/>
            <span style={{fontSize:11,color:"var(--a-muted)",fontFamily:"Inter"}}>{l}</span>
          </div>
        ))}
      </div>

      {/* Week headers */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:3,marginBottom:3}}>
        {wds.map(d=><div key={d} style={{textAlign:"center",padding:"8px 0",fontSize:11,fontWeight:700,color:"var(--a-muted)",fontFamily:"Inter",textTransform:"uppercase"}}>{d}</div>)}
      </div>

      {/* Calendar */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:3}}>
        {Array.from({length:fd}).map((_,i)=>(
          <div key={`e${i}`} style={{minHeight:84,border:"1px solid var(--a-border)",borderRadius:8,background:"#FAFAFA",opacity:0.4}}/>
        ))}
        {Array.from({length:dim}).map((_,i)=>{
          const day=i+1;
          const ds=`${yr}-${String(mo+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
          const d=new Date(yr,mo,day);
          const dn=DAYS_ES[d.getDay()];
          const hasOverride=!!(dateOverrides&&dateOverrides[ds]);
          const cfg=hasOverride?dateOverrides[ds]:schedule[dn];
          const isToday=d.toDateString()===now.toDateString();
          const isPast=d<new Date(now.toDateString());
          const monthOff=!isEnabled;
          const isSel=sel?.dateStr===ds;
          return (
            <div key={day}
              className={`scal-day ${hasOverride?"scal-override":(!cfg.open?"scal-closed":"")} ${isSel?"scal-sel":""} ${isToday?"scal-today":""} ${isPast?"scal-past":""} ${monthOff&&!isPast?"scal-disabled":""}`}
              title={monthOff?"Mes deshabilitado":hasOverride?"Horario personalizado — clic para editar":"Clic para editar este día"}
              onClick={()=>!isPast&&!monthOff&&openDayEdit(day)}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}>
                <span style={{fontFamily:"Inter",fontSize:13,fontWeight:isToday?700:500,color:isToday?"var(--a-green)":isSel?"var(--a-accent)":monthOff?"#9CA3AF":"var(--a-text)"}}>{day}</span>
                <div style={{display:"flex",gap:3,alignItems:"center"}}>
                  {hasOverride&&<div style={{width:6,height:6,borderRadius:"50%",background:"#D97706"}} title="Modificado"/>}
                  <div style={{width:6,height:6,borderRadius:"50%",background:monthOff?"#D1D5DB":cfg.open?"var(--a-green)":"var(--a-red)"}}/>
                </div>
              </div>
              {!monthOff&&cfg.open&&(
                <div style={{fontSize:9,color:"var(--a-muted)",fontFamily:"Inter",lineHeight:1.6}}>
                  {cfg.start}–{cfg.end}
                  {cfg.breaks.length>0&&<div style={{color:"#D97706",fontSize:9}}>⏸ {cfg.breaks.map(b=>b.start).join(" ")}</div>}
                </div>
              )}
              {!monthOff&&!cfg.open&&<div style={{fontSize:9,color:"var(--a-red)",fontFamily:"Inter",fontWeight:600}}>Cerrado</div>}
              {!monthOff&&hasOverride&&<div style={{fontSize:8,color:"#92400E",fontFamily:"Inter",fontWeight:700,marginTop:2}}>PERSONALIZADO</div>}
              {monthOff&&!isPast&&<div style={{fontSize:9,color:"#9CA3AF",fontFamily:"Inter"}}>No disp.</div>}
            </div>
          );
        })}
      </div>

      {/* Overrides list */}
      {dateOverrides&&Object.keys(dateOverrides).length>0&&(
        <div style={{marginTop:20,padding:"16px",background:"#FFFBEB",borderRadius:12,border:"1px solid #FDE68A"}}>
          <p style={{fontSize:12,fontWeight:700,color:"var(--a-warn)",fontFamily:"Inter",marginBottom:10}}>⚙️ Días con horario personalizado ({Object.keys(dateOverrides).length})</p>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            {Object.entries(dateOverrides).map(([ds,cfg])=>(
              <div key={ds} style={{background:"#fff",border:"1px solid #FDE68A",borderRadius:8,padding:"6px 12px",display:"flex",alignItems:"center",gap:8}}>
                <span style={{fontSize:12,fontFamily:"Inter",fontWeight:600,color:"var(--a-text)"}}>{ds}</span>
                <span style={{fontSize:11,color:"var(--a-muted)",fontFamily:"Inter"}}>{cfg.open?`${cfg.start}–${cfg.end}`:"Cerrado"}</span>
                <button onClick={()=>removeOverride(ds)} style={{background:"none",border:"none",color:"var(--a-red)",cursor:"pointer",display:"flex",padding:0}}><Ic n="x" s={12}/></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Base schedule strip */}
      <div style={{marginTop:22,padding:"18px 0",borderTop:"1px solid var(--a-border)"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
          <p style={{fontSize:10,color:"var(--a-muted)",fontFamily:"Inter",letterSpacing:1.5,textTransform:"uppercase",fontWeight:700}}>Horario base (aplica a todos los días sin personalización)</p>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:8}}>
          {Object.entries(schedule).map(([day,conf])=>(
            <div key={day} className="adm-card" style={{padding:"11px 8px",textAlign:"center",cursor:"pointer",transition:"all 0.2s"}}
              onMouseEnter={e=>{e.currentTarget.style.borderColor="var(--a-accent)";e.currentTarget.style.background="#EEF2FF";}}
              onMouseLeave={e=>{e.currentTarget.style.borderColor="var(--a-border)";e.currentTarget.style.background="#fff";}}
              onClick={()=>openBaseEdit(day)}>
              <div style={{fontSize:9,fontWeight:700,color:"var(--a-muted)",fontFamily:"Inter",textTransform:"uppercase",marginBottom:4}}>{day.slice(0,3)}</div>
              <div style={{width:7,height:7,borderRadius:"50%",background:conf.open?"var(--a-green)":"var(--a-red)",margin:"0 auto 6px"}}/>
              {conf.open?<div style={{fontSize:9,color:"var(--a-muted)",fontFamily:"Inter",lineHeight:1.5}}>{conf.start}<br/>{conf.end}</div>
                :<div style={{fontSize:9,color:"var(--a-red)",fontFamily:"Inter",fontWeight:600}}>Cerrado</div>}
            </div>
          ))}
        </div>
        <div style={{display:"flex",gap:10,marginTop:14,flexWrap:"wrap"}}>
          <button className="ab ab-g" style={{fontSize:12}} onClick={()=>{
            const l=schedule["lunes"];
            setSchedule(s=>{const ns={...s};["martes","miércoles","jueves","viernes"].forEach(d=>{ns[d]={...l,breaks:l.breaks.map(b=>({...b}))};});return ns;});
            showToast("Horario base de Lunes copiado a Lun–Vie");
          }}>Copiar Lunes → Lun–Vie</button>
          <button className="ab ab-g" style={{fontSize:12}} onClick={()=>{
            setSchedule(s=>{const ns={...s};Object.keys(ns).filter(d=>d!=="domingo").forEach(d=>{ns[d]={...ns[d],open:true};});return ns;});
            showToast("Todos los días base habilitados");
          }}>Abrir todos (base)</button>
        </div>
      </div>

      {/* Edit modal */}
      {modal&&ec&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.45)",backdropFilter:"blur(4px)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
          <div className="scaleIn" style={{background:"#fff",border:"1px solid var(--a-border)",borderRadius:18,padding:"30px",maxWidth:480,width:"100%",maxHeight:"92vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(0,0,0,0.15)"}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20}}>
              <div>
                <p style={{fontSize:10,color:"var(--a-muted)",letterSpacing:1.5,fontFamily:"Inter",textTransform:"uppercase",marginBottom:3}}>
                  {editMode==="day"?"Horario específico":"Horario base"}
                </p>
                <h2 style={{fontSize:20,color:"var(--a-text)",fontFamily:"Inter",fontWeight:700,textTransform:"capitalize"}}>{sel?.dayName}
                  {editMode==="day"&&<span style={{fontSize:13,fontWeight:400,color:"var(--a-muted)",marginLeft:8}}>({sel?.dateStr})</span>}
                </h2>
                {editMode==="day"&&(
                  <p style={{fontSize:11,color:"#D97706",fontFamily:"Inter",marginTop:3,fontWeight:600}}>
                    ⚠️ Este cambio aplica SOLO al {sel?.dateStr}, no afectará otros días
                  </p>
                )}
                {editMode==="base"&&(
                  <p style={{fontSize:11,color:"var(--a-muted)",fontFamily:"Inter",marginTop:3}}>
                    Cambia el horario base de todos los <strong>{sel?.dayName}</strong> sin personalización
                  </p>
                )}
              </div>
              <button onClick={()=>setModal(false)} style={{background:"var(--a-bg)",border:"1px solid var(--a-border)",color:"var(--a-muted)",width:34,height:34,borderRadius:"50%",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="x" s={15}/></button>
            </div>

            <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:20,padding:"13px 16px",background:"var(--a-surface2)",borderRadius:12,border:"1px solid var(--a-border)"}}>
              <div className={`adm-toggle ${ec.open?"on":""}`} onClick={()=>setEc(c=>({...c,open:!c.open}))}/>
              <div>
                <div style={{fontSize:14,color:"var(--a-text)",fontFamily:"Inter",fontWeight:700}}>{ec.open?"Abierto":"Cerrado"}</div>
                <div style={{fontSize:12,color:"var(--a-muted)",fontFamily:"Inter"}}>{ec.open?"Se aceptan reservas":"Sin atención disponible"}</div>
              </div>
            </div>

            {ec.open&&(
              <>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:18}}>
                  <div><label className="adm-label">Apertura</label><input type="time" className="adm-input" value={ec.start} onChange={e=>setEc(c=>({...c,start:e.target.value}))}/></div>
                  <div><label className="adm-label">Cierre</label><input type="time" className="adm-input" value={ec.end} onChange={e=>setEc(c=>({...c,end:e.target.value}))}/></div>
                </div>
                <div>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
                    <label className="adm-label" style={{margin:0}}>Pausas</label>
                    <button className="ab ab-warn" style={{fontSize:11,padding:"5px 10px"}} onClick={()=>setEc(c=>({...c,breaks:[...c.breaks,{start:"13:00",end:"14:00"}]}))}>+ Agregar</button>
                  </div>
                  {ec.breaks.length===0&&<p style={{fontSize:12,color:"var(--a-muted)",fontFamily:"Inter",fontStyle:"italic",padding:"6px 0"}}>Sin pausas</p>}
                  {ec.breaks.map((b,i)=>(
                    <div key={i} style={{display:"flex",alignItems:"center",gap:8,marginBottom:8,padding:"10px 12px",background:"#FFFBEB",borderRadius:10,border:"1px solid #FDE68A"}}>
                      <span style={{fontSize:11,color:"#92400E",fontFamily:"Inter",fontWeight:700,minWidth:50}}>Pausa {i+1}</span>
                      <input type="time" className="adm-input" value={b.start} style={{flex:1}} onChange={e=>setEc(c=>({...c,breaks:c.breaks.map((x,j)=>j===i?{...x,start:e.target.value}:x)}))}/>
                      <span style={{color:"var(--a-muted)"}}>→</span>
                      <input type="time" className="adm-input" value={b.end} style={{flex:1}} onChange={e=>setEc(c=>({...c,breaks:c.breaks.map((x,j)=>j===i?{...x,end:e.target.value}:x)}))}/>
                      <button onClick={()=>setEc(c=>({...c,breaks:c.breaks.filter((_,j)=>j!==i)}))} style={{background:"#FEE2E2",border:"1px solid #FECACA",color:"var(--a-red)",width:28,height:28,borderRadius:7,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
                        <Ic n="x" s={12}/>
                      </button>
                    </div>
                  ))}
                </div>
                <div style={{marginTop:16,padding:"12px 14px",background:"#ECFDF5",borderRadius:10,border:"1px solid #A7F3D0"}}>
                  <p style={{fontSize:12,color:"var(--a-green)",fontFamily:"Inter",fontWeight:700,marginBottom:2}}>Vista previa</p>
                  <p style={{fontSize:12,color:"var(--a-text)",fontFamily:"Inter"}}>
                    {ec.start} – {ec.end}
                    {ec.breaks.length>0&&<span style={{color:"var(--a-muted)"}}> · Pausas: {ec.breaks.map(b=>`${b.start}–${b.end}`).join(", ")}</span>}
                  </p>
                </div>
              </>
            )}
            <div style={{display:"flex",gap:10,marginTop:22}}>
              <button className="ab ab-g" style={{flex:1,justifyContent:"center"}} onClick={()=>setModal(false)}>Cancelar</button>
              <button className="ab ab-p" style={{flex:2,justifyContent:"center",padding:"10px"}} onClick={saveEdit}>
                {editMode==="day"?`Guardar solo ${sel?.dateStr}`:"Guardar horario base"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// APPEARANCE SECTION (admin)
// ═══════════════════════════════════════════════════════════════
function AppearanceSection({ settings, setSettings, showToast }) {
  const [draft, setDraft] = useState({ ...settings });

  const save=()=>{ setSettings({ ...draft }); showToast("✅ Apariencia guardada"); };

  return (
    <div>
      <div style={{marginBottom:24}}>
        <h1 style={{fontSize:24,fontWeight:700,color:"var(--a-text)",fontFamily:"Inter",marginBottom:3}}>Apariencia del sitio</h1>
        <p style={{fontSize:13,color:"var(--a-muted)",fontFamily:"Inter"}}>Personaliza colores, logo y nombre visible en la página pública</p>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1.1fr 1fr",gap:20}}>
        {/* Palette picker */}
        <div className="adm-card" style={{padding:24}}>
          <h3 style={{fontSize:15,fontWeight:700,color:"var(--a-text)",fontFamily:"Inter",marginBottom:4}}>Paleta de colores</h3>
          <p style={{fontSize:12,color:"var(--a-muted)",fontFamily:"Inter",marginBottom:18}}>Selecciona un tema para la página pública</p>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {Object.values(PALETTES).map(pal=>{
              const active=draft.paletteId===pal.id;
              return (
                <div key={pal.id} onClick={()=>setDraft(d=>({...d,paletteId:pal.id}))}
                  style={{display:"flex",alignItems:"center",gap:14,padding:"14px 16px",borderRadius:12,border:`2px solid ${active?"var(--a-accent)":"var(--a-border)"}`,cursor:"pointer",background:active?"#EEF2FF":"#fff",transition:"all 0.2s"}}>
                  {/* Color swatches */}
                  <div style={{display:"flex",gap:4,flexShrink:0}}>
                    {[pal.rose,pal.roseLight,pal.dark,pal.cream].map((c,i)=>(
                      <div key={i} style={{width:18,height:18,borderRadius:"50%",background:c,border:"1px solid rgba(0,0,0,0.08)"}}/>
                    ))}
                  </div>
                  <div style={{flex:1}}>
                    <div style={{fontSize:13,fontWeight:700,color:"var(--a-text)",fontFamily:"Inter"}}>{pal.label}</div>
                    <div style={{fontSize:11,color:"var(--a-muted)",fontFamily:"Inter",marginTop:1}}>
                      Acento: <span style={{color:pal.rose,fontWeight:600}}>{pal.rose}</span>
                    </div>
                  </div>
                  {active&&<div style={{width:20,height:20,borderRadius:"50%",background:"var(--a-accent)",display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="check" s={12} c="#fff"/></div>}
                </div>
              );
            })}
          </div>
        </div>

        {/* Logo & name */}
        <div style={{display:"flex",flexDirection:"column",gap:16}}>
          <div className="adm-card" style={{padding:24}}>
            <h3 style={{fontSize:15,fontWeight:700,color:"var(--a-text)",fontFamily:"Inter",marginBottom:4}}>Nombre del sitio</h3>
            <p style={{fontSize:12,color:"var(--a-muted)",fontFamily:"Inter",marginBottom:14}}>Visible si no hay logo cargado</p>
            <div style={{marginBottom:14}}>
              <label className="adm-label">Nombre</label>
              <input className="adm-input" placeholder="Élise Beauté" value={draft.siteName} onChange={e=>setDraft(d=>({...d,siteName:e.target.value}))}/>
            </div>
            <div>
              <label className="adm-label">Tagline del hero</label>
              <input className="adm-input" placeholder="Tu belleza, nuestra pasión" value={draft.tagline} onChange={e=>setDraft(d=>({...d,tagline:e.target.value}))}/>
              <p style={{fontSize:11,color:"var(--a-muted)",marginTop:4,fontFamily:"Inter"}}>Si incluye una coma, la segunda parte aparece en color acento</p>
            </div>
          </div>

          <div className="adm-card" style={{padding:24}}>
            <h3 style={{fontSize:15,fontWeight:700,color:"var(--a-text)",fontFamily:"Inter",marginBottom:4}}>Logo</h3>
            <p style={{fontSize:12,color:"var(--a-muted)",fontFamily:"Inter",marginBottom:14}}>Si se carga un logo, reemplaza el nombre en el nav y footer</p>
            <ImageUpload value={draft.logoImage} onChange={url=>setDraft(d=>({...d,logoImage:url}))} label="Subir logo desde galería o PC"/>
            {draft.logoImage&&(
              <button onClick={()=>setDraft(d=>({...d,logoImage:""}))} className="ab ab-d" style={{marginTop:10,fontSize:12}}>
                <Ic n="trash" s={12}/> Quitar logo (usar nombre)
              </button>
            )}
          </div>

          {/* Live preview */}
          <div className="adm-card" style={{padding:20,overflow:"hidden"}}>
            <p style={{fontSize:11,fontWeight:700,color:"var(--a-muted)",fontFamily:"Inter",letterSpacing:1,textTransform:"uppercase",marginBottom:12}}>Vista previa del nav</p>
            {(() => {
              const pal=PALETTES[draft.paletteId]||PALETTES.feminino;
              return (
                <div style={{background:pal.cream,borderBottom:`1px solid ${pal.beige}`,padding:"12px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",borderRadius:10}}>
                  {draft.logoImage
                    ? <img src={draft.logoImage} alt="" style={{height:32,objectFit:"contain"}}/>
                    : <div style={{fontFamily:"Cormorant Garamond",fontSize:18,fontWeight:500,letterSpacing:2,color:pal.dark}}>
                        <span style={{color:pal.rose}}>◈</span> {draft.siteName||"Mi Centro"}
                      </div>
                  }
                  <div style={{display:"flex",alignItems:"center",gap:6,background:"transparent",border:`1.5px solid ${pal.rose}`,color:pal.rose,borderRadius:50,padding:"6px 16px",fontSize:11,fontWeight:500,letterSpacing:1.5,textTransform:"uppercase",fontFamily:"Jost"}}>
                    <Ic n="lock" s={12} c={pal.rose}/> Ingresar
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      <div style={{marginTop:20,display:"flex",justifyContent:"flex-end"}}>
        <button className="ab ab-p" style={{padding:"11px 28px",fontSize:14}} onClick={save}>
          <Ic n="check" s={14}/>Guardar apariencia
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// SETTINGS SECTION (standalone to avoid process.env in JSX)
// ═══════════════════════════════════════════════════════════════
function SettingsSection({ settings, setSettings, showToast }) {
  const steps = [
    ["1", "Crea cuenta en resend.com (gratis hasta 3.000 emails/mes)"],
    ["2", "Verifica tu dominio: en Resend → Domains → Add Domain"],
    ["3", "Copia tu API Key desde el dashboard de Resend"],
    ["4", "En Vercel → Settings → Environment Variables agrega:"],
    ["5", "Name: RESEND_API_KEY  |  Value: re_xxxxxxxxxxxxxxxx"],
    ["6", "Haz Redeploy en Vercel — ¡listo, correos activos!"],
  ];

  const emailEvents = [
    { icon: "✅", event: "Al CONFIRMAR reserva", to: "Cliente + Negocio", color: "#059669", bg: "#ECFDF5", border: "#A7F3D0" },
    { icon: "❌", event: "Al CANCELAR reserva",  to: "Cliente + Negocio", color: "#DC2626", bg: "#FEF2F2", border: "#FECACA" },
  ];

  return (
    <div className="fadeIn">
      <h1 style={{ fontSize: 26, fontWeight: 700, color: "var(--a-text)", marginBottom: 3 }}>Configuración</h1>
      <p style={{ fontSize: 13, color: "var(--a-muted)", marginBottom: 24, fontFamily: "Inter" }}>Ajustes generales del sistema</p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, maxWidth: 960 }}>

        {/* ── LEFT ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Centro info */}
          <div className="adm-card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--a-text)", fontFamily: "Inter", marginBottom: 18 }}>
              Información del centro
            </h3>
            <div style={{ marginBottom: 13 }}>
              <label className="adm-label">Dirección</label>
              <input className="adm-input" defaultValue="Santiago, Chile" />
            </div>
            <div style={{ marginBottom: 13 }}>
              <label className="adm-label">Número WhatsApp (con código país)</label>
              <input
                className="adm-input"
                placeholder="+56912345678"
                value={settings.wspNumber || ""}
                onChange={e => setSettings(s => ({ ...s, wspNumber: e.target.value }))}
              />
              <p style={{ fontSize: 11, color: "var(--a-muted)", marginTop: 5, fontFamily: "Inter" }}>
                El botón flotante abrirá WhatsApp con: "Hola, necesito hacer una reserva"
              </p>
            </div>
            <button className="ab ab-p" onClick={() => showToast("✅ Configuración guardada")}>
              Guardar
            </button>
          </div>

          {/* Pagos */}
          <div className="adm-card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--a-text)", fontFamily: "Inter", marginBottom: 8 }}>
              💳 Pagos online
            </h3>
            <p style={{ fontSize: 12, color: "var(--a-muted)", marginBottom: 14, fontFamily: "Inter", lineHeight: 1.6 }}>
              Módulo listo para activar. Soporta Mercado Pago, Transbank Webpay y Stripe.
            </p>
            <div style={{ padding: 14, background: "#F5F3FF", borderRadius: 10, border: "1px solid #DDD6FE", marginBottom: 14 }}>
              <p style={{ fontSize: 12, color: "#7C3AED", lineHeight: 1.6, fontFamily: "Inter", margin: 0 }}>
                Sigue la guía de integración en la documentación del proyecto o contacta al equipo técnico para activar el cobro de abonos online.
              </p>
            </div>
            <button className="ab ab-g" style={{ width: "100%", justifyContent: "center" }}
              onClick={() => showToast("Contacta al equipo técnico para activar pagos")}>
              Solicitar activación
            </button>
          </div>

        </div>

        {/* ── RIGHT ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Resend config */}
          <div className="adm-card" style={{ padding: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: "#EEF2FF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>
                📧
              </div>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--a-text)", fontFamily: "Inter" }}>
                Correos automáticos — Resend
              </h3>
            </div>
            <p style={{ fontSize: 12, color: "var(--a-muted)", marginBottom: 16, fontFamily: "Inter", lineHeight: 1.6 }}>
              Los correos se envían al <strong style={{ color: "var(--a-text)" }}>confirmar</strong> o <strong style={{ color: "var(--a-text)" }}>cancelar</strong> una reserva.
              Se notifica tanto al cliente como al negocio.
            </p>

            {/* Status banner — static, no process.env */}
            <div style={{ padding: "12px 16px", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 10, marginBottom: 18 }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: "#D97706", fontFamily: "Inter", margin: 0 }}>
                ⚙️ Para activar: agrega <code style={{ background: "#FEF3C7", padding: "1px 6px", borderRadius: 4, fontSize: 12 }}>RESEND_API_KEY</code> en Vercel
              </p>
            </div>

            {/* Business email */}
            <div style={{ marginBottom: 16 }}>
              <label className="adm-label">Email de notificación del negocio</label>
              <input
                className="adm-input"
                type="email"
                placeholder="hola@elisebeaute.cl"
                value={settings.businessEmail || ""}
                onChange={e => setSettings(s => ({ ...s, businessEmail: e.target.value }))}
              />
              <p style={{ fontSize: 11, color: "var(--a-muted)", marginTop: 5, fontFamily: "Inter" }}>
                Recibe la notificación interna cada vez que se confirma o cancela una cita.
              </p>
            </div>
            <button className="ab ab-p" style={{ marginBottom: 20 }} onClick={() => showToast("✅ Email del negocio guardado")}>
              Guardar email
            </button>

            {/* Steps */}
            <div style={{ borderTop: "1px solid var(--a-border)", paddingTop: 18 }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: "var(--a-text)", fontFamily: "Inter", marginBottom: 12 }}>
                🚀 Cómo activar Resend:
              </p>
              {steps.map(([n, t]) => (
                <div key={n} style={{ display: "flex", gap: 10, marginBottom: 10, alignItems: "flex-start" }}>
                  <div style={{ width: 22, height: 22, borderRadius: "50%", background: "var(--a-accent)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#fff", fontFamily: "Inter" }}>{n}</span>
                  </div>
                  <p style={{ fontSize: 12, color: "var(--a-text)", fontFamily: "Inter", margin: 0, lineHeight: 1.5 }}>{t}</p>
                </div>
              ))}
              <div style={{ marginTop: 14, padding: "12px 14px", background: "#F8F9FC", borderRadius: 10, border: "1px solid var(--a-border)" }}>
                <p style={{ fontSize: 12, fontFamily: "monospace", color: "var(--a-accent)", margin: 0, fontWeight: 700 }}>
                  RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxx
                </p>
                <p style={{ fontSize: 11, color: "var(--a-muted)", fontFamily: "Inter", margin: "4px 0 0" }}>
                  ⚠️ Nunca compartas esta clave — solo va en las variables de entorno de Vercel
                </p>
              </div>
            </div>
          </div>

          {/* What gets sent */}
          <div className="adm-card" style={{ padding: 22 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--a-text)", fontFamily: "Inter", marginBottom: 14 }}>
              📬 ¿Qué correos se envían?
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {emailEvents.map(item => (
                <div key={item.event} style={{ padding: "12px 14px", background: item.bg, borderRadius: 10, border: `1px solid ${item.border}` }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: item.color, fontFamily: "Inter" }}>
                      {item.icon} {item.event}
                    </span>
                    <span style={{ fontSize: 11, background: "#fff", color: item.color, padding: "2px 8px", borderRadius: 20, fontWeight: 700, fontFamily: "Inter" }}>
                      → {item.to}
                    </span>
                  </div>
                </div>
              ))}
              <div style={{ padding: "12px 14px", background: "#F8F9FC", borderRadius: 10, border: "1px solid var(--a-border)" }}>
                <p style={{ fontSize: 12, color: "var(--a-muted)", fontFamily: "Inter", margin: 0, lineHeight: 1.6 }}>
                  El cliente recibe los detalles completos de su cita. El negocio recibe nombre, email, teléfono y servicio del cliente para contacto directo.
                </p>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// ADMIN PANEL
// ═══════════════════════════════════════════════════════════════
function AdminPanel({ services,setServices,bookings,setBookings,schedule,setSchedule,dateOverrides,setDateOverrides,enabledMonths,setEnabledMonths,settings,setSettings,onLogout }) {
  const [sec,setSec]               = useState("dashboard");
  const [toast,setToast]           = useState(null);
  const [editSvc,setEditSvc]       = useState(null);
  const [showSvcForm,setShowSvcForm]=useState(false);
  const [showManual,setShowManual] = useState(false);
  const [seenIds,setSeenIds]       = useState(new Set(bookings.filter(b=>b.seen).map(b=>b.id)));

  const toast_=(msg)=>{setToast(msg);setTimeout(()=>setToast(null),3400);};
  const markSeen=(id)=>setSeenIds(prev=>new Set([...prev,id]));
  const isNew=(b)=>!seenIds.has(b.id)&&b.status==="pending";
  const isPending=(b)=>seenIds.has(b.id)&&b.status==="pending";
  const newCount=bookings.filter(b=>isNew(b)).length;

  const confirmed=bookings.filter(b=>b.status==="confirmed");
  const totalRev=confirmed.reduce((acc,b)=>{const s=services.find(sv=>sv.name===b.service);return acc+(s?s.price:0);},0);

  const navGroups=[
    {g:"Principal",items:[{id:"dashboard",ic:"grid",lb:"Dashboard"},{id:"bookings",ic:"calendar",lb:"Reservas"},{id:"analytics",ic:"chart",lb:"Analítica"}]},
    {g:"Gestión",  items:[{id:"services",ic:"scissors",lb:"Servicios"},{id:"schedule",ic:"clock",lb:"Horarios"}]},
    {g:"Sistema",  items:[{id:"appearance",ic:"palette",lb:"Apariencia"},{id:"settings",ic:"settings",lb:"Configuración"}]},
  ];

  return (
    <div style={{minHeight:"100vh",background:"var(--a-bg)",fontFamily:"Inter"}}>
      {/* Sidebar */}
      <div className="adm-sidebar">
        <div style={{marginBottom:28,paddingLeft:4}}>
          <div style={{fontFamily:"Cormorant Garamond",fontSize:20,fontWeight:500,color:"#fff",letterSpacing:1}}>◈ Élise Beauté</div>
          <div style={{fontSize:9,color:"rgba(255,255,255,0.5)",letterSpacing:2,marginTop:3,textTransform:"uppercase"}}>Admin</div>
        </div>
        {navGroups.map(g=>(
          <div key={g.g}>
            <div className="anavg">{g.g}</div>
            {g.items.map(n=>(
              <div key={n.id} className={`anav ${sec===n.id?"act":""}`}
                onClick={()=>{setSec(n.id);if(n.id==="bookings")bookings.filter(b=>isNew(b)).forEach(b=>markSeen(b.id));}}>
                <Ic n={n.ic} s={15}/><span style={{flex:1}}>{n.lb}</span>
                {n.id==="bookings"&&newCount>0&&(
                  <span style={{background:"#22C55E",color:"#fff",borderRadius:"50%",width:18,height:18,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700}}>{newCount}</span>
                )}
              </div>
            ))}
          </div>
        ))}
        <div style={{marginTop:"auto"}}>
          <div style={{height:1,background:"rgba(255,255,255,0.15)",margin:"16px 0"}}/>
          <div className="anav" onClick={onLogout}><Ic n="logout" s={15}/>Cerrar sesión</div>
        </div>
      </div>

      {/* Main */}
      <div className="adm-main">
        <div className="adm-topbar">
          <div style={{fontSize:12,color:"var(--a-muted)",fontFamily:"Inter"}}>{new Date().toLocaleDateString("es-CL",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</div>
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            {newCount>0&&(
              <div style={{position:"relative",cursor:"pointer"}} onClick={()=>{setSec("bookings");bookings.filter(b=>isNew(b)).forEach(b=>markSeen(b.id));}}>
                <Ic n="bell" s={20} c="var(--a-muted)"/>
                <span style={{position:"absolute",top:-4,right:-4,background:"#22C55E",color:"#fff",borderRadius:"50%",width:16,height:16,display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:700}}>{newCount}</span>
              </div>
            )}
            <div style={{width:32,height:32,borderRadius:"50%",background:"var(--a-accent)",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:13,fontWeight:700}}>A</div>
            <span style={{fontSize:13,color:"var(--a-text)",fontWeight:600}}>Administradora</span>
          </div>
        </div>

        <div className="adm-content">

          {/* DASHBOARD */}
          {sec==="dashboard"&&(
            <div className="fadeIn">
              <div style={{marginBottom:24}}>
                <h1 style={{fontSize:26,fontWeight:700,color:"var(--a-text)",marginBottom:3}}>Dashboard</h1>
                <p style={{fontSize:13,color:"var(--a-muted)"}}>{MONTHS[new Date().getMonth()]} {new Date().getFullYear()} · Resumen general</p>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:16,marginBottom:24}}>
                {[
                  {lb:"Ingresos confirmados",val:clp(totalRev),ic:"dollar",c:"var(--a-green)",cbg:"var(--a-green-bg)",sp:[420,380,510,490,620,580,710],ch:"+12%"},
                  {lb:"Total reservas",val:bookings.length,ic:"calendar",c:"var(--a-accent)",cbg:"var(--a-purple-bg)",sp:[3,4,3,6,5,7,8],ch:"+8%"},
                  {lb:"Pendientes",val:bookings.filter(b=>b.status==="pending").length,ic:"clock",c:"var(--a-warn)",cbg:"var(--a-warn-bg)",sp:[2,1,3,2,1,2,1],ch:""},
                  {lb:"Clientas únicas",val:new Set(bookings.filter(b=>b.status!=="cancelled").map(b=>b.email)).size,ic:"users",c:"var(--a-pink)",cbg:"var(--a-pink-bg)",sp:[5,6,5,7,8,7,9],ch:"+5%"},
                ].map(k=>(
                  <div key={k.lb} className="kpi">
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
                      <span style={{fontSize:11,color:"var(--a-muted)",fontWeight:700,letterSpacing:0.5,textTransform:"uppercase"}}>{k.lb}</span>
                      <div style={{width:34,height:34,borderRadius:10,background:k.cbg,display:"flex",alignItems:"center",justifyContent:"center",color:k.c}}><Ic n={k.ic} s={16}/></div>
                    </div>
                    <div style={{fontSize:24,fontWeight:700,color:"var(--a-text)",marginBottom:8}}>{k.val}</div>
                    <Spark data={k.sp} color={k.c}/>
                    {k.ch&&<div style={{fontSize:11,color:"var(--a-green)",fontWeight:700,marginTop:8}}>{k.ch} vs mes anterior</div>}
                  </div>
                ))}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1.6fr 1fr",gap:16,marginBottom:16}}>
                <div className="adm-card" style={{padding:"20px 22px"}}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
                    <h3 style={{fontSize:15,fontWeight:700,color:"var(--a-text)"}}>Reservas recientes</h3>
                    <button className="ab ab-g" style={{fontSize:11,padding:"5px 12px"}} onClick={()=>setSec("bookings")}>Ver todas →</button>
                  </div>
                  {bookings.slice(0,5).map(b=>(
                    <div key={b.id} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 0",borderBottom:"1px solid var(--a-border)"}}>
                      <div style={{width:36,height:36,borderRadius:"50%",background:"var(--a-purple-bg)",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--a-accent)",fontSize:13,fontWeight:700,flexShrink:0}}>{b.client.charAt(0)}</div>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontSize:13,fontWeight:700,color:"var(--a-text)",marginBottom:1}}>{b.client}</div>
                        <div style={{fontSize:11,color:"var(--a-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{b.service} · {b.date} {b.time}</div>
                      </div>
                      <span className={`badge ${b.status==="confirmed"?"bg":b.status==="pending"?"by":"br"}`}>
                        {b.status==="confirmed"?"Confirmada":b.status==="pending"?"Pendiente":"Cancelada"}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="adm-card" style={{padding:"20px 22px"}}>
                  <h3 style={{fontSize:15,fontWeight:700,color:"var(--a-text)",marginBottom:16}}>Top servicios</h3>
                  {Object.entries(bookings.reduce((acc,b)=>{acc[b.service]=(acc[b.service]||0)+1;return acc;},{})).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([name,count])=>{
                    const pct=Math.round(count/bookings.length*100);
                    return (
                      <div key={name} style={{marginBottom:14}}>
                        <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                          <span style={{fontSize:12,color:"var(--a-text)",fontWeight:600}}>{name.split(" ").slice(0,2).join(" ")}</span>
                          <span style={{fontSize:11,color:"var(--a-muted)"}}>{count} · {pct}%</span>
                        </div>
                        <div style={{height:5,background:"var(--a-border)",borderRadius:3}}>
                          <div style={{height:"100%",width:`${pct}%`,background:"var(--a-accent)",borderRadius:3}}/>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:16}}>
                {[
                  {lb:"Tasa confirmación",val:`${Math.round(confirmed.length/bookings.length*100)}%`,sub:"reservas confirmadas",c:"var(--a-green)",cbg:"var(--a-green-bg)"},
                  {lb:"Servicios activos",val:`${services.filter(s=>s.active).length}/${services.length}`,sub:"servicios configurados",c:"var(--a-accent)",cbg:"var(--a-purple-bg)"},
                  {lb:"Ticket promedio",val:clp(Math.round(totalRev/(confirmed.length||1))),sub:"por reserva confirmada",c:"var(--a-pink)",cbg:"var(--a-pink-bg)"},
                ].map(m=>(
                  <div key={m.lb} className="adm-card" style={{padding:"18px 20px",display:"flex",alignItems:"center",gap:14}}>
                    <div style={{width:46,height:46,borderRadius:12,background:m.cbg,display:"flex",alignItems:"center",justifyContent:"center"}}>
                      <div style={{fontSize:22,fontWeight:700,color:m.c}}>✦</div>
                    </div>
                    <div>
                      <div style={{fontSize:22,fontWeight:700,color:m.c,marginBottom:1}}>{m.val}</div>
                      <div style={{fontSize:10,color:"var(--a-muted)",fontWeight:700,textTransform:"uppercase",letterSpacing:0.8}}>{m.lb}</div>
                      <div style={{fontSize:11,color:"var(--a-muted)",marginTop:1}}>{m.sub}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ANALYTICS */}
          {sec==="analytics"&&(
            <div className="fadeIn">
              <h1 style={{fontSize:26,fontWeight:700,color:"var(--a-text)",marginBottom:3}}>Analítica</h1>
              <p style={{fontSize:13,color:"var(--a-muted)",marginBottom:24}}>Métricas de rendimiento del centro</p>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
                <div className="adm-card" style={{padding:22}}>
                  <h3 style={{fontSize:14,fontWeight:700,color:"var(--a-text)",marginBottom:14}}>Ingresos por semana (últimas 8)</h3>
                  <div style={{display:"flex",gap:4,alignItems:"flex-end",height:90}}>
                    {[38,52,47,65,58,71,84,77].map((v,i)=>(
                      <div key={i} style={{flex:1,background:i===7?"var(--a-accent)":"#EEF2FF",borderRadius:"4px 4px 0 0",height:`${v}%`}}/>
                    ))}
                  </div>
                  <div style={{display:"flex",justifyContent:"space-between",marginTop:6}}>
                    {["S1","S2","S3","S4","S5","S6","S7","S8"].map(s=><span key={s} style={{fontSize:9,color:"var(--a-muted)",fontWeight:600}}>{s}</span>)}
                  </div>
                </div>
                <div className="adm-card" style={{padding:22}}>
                  <h3 style={{fontSize:14,fontWeight:700,color:"var(--a-text)",marginBottom:14}}>Reservas por día de semana</h3>
                  <div style={{display:"flex",gap:4,alignItems:"flex-end",height:90}}>
                    {[45,72,63,81,69,56,18].map((v,i)=>(
                      <div key={i} style={{flex:1,background:i<5?"var(--a-green)":"#ECFDF5",borderRadius:"4px 4px 0 0",height:`${v}%`}}/>
                    ))}
                  </div>
                  <div style={{display:"flex",justifyContent:"space-between",marginTop:6}}>
                    {["Lu","Ma","Mi","Ju","Vi","Sá","Do"].map(d=><span key={d} style={{fontSize:9,color:"var(--a-muted)",fontWeight:600}}>{d}</span>)}
                  </div>
                </div>
              </div>
              <div className="adm-card" style={{padding:"20px 24px"}}>
                <h3 style={{fontSize:14,fontWeight:700,color:"var(--a-text)",marginBottom:16}}>Rendimiento por servicio</h3>
                <div style={{display:"grid",gridTemplateColumns:"2fr 1fr 1.5fr 1.2fr 1fr",borderBottom:"1px solid var(--a-border)",paddingBottom:10,marginBottom:4}}>
                  {["Servicio","Reservas","Ingresos","Ticket","Cancelac."].map(h=><div key={h} style={{fontSize:9,fontWeight:700,color:"var(--a-muted)",letterSpacing:1,textTransform:"uppercase"}}>{h}</div>)}
                </div>
                {services.map(s=>{
                  const sb=bookings.filter(b=>b.service===s.name);
                  const sc=sb.filter(b=>b.status==="cancelled").length;
                  const cr=sb.length?Math.round(sc/sb.length*100):0;
                  const si=sb.filter(b=>b.status==="confirmed");
                  return (
                    <div key={s.id} style={{display:"grid",gridTemplateColumns:"2fr 1fr 1.5fr 1.2fr 1fr",padding:"11px 0",borderBottom:"1px solid var(--a-border)",alignItems:"center"}}>
                      <div style={{fontSize:13,fontWeight:600,color:"var(--a-text)"}}>{s.name}</div>
                      <div style={{fontSize:13,color:"var(--a-text)"}}>{sb.length}</div>
                      <div style={{fontSize:13,color:"var(--a-green)",fontWeight:600}}>{clp(si.length*s.price)}</div>
                      <div style={{fontSize:13,color:"var(--a-text)"}}>{clp(s.price)}</div>
                      <div><span style={{color:cr>20?"var(--a-red)":cr>10?"var(--a-warn)":"var(--a-green)",fontSize:13,fontWeight:600}}>{cr}%</span></div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* BOOKINGS */}
          {sec==="bookings"&&(
            <div className="fadeIn">
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20}}>
                <div>
                  <h1 style={{fontSize:26,fontWeight:700,color:"var(--a-text)",marginBottom:3}}>Reservas</h1>
                  <p style={{fontSize:13,color:"var(--a-muted)"}}>{bookings.length} reservas registradas</p>
                </div>
                <button className="ab ab-p" onClick={()=>setShowManual(true)}>
                  <Ic n="plus" s={14}/> Reserva manual
                </button>
              </div>
              <div style={{marginBottom:20}}><AdminCalendar bookings={bookings}/></div>
              <div className="adm-card" style={{overflow:"hidden"}}>
                <div style={{padding:"14px 20px",borderBottom:"1px solid var(--a-border)",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                  <h3 style={{fontSize:14,fontWeight:700,color:"var(--a-text)"}}>Listado de reservas</h3>
                  {newCount>0&&<span style={{fontSize:12,background:"#DCFCE7",color:"#166534",padding:"4px 12px",borderRadius:20,fontWeight:700}}>🟢 {newCount} nueva{newCount>1?"s":""}</span>}
                </div>
                <div style={{display:"grid",gridTemplateColumns:"2.5fr 2fr 1.5fr 1fr 1.8fr",padding:"10px 20px",borderBottom:"1px solid var(--a-border)",background:"var(--a-surface2)"}}>
                  {["Cliente / Contacto","Servicio","Fecha / Hora","Estado","Acciones"].map(h=><div key={h} style={{fontSize:10,fontWeight:700,color:"var(--a-muted)",letterSpacing:1,textTransform:"uppercase"}}>{h}</div>)}
                </div>
                {bookings.map(b=>(
                  <div key={b.id} style={{display:"grid",gridTemplateColumns:"2.5fr 2fr 1.5fr 1fr 1.8fr",padding:"13px 20px",borderBottom:"1px solid var(--a-border)",alignItems:"center",background:isNew(b)?"#F0FDF4":"#fff",transition:"background 0.2s"}}
                    onMouseEnter={e=>{if(!isNew(b))e.currentTarget.style.background="var(--a-surface2)";}}
                    onMouseLeave={e=>{if(!isNew(b))e.currentTarget.style.background=isNew(b)?"#F0FDF4":"#fff";}}
                    onClick={()=>isNew(b)&&markSeen(b.id)}>
                    <div style={{display:"flex",gap:10,alignItems:"center"}}>
                      <div style={{position:"relative",flexShrink:0}}>
                        <div style={{width:36,height:36,borderRadius:"50%",background:"var(--a-purple-bg)",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--a-accent)",fontSize:13,fontWeight:700}}>{b.client.charAt(0)}</div>
                        {isNew(b)&&<span style={{position:"absolute",top:-2,right:-2,width:12,height:12,borderRadius:"50%",background:"#22C55E",border:"2px solid #fff"}}/>}
                        {isPending(b)&&<span style={{position:"absolute",top:-2,right:-2,width:12,height:12,borderRadius:"50%",background:"#FBB040",border:"2px solid #fff"}}/>}
                      </div>
                      <div>
                        <div style={{fontSize:13,fontWeight:700,color:"var(--a-text)",marginBottom:1,display:"flex",alignItems:"center",gap:6}}>
                          {b.client}
                          {isNew(b)&&<span style={{fontSize:10,background:"#DCFCE7",color:"#166534",padding:"1px 6px",borderRadius:10,fontWeight:700}}>NUEVA</span>}
                        </div>
                        <div style={{fontSize:11,color:"var(--a-muted)",display:"flex",gap:8,flexWrap:"wrap"}}>
                          <span>📧 {b.email}</span>
                          <span>📱 {b.phone}</span>
                        </div>
                        {b.comment&&<div style={{fontSize:11,color:"var(--a-warn)",marginTop:2}}>💬 {b.comment}</div>}
                      </div>
                    </div>
                    <div>
                      <div style={{fontSize:13,fontWeight:600,color:"var(--a-text)"}}>{b.service}</div>
                      <div style={{fontSize:11,color:"var(--a-muted)"}}>{b.duration} min</div>
                    </div>
                    <div>
                      <div style={{fontSize:12,fontWeight:600,color:"var(--a-text)"}}>{b.date}</div>
                      <div style={{fontSize:11,color:"var(--a-muted)"}}>{b.time}</div>
                    </div>
                    <span className={`badge ${b.status==="confirmed"?"bg":b.status==="pending"?"by":"br"}`}>
                      {b.status==="confirmed"?"Confirmada":b.status==="pending"?"Pendiente":"Cancelada"}
                    </span>
                    <div style={{display:"flex",gap:6}}>
                      {b.status==="pending"&&(
                        <button className="ab ab-s" style={{fontSize:11,padding:"5px 10px"}} onClick={async()=>{
                          setBookings(p=>p.map(x=>x.id===b.id?{...x,status:"confirmed"}:x));
                          markSeen(b.id);
                          toast_("✅ Reserva confirmada");
                          const result = await sendBookingEmail("confirmed", {...b,status:"confirmed"}, settings.businessEmail);
                          if(result.success && !result.skipped) toast_("📧 Correo de confirmación enviado");
                          else if(!result.success) toast_("⚠️ Reserva confirmada (error al enviar correo)");
                        }}>✓ Confirmar</button>
                      )}
                      {b.status!=="cancelled"&&(
                        <button className="ab ab-d" style={{fontSize:11,padding:"5px 10px"}} onClick={async()=>{
                          setBookings(p=>p.map(x=>x.id===b.id?{...x,status:"cancelled"}:x));
                          markSeen(b.id);
                          toast_("Reserva cancelada");
                          const result = await sendBookingEmail("cancelled", {...b,status:"cancelled"}, settings.businessEmail);
                          if(result.success && !result.skipped) toast_("📧 Correo de cancelación enviado");
                          else if(!result.success) toast_("⚠️ Cancelada (error al enviar correo)");
                        }}>✗ Cancelar</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SERVICES */}
          {sec==="services"&&(
            <div className="fadeIn">
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:24}}>
                <div>
                  <h1 style={{fontSize:26,fontWeight:700,color:"var(--a-text)",marginBottom:3}}>Servicios</h1>
                  <p style={{fontSize:13,color:"var(--a-muted)"}}>{services.length} servicios · {services.filter(s=>s.active).length} activos</p>
                </div>
                <button className="ab ab-p" onClick={()=>{setEditSvc({id:Date.now(),active:true,name:"",description:"",price:0,duration:60,image:"",depositType:"none",depositValue:0});setShowSvcForm(true);}}>
                  <Ic n="plus" s={14}/>Nuevo servicio
                </button>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(290px,1fr))",gap:16}}>
                {services.map(s=>(
                  <div key={s.id} className="adm-card" style={{overflow:"hidden",opacity:s.active?1:0.55,transition:"opacity 0.2s"}}>
                    <div style={{position:"relative",paddingTop:"46%",overflow:"hidden",background:s.image?"none":"var(--a-surface2)"}}>
                      {s.image&&<img src={s.image} alt="" style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover"}}/>}
                      {!s.image&&<div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",color:"var(--a-muted)"}}><Ic n="scissors" s={28}/></div>}
                      <div style={{position:"absolute",top:10,right:10}}>
                        <div className={`adm-toggle ${s.active?"on":""}`} onClick={()=>{setServices(p=>p.map(x=>x.id===s.id?{...x,active:!x.active}:x));toast_(s.active?"Desactivado":"Activado");}}/>
                      </div>
                    </div>
                    <div style={{padding:"16px 18px"}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"start",marginBottom:5}}>
                        <h3 style={{fontSize:15,fontWeight:700,color:"var(--a-text)"}}>{s.name}</h3>
                        <strong style={{color:"var(--a-green)",fontSize:14}}>{clp(s.price)}</strong>
                      </div>
                      <p style={{fontSize:11,color:"var(--a-muted)",marginBottom:10,lineHeight:1.5}}>{s.description}</p>
                      <div style={{display:"flex",gap:12,fontSize:11,color:"var(--a-muted)",marginBottom:12}}>
                        <span style={{display:"flex",alignItems:"center",gap:3}}><Ic n="clock" s={11}/>{s.duration} min</span>
                        {s.depositType!=="none"&&<span style={{color:"var(--a-warn)",fontWeight:600}}>Abono: {s.depositType==="percentage"?`${s.depositValue}%`:clp(s.depositValue)}</span>}
                      </div>
                      <div style={{display:"flex",gap:7}}>
                        <button className="ab ab-g" style={{flex:1,justifyContent:"center",fontSize:11}} onClick={()=>{setEditSvc({...s});setShowSvcForm(true);}}><Ic n="edit" s={12}/>Editar</button>
                        <button className="ab ab-d" style={{padding:"7px 10px"}} onClick={()=>{setServices(p=>p.filter(x=>x.id!==s.id));toast_("Servicio eliminado");}}><Ic n="trash" s={12}/></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {showSvcForm&&editSvc&&(
                <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.4)",backdropFilter:"blur(4px)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
                  <div className="scaleIn" style={{background:"#fff",border:"1px solid var(--a-border)",borderRadius:18,padding:"30px",maxWidth:520,width:"100%",maxHeight:"90vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(0,0,0,0.15)"}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:22}}>
                      <h2 style={{fontSize:20,fontWeight:700,color:"var(--a-text)"}}>{services.find(s=>s.id===editSvc.id)?"Editar":"Nuevo"} servicio</h2>
                      <button onClick={()=>setShowSvcForm(false)} style={{background:"var(--a-bg)",border:"1px solid var(--a-border)",color:"var(--a-muted)",width:32,height:32,borderRadius:"50%",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="x" s={14}/></button>
                    </div>
                    <div style={{marginBottom:13}}><label className="adm-label">Nombre</label><input className="adm-input" placeholder="Ej: Facial Premium" value={editSvc.name} onChange={e=>setEditSvc(s=>({...s,name:e.target.value}))}/></div>
                    <div style={{marginBottom:13}}><label className="adm-label">Descripción</label><textarea className="adm-input" rows={3} value={editSvc.description} onChange={e=>setEditSvc(s=>({...s,description:e.target.value}))} style={{resize:"none"}}/></div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:13}}>
                      <div><label className="adm-label">Precio (CLP)</label><input className="adm-input" type="number" value={editSvc.price} onChange={e=>setEditSvc(s=>({...s,price:Number(e.target.value)}))}/></div>
                      <div><label className="adm-label">Duración (min)</label><input className="adm-input" type="number" value={editSvc.duration} onChange={e=>setEditSvc(s=>({...s,duration:Number(e.target.value)}))}/></div>
                    </div>
                    <div style={{marginBottom:13}}>
                      <label className="adm-label">Tipo de abono</label>
                      <select className="adm-input" value={editSvc.depositType} onChange={e=>setEditSvc(s=>({...s,depositType:e.target.value}))}>
                        <option value="none">Sin abono</option>
                        <option value="percentage">Porcentaje del precio</option>
                        <option value="fixed">Monto fijo (CLP)</option>
                      </select>
                    </div>
                    {editSvc.depositType!=="none"&&(
                      <div style={{marginBottom:13}}><label className="adm-label">{editSvc.depositType==="percentage"?"Porcentaje (%)":"Monto fijo (CLP)"}</label><input className="adm-input" type="number" value={editSvc.depositValue} onChange={e=>setEditSvc(s=>({...s,depositValue:Number(e.target.value)}))}/></div>
                    )}
                    <div style={{marginBottom:13}}>
                      <label className="adm-label">Imagen del servicio</label>
                      <ImageUpload value={editSvc.image} onChange={url=>setEditSvc(s=>({...s,image:url}))} label="Subir desde galería o PC"/>
                      <p style={{fontSize:11,color:"var(--a-muted)",margin:"8px 0 4px",fontFamily:"Inter"}}>O pega una URL:</p>
                      <input className="adm-input" placeholder="https://..." value={editSvc.image?.startsWith("data:")?"":editSvc.image} onChange={e=>setEditSvc(s=>({...s,image:e.target.value}))}/>
                    </div>
                    <div style={{display:"flex",gap:10,marginTop:20}}>
                      <button className="ab ab-g" style={{flex:1,justifyContent:"center"}} onClick={()=>setShowSvcForm(false)}>Cancelar</button>
                      <button className="ab ab-p" style={{flex:2,justifyContent:"center",padding:"10px"}} onClick={()=>{
                        if(services.find(s=>s.id===editSvc.id))setServices(p=>p.map(s=>s.id===editSvc.id?editSvc:s));
                        else setServices(p=>[...p,editSvc]);
                        toast_("Servicio guardado");setShowSvcForm(false);
                      }}>Guardar</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SCHEDULE */}
          {sec==="schedule"&&(
            <ScheduleSection schedule={schedule} setSchedule={setSchedule} dateOverrides={dateOverrides} setDateOverrides={setDateOverrides} enabledMonths={enabledMonths} setEnabledMonths={setEnabledMonths} showToast={toast_}/>
          )}

          {/* APPEARANCE */}
          {sec==="appearance"&&(
            <AppearanceSection settings={settings} setSettings={setSettings} showToast={toast_}/>
          )}

          {/* SETTINGS */}
          {sec==="settings"&&(
            <SettingsSection settings={settings} setSettings={setSettings} showToast={toast_}/>
          )}
        </div>
      </div>

      {showManual&&(
        <ManualBookingForm services={services} bookings={bookings} setBookings={setBookings} schedule={schedule} dateOverrides={dateOverrides} onClose={()=>setShowManual(false)} showToast={toast_}/>
      )}

      {toast&&<Toast msg={toast} type="adm" onClose={()=>setToast(null)}/>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// ROOT
// ═══════════════════════════════════════════════════════════════
export default function App() {
  const [view,setView]                     = useState("public");
  const [services,setServices]             = useState(INIT_SERVICES);
  const [bookings,setBookings]             = useState(INIT_BOOKINGS);
  const [schedule,setSchedule]             = useState(INIT_SCHEDULE);
  const [dateOverrides,setDateOverrides]   = useState({});  // { "YYYY-MM-DD": scheduleConfig }
  const [enabledMonths,setEnabledMonths]   = useState([]);
  const [settings,setSettings]             = useState(INIT_SETTINGS);

  const palette = PALETTES[settings.paletteId] || PALETTES.feminino;

  return (
    <>
      <GlobalStyles palette={palette}/>
      {view==="public"&&(
        <PublicPage
          services={services} bookings={bookings} setBookings={setBookings}
          schedule={schedule} dateOverrides={dateOverrides}
          enabledMonths={enabledMonths} settings={settings}
          palette={palette} onAdmin={()=>setView("adminLogin")}
        />
      )}
      {view==="adminLogin"&&(
        <AdminLogin onLogin={()=>setView("admin")} onBack={()=>setView("public")}/>
      )}
      {view==="admin"&&(
        <AdminPanel
          services={services} setServices={setServices}
          bookings={bookings} setBookings={setBookings}
          schedule={schedule} setSchedule={setSchedule}
          dateOverrides={dateOverrides} setDateOverrides={setDateOverrides}
          enabledMonths={enabledMonths} setEnabledMonths={setEnabledMonths}
          settings={settings} setSettings={setSettings}
          onLogout={()=>setView("public")}
        />
      )}
    </>
  );
}
