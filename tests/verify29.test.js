// Núcleo do verificador de número: máscara, normalização, detecção de número parecido e classificação.
// Uso: node tests/verify29.test.js
const V=require('../sales-private/verify29.js');
let ok=0,bad=0;const eq=(n,a,b)=>{if(JSON.stringify(a)===JSON.stringify(b))ok++;else{bad++;console.log('FALHOU',n,'\n  obtido:',JSON.stringify(a),'\n  esperado:',JSON.stringify(b))}};
// máscara progressiva (fixo e celular)
const steps=['','1','13','133','1338','13387','133878','1338782','13387827','133878273','1338782730'];
eq('fixo passo a passo',steps.map(V.maskPhone),['','(1','(13','(13) 3','(13) 38','(13) 387','(13) 3878','(13) 3878-2','(13) 3878-27','(13) 3878-273','(13) 3878-2730']);
const m=['1','13','139','1399','13997','139970','1399705','13997052','139970527','1399705273','13997052730'];
eq('celular passo a passo',m.map(V.maskPhone),['(1','(13','(13) 9','(13) 99','(13) 997','(13) 9970','(13) 99705','(13) 99705-2','(13) 99705-27','(13) 99705-273','(13) 99705-2730']);
eq('com +55',V.maskPhone('+55 13 99705-2730'),'(13) 99705-2730');
eq('com 55 colado',V.maskPhone('5513997052730'),'(13) 99705-2730');
eq('com letras e símbolos',V.maskPhone('(13) abc 3878-2730!'),'(13) 3878-2730');
eq('excesso de dígitos é cortado',V.maskPhone('133878273099999'),'(13) 3878-2730');
eq('vazio',V.maskPhone(''),'');eq('só símbolos',V.maskPhone('()- '),'');
eq('completo fixo',V.isComplete('1338782730'),true);eq('incompleto fixo',V.isComplete('133878273'),false);
eq('celular precisa de 11',V.isComplete('1399705273'),false);eq('celular completo',V.isComplete('13997052730'),true);
// distância de edição
eq('dl igual',V.dl('1338782730','1338782730'),0);eq('dl troca de 1',V.dl('1338782736','1338782730'),1);
eq('dl transposição conta 1',V.dl('1338787230','1338782730'),1);eq('dl 2 trocas',V.dl('1338782766','1338782730'),2);
// classificação
const off=[{n:'1338782730',type:'fixed'},{n:'13997052730',type:'whats'}];
const c=(v,s)=>V.classify(v,off,s).state;
eq('vazio',c(''),'idle');eq('incompleto',c('(13) 3878-27'),'incomplete');
eq('fixo oficial',c('(13) 3878-2730'),'official');eq('whats oficial',c('(13) 99705-2730'),'official');
eq('oficial com +55',c('+55 (13) 3878-2730'),'official');
eq('parecido: 1 dígito',c('(13) 3878-2736'),'lookalike');eq('parecido: 2 dígitos',c('(13) 3878-2766'),'lookalike');
eq('parecido: dígitos trocados',c('(13) 3878-7230'),'lookalike');
eq('parecido: mesmo número, outro DDD',c('(11) 3878-2730'),'lookalike');
eq('desconhecido',c('(21) 2555-1111'),'unknown');eq('celular desconhecido',c('(13) 98888-1111'),'unknown');
eq('sensibilidade 0 desliga o "parecido"',c('(13) 3878-2736',0),'unknown');
eq('sensibilidade 1: 1 dígito ainda é parecido',c('(13) 3878-2736',1),'lookalike');
eq('sensibilidade 1: 2 dígitos já não',c('(13) 3878-2766',1),'unknown');
const r=V.classify('(13) 3878-2736',off,2);eq('aponta o oficial mais próximo',r.match.n,'1338782730');
eq('celular parecido aponta o whats',V.classify('(13) 99705-2731',off,2).match.n,'13997052730');
// placeholders
eq('placeholders',V.fill('Ligue {fixo}; você digitou {numero}; oficial {oficial} ({tipo}) {x}',{numero:'A',oficial:'B',tipo:'C',fixo:'D'}),'Ligue D; você digitou A; oficial B (C) {x}');
console.log('ok='+ok+' falhas='+bad);process.exit(bad?1:0)
