/* ============================================================================
 * Estoque de alianças — página da extensão (estoque.html)
 * Veio de estoque/estoque-aliancas.html (branch claude/estoque-aliancas). A lógica de contagem é a mesma;
 * a camada de dados do artifact (claude.use('db')) virou o Supabase da equipe, com a sessão do Hub
 * (chrome.storage.local['sp_hub_session']) e a renovação de token pelo background (auth.refresh).
 * Tabelas: estoque_contagens, estoque_itens, estoque_pesos — migration 20261214160000_estoque_aliancas.
 * ========================================================================== */
(() => {
'use strict';

const CFG = {
  supabaseUrl: 'https://dqiosohjicnruwrhxeou.supabase.co',
  supabaseKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRxaW9zb2hqaWNucnV3cmh4ZW91Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI0OTI0NzcsImV4cCI6MjA4ODA2ODQ3N30.y5LVH3Lb9xDuHLDVvDaNCrzuS2RsJenI0EqgVtHBWfM'
};
const HUB_SESSION_KEY = 'sp_hub_session';
const THEME_KEY = 'sp.ui.theme';

/* ---------- tema (o mesmo da extensão) ---------- */
const darkMedia = window.matchMedia('(prefers-color-scheme: dark)');
let themePref = 'system';
function applyTheme() {
  const dark = themePref === 'dark' || (themePref === 'system' && darkMedia.matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
}
if (typeof chrome !== 'undefined' && chrome.storage?.local) {
  chrome.storage.local.get(THEME_KEY, (d) => { themePref = d?.[THEME_KEY] || 'system'; applyTheme(); });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[THEME_KEY]) { themePref = changes[THEME_KEY].newValue || 'system'; applyTheme(); }
  });
}
darkMedia.addEventListener?.('change', applyTheme);
applyTheme();

/* ---------- catálogo de Julho/2026 (igual a estoque/catalogo-pesos-julho-2026.json) ----------
   Cada aro: [aro, peso_medio, peso_estoque_g, peso_caixa_g, ref]. Com "m4":1 o peso médio é de 4 unidades. */
