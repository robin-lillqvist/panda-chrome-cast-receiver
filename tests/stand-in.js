// Stands in for Google's Cast SDK, so player.js runs in an ordinary browser.
const H={},I={};let MOVED=true,S='IDLE',INFO={},sent=[],custom={},canEdit=false;
const mgr={setMediaElement(){},setMessageInterceptor(t,f){I[t]=f},addEventListener(n,f){for(const x of [].concat(n))(H[x]=H[x]||[]).push(f)},getPlayerState:()=>S,getCurrentTimeSec:()=>12,getDurationSec:()=>6000,getMediaInformation:()=>INFO,
addSupportedMediaCommands(c){canEdit=c===4096},broadcastStatus(m,id){sent.push([id,JSON.stringify(I.MEDIA_STATUS({media:m?INFO:undefined,supportedMediaCommands:15,activeTrackIds:null}))])}};
window.cast={framework:{system:{MessageType:{JSON:'JSON'}},CastReceiverContext:{getInstance:()=>({getPlayerManager:()=>mgr,start(){},addCustomMessageListener(n,f){custom[n]=f}})},messages:{PlayerState:{PLAYING:'PLAYING',PAUSED:'PAUSED',IDLE:'IDLE',BUFFERING:'BUFFERING'},MessageType:{LOAD:'LOAD',MEDIA_STATUS:'MEDIA_STATUS',EDIT_TRACKS_INFO:'EDIT'}},events:{EventType:{PLAYING:'p',PAUSE:'a',BUFFERING:'b',TIME_UPDATE:'t',MEDIA_FINISHED:'f',SEEKING:'s',SEEKED:'d'}}}};
Object.defineProperty(document.getElementById('video'),'played',{get:()=>({length:MOVED?1:0})});
const fire=(s,n)=>{S=s;(H[n]||[]).forEach(f=>f())};
