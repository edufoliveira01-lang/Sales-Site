// Paridade entre o interpretador de ênfase do servidor (PHP) e o do painel (JS).
// Uso: node tests/inline28.test.js
const fs=require('fs'),cp=require('child_process'),os=require('os'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../sales-private/admin.html'),'utf8');
const src=html.slice(html.indexOf('/*EMPH-START*/'),html.indexOf('/*EMPH-END*/'));
eval(src+';global.emph28=emph28');
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;');
const cases=['**a**','*a*','__a__','~~a~~','==a==','***a***','**a *b* c**','*a **b** c*','**a *b c** d*','a * b','2 * 3 * 4','x ** y','**sem fim','*sem fim','__a __b__ c__','==a ~~b~~ c==','**a** e *b* e __c__','texto & "aspas" <b>','**negrito *itálico* fim** depois','***a** b*','*a **b***','a==b','a____b','~~ ~~','** **','**a**b**c**','snake__case__name','2 * 3 e 5 ** 2','a ** b * c','*a ** b','**a * b','x *** y','***a* b**'];
const f=path.join(os.tmpdir(),'inline28-cases.json');fs.writeFileSync(f,JSON.stringify(cases));
const php=JSON.parse(cp.execFileSync('php',[path.join(__dirname,'inline28-helper.php'),f]).toString());
let ok=0,bad=0;
cases.forEach((c,i)=>{const js=emph28(esc(c));if(js===php[i])ok++;else{bad++;console.log('DIVERGE',JSON.stringify(c),'\n  js :',js,'\n  php:',php[i])}});
const must={'***a***':'<strong><em>a</em></strong>','**a *b* c**':'<strong>a <em>b</em> c</strong>','**negrito *itálico* fim** depois':'<strong>negrito <em>itálico</em> fim</strong> depois','a * b':'a * b','2 * 3 * 4':'2 <em> 3 </em> 4','**sem fim':'**sem fim','2 * 3 e 5 ** 2':'2 * 3 e 5 ** 2'};
for(const [k,v] of Object.entries(must)){const g=emph28(esc(k));if(g===v)ok++;else{bad++;console.log('ESPERADO',JSON.stringify(k),'=>',v,'\n  obtido:',g)}}
console.log('ok='+ok+' falhas='+bad);process.exit(bad?1:0)