const CAT=[{"id":"4mm-original","cat":"4mm","name":"4mm Original","s":[[10,5.4,null,78],[11,5.4,null,137],[12,5.5,null,423],[13,5.8,null,458],[14,5.8,138,558,5.75],[15,6,210,467,6.25],[16,6,397,618,6.75],[17,6.2,416,568,7.25],[18,6.2,581,459,7.5],[19,6.4,852,217,8],[20,6.4,808,379,8.5],[21,6.6,817,402],[22,6.5,331,692,9.25],[23,6.7,542,291,9.5],[24,6.5,252,522,10],[25,6.6,422,288,10.5],[26,6.8,452,448,10.75],[27,6.7,216,304,11],[28,7,222,206],[29,7.4,null,450],[30,7.4,null,334],[31,7.4,null,198],[32,7.7,null,80],[33,7.7,null,99],[34,7.7,null,96],[35,7.9,null,93]]},
{"id":"4mm-chan","cat":"4mm","name":"4mm Chan","s":[[10,5,null,78],[11,5.5,null,68],[12,5.6,null,206],[13,5.8,null,203],[14,5.8,null,282,5.75],[15,6,null,270],[16,6.2,null,433,6.75],[17,6.2,null,638,7.25],[18,6.2,null,644,7.5],[19,6.5,289,365,8],[20,6.5,null,649,8.5],[21,6.7,292,443],[22,6.8,null,492,9.25],[23,6.8,481,211,9.5],[24,7,null,320,10],[25,7.1,null,412,10.5],[26,7,null,596,10.75],[27,7.2,194,390],[28,7.4,null,256],[29,7.4,null,135],[30,7.5,null,155],[31,7.6,null,169],[32,7.9,null,57],[33,8.2,null,55],[34,8.2,null,81],[35,8]]},
{"id":"4mm-friso","cat":"4mm","name":"4mm Friso","s":[[10,5.2,282,151],[11,5.5,null,107],[12,5.6,null,324],[13,5.7,null,360],[14,5.8,387,212,5.75],[15,5.8,231,501,6.25],[16,6.1,718,315,6.75],[17,6.2,578,453,7],[18,6.1,1026,283,7.5],[19,6.3,608,467,8],[20,6.3,1002,423,8.5],[21,6.4,null,614,8.75],[22,6.4,619,285,9.25],[23,6.5,796,264,9.5],[24,6.7,344,529,10],[25,6.8,361,497,10.5],[26,7,555,500,10.75],[27,7,137,481,11.25],[28,7.3,380,131,11.75],[29,7.5,null,391],[30,7.5,null,409],[31,7.5,null,242],[32,7.8,null,162],[33,8,null,103],[34,8,null,131],[35,8.1,null,51]]},
{"id":"4mm-reta","cat":"4mm","name":"4mm Reta","s":[[10,5.2,null,8],[11,5.4],[12,5.6],[13,5.6],[14,5.8,null,51],[15,5.8,null,149],[16,6,null,94],[17,6.1,null,113],[18,6.1,null,26],[19,6.3,null,121],[20,6.3,null,162],[21,6.4,null,28],[22,6.6,null,29],[23,6.6,null,36],[24,6.7,null,15],[25,7.2,null,69],[26,7,null,30],[27,7,null,31],[28,7.2,null,216],[29,7.5,null,364],[30,7.5,null,31],[31,7.5,null,81],[32,7.7,null,10],[33,7.9,null,108],[34,8,null,128],[35,8.1,null,28]]},
{"id":"6mm-original","cat":"6mm","name":"6mm Original","note":"Na planilha, os aros 29, 31 e 33 usavam o peso de outro aro na fórmula (erro de digitação). Aqui foi corrigido.","s":[[10,8,null,70],[11,8,null,72],[12,8.2,null,251],[13,8.2,null,65],[14,8.1,null,406],[15,8.5,567,37],[16,8.6,756,277],[17,8.9,663,360],[18,9.2,685,577],[19,9,1605,268],[20,9.4,406,582],[21,9.5,1232,26],[22,9.8,1145,285],[23,9.8,1985,118],[24,9.9,941,32],[25,9.5,608,646],[26,10,1440,443],[27,10,285,720],[28,10,1781,632],[29,10,181,423],[30,10.2,null,571],[31,10.6,null,320],[32,10.7,null,163],[33,10.7,null,173],[34,11,null,110],[35,11.2,null,125]]},
{"id":"6mm-chan","cat":"6mm","name":"6mm Chan","note":"Na planilha, os aros 29, 31 e 33 usavam o peso de outro aro na fórmula (erro de digitação). Aqui foi corrigido.","s":[[10,8,null,99],[11,8,null,82],[12,8.2,null,174],[13,8.2,null,261],[14,8.1,null,218],[15,8.5,217,187],[16,8.6,144,429],[17,8.9,831,80],[18,9.2,285,606],[19,9,null,706],[20,9.4,288,417],[21,9.5,null,737],[22,9.8,216,539],[23,9.8,null,719],[24,9.9,561,277],[25,9.5,243,464],[26,10,288,441],[27,10,518,84],[28,10,null,281],[29,10,null,277],[30,10.2,null,90],[31,10.6,null,153],[32,10.7],[33,10.7,null,137],[34,11,null,58],[35,11.2,null,26]]},
{"id":"6mm-friso","cat":"6mm","name":"6mm Friso","note":"Na planilha, a fórmula deste modelo (aros 14 a 35) dividia pelo peso da linha de baixo — ex.: aro 14 usava 8,9 g em vez de 9,2 g. Aqui vale o peso escrito na linha de cada aro. Confira.","s":[[10,8,null,209],[11,8,153,74],[12,8.1,162,321],[13,9.2,384,211],[14,9.2,380,454],[15,8.9,721,414],[16,9.3,1206,584],[17,9.3,1305,733],[18,9.6,1539,468],[19,9.8,1491,555],[20,9.9,1344,500],[21,10,1629,480],[22,10.1,999,510],[23,10.3,829,680],[24,10.5,826,530],[25,10.6,622,710],[26,10.7,565,334],[27,11,775,464],[28,11.2,644,406],[29,11.2,350,258],[30,11.6,null,440],[31,11.5,null,408],[32,11,null,431],[33,11.9,null,175],[34,12,null,112],[35,12.8,null,148]]},
{"id":"6mm-reta","cat":"6mm","name":"6mm Reta","s":[[10,8,null,10],[11,8,null,45],[12,8.1,null,88],[13,9.2,null,135],[14,8.9,null,212],[15,9.3,null,103],[16,9.3,null,206],[17,9.6,null,220],[18,9.8,null,336],[19,9.9,null,265],[20,10,null,224],[21,10.1,null,307],[22,10.3,null,274],[23,10.5,null,319],[24,10.6,null,333],[25,10.7,null,282],[26,11,null,438],[27,11.2,null,217],[28,11.2,null,168],[29,11.6,null,80],[30,11.5,null,59],[31,11,null,104],[32,11.9,null,12],[33,12,null,50],[34,12.8,null,62],[35,12.6,null,67]]},
{"id":"6mm-friso-prata","cat":"6mm","name":"6mm Friso Prata","s":[[10,8,null,32],[11,7.6,null,56],[12,7.9,null,41],[13,8,null,25],[14,8.3,null,69],[15,8.5,null,44],[16,8.8,null,98],[17,8.6,null,29],[18,8.8],[19,9],[20,9],[21,9.5],[22,9.5],[23,9.8,null,78],[24,9.7],[25,9.9,null,52],[26,10,null,65],[27,10,null,124],[28,10.5,null,44],[29,10.66],[30,10.5],[31,11],[32,10.66],[33,11.2],[34,11.6,null,47],[35,11.8]]},
{"id":"8mm-originale","cat":"8mm","name":"8mm Originale","m4":1,"s":[[10,49,null,53],[11,48,null,152],[12,62,null,157],[13,49,null,249],[14,53,null,350],[15,54,null,792],[16,53,382,538],[17,55,852,565],[18,51,764,667],[19,57,647,697],[20,54,1583,417],[21,58,662,685],[22,61,1682,316],[23,61,1526,511],[24,58,478,698],[25,56,546,218],[26,61,396,725],[27,60,318,623],[28,64,null,590],[29,62,null,615],[30,63,null,540],[31,64,null,167],[32,65,null,146],[33,69,null,412],[34,68,null,124],[35,73,null,173]]},
{"id":"8mm-chanfrado","cat":"8mm","name":"8mm Chanfrado","m4":1,"s":[[10,48,null,118],[11,49,null,14],[12,51,null,222],[13,48,null,243],[14,53,null,508],[15,52,null,236],[16,53,203,258],[17,55,952,320],[18,54,null,710],[19,53,null,591],[20,55,208,615],[21,55,218,480],[22,53,1034,344],[23,58,589,614],[24,58,null,135],[25,59,313,534],[26,60,null,459],[27,61,null,330],[28,64,null,515],[29,61,null,367],[30,64,null,333],[31,66,null,313],[32,63,null,82],[33,68,null,172],[34,68,null,48],[35,70,null,58]]},
{"id":"8mm-reta","cat":"8mm","name":"8mm Reta","m4":1,"note":"Na planilha, a caixa do aro 10 (359 g) estava com quantidade 0 fixa, sem fórmula. Aqui é calculada.","s":[[10,44,null,359],[11,47,null,59],[12,45,null,200],[13,46,null,270],[14,46,null,259],[15,48,null,294],[16,48,null,505],[17,50,235,233],[18,49,187,234],[19,55,347,184],[20,50,337,107],[21,53,356,277],[22,52,299,177],[23,53,null,70],[24,55,499,609],[25,57,206,514],[26,56,147,114],[27,56,76,536],[28,58,null,383],[29,59,null,241],[30,58,null,108],[31,61,null,45],[32,54],[33,61,null,144],[34,65,null,77],[35,65,null,117]]},
{"id":"8mm-friso","cat":"8mm","name":"8mm Friso","m4":1,"s":[[10,49,null,50],[11,52,null,117],[12,48,null,38],[13,49,null,50],[14,49],[15,50],[16,52,null,122],[17,50,null,38],[18,52,null,17],[19,55,null,30],[20,56,null,131],[21,57,null,198],[22,57,null,154],[23,56,null,16],[24,56,null,840],[25,59,null,47],[26,60,null,79],[27,61,null,162],[28,63],[29,63,null,407],[30,65,null,120],[31,66],[32,64],[33,66],[34,70,null,177],[35,70,null,306]]},
{"id":"10mm-originale","cat":"10mm","name":"10mm Originale","s":[[10,16,null,105],[11,16.5,null,121],[12,16.1],[13,16.3,null,533],[14,16.3,null,257],[15,16.3],[16,17.3,673,911],[17,16.9,814,156],[18,18.2,2700,148],[19,17.9,807,780],[20,19,292,649],[21,19.1,932,304],[22,19.3,599,528],[23,18.9,859,562],[24,20,643,818],[25,19.3,1708,255],[26,19.8,780,678],[27,19.7,591,455],[28,20.2,757,102],[29,20.8,550,263],[30,20.3,138,420],[31,20.1,136,294],[32,20.9,null,324],[33,22.5,125,115],[34,22.3,null,177],[35,22.3,null,213]]},
{"id":"senhor-dos-aneis-dourado","cat":"Senhor dos Anéis","name":"Senhor dos Anéis dourado","s":[[10,10.8,null,89],[11,10,null,390],[12,11.9,null,398],[13,11.7],[14,11.8,null,743],[15,12,null,1044],[16,12.9],[17,12.5,523,354],[18,12.5,null,639],[19,12.5,null,129],[20,13,453,285],[21,13.4,null,70],[22,13,null,null,9.25],[23,13.8,1071],[24,13.6,null,311],[25,13.8,null,529],[26,14.5,null,679],[27,14.6,null,123],[28,14.25,null,177],[29,14.9,null,1015],[30,15.6],[31,16.5,null,568],[32,15.55,476,273],[33,15.6],[34,15,null,239],[35,15.8,null,112]]},
{"id":"senhor-dos-aneis-preto","cat":"Senhor dos Anéis","name":"Senhor dos Anéis preto","note":"Na planilha, a fórmula deste modelo (aros 18 a 35) dividia pelo peso da linha de baixo — ex.: aro 18 usava 13,0 g em vez de 13,1 g. Aqui vale o peso escrito na linha de cada aro. Confira.","s":[[10,11,null,69],[11,10.3,null,197],[12,12,175,254],[13,12.5,null,103],[14,11.6,61,523],[15,12.3,212,275],[16,13,null,339],[17,12.7,null,487],[18,13.1,507,521],[19,13,null,430],[20,14.4,351,428],[21,13.1,727,17],[22,13.5],[23,14.9,794,224],[24,13.9,null,114],[25,14.4,104,171],[26,14],[27,14.2,168,89],[28,15.5,null,385],[29,14.4],[30,13.6,null,284],[31,15.5,null,127],[32,15.9,null,127],[33,15.125,80],[34,16.1,null,147],[35,16.11]]},
{"id":"senhor-dos-aneis-prata","cat":"Senhor dos Anéis","name":"Senhor dos Anéis prata","s":[[10,11.3,null,90],[11,11.5,null,546],[12,11.8,null,24],[13,11.8,null,128],[14,13,null,531],[15,12.1,null,655],[16,12.6],[17,12.7,null,381],[18,12.5,null,402],[19,13.1],[20,13.2,null,377],[21,13.2,null,697],[22,14.7],[23,14,null,360],[24,13.7],[25,14,null,293],[26,14.33,null,362],[27,15.9],[28,14.5,null,361],[29,15.9,null,298],[30,15.5,null,267],[31,16.4,null,400],[32,15],[33,17.5,null,331],[34,17,null,163],[35,16.8,null,187]]},
{"id":"4mm-original-pedra","cat":"4mm Pedra","name":"4mm Original Pedra","s":[[10,5.2,null,43],[11,5.5,null,49],[12,5.6,null,101],[13,5.7,null,383],[13.5,5.7,null,74],[14,5.8,null,243],[15,5.8,null,157],[16,6.1,null,196],[17,6.2,null,216],[18,6.1,null,435],[19,6.3,null,87],[20,6.3,null,157],[21,6.4,null,60],[22,6.5,null,166],[23,6.5,null,94],[24,6.7,null,35],[25,6.8,null,50],[26,7,null,84],[29,7,null,15]]},
{"id":"4mm-chan-pedra","cat":"4mm Pedra","name":"4mm Chan Pedra","s":[[10,5.2,null,13],[11,5.5,null,34],[12,5.6],[13,5.7,null,162],[14,5.8,null,13],[15,5.8,null,86],[16,6.1,null,38],[17,6.2,null,31],[18,6.1,null,65],[19,6.3],[20,6.3,null,79],[21,6.4,null,67],[22,6.5,null,90],[23,6.5,null,66],[24,6.7,null,50],[25,6.8,null,162],[26,1,null,76]]},
{"id":"4mm-reta-pedra","cat":"4mm Pedra","name":"4mm Reta Pedra","s":[[10,5.2,null,48],[11,5.5,null,81],[12,5.6,null,55],[13,5.7,null,106],[14,5.8,null,76],[15,5.8,null,109],[16,6.1,null,123],[17,6.2,null,104],[18,6.1,null,81],[19,6.3,null,63],[20,6.3,null,50],[21,6.4,null,56],[22,6.5,null,93],[23,6.5,null,63],[24,6.7,null,75],[25,6.8,null,104],[26,1,null,23]]},
{"id":"4mm-friso-pedra","cat":"4mm Pedra","name":"4mm Friso Pedra","s":[[10,5.2],[11,5.5,null,11],[12,5.6,null,47],[13,5.7,null,51],[14,5.8],[15,5.8],[16,6.1],[17,6.2],[18,6.1],[19,6.3],[20,6.3],[21,6.4,null,76],[22,6.5,null,34],[23,6.5,null,63],[24,6.7,null,36],[25,6.8],[26,7,null,56]]},
{"id":"6mm-original-pedra","cat":"6mm Pedra","name":"6mm Original Pedra","s":[[10,8.5,null,62],[11,8.8,null,79],[12,9.2,null,204],[13,9.5,null,309],[14,9.1,null,272],[15,9.5,null,317],[16,9.7,null,251],[17,9.8],[18,10,null,219],[19,10,null,221],[20,10.1,null,147],[21,10,null,276],[22,10.6,null,146],[23,10.5,null,119],[24,10.1,null,117],[25,10.6,null,131],[26,11.2,null,107]]},
{"id":"6mm-chan-pedra","cat":"6mm Pedra","name":"6mm Chan Pedra","s":[[10,8,null,41],[11,8,null,89],[12,8.2,null,98],[13,8.2,null,77],[14,8.1,null,92],[15,8.5],[16,8.6,null,184],[17,8.9,null,102],[18,9.2,null,57],[19,9,null,132],[20,9.4,null,98],[21,9.5,null,13],[22,9.8],[23,9.8],[24,9.9],[25,9.5],[26,10,null,35]]},
{"id":"6mm-friso-pedra","cat":"6mm Pedra","name":"6mm Friso Pedra","s":[[10,8,null,48],[11,8,null,40],[12,8,null,153],[13,8.2,null,18],[14,7.9,null,199],[15,8.5,null,150],[16,8.3],[17,8.4],[18,8.8],[19,8.5],[20,8.8],[21,9.5,null,31],[22,9.1],[23,9.5],[24,9.4],[25,9.5,null,20],[26,10.1,null,52]]},
{"id":"6mm-reta-pedra","cat":"6mm Pedra","name":"6mm Reta Pedra","s":[[10,8,null,62],[11,8,null,71],[12,8.1,null,147],[13,9.2,null,192],[14,8.9,null,244],[15,9.3,null,262],[16,9.3,null,148],[17,9.6,null,357],[18,9.8,null,159],[19,9.9,null,150],[20,10,null,90],[21,10.1,null,89],[22,10.3,null,100],[23,10.5,null,92],[24,10.6,null,132],[25,10.7,null,174],[26,11,null,132]]},
{"id":"8mm-originale-pedra","cat":"8mm-10mm Pedra","name":"8mm Originale Pedra","s":[[10,11,null,98],[11,11.8,null,84],[12,12.1,null,361],[13,12.5,null,394],[14,12.5,null,266],[15,12.2,null,434],[16,13.2,432,381],[17,13.4,293,420],[18,13.8,210,374],[19,13.4,214,431],[20,13.5,null,322],[21,14,null,65],[22,14.3,null,132],[23,14.5,null,181],[24,14.1,null,149],[25,14,null,55],[26,14,null,48]]},
{"id":"8mm-chanfrado-pedra","cat":"8mm-10mm Pedra","name":"8mm Chanfrado Pedra","s":[[10,12.1,null,194],[11,12.6,null,149],[12,12.2,null,295],[13,12.4,null,291],[14,12.9,null,462],[15,12.9,null,316],[16,13.4,null,280],[17,13.6,null,529],[18,13.4,null,416],[19,12.5,null,445],[20,14.1,null,410],[21,14.5,null,448],[22,14.8,null,314],[23,14.9,null,243],[24,15.1,null,54],[25,15,null,150],[26,14.4]]},
{"id":"8mm-reto-pedra","cat":"8mm-10mm Pedra","name":"8mm Reto Pedra","s":[[10,10.7,null,113],[11,11.6,null,119],[12,12,null,221],[13,11.9,null,222],[14,13,null,120],[15,12.6,null,213],[16,12,null,125],[17,12.4,null,199],[18,13.3,null,270],[19,13.1,null,154],[20,13.8,null,149],[21,13.2,null,155],[22,14,null,140],[23,13.9,null,124],[24,14,null,113],[25,13.8,null,483],[26,14.3,null,224]]},
{"id":"8mm-friso-pedra","cat":"8mm-10mm Pedra","name":"8mm Friso Pedra","s":[[10,12.1,null,108],[11,12.6,null,73],[12,12.2,null,195],[13,12.4,null,163],[14,12.9,null,422],[15,12.9,null,325],[16,13.4,null,119],[17,13.6,null,108],[18,13.4,null,539],[19,12.5,null,392],[20,14.1,null,240],[21,14.5,null,435],[22,14.8,null,237],[23,14.9,null,234],[24,15.1,null,105],[25,15,null,75],[26,14.4,null,80]]},
{"id":"10mm-originale-pedra","cat":"8mm-10mm Pedra","name":"10mm Originale Pedra","s":[[10,15.3,null,51],[11,14.5,null,177],[12,16.1],[13,16],[14,18,null,136],[15,16.6],[16,17.2,null,54],[17,17],[18,17.3],[19,17.9,null,136],[20,17.6],[21,18,null,175],[22,18.6,null,182],[23,18.4,null,313],[24,19,null,114],[25,17.5,null,82],[26,19,null,118]]}];
const MESES=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const CATS=[...new Set(CAT.map(m=>m.cat))];
const XID=/^x-[a-z0-9-]{1,60}$/;
const BY={},ORIG={};
const kOf=a=>String(a).replace('.','_');
CAT.forEach(m=>{BY[m.id]=m;ORIG[m.id]={};m.s.forEach(r=>{ORIG[m.id][kOf(r[0])]=r[1]==null?null:(m.m4?r[1]/4:r[1])})});
const JUL='jul2026',PK='sp.estoque.prefs';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:3});
const fmt=n=>nf.format(n);
const fmtA=a=>String(a).replace('.',',');
const clone=o=>JSON.parse(JSON.stringify(o??null));
const parse=v=>{v=String(v).trim().replace(',','.');if(v==='')return null;const n=Number(v);return isFinite(n)&&n>=0?n:undefined};
const r3=n=>Math.round(n*1000)/1000;
const parseSum=v=>{const ps=String(v).split('+').map(s=>s.trim()).filter(s=>s!=='');if(!ps.length)return{t:null,l:null};const ns=ps.map(parse);if(ns.some(n=>n==null||n===undefined))return undefined;return{t:r3(ns.reduce((a,b)=>a+b,0)),l:ns.length>1?ns:null}};
const qty=(g,w)=>g>0&&w>0?Math.floor(g/w+1e-9):0;
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const mesAtual=()=>{const d=new Date();return MESES[d.getMonth()]+' '+d.getFullYear()};
const fdate=s=>{const p=String(s||'').split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:''};
const okId=s=>typeof s==='string'&&/^[A-Za-z0-9_~:@+-]{1,80}$/.test(s);
const okDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function merge(a,b){for(const k in b){const v=b[k];if(v&&typeof v==='object'&&!Array.isArray(v)){if(!a[k]||typeof a[k]!=='object')a[k]={};merge(a[k],v)}else a[k]=v}return a}

/* ---------- estado ---------- */
const S={counts:{},items:{},pesos:{},mods:{},loaded:{}};
S.counts[JUL]={id:JUL,nome:'Julho 2026 (planilha)',data:'2026-07-01',criado:0,status:'enviada',fixa:1};
S.items[JUL]={};S.loaded[JUL]=1;
CAT.forEach(m=>{const rows={};m.s.forEach(r=>{if(r[2]!=null||r[3]!=null)rows[kOf(r[0])]={e:r[2]??null,x:r[3]??null}});S.items[JUL][m.id]={rows,ok:true}});

