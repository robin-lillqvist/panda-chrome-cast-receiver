const pick=q=>{if(!canEdit)return 'not supported';if(!q.activeTrackIds.every(i=>(INFO.tracks||[]).some(t=>t.trackId===i)))return 'INVALID_PARAMS';return I.EDIT(q)};
const out=[],ok=(n,a,b)=>out.push((JSON.stringify(a)===JSON.stringify(b)?'ok   ':'FAIL ')+n+(JSON.stringify(a)===JSON.stringify(b)?'':' got '+JSON.stringify(a)+' want '+JSON.stringify(b)));
const txt=()=>{castPlayer.showSubtitles(12);return document.getElementById('subtitles').textContent};
const T=[{trackId:1,type:'AUDIO',name:'Danish'},{trackId:2,type:'AUDIO',name:'Swedish'},{trackId:1004,type:'TEXT',name:'Swedish'},{trackId:1005,type:'TEXT',name:'English'}];
const load=(film,tracks,ids)=>{INFO={customData:{film},metadata:{title:'x'}};const q={media:Object.assign({tracks},INFO),activeTrackIds:ids};I.LOAD(q);fire('PLAYING','p');return q};
const say=(film,track,lines)=>custom({data:track===undefined?{film,lines}:{film,track,lines}}), last=()=>JSON.parse(sent[sent.length-1][1]);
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
// What config.js says
const c=window.castPlayerConfig, logo=()=>document.getElementById('logo').getAttribute('src'), fill=()=>document.documentElement.style.getPropertyValue('--fill');
ok('name',[document.title,document.getElementById('name').textContent],[c.name,c.name]);ok('welcome',document.getElementById('welcome-text').textContent,c.welcome);
const main=(c.logos||{}).main||null;ok('logo',logo(),main);
castPlayer.setTheme({logo:'https://example.com/x.png'});ok('a logo by its address',logo(),'https://example.com/x.png');
document.getElementById('logo').onerror();ok('one that fails gives way',logo(),main);document.getElementById('logo').onerror();ok('and never goes round',logo(),null);
castPlayer.setTheme({logo:'http://example.com/x.png'});ok('only https',logo(),main);castPlayer.setTheme({logo:'javascript:1'});ok('and nothing else',logo(),main);castPlayer.setTheme({});ok('no logo asked for',logo(),main);castPlayer.setTheme({logo:'constructor'});ok('nor an odd name',logo(),main);
for(const [name,file] of Object.entries(c.logos||{})){castPlayer.setTheme({logo:name});ok('logo '+name,logo(),file);castPlayer.setTheme({panda:name});ok('the old way, '+name,logo(),file)}
castPlayer.setTheme({fill:['#010203']});ok('one colour',fill(),'linear-gradient(90deg, #010203, #010203)');castPlayer.setTheme({fill:['red;}']});ok('only real colours',fill(),'linear-gradient(90deg, #010203, #010203)');
document.body.innerHTML='<pre>'+out.join('\n')+'</pre>';document.title='done';
