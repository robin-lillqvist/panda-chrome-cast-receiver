const html=document.documentElement, style=n=>html.style.getPropertyValue('--'+n), src=()=>document.getElementById('logo').getAttribute('src'), text=i=>document.getElementById(i).textContent;
const send=look=>custom['urn:x-cast:castplayer']({data:JSON.stringify({look})});
const pick=q=>{if(!canEdit)return 'not supported';if(!q.activeTrackIds.every(i=>(INFO.tracks||[]).some(t=>t.trackId===i)))return 'INVALID_PARAMS';return I.EDIT(q)};
const out=[],ok=(n,a,b)=>out.push((JSON.stringify(a)===JSON.stringify(b)?'ok   ':'FAIL ')+n+(JSON.stringify(a)===JSON.stringify(b)?'':' got '+JSON.stringify(a)+' want '+JSON.stringify(b)));
const txt=()=>{castPlayer.showSubtitles(12);return document.getElementById('subtitles').textContent};
const T=[{trackId:1,type:'AUDIO',name:'Danish'},{trackId:2,type:'AUDIO',name:'Swedish'},{trackId:1004,type:'TEXT',name:'Swedish'},{trackId:1005,type:'TEXT',name:'English'}];
const load=(film,tracks,ids)=>{INFO={customData:{film},metadata:{title:'x'}};const q={media:Object.assign({tracks},INFO),activeTrackIds:ids};I.LOAD(q);fire('PLAYING','p');return q};
const old='urn:x-cast:pandaplayer.subtitles', channel='urn:x-cast:castplayer';
const say=(film,track,lines)=>track===undefined?custom[old]({data:{film,lines}}):custom[channel]({data:{subtitles:{film,track,lines}}}), last=()=>JSON.parse(sent[sent.length-1][1]);
ok('black until a look comes',[html.dataset.look,getComputedStyle(document.getElementById('welcome')).opacity],['waiting','0']);
// older app
load('a',undefined,undefined);say('a',undefined,[[11000,13000,'gammal']]);ok('older app shows its lines',txt(),'gammal');
ok('older app: status untouched',I.MEDIA_STATUS({a:1}),{a:1});ok('older app: edit goes on',I.EDIT({x:1}),{x:1});ok('older app: nothing sent',sent.length,0);
// new app
let q=load('b',T,[2]);ok('Google gets no tracks',[q.media.tracks,q.activeTrackIds],[undefined,undefined]);ok('no old lines',txt(),'');
let st=I.MEDIA_STATUS({media:{contentId:'c'},supportedMediaCommands:15});ok('status lists tracks',[st.media.tracks.length,st.media.contentId,st.activeTrackIds,st.supportedMediaCommands],[4,'c',[2],4111]);
say('b',1004,[[11000,13000,'svenska'],[11000,13000,'skylt']]);ok('first lines are on',txt(),'skylt\nsvenska');ok('phone is told',last().activeTrackIds,[2,1004]);
say('b',1004,[[11000,13000,'svenska'],[11000,13000,'skylt']]);ok('sent twice, shown once',txt(),'skylt\nsvenska');ok('told once',sent.length,1);
ok('edit answered here',pick({requestId:7,activeTrackIds:[2,1005]}),null);ok('answer has its number',[sent[1][0],last().activeTrackIds],[7,[2,1005]]);ok('nothing of it yet',txt(),'');
say('b',1005,[[11000,13000,'english']]);ok('the other language',txt(),'english');
pick({requestId:8,activeTrackIds:[2]});ok('off',txt(),'');say('b',1005,[[11500,13000,'late']]);ok('stays off',txt(),'');
load('b',T,[1]);say('b',1004,[[11600,13000,'x']]);ok('off after new audio too',[txt(),last().activeTrackIds],['',[2]]);
load('b',T,[1,1005]);ok('kept after new audio',txt(),'english\nlate');
load('c',T,[2]);ok('another film starts clean',txt(),'');say('c',1004,[[11000,13000,'ny']]);ok('and gets its own',txt(),'ny');
load('d',T,[2]);pick({requestId:9,activeTrackIds:[2]});say('d',1004,[[11000,13000,'n']]);ok('off before any came',txt(),'');
// An ordinary app: nothing in customData, tracks with addresses of their own.
INFO={metadata:{title:'x'}};q={media:{tracks:T,metadata:{title:'Plain'}},activeTrackIds:[1005]};I.LOAD(q);fire('PLAYING','p');
ok('ordinary tracks are left alone',[q.media.tracks.length,q.activeTrackIds],[4,[1005]]);ok('and its status',I.MEDIA_STATUS({a:1}),{a:1});
ok('and its picks',I.EDIT({x:1}),{x:1});ok('its title shows',document.querySelector('#controls .title').textContent,'Plain');
ok('a film ends the wait',html.dataset.look,'ready');
// The look an app sends
html.dataset.look='waiting';
send({name:'My Player',accent:'Player',welcome:'Hi',live:'NU',logo:'https://example.com/x.png',clock:'off',controlsFor:9,stylesheet:'https://example.com/x.css',
  colours:{background:'#010101',glow:'#020202',fill:['#030303','#040404'],text:'#050505',badge:'#060606',badgeText:'#070707'},subtitles:{size:1.5,colour:'#080808',background:'#090909CC'}});