let P={cid:null,mid:CAT[0].id,tab:'painel',av:0,pf:'tudo'};
try{Object.assign(P,JSON.parse(localStorage.getItem(PK)||'{}'))}catch{}
P.tab='painel'; // a página abre sempre no painel
P.want=P.mid; // pode ser um modelo adicionado, que só chega do banco depois
if(!BY[P.mid])P.mid=CAT[0].id;
P.cat=BY[P.mid].cat;
/* modelos adicionados pela equipe (tabela estoque_modelos): entram no CAT junto dos da planilha, no fim da sua
   categoria (ou numa categoria nova no fim). Os aros e pesos deles ficam em estoque_pesos, como aros adicionados. */
function setCustom(rows){
 for(let i=CAT.length-1;i>=0;i--)if(CAT[i].custom){delete BY[CAT[i].id];delete ORIG[CAT[i].id];CAT.splice(i,1)}
 for(const r of rows){if(!r||!r.ativo||!XID.test(r.id)||!r.nome||!r.categoria)continue;
  const m={id:r.id,cat:String(r.categoria).trim(),name:String(r.nome).trim(),s:[],custom:1,by:r.criado_nome||null};
  let at=-1;CAT.forEach((x,i)=>{if(x.cat===m.cat)at=i});CAT.splice(at<0?CAT.length:at+1,0,m);BY[m.id]=m;ORIG[m.id]={}}
 CATS.splice(0,CATS.length,...new Set(CAT.map(m=>m.cat)));
 if(P.want&&BY[P.want])P.mid=P.want;P.want=null;
 if(!BY[P.mid])P.mid=CAT[0].id;P.cat=BY[P.mid].cat;
}
const savePrefs=()=>{try{localStorage.setItem(PK,JSON.stringify({cid:P.cid,mid:P.mid,tab:P.tab,av:P.av,pf:P.pf,cfg:P.cfg}))}catch{}};

let mode=null,ro=false; // mode = 'db' depois que as contagens e os pesos chegaram do Supabase
const ready={counts:false,pesos:false,items:null};

/* ---------- Supabase ---------- */
let auth={user:null,token:null,refreshToken:null};
function getSession(){return new Promise(r=>{if(!chrome?.storage?.local){r(null);return}chrome.storage.local.get(HUB_SESSION_KEY,d=>r(d?.[HUB_SESSION_KEY]||null))})}
function displayName(){return auth.user?.user_metadata?.display_name||auth.user?.user_metadata?.name||(auth.user?.email?auth.user.email.split('@')[0]:'Usuário')}
// A renovação do token é feita só pelo background (uma por vez), para não derrubar a sessão das outras abas.
async function refreshSession(){
 if(!auth.refreshToken)throw new Error('Sem refresh token.');
 const reply=await chrome.runtime.sendMessage({__sp:'auth.refresh',payload:{staleRefreshToken:auth.refreshToken}});
 const session=reply&&reply.ok?reply.data:null;
 if(!session?.access_token)throw new Error('Sessão expirada. Entre de novo pela extensão.');
 auth.token=session.access_token;auth.refreshToken=session.refresh_token;
 rtToken();
 return session;
}
async function ensureFreshToken(){
 try{const p=JSON.parse(atob((auth.token||'').split('.')[1]||''));const exp=typeof p.exp==='number'?p.exp*1000:0;
  if(exp&&exp-Date.now()<120000&&auth.refreshToken)await refreshSession()}catch{/* segue com o token atual */}
}
async function sb(path,opts={}){
 const headers={apikey:CFG.supabaseKey,Authorization:`Bearer ${auth.token||CFG.supabaseKey}`,'Content-Type':'application/json',...(opts.headers||{})};
 const go=()=>fetch(CFG.supabaseUrl+path,{...opts,headers,signal:AbortSignal.timeout(20000)});
 let res=await go();
 if(res.status===401&&auth.refreshToken){await refreshSession();headers.Authorization=`Bearer ${auth.token}`;res=await go()}
 if(!res.ok){let msg='Erro '+res.status;try{const j=await res.json();msg=j.message||j.error_description||msg}catch{}const e=new Error(msg);e.status=res.status;throw e}
 if(res.status===204)return null;
 const t=await res.text();return t?JSON.parse(t):null;
}
const rpc=(fn,args)=>sb('/rest/v1/rpc/'+fn,{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify(args)});
const upsert=(table,rows)=>sb('/rest/v1/'+table,{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(rows)});
const enc=encodeURIComponent;
const iso=ms=>ms?new Date(ms).toISOString():null;

const countFromRow=r=>{const c={id:r.id,nome:r.nome,data:r.data,status:r.status==='enviada'?'enviada':'aberta',criado:Date.parse(r.criado_em)||0};if(r.pesos&&typeof r.pesos==='object')c.pesos=r.pesos;if(r.enviada_em)c.enviada=Date.parse(r.enviada_em);return c};
/* conferência: estoque (ce) e caixa (cx) em separado, cada uma {por, nome, em}; ok = as duas.
   nm/em = quem mexeu por último e quando. */
const ITEM_COLS='modelo,linhas,conferido,conf_estoque,conf_caixa,atualizado_nome,atualizado_em';
const confOf=v=>v&&typeof v==='object'?{por:v.por||null,nome:v.nome!=null?String(v.nome).slice(0,80):null,em:v.em||null}:null;
const itemFromRow=r=>({rows:r.linhas&&typeof r.linhas==='object'?clone(r.linhas):{},ok:!!r.conferido,ce:confOf(r.conf_estoque),cx:confOf(r.conf_caixa),nm:r.atualizado_nome||null,em:r.atualizado_em||null});
/* marcação de conferência ainda a caminho do banco: vale por cima do que chega, para o visto não "piscar" */
const CONF={};
function withConf(cid,mid,it){const o=CONF[cid+'/'+mid];if(o&&it){for(const p in o)it[p]=o[p];it.ok=!!(it.ce&&it.cx)}return it}
function setPesoRow(r){S.pesos[r.modelo]=clone(r.w)||{};S.mods[r.modelo]={rm:clone(r.removidos)||{},add:clone(r.adicionados)||{}}}
function mergePeso(mid,patch){merge(S.pesos[mid]||(S.pesos[mid]={}),patch.w||{});const m=S.mods[mid]||(S.mods[mid]={rm:{},add:{}});if(patch.rm)merge(m.rm||(m.rm={}),patch.rm);if(patch.add)merge(m.add||(m.add={}),patch.add)}

/* ---------- cálculo ---------- */
const curW=(mid,k)=>{const o=S.pesos[mid]?.[k];return o!=null?o:ORIG[mid][k]};
const aOf=k=>Number(String(k).replace('_','.'));
/* aros do modelo hoje: os da planilha menos os excluídos, mais os adicionados */
function sizesOf(mid){const m=BY[mid],md=S.mods[mid]||{},rm=md.rm||{},add=md.add||{};const l=m.s.filter(r=>!rm[kOf(r[0])]);
 for(const [k,a] of Object.entries(add))if(a!=null&&!m.s.some(r=>kOf(r[0])===k))l.push([a,null,null,null,null,1]);return l.sort((x,y)=>x[0]-y[0])}
/* numa contagem: os aros de hoje mais os que já tinham dados nela (para nenhum número sumir) */
function sizesFor(c,mid){const l=sizesOf(mid);if(!c)return l;const ks=new Set(l.map(r=>kOf(r[0])));const rows=S.items[c.id]?.[mid]?.rows||{};
 for(const [k,r] of Object.entries(rows))if(!ks.has(k)&&r&&(r.e!=null||r.x!=null||r.u!=null||r.p)){const o=BY[mid].s.find(z=>kOf(z[0])===k);l.push(o?[o[0],o[1],o[2]??null,o[3]??null,o[4]??null,0,1]:[aOf(k),null,null,null,null,1,1])}
 return l.sort((x,y)=>x[0]-y[0])}
function wOf(c,mid,k){if(c.fixa)return ORIG[mid][k];const f=c.pesos?.[mid]?.[k];return f!=null?f:curW(mid,k)}
function rowOf(c,mid,k){const r=S.items[c.id]?.[mid]?.rows?.[k]||{};const w=wOf(c,mid,k);const qe=qty(r.e,w),qx=qty(r.x,w),u=r.u||0;return{r,w,qe,qx,u,tot:qe+qx+u,has:r.e!=null||r.x!=null||r.u!=null,p:r.p||0}}
function modOf(c,mid){let tot=0,n=0,ped=0;if(c)for(const s of sizesFor(c,mid)){const x=rowOf(c,mid,kOf(s[0]));tot+=x.tot;if(x.has)n++;ped+=x.p}const it=c&&S.items[c.id]?.[mid];const ok=!!it?.ok;return{tot,n,ped,ok,ce:!!it?.ce,cx:!!it?.cx,done:ok||n>0}}
function countTot(c){let t=0,n=0,ped=0;CAT.forEach(m=>{const x=modOf(c,m.id);t+=x.tot;if(x.done)n++;ped+=x.ped});return{t,n,ped}}
const sorted=()=>Object.values(S.counts).sort((a,b)=>String(b.data||'').localeCompare(String(a.data||''))||(b.criado||0)-(a.criado||0));
const cur=()=>S.counts[P.cid]||null;
const prevOf=c=>{if(!c)return null;const l=sorted();const i=l.findIndex(x=>x.id===c.id);return i>=0?l[i+1]||null:null};
const loadedPrev=c=>{const p=prevOf(c);return p&&S.loaded[p.id]?p:null};
const notReady=c=>!(c&&c.fixa)&&ready.items!==c?.id;
const roW=c=>!c||c.fixa||c.status==='enviada'||ro||!mode||notReady(c);
const roP=c=>!c||c.fixa||ro||!mode||notReady(c);
function suspect(mid,k,w){const l=sizesOf(mid);const i=l.findIndex(s=>kOf(s[0])===k);if(w==null||w<=0)return true;if(i>0){const pw=curW(mid,kOf(l[i-1][0]));if(pw&&w<pw*.6)return true}return false}

/* ---------- gravação ----------
   Cada modelo de cada contagem (e cada modelo nos pesos) tem uma fila: as mudanças se juntam por 450 ms e
   vão numa chamada só. O que ainda não voltou do banco (sent) é reaplicado por cima do que chega pelo tempo
   real, para o número digitado não "piscar" de volta. */
const Q={};let inflight=0;
function status(s,t){const el=$('#save');el.dataset.s=s;el.textContent=t||{ok:'Salvo',pend:'Salvando…',load:'Carregando…',err:'Erro ao salvar',ro:'Só leitura'}[s]}
function note(t){$('#note').textContent=t||''}
const pending=()=>Object.values(Q).some(e=>e.t||e.sent.length);
function persist(path,meta,patch){
 const e=Q[path]||(Q[path]={...meta,patch:{},sent:[],chain:Promise.resolve()});
 merge(e.patch,patch);clearTimeout(e.t);e.t=setTimeout(()=>flush(path),450);status('pend');
}
function flush(path){const e=Q[path];if(!e)return Promise.resolve();if(!e.t)return e.chain;clearTimeout(e.t);e.t=null;const patch=e.patch;e.patch={};e.sent.push(patch);inflight++;
 const done=()=>{inflight--;const i=e.sent.indexOf(patch);if(i>=0)e.sent.splice(i,1)};
 e.chain=e.chain.then(()=>write(e,patch)).then(()=>{done();if(!inflight&&!pending())status('ok')},err=>{done();fail(err)});
 return e.chain}
