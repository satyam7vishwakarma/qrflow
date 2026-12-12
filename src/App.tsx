import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  QrCode, Link, Type, Wifi, Mail, Phone,
  MessageSquare, Download, Sun, Moon,
  ShieldCheck, Palette, ScanLine, RefreshCw,
  CheckCircle, AlertCircle, Copy
} from "lucide-react";

type Mode = "url" | "text" | "wifi" | "email" | "phone" | "sms";
type Level = "L" | "M" | "Q" | "H";

const modes = [
  { id: "url", label: "Website URL", icon: Link },
  { id: "text", label: "Text", icon: Type },
  { id: "wifi", label: "Wi-Fi", icon: Wifi },
  { id: "email", label: "Email", icon: Mail },
  { id: "phone", label: "Phone", icon: Phone },
  { id: "sms", label: "SMS", icon: MessageSquare }
] as const;

const wifiEscape = (value: string) =>
  value.replace(/[\\;,":]/g, "\\$&");

function luminance(hex: string) {
  const rgb = [1,3,5].map(i =>
    parseInt(hex.slice(i,i+2),16)/255
  ).map(v => v<=0.04045
    ? v/12.92
    : Math.pow((v+0.055)/1.055,2.4)
  );

  return rgb[0]*0.2126+rgb[1]*0.7152+rgb[2]*0.0722;
}

export default function App() {
  const [dark,setDark] = useState(true);
  const [mode,setMode] = useState<Mode>("url");
  const [url,setUrl] = useState("https://satyam-portfolio-plum-phi.vercel.app/");
  const [text,setText] = useState("");
  const [ssid,setSsid] = useState("");
  const [password,setPassword] = useState("");
  const [security,setSecurity] = useState("WPA");
  const [hidden,setHidden] = useState(false);
  const [email,setEmail] = useState("");
  const [subject,setSubject] = useState("");
  const [message,setMessage] = useState("");
  const [phone,setPhone] = useState("");
  const [sms,setSms] = useState("");

  const [foreground,setForeground] = useState("#111827");
  const [background,setBackground] = useState("#ffffff");
  const [size,setSize] = useState(512);
  const [level,setLevel] = useState<Level>("M");
  const [margin,setMargin] = useState(4);
  const [png,setPng] = useState("");
  const [svg,setSvg] = useState("");
  const [error,setError] = useState("");
  const [copied,setCopied] = useState(false);

  function getPayload(): string {
    switch(mode) {
      case "url": {
        const value = url.trim();
        if(!value) return "";
        const parsed = new URL(value);
        if(!["http:","https:"].includes(parsed.protocol))
          throw new Error("Enter a valid HTTP or HTTPS URL.");
        return parsed.href;
      }
      case "text":
        return text;
      case "wifi":
        if(!ssid.trim()) return "";
        if(security!=="nopass"&&!password)
          throw new Error("Enter a Wi-Fi password.");
        return `WIFI:T:${security};S:${wifiEscape(ssid)};P:${security==="nopass"?"":wifiEscape(password)};H:${hidden};;`;
      case "email":
        if(!email.trim())return "";
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
          throw new Error("Enter a valid email address.");
        return `mailto:${encodeURIComponent(email.trim()).replaceAll("%40","@")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
      case "phone":
        if(!phone.trim())return "";
        if(!/^\+?[\d ()-]+$/.test(phone.trim()))
          throw new Error("Enter a valid phone number.");
        return `tel:${phone.replace(/[\s()-]/g,"")}`;
      case "sms":
        if(!phone.trim())return "";
        if(!/^\+?[\d ()-]+$/.test(phone.trim()))
          throw new Error("Enter a valid phone number.");
        return `sms:${phone.replace(/[\s()-]/g,"")}?body=${encodeURIComponent(sms)}`;
    }
  }

  let payload = "";
  let validation = "";

  try {
    payload = getPayload();
  } catch(e) {
    validation = e instanceof Error ? e.message : "Invalid input";
  }

  const contrast =
    (Math.max(luminance(foreground),luminance(background))+0.05)/
    (Math.min(luminance(foreground),luminance(background))+0.05);

  const contrastWarning =
    contrast<4.5 || luminance(foreground)>=luminance(background);

  useEffect(()=>{
    let cancelled=false;

    setPng("");
    setSvg("");
    setError("");
    setCopied(false);

    if(!payload || validation)return;

    const options = {
      width:size,
      margin,
      errorCorrectionLevel:level,
      color:{
        dark:foreground,
        light:background
      }
    };

    Promise.all([
      QRCode.toDataURL(payload,options),
      QRCode.toString(payload,{...options,type:"svg"})
    ]).then(([image,vector])=>{
      if(!cancelled){
        setPng(image);
        setSvg(vector);
      }
    }).catch(()=>{
      if(!cancelled)setError(
        "Unable to generate QR code. Try shorter content."
      );
    });

    return ()=>{cancelled=true};
  },[payload,validation,size,margin,level,foreground,background]);

  function download(format:"png"|"svg") {
    if(!png||!svg)return;

    const href=format==="png"
      ? png
      : URL.createObjectURL(
          new Blob([svg],{type:"image/svg+xml"})
        );

    const a=document.createElement("a");
    a.href=href;
    a.download=`qrflow-${mode}.${format}`;
    a.click();

    if(format==="svg"){
      setTimeout(()=>URL.revokeObjectURL(href),1000);
    }
  }

  async function copyContent(){
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
    } catch {
      setError("Clipboard unavailable.");
    }
  }

  function resetColors(){
    setForeground("#111827");
    setBackground("#ffffff");
    setSize(512);
    setMargin(4);
    setLevel("M");
  }

  return (
    <div className={`app ${dark?"":"light"}`}>
      <header>
        <a href="./" className="brand">
          <span className="logo"><QrCode size={27}/></span>
          <span>QR<span>Flow</span><small>SMART QR GENERATOR</small></span>
        </a>
        <div className="header-actions">
          <span className="privacy-label"><ShieldCheck size={16}/> Local generation</span>
          <button className="icon" aria-label="Toggle theme"
            onClick={()=>setDark(!dark)}>
            {dark?<Sun size={20}/>:<Moon size={20}/>}
          </button>
        </div>
      </header>

      <main>
        <section className="intro">
          <span className="eyebrow"><ScanLine size={17}/> CREATE. CUSTOMIZE. SHARE.</span>
          <h1>Generate QR codes.<br/><em>Without limits on creativity.</em></h1>
          <p>Create personalized QR codes directly in your browser.</p>
        </section>

        <div className="workspace">
          <section className="panel">
            <h2>01 / Choose QR type</h2>
            <div className="modes">
              {modes.map(({id,label,icon:Icon})=>(
                <button key={id}
                  className={mode===id?"active":""}
                  onClick={()=>setMode(id)}>
                  <Icon size={21}/>{label}
                </button>
              ))}
            </div>

            <h2>02 / Enter your content</h2>

            {mode==="url"&&(
              <label>Website URL
                <input type="url" value={url}
                  placeholder="https://example.com"
                  onChange={e=>setUrl(e.target.value)}/>
              </label>
            )}

            {mode==="text"&&(
              <label>Your text
                <textarea rows={5} maxLength={2000}
                  value={text} placeholder="Enter your message..."
                  onChange={e=>setText(e.target.value)}/>
              </label>
            )}

            {mode==="wifi"&&<>
              <label>Network name (SSID)
                <input value={ssid} maxLength={128}
                  onChange={e=>setSsid(e.target.value)}/>
              </label>
              <label>Security type
                <select value={security} onChange={e=>setSecurity(e.target.value)}>
                  <option value="WPA">WPA / WPA2</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">No password</option>
                </select>
              </label>
              {security!=="nopass"&&(
                <label>Network password
                  <input type="password" autoComplete="off"
                    value={password} onChange={e=>setPassword(e.target.value)}/>
                </label>
              )}
              <label className="checkbox">
                <input type="checkbox" checked={hidden}
                  onChange={e=>setHidden(e.target.checked)}/>
                Hidden network
              </label>
              <p className="hint">Anyone scanning this QR code can read the Wi-Fi credentials. Share it only with trusted people.</p>
            </>}

            {mode==="email"&&<>
              <label>Email address
                <input type="email" value={email}
                  onChange={e=>setEmail(e.target.value)}/>
              </label>
              <label>Subject
                <input value={subject}
                  onChange={e=>setSubject(e.target.value)}/>
              </label>
              <label>Message
                <textarea rows={3} value={message}
                  onChange={e=>setMessage(e.target.value)}/>
              </label>
            </>}

            {(mode==="phone"||mode==="sms")&&(
              <label>Phone number
                <input type="tel" value={phone}
                  placeholder="+91..."
                  onChange={e=>setPhone(e.target.value)}/>
              </label>
            )}

            {mode==="sms"&&(
              <label>SMS message
                <textarea rows={3} value={sms}
                  onChange={e=>setSms(e.target.value)}/>
              </label>
            )}

            <div className="split customization">
              <h2>03 / Customize</h2>
              <button className="secondary" onClick={resetColors}>
                <RefreshCw size={16}/> Reset
              </button>
            </div>

            <div className="colors">
              <label>QR color
                <div className="color-field">
                  <input type="color" value={foreground}
                    onChange={e=>setForeground(e.target.value)}/>
                  <span>{foreground.toUpperCase()}</span>
                </div>
              </label>
              <label>Background color
                <div className="color-field">
                  <input type="color" value={background}
                    onChange={e=>setBackground(e.target.value)}/>
                  <span>{background.toUpperCase()}</span>
                </div>
              </label>
            </div>

            <div className="split"><label htmlFor="size">Image size</label><b>{size} px</b></div>
            <input type="range" id="size" min="256" max="1024" step="64"
              value={size} onChange={e=>setSize(Number(e.target.value))}/>

            <div className="split"><label htmlFor="margin">Quiet zone</label><b>{margin} modules</b></div>
            <input type="range" id="margin" min="4" max="8"
              value={margin} onChange={e=>setMargin(Number(e.target.value))}/>

            <label>Error correction
              <select value={level} onChange={e=>setLevel(e.target.value as Level)}>
                <option value="L">Low - L</option>
                <option value="M">Medium - M</option>
                <option value="Q">Quartile - Q</option>
                <option value="H">High - H</option>
              </select>
            </label>

            {contrastWarning&&(
              <p className="warning">
                <AlertCircle size={18}/>
                Use dark QR modules on a light background for better scanning.
              </p>
            )}
          </section>

          <section className="panel preview">
            <div className="split">
              <h2>Live preview</h2>
              {png&&<span className="ready"><CheckCircle size={16}/> Ready</span>}
            </div>

            <div className="preview-area">
              {png?(
                <img src={png} alt="Generated QR code" className="qr-image"/>
              ):(
                <div className="empty">
                  <QrCode size={95} strokeWidth={1}/>
                  <p>{payload&&!validation?"Generating QR code...":"Enter content to generate a QR code"}</p>
                </div>
              )}
            </div>

            {(error||validation)&&(
              <p className="warning" role="alert">
                <AlertCircle size={18}/>{validation||error}
              </p>
            )}

            <div className="details">
              <div><small>Format</small><strong>PNG / SVG</strong></div>
              <div><small>Resolution</small><strong>{size} x {size}</strong></div>
              <div><small>Correction</small><strong>{level}</strong></div>
            </div>

            <div className="download-buttons">
              <button className="primary" disabled={!png}
                onClick={()=>download("png")}>
                <Download size={19}/> Download PNG
              </button>
              <button className="secondary" disabled={!svg}
                onClick={()=>download("svg")}>
                <Download size={19}/> Download SVG
              </button>
            </div>

            <button className="secondary full" disabled={!png||mode==="wifi"}
              onClick={()=>void copyContent()}>
              {copied?<CheckCircle size={18}/>:<Copy size={18}/>}
              {copied?"Copied!":"Copy QR content"}
            </button>

            <p className="hint">Scan your QR code before printing or sharing to confirm compatibility with your device.</p>
          </section>
        </div>

        <div className="info-grid">
          {[
            {icon:Palette,title:"Fully customizable",text:"Personalize colors, resolution and QR settings."},
            {icon:ShieldCheck,title:"Privacy first",text:"QR generation takes place inside your browser."},
            {icon:Download,title:"Flexible exports",text:"Download PNG images or scalable SVG files."}
          ].map(({icon:Icon,title,text})=>(
            <article className="panel info" key={title}>
              <Icon size={26}/><h3>{title}</h3><p>{text}</p>
            </article>
          ))}
        </div>

        <footer>
          <span>QRFlow - Built by Satyam Vishwakarma</span>
          <a href="https://github.com/satyam7vishwakarma"
            target="_blank" rel="noreferrer">GitHub</a>
        </footer>
      </main>
    </div>
  );
}