ok('a look ends the wait',html.dataset.look,'ready');ok('name',[document.title,text('name'),document.querySelector('#name b').textContent],['My Player','My Player','Player']);
ok('texts',[text('welcome-text'),text('live'),text('clock')],['Hi','NU','']);ok('logo',src(),'https://example.com/x.png');
ok('colours',['background','glow','text','badge','badge-text'].map(style),['#010101','#020202','#050505','#060606','#070707']);ok('fill',style('fill'),'linear-gradient(90deg, #030303, #040404)');
ok('subtitles',['subtitle-size','subtitle-colour','subtitle-background'].map(style),['1.5','#080808','#090909CC']);
ok('stylesheet',document.getElementById('stylesheet').href,'https://example.com/x.css');
document.getElementById('logo').onerror();ok('a logo that fails is left out',src(),null);
send({logo:'http://x.se/x.png',stylesheet:'javascript:1',clock:5,controlsFor:0,name:['x'],colours:{background:'red;}',fill:[],glow:'#12'},subtitles:{size:99}});
const usual=window.castPlayerLook;
ok('nonsense gives the usual look',[src(),document.getElementById('stylesheet'),text('name'),style('background'),style('glow'),style('subtitle-size'),style('fill')],[null,null,usual.name,usual.colours.background,usual.colours.glow,'1','linear-gradient(90deg, #FFFFFF, #FFFFFF)']);
ok('and a clock',text('clock').length,5);ok('nothing stays from the look before',[style('text'),text('welcome-text')],[usual.colours.text,usual.welcome]);
for(const odd of [null,5,'x',[]])send(odd);ok('odd looks are survived',text('welcome-text'),usual.welcome);
send({name:'<img src=x>'});ok('a name is only text',[text('name'),document.querySelector('#name img')],['<img src=x>',null]);
I.LOAD({media:{customData:{look:{name:'With a film'}},metadata:{}}});ok('a look with a film',text('name'),'With a film');
I.LOAD({media:{metadata:{}}});ok('a film without one keeps it',text('name'),'With a film');
I.LOAD({media:{customData:{theme:{background:'#111111',panda:'visor'}},metadata:{}}});ok('an older app: its colours',[style('background'),text('name')],['#111111',usual.name]);
const state=()=>document.body.dataset.state,shown=()=>document.body.classList.contains('shows-controls');
fire('PLAYING','p');fire('PAUSED','a');ok('paused: the controls',[state(),shown()],['paused',true]);
MOVED=false;I.LOAD({media:{metadata:{title:'Next'}}});ok('loading: only its own screen',[state(),shown()],['opening',false]);
fire('PLAYING','p');fire('BUFFERING','b');fire('PLAYING','t');ok('"playing" without a picture is still loading',[state(),shown()],['opening',false]);
fire('IDLE','f');ok('the film before ending late changes nothing',state(),'opening');
MOVED=true;fire('PLAYING','t');ok('the film starts without controls',[state(),shown()],['playing',false]);
fire('BUFFERING','b');ok('then a stop is a stop',state(),'buffering');
fire('IDLE','f');ok('at its end: the welcome screen',state(),'idle');
const result=document.createElement('pre');result.textContent=out.join('\n');document.documentElement.appendChild(result);