const flushAll=()=>Promise.all(Object.keys(Q).map(flush));
async function write(e,patch,again){
 try{
  if(e.kind==='item')await rpc('estoque_salvar_item',{p_contagem:e.cid,p_modelo:e.mid,p_linhas:patch.rows||{},p_conferido:'ok' in patch?!!patch.ok:null});
  else await rpc('estoque_salvar_peso',{p_modelo:e.mid,p_w:patch.w||{},p_removidos:patch.rm||{},p_adicionados:patch.add||{}});
 }catch(err){if(!err?.status&&!again){await sleep(700+Math.random()*800);return write(e,patch,1)}throw err}
}
function fail(e){
 status('err');
 if(e?.status===401||e?.status===403)note('O banco recusou a gravação: entre de novo na conta pela extensão (Alt+U numa aba do Mercado Livre) e recarregue esta página.');
 else note('Não consegui salvar a última alteração ('+(e?.message||'erro')+'). Confira a conexão e digite de novo o último valor.');
}
/* reaplica o que ainda não foi gravado; test(entrada da fila) escolhe as filas */
function applyPending(test,fn){for(const e of Object.values(Q))if(test(e)){for(const p of e.sent)fn(e,p);if(e.t)fn(e,e.patch)}}
function setRow(cid,mid,k,f,v){
 const it=S.items[cid]||(S.items[cid]={});const d=it[mid]||(it[mid]={rows:{}});d.rows||(d.rows={});(d.rows[k]||(d.rows[k]={}))[f]=v;
 persist('itens/'+cid+'/'+mid,{kind:'item',cid,mid},{rows:{[k]:{[f]:v}}});
}
/* marca/desmarca a conferência do estoque (f='e') ou da caixa (f='x'); quem e quando o banco tira do login */
const PARTE={e:'estoque',x:'caixa'};
async function conferir(cid,mid,f,v){
 const it=S.items[cid]||(S.items[cid]={});const d=it[mid]||(it[mid]={rows:{}});const p='c'+f,key=cid+'/'+mid;
 const before=d[p]||null,val=v?{por:auth.user?.id||null,nome:displayName(),em:new Date().toISOString()}:null;
 (CONF[key]||(CONF[key]={}))[p]=val;d[p]=val;d.ok=!!(d.ce&&d.cx);refresh();
 inflight++;status('pend');let bad=null;
 for(let i=0;;i++){try{await rpc('estoque_conferir',{p_contagem:cid,p_modelo:mid,p_parte:PARTE[f],p_ok:!!v});break}
  catch(err){if(!err?.status&&!i){await sleep(700+Math.random()*800);continue}bad=err;break}}
 inflight--;
 if(CONF[key]?.[p]===val){delete CONF[key][p];if(!Object.keys(CONF[key]).length)delete CONF[key]}
 if(bad){const x=S.items[cid]?.[mid];if(x&&x[p]===val){x[p]=before;x.ok=!!(x.ce&&x.cx)}refresh();fail(bad);return}
 if(!inflight&&!pending())status('ok');
}
function setPeso(mid,k,v){const p=S.pesos[mid]||(S.pesos[mid]={});p[k]=v;persist('pesos/'+mid,{kind:'peso',mid},{w:{[k]:v}})}
function setMod(mid,f,k,v){const md=S.mods[mid]||(S.mods[mid]={});(md[f]||(md[f]={}))[k]=v;persist('pesos/'+mid,{kind:'peso',mid},{[f]:{[k]:v}})}

/* ---------- leitura ---------- */
async function loadCounts(){
 const rows=await sb('/rest/v1/estoque_contagens?select=*&order=data.desc');
 const j=S.counts[JUL];S.counts={[JUL]:j};
 for(const r of rows||[])if(okId(r.id))S.counts[r.id]=countFromRow(r);
 ready.counts=true;
}
async function loadModelos(){const rows=await sb('/rest/v1/estoque_modelos?select=id,nome,categoria,ativo,criado_nome&order=criado_em');setCustom(rows||[]);ready.modelos=true}
async function loadPesos(){
 const rows=await sb('/rest/v1/estoque_pesos?select=modelo,w,removidos,adicionados');
 S.pesos={};S.mods={};for(const r of rows||[])if(BY[r.modelo])setPesoRow(r);
 applyPending(e=>e.kind==='peso',(e,p)=>mergePeso(e.mid,p));
 ready.pesos=true;
}
async function fetchItems(cid){
 const rows=await sb('/rest/v1/estoque_itens?select='+ITEM_COLS+'&contagem_id=eq.'+enc(cid));
 const it={};for(const r of rows||[])if(BY[r.modelo])it[r.modelo]=withConf(cid,r.modelo,itemFromRow(r));
 for(const key of Object.keys(CONF)){const [c0,m0]=key.split('/');if(c0===cid&&!it[m0]&&BY[m0])it[m0]=withConf(cid,m0,{rows:{}})}
 applyPending(e=>e.kind==='item'&&e.cid===cid,(e,p)=>merge(it[e.mid]||(it[e.mid]={rows:{}}),p));
 S.items[cid]=it;S.loaded[cid]=1;return it;
}
let itemsSeq=0;
async function subItems(){
 const c=cur(),seq=++itemsSeq;ready.items=null;
 if(!c){refresh();return}
 if(c.fixa){ready.items=c.id;loadPrev();refresh();return}
 refresh();
 const t=setTimeout(()=>{if(seq===itemsSeq&&ready.items!==c.id)note('Esta contagem ainda não carregou do banco de dados. Confira a conexão; a página continua tentando.')},10000);
 for(let i=0;;i++){try{await fetchItems(c.id);break}catch{if(seq!==itemsSeq){clearTimeout(t);return}await sleep(Math.min(15000,1500*(i+1)))}}
 clearTimeout(t);if(seq!==itemsSeq)return;
 ready.items=c.id;note('');loadPrev();refresh();
}
async function loadPrev(){const p=prevOf(cur());if(!p||S.loaded[p.id])return;try{await fetchItems(p.id);refresh()}catch{}}
function pickDefault(){
 const l=sorted();
 if(!S.counts[P.cid])P.cid=(l.find(c=>c.status==='aberta')||l[0]).id;
 savePrefs();subItems();
}
const reloadT={};
function reloadSoon(kind){clearTimeout(reloadT[kind]);reloadT[kind]=setTimeout(async()=>{try{
 if(kind==='counts'){await loadCounts();if(!S.counts[P.cid])pickDefault();else{loadPrev();refresh()}}
 else if(kind==='pesos'){await loadPesos();refresh()}
 else if(kind==='modelos'){await loadModelos();await loadPesos();const c=cur();if(c&&!c.fixa&&ready.items===c.id)await fetchItems(c.id);refresh()}
 else if(kind==='items'){const c=cur();if(c&&!c.fixa&&ready.items===c.id){await fetchItems(c.id);refresh()}}
}catch{}},400)}

/* ---------- tempo real (Supabase Realtime via WebSocket, como na página Trocas) ---------- */
const TOPIC='realtime:estoque';
let rtSocket=null,rtHeartbeat=null,rtReconnect=null,rtRef=0,rtJoined=false;
function rtSend(msg){if(rtSocket&&rtSocket.readyState===WebSocket.OPEN)rtSocket.send(JSON.stringify(msg))}
function rtToken(){if(rtJoined){rtRef+=1;rtSend({topic:TOPIC,event:'access_token',payload:{access_token:auth.token},ref:String(rtRef)})}}
function onChange(d){
 if(!d)return;const table=d.table,type=d.type||d.eventType,rec=d.record||d.new;
 if(table==='estoque_contagens'){reloadSoon('counts');return}
 if(table==='estoque_modelos'){reloadSoon('modelos');return}
 if(table==='estoque_pesos'){
  if(type==='DELETE'||!rec||!BY[rec.modelo]||typeof rec.w!=='object'||typeof rec.removidos!=='object'||typeof rec.adicionados!=='object'){reloadSoon('pesos');return}
  setPesoRow(rec);applyPending(e=>e.kind==='peso'&&e.mid===rec.modelo,(e,p)=>mergePeso(e.mid,p));refresh();return}
 if(table==='estoque_itens'){
  if(type==='DELETE'||!rec)return;
  const cid=rec.contagem_id,mid=rec.modelo;if(!S.loaded[cid]||!BY[mid])return;
  if(typeof rec.linhas!=='object'||rec.linhas===null){if(cid===P.cid)reloadSoon('items');return}
  const it=S.items[cid]||(S.items[cid]={});it[mid]=withConf(cid,mid,itemFromRow(rec));
  applyPending(e=>e.kind==='item'&&e.cid===cid&&e.mid===mid,(e,p)=>merge(it[mid],p));refresh();
 }
}
async function connectRealtime(){
 if(!auth.token)return;
 clearTimeout(rtReconnect);
 await ensureFreshToken();
 try{if(rtSocket)rtSocket.close()}catch{}
 const ws=new WebSocket(`${CFG.supabaseUrl.replace('https://','wss://')}/realtime/v1/websocket?apikey=${CFG.supabaseKey}&vsn=1.0.0`);
 rtSocket=ws;let joinedHere=false;
 ws.onopen=()=>{
  rtRef+=1;const ref=String(rtRef);
  rtSend({topic:TOPIC,event:'phx_join',ref,join_ref:ref,payload:{config:{broadcast:{ack:false,self:false},presence:{key:''},postgres_changes:[
   {event:'*',schema:'public',table:'estoque_contagens'},
   {event:'*',schema:'public',table:'estoque_itens'},
   {event:'*',schema:'public',table:'estoque_pesos'},
   {event:'*',schema:'public',table:'estoque_modelos'}]},access_token:auth.token}});
  clearInterval(rtHeartbeat);
  rtHeartbeat=setInterval(()=>{rtRef+=1;rtSend({topic:'phoenix',event:'heartbeat',payload:{},ref:String(rtRef)})},25000);
 };
 ws.onmessage=ev=>{
  let msg;try{msg=JSON.parse(ev.data)}catch{return}
  if(msg.event==='postgres_changes')onChange(msg.payload?.data);
  else if(msg.event==='phx_reply'&&msg.topic===TOPIC&&msg.payload?.status==='ok'&&!joinedHere){
   joinedHere=true;
   // reconexão: pode ter passado alguma mudança enquanto estava fora
   if(rtJoined){reloadSoon('counts');reloadSoon('modelos');reloadSoon('items')}
   rtJoined=true;
  }
 };
 ws.onclose=()=>{clearInterval(rtHeartbeat);if(rtSocket===ws){clearTimeout(rtReconnect);rtReconnect=setTimeout(connectRealtime,3000)}};
 ws.onerror=()=>{try{ws.close()}catch{}};
}

/* ---------- desenho ---------- */
let drawn='';
function go(tab){P.tab=tab;savePrefs();refresh();window.scrollTo(0,0)}
function refresh(){
 const c=cur();
 const sel=$('#selC'),opts=sorted().map(x=>`<option value="${esc(x.id)}">${esc(x.nome)}${x.fixa?'':x.status==='enviada'?' · enviada':' · aberta'}</option>`).join('');
 if(sel.dataset.h!==opts){sel.innerHTML=opts;sel.dataset.h=opts}
 sel.value=P.cid||'';
 // Configurações = Modelos e pesos + Histórico (contagens e backup)
 const cfg=P.tab==='pesos'||P.tab==='contagens';
 document.querySelectorAll('nav.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===(cfg?'config':P.tab)));
 $('#cfgnav').classList.toggle('hide',!cfg);
 $('#mdOpen').classList.toggle('hide',P.tab!=='pesos');$('#modBox').classList.toggle('hide',P.tab!=='pesos');
 document.querySelectorAll('#cfgnav [data-sub]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sub===P.tab));
 for(const t of ['painel','contar','resumo','pesos','contagens'])$('#v-'+t).classList.toggle('hide',t!==P.tab);
 $('#picker').classList.toggle('hide',!(P.tab==='contar'||P.tab==='pesos'));
 if(P.tab==='contar'||P.tab==='pesos')drawChips(c);
 if(P.tab==='painel')drawPainel(c);
 else if(P.tab==='contar')drawContar(c);
 else if(P.tab==='resumo')drawResumo(c);
 else if(P.tab==='pesos')drawPesos();
 else drawContagens();
}
function drawChips(c){
 $('#cats').innerHTML=CATS.map(k=>`<button type="button" class="chip" data-cat="${esc(k)}" aria-pressed="${k===P.cat}">${esc(k)}</button>`).join('');
 $('#mods').innerHTML=CAT.filter(m=>m.cat===P.cat).map(m=>{const t=P.tab==='contar'?modOf(c,m.id):null;return `<button type="button" class="chip${t&&t.ok?' ok':t&&(t.ce||t.cx)?' half':''}" data-mid="${m.id}" aria-pressed="${m.id===P.mid}">${esc(m.name)}${t?`<small>${t.done?fmt(t.tot):'—'}</small>`:''}</button>`}).join('');
 const a=$('#mods [aria-pressed=true]');if(a&&a.scrollIntoView&&drawChips.m!==P.mid){drawChips.m=P.mid;a.scrollIntoView({block:'nearest',inline:'nearest'})}
}
function drawContar(c){
 const m=BY[P.mid],RW=roW(c),RP=roP(c);
 const b=$('#banner');
 if(!c)b.innerHTML='';
 else if(c.fixa)b.innerHTML=`<span>Você está vendo a contagem de Julho 2026, que veio da planilha. Ela fica guardada só para consulta e comparação.</span><button type="button" class="btn pri" data-new${ro||!mode?' disabled':''}>Começar a contagem de ${esc(mesAtual())}</button>`;
 else if(c.status==='enviada')b.innerHTML=`<span>Esta contagem já foi enviada ao Bruno. Os pesos estão travados; a coluna Pedido ainda pode ser preenchida. Para corrigir pesos, reabra a contagem na aba Para envio.</span>`;
 else if(notReady(c))b.innerHTML=`<span>Carregando esta contagem…</span>`;
 else b.innerHTML='';
 $('#mName').textContent=m.name;
 const SZ=sizesFor(c,m.id);
 $('#mInfo').textContent=m.cat+(SZ.length?' · aros '+fmtA(SZ[0][0])+' a '+fmtA(SZ[SZ.length-1][0]):'');
 $('#mNote').textContent='';
 const sig=[c?.id,m.id,RW,RP,P.av,SZ.map(r=>kOf(r[0])+(r[6]?'x':'')).join(',')].join('|');
 if(sig!==drawn){
  drawn=sig;
  $('#mWhere').hidden=true; // lista nova: nenhum aro ativo ainda
  $('#th').innerHTML=`<tr><th>Aro</th><th>Estoque (g)<span class="thc" id="thcE" hidden>conferido</span></th><th>Caixa (g)<span class="thc" id="thcX" hidden>conferida</span></th>${P.av?'<th>Avulsas (un.)</th>':''}<th class="num">Total</th><th>Pedido</th></tr>`;
  const inp=(f,a,lab,dis,cls)=>`<input data-f="${f}" inputmode="${f==='e'||f==='x'?'decimal':'numeric'}" autocomplete="off" enterkeyhint="next" aria-label="${lab} aro ${fmtA(a)}"${dis?' disabled':''}${cls?` class="${cls}"`:''}>`;
  $('#tb').innerHTML=SZ.map(s=>{const a=s[0];return `<tr data-k="${kOf(a)}"${s[6]?' class="old" title="Aro excluído do modelo; aparece aqui porque tem dados nesta contagem"':''}><td class="aro"><b>${fmtA(a)}</b></td>${['e','x'].map(f=>`<td><div class="pk" data-cell="${f}" data-a="${fmtA(a)}"></div></td>`).join('')}${P.av?`<td>${inp('u',a,'Avulsas',RW)}</td>`:''}<td class="tot"><b data-t></b></td><td>${inp('p',a,'Pedido',RP,'ped')}</td></tr>`}).join('');
 }
 patchContar(c);
 const it=S.items[c?.id]?.[m.id];
 for(const f of ['e','x']){const v=it?.['c'+f],b=$('#ok'+f.toUpperCase()),th=$('#thc'+f.toUpperCase()),o=f==='e'?'o':'a';
  b.setAttribute('aria-pressed',!!v);b.textContent=v?`${f==='e'?'Estoque':'Caixa'} conferid${o}${v.nome?' · '+v.nome:''}`:`Marcar ${f==='e'?'estoque':'caixa'} como conferid${o}`;
  b.title=v?`Conferid${o} por ${v.nome||'—'}${v.em?', '+quando(v.em):''}. Clique para desmarcar.`:'';b.disabled=RW;
  if(th){th.hidden=!v;th.title=v?b.title.split('.')[0]:''}}
 $('#showAv').checked=!!P.av;
 const i=CAT.indexOf(m);$('#prevM').disabled=i===0;$('#nextM').disabled=i===CAT.length-1;
}
/* ---------- painel: o que falta conferir ---------- */
function quando(s){const d=new Date(s);if(!s||isNaN(d))return '';const hm=pad(d.getHours())+':'+pad(d.getMinutes());
 return (d.toDateString()===new Date().toDateString()?'hoje ':pad(d.getDate())+'/'+pad(d.getMonth()+1)+' ')+hm}
function drawPainel(c){
 const h=$('#phead'),tb=$('#plist'),fl=$('#pfil');
 const head=t=>`<h2>${esc(c.nome)}</h2><p class="lead">${t}</p>`;
 if(!c){h.innerHTML='';fl.innerHTML='';tb.innerHTML='';return}
 if(c.fixa){h.innerHTML=head('Contagem da planilha, só para consulta. Escolha uma contagem aberta no alto da página para conferir.');fl.innerHTML='';tb.innerHTML='';return}
 if(notReady(c)){h.innerHTML=head('Carregando…');fl.innerHTML='';tb.innerHTML='';return}
 const RW=roW(c),N=CAT.length,L=[],who={};let nE=0,nX=0,nA=0;
 for(const m of CAT){const it=S.items[c.id]?.[m.id]||{},x=modOf(c,m.id);L.push({m,it,x});
  if(it.ce){nE++;const k=it.ce.nome||'—';who[k]=(who[k]||0)+1}
  if(it.cx){nX++;const k=it.cx.nome||'—';who[k]=(who[k]||0)+1}
  if(it.ce&&it.cx)nA++}
 const st=c.status==='enviada'?'Enviada ao Bruno: a conferência fica travada.':'Marque aqui o estoque e a caixa de cada modelo conforme forem conferidos. O nome de quem marcou sai do login.';
 const W=Object.entries(who).sort((a,b)=>b[1]-a[1]);
 h.innerHTML=head(st)+`<div class="kpis"><div class="kpi"><b>${nE} de ${N}</b><span>estoques conferidos</span></div><div class="kpi"><b>${nX} de ${N}</b><span>caixas conferidas</span></div><div class="kpi"><b>${nA} de ${N}</b><span>modelos completos (estoque e caixa)</span></div></div>`+
  (W.length?`<p class="who">Conferências: ${W.map(([n,k])=>`${esc(n)} <i>${k}</i>`).join(' · ')}</p>`:'');
 const F=[['tudo','Todos'],['falta','Falta conferir'],['e','Falta estoque'],['x','Falta caixa'],['ok','Completos']];
 if(!F.some(f=>f[0]===P.pf))P.pf='tudo';
 fl.innerHTML=F.map(([k,t])=>`<button type="button" class="chip" data-pf="${k}" aria-pressed="${k===P.pf}">${t}</button>`).join('');
 const show=({it})=>P.pf==='falta'?!(it.ce&&it.cx):P.pf==='e'?!it.ce:P.pf==='x'?!it.cx:P.pf==='ok'?!!(it.ce&&it.cx):true;
 const cell=(m,f,v)=>`<label class="cf"><input type="checkbox" data-cf="${f}" data-mid="${m.id}"${v?' checked':''}${RW?' disabled':''} aria-label="${f==='e'?'Estoque':'Caixa'} de ${esc(m.name)} conferid${f==='e'?'o':'a'}"><span>${v?`${esc(v.nome||'—')}<i>${esc(quando(v.em))}</i>`:'<span class="no">falta</span>'}</span></label>`;
 let rows='';
 for(const cat of CATS){const l=L.filter(r=>r.m.cat===cat&&show(r));if(!l.length)continue;
  rows+=`<tr class="pcat"><td colspan="5">${esc(cat)}</td></tr>`+l.map(({m,it,x})=>`<tr${it.ce&&it.cx?' class="full"':''}><td><button type="button" class="lnk" data-go="${m.id}" title="Abrir para contar">${esc(m.name)}</button></td><td class="num">${x.n?fmt(x.tot):'<span class="no">—</span>'}</td><td>${cell(m,'e',it.ce)}</td><td>${cell(m,'x',it.cx)}</td><td class="last">${it.nm?`${esc(it.nm)}<i>${esc(quando(it.em))}</i>`:'<span class="no">—</span>'}</td></tr>`).join('')}
 tb.innerHTML='<thead><tr><th>Modelo</th><th class="num">Alianças</th><th>Estoque</th><th>Caixa</th><th>Última alteração</th></tr></thead><tbody>'+(rows||'<tr><td colspan="5" class="no">Nada aqui.</td></tr>')+'</tbody>';
}
const pkVals=(r,f)=>Array.isArray(r[f+'L'])&&r[f+'L'].length>1?r[f+'L']:(r[f]!=null?[r[f]]:[]);
const inVal=v=>v==null?'':String(v).replace('.',',');
function drawCell(cell,vals,RW){const f=cell.dataset.cell,a=cell.dataset.a,n=Math.max(1,vals.length),lab=(f==='e'?'Peso estoque':'Peso caixa')+' aro '+a;
 cell.innerHTML=Array.from({length:n},(_,i)=>`<div class="fw"><input data-f="${f}" data-i="${i}" inputmode="decimal" autocomplete="off" enterkeyhint="next" aria-label="${lab}${n>1?' pacote '+(i+1):''}"${RW?' disabled':''}>${!RW&&i===n-1?`<button type="button" class="plus" data-plus="${f}" aria-label="Somar outro pacote, ${lab}" title="Somar outro pacote">+</button>`:''}</div>`).join('');
 cell.querySelectorAll('input').forEach((el,i)=>{el.value=inVal(vals[i])});plusVis(cell)}
function plusVis(cell){const ins=cell.querySelectorAll('input'),b=cell.querySelector('.plus');if(b)b.hidden=ins[ins.length-1].value.trim()===''}
function patchContar(c){
 const m=BY[P.mid],tb=$('#tb'),act=document.activeElement;
 if(!c)return;
 const md=modOf(c,m.id);let ped=0,ge=0,gx=0,gu=0;
 for(const tr of tb.rows){
  const k=tr.dataset.k,x=rowOf(c,m.id,k);
  for(const el of tr.querySelectorAll('input:not([data-i])'))if(el!==act){const v=x.r[el.dataset.f];el.value=v==null?'':String(v).replace('.',',');el.classList.remove('bad')}
  for(const cell of tr.querySelectorAll('.pk')){if(cell.contains(act))continue;const vals=pkVals(x.r,cell.dataset.cell),cv=[...cell.querySelectorAll('input')].map(i=>i.value);
   if(!cv.length||cv.length!==Math.max(1,vals.length)||cv.some((v,i)=>v!==inVal(vals[i])))drawCell(cell,vals,roW(c))}
  tr.querySelector('[data-t]').textContent=fmt(x.tot);
  const fim=!!(md.ok||c.status==='enviada'||c.fixa);tr.classList.toggle('z',fim&&x.tot===0);
  ped+=x.p;ge+=x.qe;gx+=x.qx;gu+=x.u;
 }
 $('#tf').innerHTML=`<tr><td>Total</td><td>${fmt(ge)}</td><td>${fmt(gx)}</td>${P.av?`<td>${fmt(gu)}</td>`:''}<td class="num">${fmt(md.tot)}</td><td>${ped?fmt(ped):''}</td></tr>`;
 $('#mTot').textContent=fmt(md.tot);
 $('#mPrev').textContent='alianças';
}
function strip(c,m,pv){return '<div class="strip">'+sizesFor(c,m.id).map(s=>{const k=kOf(s[0]),x=rowOf(c,m.id,k);const t=pv?rowOf(pv,m.id,k).tot:null;return `<div class="cell${x.tot===0?' z':''}${x.p?' p':''}" title="${pv?esc(pv.nome)+': '+t:''}"><span>${fmtA(s[0])}</span><b>${fmt(x.tot)}</b>${x.p?`<i>+${fmt(x.p)}</i>`:''}</div>`}).join('')+'</div>'}
function drawResumo(c){
 if(!c){$('#rhead').innerHTML='';return}
 const pv=loadedPrev(c),T=countTot(c);let PT=null;if(pv){PT={t:0};CAT.forEach(m=>{if(modOf(c,m.id).done)PT.t+=modOf(pv,m.id).tot})}
 const st=c.fixa?'Contagem da planilha':c.status==='enviada'?'Enviada ao Bruno':'Em andamento';
 $('#rhead').innerHTML=`<h2>${esc(c.nome)}</h2><p class="lead">${c.fixa?'':'Contagem de '+esc(fdate(c.data))+' · '}${st}</p>
 <div class="kpis"><div class="kpi"><b>${fmt(T.t)}</b><span>alianças em estoque${PT&&T.n?` · nos mesmos modelos, ${esc(pv.nome)}: ${fmt(PT.t)} (${T.t-PT.t>0?'+':T.t<PT.t?'−':''}${fmt(Math.abs(T.t-PT.t))})`:''}</span></div>
 <div class="kpi"><b>${T.n} de ${CAT.length}</b><span>modelos contados</span></div>
 <div class="kpi"><b>${fmt(T.ped)}</b><span>alianças no pedido</span></div></div>`;
 const sb_=$('#bSent');sb_.classList.toggle('hide',!!c.fixa);sb_.textContent=c.status==='enviada'?'Reabrir contagem':'Marcar como enviada ao Bruno';sb_.disabled=ro||!mode;
 let h='',miss=[];
 for(const m of CAT){const x=modOf(c,m.id);if(!x.done){miss.push(m.name);continue}
  const y=pv?modOf(pv,m.id).tot:null;
  h+=`<div class="rm"><header><b>${esc(m.name)}</b><span>${fmt(x.tot)} un.${y!=null?` · antes ${fmt(y)}`:''}${x.ped?` · pedido ${fmt(x.ped)}`:''}</span></header>${strip(c,m,pv)}</div>`}
 if(miss.length)h+=`<p class="miss">Ainda não contados: ${miss.map(esc).join(', ')}</p>`;
 $('#rmods').innerHTML=h||'<p class="miss">Nenhum modelo contado ainda.</p>';
}
let pdrawn='';
function drawPesos(){
 const m=BY[P.mid],dis=(ro||!mode||!ready.pesos),SZ=sizesOf(m.id);
 $('#pName').textContent=m.name;
 $('#pNote').textContent=m.custom?`Modelo adicionado${m.by?' por '+m.by:''}. Preencha o peso médio de uma aliança de cada aro; aro sem peso conta zero.`:(m.note||'');
 const dm=$('#delMod');dm.classList.toggle('hide',!m.custom);dm.disabled=dis;if(dm.dataset.mid!==m.id){dm.dataset.mid=m.id;delete dm.dataset.sure;dm.textContent='Excluir este modelo';dm.classList.remove('danger')}
 const dl=CATS.map(k=>`<option value="${esc(k)}">`).join('');if($('#mdCats').innerHTML!==dl)$('#mdCats').innerHTML=dl;
 $('#fMod button').disabled=dis;
 const sig=m.id+'|'+dis+'|'+SZ.map(r=>kOf(r[0])).join(',');
 if(sig!==pdrawn){pdrawn=sig;
  $('#ptb').innerHTML=SZ.map(s=>{const k=kOf(s[0]);return `<tr data-k="${k}"><td class="aro"><b>${fmtA(s[0])}</b></td><td><input data-pw inputmode="decimal" autocomplete="off" aria-label="Peso médio aro ${fmtA(s[0])}"${dis?' disabled':''}><small data-pwn></small></td><td>${m.custom?'—':s[5]?'<span class="pill aberta">aro novo</span>':s[1]==null?'—':m.m4?`${fmt(s[1])} g ÷ 4 = ${fmt(s[1]/4)} g`:fmt(s[1])+' g'}</td><td>${s[4]!=null?fmtA(s[4]):''}</td><td><div class="row-acts"><button type="button" class="btn" data-reset${dis?' disabled':''}>Voltar ao da planilha</button><button type="button" class="btn" data-rm="${k}"${dis?' disabled':''}>Excluir aro</button></div></td></tr>`}).join('')||'<tr><td colspan="5" class="miss">Este modelo está sem aros. Adicione abaixo.</td></tr>';
  const md=S.mods[m.id]||{},gone=m.s.filter(r=>md.rm?.[kOf(r[0])]);
  $('#pGone').innerHTML=gone.length?`<span>Aros excluídos deste modelo:</span> `+gone.map(r=>`<span class="gone">${fmtA(r[0])} <button type="button" class="btn" data-back="${kOf(r[0])}"${dis?' disabled':''}>Trazer de volta</button></span>`).join(' '):'';
  $('#fAro button').disabled=dis;
 }
 const act=document.activeElement;
 for(const tr of $('#ptb').rows){const k=tr.dataset.k;if(!k)continue;const o=S.pesos[m.id]?.[k],w=curW(m.id,k),el=tr.querySelector('[data-pw]');
  if(el!==act){el.value=w==null?'':String(w).replace('.',',');el.classList.remove('bad')}
  const orig=ORIG[m.id][k],ch=o!=null&&orig!=null&&o!==orig;
  tr.querySelector('[data-pwn]').innerHTML=(ch?'alterado':'')+(suspect(m.id,k,w)?'<span class="warn">confira</span>':'');
  tr.querySelector('[data-reset]').classList.toggle('hide',!ch);
 }
}
function rmAro(mid,k){if(BY[mid].s.some(r=>kOf(r[0])===k))setMod(mid,'rm',k,true);else setMod(mid,'add',k,null)}
async function newModel(){
 const msg=$('#mdMsg'),clean=v=>v.trim().replace(/\s+/g,' ');
 const nome=clean($('#mdNome').value),cat=clean($('#mdCat').value),de=parse($('#mdDe').value),ate=parse($('#mdAte').value);
 if(!nome){msg.textContent='Escreva o nome do modelo.';$('#mdNome').focus();return}
 if(CAT.some(m=>m.name.toLowerCase()===nome.toLowerCase())){msg.textContent=`Já existe um modelo chamado ${nome}.`;$('#mdNome').focus();return}
 if(!cat){msg.textContent='Escolha a categoria (ou escreva uma nova).';$('#mdCat').focus();return}
 const sameCat=CATS.find(k=>k.toLowerCase()===cat.toLowerCase())||cat;
 if(!(Number.isInteger(de)&&Number.isInteger(ate)&&de>=1&&ate<=60&&de<=ate)){msg.textContent='Aros inválidos: use números inteiros, por exemplo do 10 até o 35. Aro de meio número (13,5) dá para adicionar depois.';$('#mdDe').focus();return}
 const slug=nome.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'modelo';
 const id='x-'+slug+'-'+Date.now().toString(36),add={};for(let a=de;a<=ate;a++)add[kOf(a)]=a;
 const b=$('#fMod button');b.disabled=true;msg.textContent='Criando o modelo…';
 try{
  await sb('/rest/v1/estoque_modelos',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({id,nome,categoria:sameCat})});
  await rpc('estoque_salvar_peso',{p_modelo:id,p_w:{},p_removidos:{},p_adicionados:add});
  await loadModelos();await loadPesos();
  if(BY[id]){P.mid=id;P.cat=BY[id].cat;savePrefs()}
  $('#mdNome').value='';$('#mdPanel').hidden=true;$('#mdOpen').setAttribute('aria-expanded','false');msg.textContent=`Modelo ${nome} criado em ${sameCat}, com os aros ${de} a ${ate}. Preencha o peso médio de cada aro na tabela abaixo.`;
  refresh();
 }catch(e){msg.textContent='Não consegui criar o modelo ('+(e?.message||'erro')+'). Tente de novo.'}
 finally{b.disabled=ro||!mode}
}
async function delModel(b){const m=BY[P.mid];if(!m?.custom||ro||!mode)return;
 if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Confirmar exclusão';b.classList.add('danger');setTimeout(()=>{if(b.dataset.sure&&b.dataset.mid===m.id){delete b.dataset.sure;b.textContent='Excluir este modelo';b.classList.remove('danger')}},4000);return}
 delete b.dataset.sure;b.textContent='Excluindo…';
 try{await sb('/rest/v1/estoque_modelos?id=eq.'+enc(m.id),{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({ativo:false})});
  await loadModelos();$('#pMsg').textContent=`Modelo ${m.name} excluído. Os números que já tinham sido contados dele continuam guardados no banco.`;refresh()}
 catch(e){b.textContent='Excluir este modelo';b.classList.remove('danger');fail(e)}
}
function addAro(mid,a,w){const k=kOf(a);if(BY[mid].s.some(r=>kOf(r[0])===k)){setMod(mid,'rm',k,null);if(w!=null&&w!==ORIG[mid][k])setPeso(mid,k,w)}else{setMod(mid,'add',k,a);setPeso(mid,k,w)}}
function drawContagens(){
 const l=sorted();
 $('#clist').innerHTML='<thead><tr><th>Contagem</th><th>Data</th><th>Situação</th><th>Alianças</th><th>Modelos</th><th></th></tr></thead><tbody>'+l.map(c=>{const T=S.loaded[c.id]?countTot(c):null;return `<tr><td>${esc(c.nome)}</td><td>${c.fixa?'julho/2026':esc(fdate(c.data))}</td><td><span class="pill ${c.fixa?'':esc(c.status)}">${c.fixa?'planilha':c.status==='enviada'?'enviada':'aberta'}</span></td><td>${T?fmt(T.t):'…'}</td><td>${T?T.n+' de '+CAT.length:'…'}</td><td><div class="row-acts"><button type="button" class="btn" data-open="${esc(c.id)}">${c.id===P.cid?'Aberta agora':'Abrir'}</button>${c.fixa?'':`<button type="button" class="btn" data-del="${esc(c.id)}"${ro||!mode?' disabled':''}>Excluir</button>`}</div></td></tr>`}).join('')+'</tbody>';
 $('#bakInfo').textContent='As contagens ficam salvas no banco da equipe e aparecem para todos que abrirem esta página. Mesmo assim, baixe um backup de vez em quando: ele guarda todas as contagens e os pesos num arquivo seu. Um backup do sistema antigo (artifact) também pode ser restaurado aqui.';
 const n=$('#nNome');if(!n.value)n.value=mesAtual();const d=$('#nData');if(!d.value)d.value=today();
 $('#fNew button').disabled=ro||!mode||!ready.counts;
}

/* ---------- ações ---------- */
async function newCount(nome,data){
 const id='c'+Date.now().toString(36);const c={nome:nome.trim().slice(0,60)||mesAtual(),data:okDate(data)?data:today(),criado:Date.now(),status:'aberta'};
 S.counts[id]={...c,id};S.items[id]={};S.loaded[id]=1;P.cid=id;P.tab='contar';savePrefs();refresh();
 try{await sb('/rest/v1/estoque_contagens',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({id,nome:c.nome,data:c.data,status:'aberta',criado_em:iso(c.criado)})})}
 catch(e){fail(e);delete S.counts[id];P.cid=null;pickDefault();return}
 $('#nNome').value='';subItems();window.scrollTo(0,0);
}
async function setStatus(c,st){
 const n={...c};delete n.id;n.status=st;
 if(st==='enviada'){const w={};CAT.forEach(m=>{w[m.id]={};sizesFor(c,m.id).forEach(s=>{const k=kOf(s[0]);w[m.id][k]=curW(m.id,k)})});n.pesos=w;n.enviada=Date.now()}else{delete n.pesos;delete n.enviada}
 S.counts[c.id]={...n,id:c.id};refresh();
 await flushAll();
 try{await sb('/rest/v1/estoque_contagens?id=eq.'+enc(c.id),{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({status:st,pesos:n.pesos||null,enviada_em:iso(n.enviada)})})}
 catch(e){fail(e);S.counts[c.id]=c}
 refresh();
}
async function delCount(id){
 const c=S.counts[id];if(!c||c.fixa)return;
 for(const [p,e] of Object.entries(Q))if(e.kind==='item'&&e.cid===id){clearTimeout(e.t);delete Q[p]}
 try{await sb('/rest/v1/estoque_contagens?id=eq.'+enc(id),{method:'DELETE',headers:{Prefer:'return=minimal'}})}catch(e){fail(e);return}
 delete S.counts[id];delete S.items[id];delete S.loaded[id];
 if(P.cid===id){P.cid=null;pickDefault()}else refresh();
}
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)})}
async function saveFile(name,data,msgEl){
 const blob=data instanceof Blob?data:new Blob([data],{type:'application/json'});
 const url=URL.createObjectURL(blob);setTimeout(()=>URL.revokeObjectURL(url),120000);
 try{
  if(!chrome?.downloads?.download)throw new Error('sem chrome.downloads');
  await chrome.downloads.download({url,filename:name,saveAs:false});
 }catch{
  const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
 }
 msgEl.textContent='Arquivo baixado: '+name;
}
async function excel(){
 const c=cur(),msg=$('#rmsg');if(!c)return;msg.textContent='Montando o Excel…';
 try{if(!window.XLSX)await loadScript('vendor/xlsx.bundle.js')}catch{msg.textContent='Não consegui carregar o gerador de Excel.';return}
 const pv=loadedPrev(c),X=window.XLSX,wb=X.utils.book_new();
 const VERDE='0E3B2E',bd={style:'thin',color:{rgb:'C9D3CD'}},B={top:bd,bottom:bd,left:bd,right:bd};
 const F=(o={})=>({name:'Calibri',sz:11,...o}),A=(h='center')=>({horizontal:h,vertical:'center'});
 const box=(font,fill,h)=>({font:F(font),alignment:A(h),border:B,...(fill?{fill:{fgColor:{rgb:fill}}}:{})});
 const ST={tit:{font:F({sz:15,bold:true,color:{rgb:VERDE}})},sub:{font:F({italic:true,color:{rgb:'5B6A63'}})},
  mod:box({sz:12,bold:true,color:{rgb:'FFFFFF'}},VERDE,'left'),hd:box({bold:true,color:{rgb:VERDE}},'DCE7E1'),
  aro:box({bold:true}),est:box({}),zero:box({bold:true,color:{rgb:'9B1C3A'}},'FFE0E8'),nc:box({italic:true,color:{rgb:'8A9A92'}},'F7F7F7'),
  ped:box({bold:true},'FFF6DC'),totl:box({bold:true},'F2F6F3','left'),tot:box({bold:true},'F2F6F3'),totp:box({bold:true},'F5DFA0'),
  txt:box({},null,'left'),num:box({}),neg:box({color:{rgb:'9B1C3A'}})};
 const RC=(r,ci)=>X.utils.encode_cell({r,c:ci});
 const put=(s,r,ci,v,st,f)=>{const cell=v==null||v===''?{t:'s',v:''}:typeof v==='number'?{t:'n',v}:{t:'s',v:String(v)};if(f)cell.f=f;if(st)cell.s=st;s[RC(r,ci)]=cell};
 const fin=(s,R,C,name)=>{s['!ref']=X.utils.encode_range({s:{r:0,c:0},e:{r:Math.max(R-1,0),c:Math.max(C-1,0)}});X.utils.book_append_sheet(wb,s,name)};
 const q=n=>"'"+n.replace(/'/g,"''")+"'";
 const quando=c.fixa?'Contagem da planilha (julho/2026)':'Contagem de '+fdate(c.data);
 const TOT={};
 /* uma aba por categoria; cada modelo é um bloco Aro | Estoque | Pedido */
 for(const cat of CATS){
  const ms=CAT.filter(m=>m.cat===cat),s={},mg=[],W=ms.length*4-1;let maxR=0;
  put(s,0,0,`Estoque de alianças — ${c.nome} · ${cat}`,ST.tit);mg.push({s:{r:0,c:0},e:{r:0,c:W-1}});
  put(s,1,0,`${quando}. Na coluna Pedido, digite quantas alianças pedir de cada aro; o total do modelo soma sozinho.`,ST.sub);mg.push({s:{r:1,c:0},e:{r:1,c:W-1}});
  ms.forEach((m,i)=>{const c0=i*4,md=modOf(c,m.id),done=md.done;let r=5;
   put(s,3,c0,m.name+(done?'':' (não contado)'),ST.mod);put(s,3,c0+1,'',ST.mod);put(s,3,c0+2,'',ST.mod);mg.push({s:{r:3,c:c0},e:{r:3,c:c0+2}});
   put(s,4,c0,'Aro',ST.hd);put(s,4,c0+1,'Estoque',ST.hd);put(s,4,c0+2,'Pedido',ST.hd);
   for(const z of sizesFor(c,m.id)){const x=rowOf(c,m.id,kOf(z[0]));
    put(s,r,c0,z[0],ST.aro);
    if(done)put(s,r,c0+1,x.tot,x.tot===0?ST.zero:ST.est);else put(s,r,c0+1,'—',ST.nc);
    put(s,r,c0+2,x.p||'',ST.ped);r++}
   put(s,r,c0,'Total',ST.totl);
   if(done&&r>5)put(s,r,c0+1,md.tot,ST.tot,`SUM(${RC(5,c0+1)}:${RC(r-1,c0+1)})`);else put(s,r,c0+1,done?md.tot:'—',ST.tot);
   put(s,r,c0+2,md.ped,ST.totp,r>5?`SUM(${RC(5,c0+2)}:${RC(r-1,c0+2)})`:undefined);
   TOT[m.id]=q(cat)+'!'+X.utils.encode_cell({r,c:c0+2}).replace(/^([A-Z]+)(\d+)$/,'$$$1$$$2');
   maxR=Math.max(maxR,r+1)});
  s['!merges']=mg;s['!cols']=Array.from({length:W},(_,i)=>({wch:[7,10,10,3][i%4]}));
  s['!rows']=[{hpt:24},{hpt:18},{hpt:8},{hpt:22}];
  fin(s,maxR,W,cat);
 }
 /* resumo: um modelo por linha; o pedido vem do total de cada bloco */
 const s={},hd=['Modelo','Categoria','Em estoque'].concat(pv?[pv.nome,'Diferença']:[],['Pedido']),nc=hd.length;
 put(s,0,0,`Resumo — ${c.nome}`,ST.tit);put(s,1,0,quando+'. O pedido de cada modelo é puxado das abas de cada categoria.',ST.sub);
 hd.forEach((h,i)=>put(s,3,i,h,{...ST.mod,alignment:A(i<2?'left':'center')}));
 let r=4,st=0,sp=0;
 for(const m of CAT){const md=modOf(c,m.id),y=pv?modOf(pv,m.id).tot:null;
  put(s,r,0,m.name,ST.txt);put(s,r,1,m.cat,ST.txt);
  if(md.done){put(s,r,2,md.tot,ST.num);st+=md.tot}else put(s,r,2,'não contado',ST.nc);
  if(pv){put(s,r,3,y,ST.num);if(md.done){const d=md.tot-y;put(s,r,4,d,d<0?ST.neg:ST.num)}else put(s,r,4,'',ST.num)}
  put(s,r,nc-1,md.ped,ST.ped,TOT[m.id]);sp+=md.ped;r++}
 put(s,r,0,'Total',ST.totl);put(s,r,1,'',ST.tot);put(s,r,2,st,ST.tot,`SUM(C5:C${r})`);
 if(pv){put(s,r,3,'',ST.tot);put(s,r,4,'',ST.tot)}
 const pc=X.utils.encode_col(nc-1);put(s,r,nc-1,sp,ST.totp,`SUM(${pc}5:${pc}${r})`);
 s['!cols']=[26,16,12].concat(pv?[20,11]:[],[10]).map(w=>({wch:w}));s['!merges']=[{s:{r:0,c:0},e:{r:0,c:nc-1}},{s:{r:1,c:0},e:{r:1,c:nc-1}}];
 fin(s,r+1,nc,'Resumo');
 /* detalhe da pesagem, para conferência */
 const d={},dh=['Categoria','Modelo','Aro','Peso médio (g)','Peso estoque (g)','Peso caixa (g)','Pacotes estoque','Pacotes caixa','Avulsas','Qtd estoque','Qtd caixa','Total'];
 dh.forEach((h,i)=>put(d,0,i,h,{...ST.mod,alignment:A(i<2?'left':'center')}));r=1;
 for(const m of CAT){if(!modOf(c,m.id).done)continue;for(const z of sizesFor(c,m.id)){const x=rowOf(c,m.id,kOf(z[0]));
  [m.cat,m.name,z[0],x.w??'',x.r.e??'',x.r.x??'',Array.isArray(x.r.eL)?x.r.eL.join(' + '):'',Array.isArray(x.r.xL)?x.r.xL.join(' + '):'',x.r.u??'',x.qe,x.qx,x.tot].forEach((v,i)=>put(d,r,i,v,i<2?ST.txt:ST.num));r++}}
 d['!cols']=[14,24,6,13,15,13,16,16,9,11,10,8].map(w=>({wch:w}));
 fin(d,r,dh.length,'Detalhe da pesagem');
 const out=X.write(wb,{bookType:'xlsx',type:'array'});
 await saveFile('Estoque alianças - '+c.nome.replace(/[\\/:*?"<>|~]/g,'-')+'.xlsx',new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),msg);
}
async function backup(){
 const msg=$('#restMsg');msg.textContent='Preparando backup…';
 const counts={},items={};for(const c of Object.values(S.counts))if(!c.fixa){const n={...c};delete n.id;counts[c.id]=n}
 try{
  await flushAll();
  for(const id of Object.keys(counts)){const rows=await sb('/rest/v1/estoque_itens?select='+ITEM_COLS+'&contagem_id=eq.'+enc(id));
   for(const r of rows||[])if(BY[r.modelo])(items[id]||(items[id]={}))[r.modelo]=itemFromRow(r)}
 }catch{msg.textContent='Não consegui ler tudo do banco de dados. Tente de novo.';return}
 const modelos=CAT.filter(m=>m.custom).map(m=>({id:m.id,nome:m.name,categoria:m.cat}));
 const txt=JSON.stringify({app:'estoque-aliancas',versao:1,exportado:new Date().toISOString(),counts,items,pesos:S.pesos,mods:S.mods,modelos},null,1);
 await saveFile('backup-estoque-aliancas-'+today()+'.json',txt,msg);
}
let restoreData=null;
async function restore(){
 const d=restoreData,msg=$('#restMsg');restoreData=null;if(!d)return;msg.textContent='Restaurando…';
 const okMap=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{};
 try{
  const cRows=[];
  for(const [id,c] of Object.entries(okMap(d.counts))){if(id===JUL||!okId(id)||!c||typeof c!=='object')continue;
   const n={nome:String(c.nome||'Contagem').slice(0,60),data:okDate(String(c.data||'').slice(0,10))?String(c.data).slice(0,10):today(),criado:+c.criado||Date.now(),status:c.status==='enviada'?'enviada':'aberta'};
   if(c.pesos&&typeof c.pesos==='object')n.pesos=c.pesos;if(n.status==='enviada'&&+c.enviada)n.enviada=+c.enviada;
   S.counts[id]={...n,id};S.loaded[id]=1;
   cRows.push({id,nome:n.nome,data:n.data,status:n.status,pesos:n.pesos||null,criado_em:iso(n.criado),enviada_em:iso(n.enviada)})}
  const mRows=(Array.isArray(d.modelos)?d.modelos:[]).filter(x=>x&&XID.test(x.id)&&x.nome&&x.categoria).map(x=>({id:x.id,nome:String(x.nome).trim().slice(0,60),categoria:String(x.categoria).trim().slice(0,40),ativo:true}));
  if(mRows.length){await upsert('estoque_modelos',mRows);await loadModelos()}
  if(cRows.length)await upsert('estoque_contagens',cRows);
  const iRows=[];
  for(const [cid,ms] of Object.entries(okMap(d.items))){if(!S.counts[cid]||cid===JUL)continue;for(const [mid,v] of Object.entries(okMap(ms))){if(!BY[mid])continue;const rows=okMap(v?.rows);
   // backups antigos só têm "ok" (modelo inteiro): vira estoque e caixa conferidos, sem nome
   const old=v?.ok&&!('ce' in v||'cx' in v)?{por:null,nome:null,em:null}:null,ce=confOf(v?.ce)||old,cx=confOf(v?.cx)||old,ok=!!(ce&&cx);
   (S.items[cid]||(S.items[cid]={}))[mid]={rows,ok,ce,cx,nm:v?.nm||null,em:v?.em||null};
   iRows.push({contagem_id:cid,modelo:mid,linhas:rows,conferido:ok,conf_estoque:ce,conf_caixa:cx,atualizado_nome:v?.nm?String(v.nm).slice(0,80):null})}}
  for(let i=0;i<iRows.length;i+=200)await upsert('estoque_itens',iRows.slice(i,i+200));
  const pRows=[];
  for(const mid of new Set([...Object.keys(okMap(d.pesos)),...Object.keys(okMap(d.mods))])){if(!BY[mid])continue;const w=okMap(d.pesos?.[mid]),md=okMap(d.mods?.[mid]);
   S.pesos[mid]=w;S.mods[mid]={rm:okMap(md.rm),add:okMap(md.add)};pRows.push({modelo:mid,w,removidos:okMap(md.rm),adicionados:okMap(md.add)})}
  if(pRows.length)await upsert('estoque_pesos',pRows);
  msg.textContent='Backup restaurado: '+cRows.length+' contagem(ns).';
  await loadCounts();if(!S.counts[P.cid])pickDefault();else subItems();
 }catch(e){fail(e);msg.textContent='A restauração parou no meio ('+(e?.message||'erro')+'). Tente de novo.'}
}

/* ---------- eventos ---------- */
function wire(){
 // altura do topo preso da aba Contar, para o cabeçalho da tabela grudar logo abaixo dele
 const mh=$('#v-contar .mhead');new ResizeObserver(()=>{if(mh.offsetHeight)$('#v-contar').style.setProperty('--mh',mh.offsetHeight+'px')}).observe(mh);
 document.querySelector('nav.tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)go(b.dataset.tab==='config'?(P.cfg==='contagens'?'contagens':'pesos'):b.dataset.tab)});
 $('#cfgnav').addEventListener('click',e=>{const b=e.target.closest('[data-sub]');if(b){P.cfg=b.dataset.sub;go(b.dataset.sub)}});
 $('#selC').addEventListener('change',e=>{P.cid=e.target.value;savePrefs();subItems()});
 $('#picker').addEventListener('click',e=>{if(e.target.closest('[data-cat],[data-mid]')){$('#pMsg').textContent='';$('#mdMsg').textContent=''}const a=e.target.closest('[data-cat]'),b=e.target.closest('[data-mid]');
  if(a){P.cat=a.dataset.cat;P.mid=CAT.find(m=>m.cat===P.cat).id;savePrefs();refresh()}
  if(b){P.mid=b.dataset.mid;savePrefs();refresh()}});
 const step=d=>{const i=CAT.indexOf(BY[P.mid])+d;if(CAT[i]){P.mid=CAT[i].id;P.cat=CAT[i].cat;savePrefs();refresh();$('#mName').scrollIntoView({block:'start'})}};
 $('#prevM').addEventListener('click',()=>step(-1));$('#nextM').addEventListener('click',()=>step(1));
 for(const f of ['e','x'])$('#ok'+f.toUpperCase()).addEventListener('click',()=>{const c=cur();if(roW(c))return;conferir(c.id,P.mid,f,!S.items[c.id]?.[P.mid]?.['c'+f])});
 const pv=$('#v-painel');
 pv.addEventListener('change',e=>{const el=e.target.closest('[data-cf]');if(!el)return;const c=cur();if(roW(c)){el.checked=!el.checked;return}conferir(c.id,el.dataset.mid,el.dataset.cf,el.checked)});
 pv.addEventListener('click',e=>{const g=e.target.closest('[data-go]'),f=e.target.closest('[data-pf]');
  if(g){P.mid=g.dataset.go;P.cat=BY[P.mid].cat;go('contar')}
  if(f){P.pf=f.dataset.pf;savePrefs();refresh()}});
 $('#showAv').addEventListener('change',e=>{P.av=e.target.checked?1:0;savePrefs();refresh()});
 $('#banner').addEventListener('click',e=>{const b=e.target.closest('[data-new]');if(b&&!b.disabled)newCount(mesAtual(),today())});
 const tb=$('#tb');
 tb.addEventListener('input',e=>{const el=e.target,f=el.dataset.f;if(!f)return;const c=cur();if(!c)return;
  if(f==='p'?roP(c):roW(c))return;
  const k=el.closest('tr').dataset.k;
  if(f==='e'||f==='x'){const cell=el.closest('.pk');plusVis(cell);const vs=[...cell.querySelectorAll('input')].map(i=>parseSum(i.value));if(vs.some(v=>v===undefined)){el.classList.add('bad');return}el.classList.remove('bad');
   const parts=vs.flatMap(v=>v.l||(v.t!=null?[v.t]:[]));setRow(c.id,P.mid,k,f,parts.length?r3(parts.reduce((s,n)=>s+n,0)):null);setRow(c.id,P.mid,k,f+'L',parts.length>1?parts:null)}
  else{let v=parse(el.value);if(v===undefined){el.classList.add('bad');return}el.classList.remove('bad');if(v!=null)v=Math.round(v);setRow(c.id,P.mid,k,f,v)}
  patchContar(c);drawChips(c)});
 tb.addEventListener('click',e=>{const b=e.target.closest('[data-plus]');if(!b)return;const c=cur();if(roW(c))return;const cell=b.closest('.pk');
  const vals=[...cell.querySelectorAll('input')].map(i=>i.value);
  const n=vals.length+1;cell.innerHTML='';drawCell(cell,Array(n).fill(null),false);cell.querySelectorAll('input').forEach((el,i)=>{el.value=vals[i]??''});
  cell.querySelectorAll('input')[n-1].focus();plusVis(cell);
 });
 // Teclado na grade: Enter e ↓ descem para o aro de baixo na mesma coluna (no mesmo pacote, se houver), ↑ sobe;
 // ← e → passam para o campo vizinho da linha quando o cursor já está na ponta do número.
 const goTo=el=>{if(!el||el.disabled)return false;el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'});return true};
 const vert=(el,d)=>{let tr=el.closest('tr');const f=el.dataset.f,i=+(el.dataset.i||0);
  while((tr=d>0?tr.nextElementSibling:tr.previousElementSibling)){const l=tr.querySelectorAll(`[data-f="${f}"]`);if(l.length&&goTo(l[Math.min(i,l.length-1)]))return true}return false};
 tb.addEventListener('keydown',e=>{const el=e.target;if(!el.dataset?.f||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='Enter'||e.key==='ArrowDown'){e.preventDefault();if(!vert(el,1)&&e.key==='Enter')el.blur();return}
  if(e.key==='ArrowUp'){e.preventDefault();vert(el,-1);return}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){const v=el.value,a=el.selectionStart,b=el.selectionEnd;
   const atEdge=e.key==='ArrowLeft'?(a===0&&b===0)||(a===0&&b===v.length):(a===v.length&&b===v.length)||(a===0&&b===v.length);
   if(!atEdge)return;const all=[...el.closest('tr').querySelectorAll('input:not(:disabled)')],k=all.indexOf(el)+(e.key==='ArrowLeft'?-1:1);
   if(all[k]){e.preventDefault();goTo(all[k])}}
 });
 // aro ativo: a linha do campo em foco fica em evidência e o número vai para o topo; continua marcada até outro aro
 const setOn=tr=>{if(!tr||!tr.dataset.k)return;if(!tr.classList.contains('on')){tb.querySelector('tr.on')?.classList.remove('on');tr.classList.add('on')}
  $('#mAro').textContent=fmtA(aOf(tr.dataset.k));$('#mWhere').hidden=false};
 tb.addEventListener('focusin',e=>{if(e.target.select)e.target.select();setOn(e.target.closest('tr'))});
 tb.addEventListener('mousedown',e=>setOn(e.target.closest('tr')));
 tb.addEventListener('focusout',()=>setTimeout(()=>patchContar(cur()),0));
 const ptb=$('#ptb');
 ptb.addEventListener('input',e=>{const el=e.target;if(!el.matches('[data-pw]'))return;let v=parse(el.value);if(v===undefined||v===0){el.classList.add('bad');return}el.classList.remove('bad');setPeso(P.mid,el.closest('tr').dataset.k,v);drawPesos()});
 ptb.addEventListener('click',e=>{const b=e.target.closest('[data-reset]');if(!b)return;setPeso(P.mid,b.closest('tr').dataset.k,null);drawPesos()});
 ptb.addEventListener('keydown',e=>{if(!e.target.matches('[data-pw]')||!['Enter','ArrowDown','ArrowUp'].includes(e.key))return;e.preventDefault();
  const tr=e.target.closest('tr'),n=(e.key==='ArrowUp'?tr.previousElementSibling:tr.nextElementSibling)?.querySelector('[data-pw]');if(n)goTo(n);else if(e.key==='Enter')e.target.blur()});
 ptb.addEventListener('focusin',e=>{if(e.target.select)e.target.select()});
 ptb.addEventListener('focusout',()=>setTimeout(drawPesos,0));
 ptb.addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b||b.disabled)return;
  if(b.dataset.sure){const k=b.dataset.rm;rmAro(P.mid,k);$('#pMsg').textContent=`Aro ${fmtA(aOf(k))} excluído de ${BY[P.mid].name}. Contagens que já têm peso nesse aro continuam mostrando o número.`;refresh()}
  else{b.dataset.sure=1;b.textContent='Confirmar exclusão';b.classList.add('danger');setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='Excluir aro';b.classList.remove('danger')}},4000)}});
 $('#pGone').addEventListener('click',e=>{const b=e.target.closest('[data-back]');if(!b||b.disabled)return;setMod(P.mid,'rm',b.dataset.back,null);$('#pMsg').textContent='Aro '+fmtA(aOf(b.dataset.back))+' de volta ao modelo.';refresh()});
 $('#fAro').addEventListener('submit',e=>{e.preventDefault();if(!mode||ro)return;const msg=$('#pMsg'),ia=$('#aAro'),iw=$('#aPeso');
  const a=parse(ia.value),w=parse(iw.value);
  if(a==null||a===undefined||a<=0||a>60||Math.round(a*2)!==a*2){msg.textContent='Aro inválido. Use números como 14 ou 13,5.';ia.focus();return}
  const k=kOf(a),orig=BY[P.mid].s.some(r=>kOf(r[0])===k);
  if(sizesOf(P.mid).some(r=>kOf(r[0])===k)){msg.textContent=`O aro ${fmtA(a)} já existe neste modelo. Para mudar o peso, use a tabela acima.`;return}
  if(!orig&&(w==null||w===undefined||w<=0)){msg.textContent='Informe o peso médio de uma aliança desse aro, em gramas.';iw.focus();return}
  if(w===undefined||w===0){msg.textContent='Peso médio inválido.';iw.focus();return}
  addAro(P.mid,a,w);ia.value='';iw.value='';msg.textContent=`Aro ${fmtA(a)} ${orig?'de volta':'adicionado'} em ${BY[P.mid].name}.`;refresh()});
 $('#mdOpen').addEventListener('click',()=>{const p=$('#mdPanel'),open=p.hidden;p.hidden=!open;$('#mdOpen').setAttribute('aria-expanded',String(open));if(open){$('#mdMsg').textContent='';$('#mdNome').focus()}});
 $('#fMod').addEventListener('submit',e=>{e.preventDefault();if(!mode||ro)return;newModel()});
 $('#delMod').addEventListener('click',e=>delModel(e.currentTarget));
 $('#bXls').addEventListener('click',excel);
 $('#bSent').addEventListener('click',()=>{const c=cur();if(!c||c.fixa)return;setStatus(c,c.status==='enviada'?'aberta':'enviada')});
 $('#fNew').addEventListener('submit',e=>{e.preventDefault();if(!mode||ro)return;newCount($('#nNome').value,$('#nData').value)});
 $('#clist').addEventListener('click',e=>{const o=e.target.closest('[data-open]'),d=e.target.closest('[data-del]');
  if(o){P.cid=o.dataset.open;P.tab='contar';savePrefs();subItems();window.scrollTo(0,0)}
  if(d&&!d.disabled){if(d.dataset.sure){delCount(d.dataset.del)}else{d.dataset.sure=1;d.textContent='Confirmar exclusão';d.classList.add('danger');setTimeout(()=>{if(d.isConnected){delete d.dataset.sure;d.textContent='Excluir';d.classList.remove('danger')}},4000)}}});
 $('#bBak').addEventListener('click',backup);
 $('#fRest').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const msg=$('#restMsg');
  try{const d=JSON.parse(await f.text());if(d?.app!=='estoque-aliancas')throw 0;restoreData=d;
   const n=Object.keys(d.counts||{}).length;msg.innerHTML=`<span>Backup de ${esc(fdate(String(d.exportado||'').slice(0,10)))} com ${n} contagem(ns). Contagens com o mesmo nome interno serão substituídas pelas do arquivo.</span><button type="button" class="btn pri" id="bRest">Restaurar agora</button>`;
   $('#bRest').addEventListener('click',restore)}catch{msg.textContent='Esse arquivo não é um backup deste sistema.'}});
 addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushAll()});
 addEventListener('pagehide',()=>{flushAll()});
 addEventListener('beforeunload',e=>{if(pending()){e.preventDefault();e.returnValue=''}});
}

/* ---------- início ---------- */
function signin(){
 document.getElementById('es-app').innerHTML=`
  <div class="es-signin">
   <div class="es-signin__title">Entre na conta para ver o estoque</div>
   <p>Numa aba do Mercado Livre, abra a Conta no dock da Sentinela (ou Alt+U) e entre. Esta página atualiza sozinha.</p>
   <button type="button" id="es-reload" class="btn">Recarregar</button>
  </div>`;
 document.getElementById('es-reload')?.addEventListener('click',()=>location.reload());
}
async function init(){
 const session=await getSession();
 chrome?.storage?.onChanged?.addListener((changes,area)=>{
  if(area!=='local'||!changes[HUB_SESSION_KEY])return;const s=changes[HUB_SESSION_KEY].newValue;
  if(!s?.access_token){if(auth.token)location.reload();return}
  if(!auth.token){location.reload();return}
  if(s.access_token!==auth.token){auth.token=s.access_token;auth.refreshToken=s.refresh_token||auth.refreshToken;rtToken()}
 });
 if(!session?.access_token||!session?.user){signin();return}
 auth={user:session.user,token:session.access_token,refreshToken:session.refresh_token||null};
 $('#es-user').textContent=displayName();
 wire();refresh();status('load');
 const t=setTimeout(()=>{if(!mode)note('Os dados ainda não chegaram do banco de dados. Confira a conexão; a página continua tentando.')},10000);
 for(let i=0;;i++){
  try{await ensureFreshToken();await loadModelos();await Promise.all([loadCounts(),loadPesos()]);break}
  catch(e){note('Não consegui ler o banco de dados agora ('+(e?.message||'erro')+'). Tentando de novo…');await sleep(Math.min(20000,2000*(i+1)))}
 }
 clearTimeout(t);mode='db';note('');status('ok');
 pickDefault();connectRealtime();
 setInterval(ensureFreshToken,5*60000); // o token do tempo real também precisa ficar em dia
}
document.addEventListener('DOMContentLoaded',init);
})();
