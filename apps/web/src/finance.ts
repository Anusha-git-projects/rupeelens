const pwc=(country:string)=>'https://taxsummaries.pwc.com/'+country+'/individual/taxes-on-personal-income';
type Schedule={year:string; note:string; url:string; bands?:number[][]; reduction?:number};
export const schedules:Record<string,Schedule>={
  IN:{year:'Tax year 2026–27 · New regime',note:'Resident individual, ordinary taxable income up to ₹50 lakh. Includes the section 156 rebate, marginal relief and 4% cess. Excludes special-rate income.',
    url:'https://www.indiabudget.gov.in/doc/memo.pdf#page=9',
    bands:[[0,0],[400000,5],[800000,10],[1200000,15],[1600000,20],[2000000,25],[2400000,30]]},
  US:{year:'2026 · Federal single filer',note:'Ordinary taxable income after deductions. Excludes state, city, payroll taxes and credits. International students should verify residency and treaty rules.',
    url:'https://www.irs.gov/newsroom/working-families-tax-cuts-individuals-and-workers',
    bands:[[0,10],[12400,12],[50400,22],[105700,24],[201775,32],[256225,35],[640600,37]]},
  AU:{year:'2026–27 · Australian resident',note:'Full-year tax resident. Excludes Medicare levy, offsets and student loans. Different rates may apply to non-residents and working holiday makers.',
    url:'https://www.ato.gov.au/tax-rates-and-codes/tax-rates-australian-residents',
    bands:[[0,0],[18200,15],[45000,30],[135000,37],[190000,45]]},
  DE:{year:'2026 · Single assessment',note:'Section 32a basic tariff. Excludes solidarity surcharge, church tax and social insurance.',
    url:'https://www.gesetze-im-internet.de/estg/__32a.html'},
  FR:{year:'2025 income · 2026 filing',note:'One tax share. Gross schedule before décote, credits, social levies or high-income charges.',
    url:'https://www.service-public.gouv.fr/particuliers/vosdroits/F1419',
    bands:[[0,0],[11600,11],[29579,30],[84577,41],[181917,45]]},
  IE:{year:'2026 · Single taxpayer',note:'Single person without qualifying children. Before credits, USC and PRSI.',
    url:'https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/tax-relief-charts/index.aspx?year=2026',
    bands:[[0,20],[44000,40]]},
  NL:{year:'2026 · Box 1',note:'Below state pension age throughout the year. Includes national insurance in the first band. Before tax credits.',
    url:'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/inkomstenbelasting/heffingskortingen_boxen_tarieven/boxen_en_tarieven/box_1/box_1',
    bands:[[0,35.75],[38883,37.56],[78426,49.5]]},
  AT:{year:'2026 · Ordinary tariff',note:'Before credits and special payments such as separately taxed holiday pay.',
    url:'https://www.bmf.gv.at/themen/steuern/arbeitnehmerveranlagung/steuertarif-steuerabsetzbetraege/steuertarif-steuerabsetzbetraege.html',
    bands:[[0,0],[13539,20],[21992,30],[36458,40],[70365,48],[104859,50],[1000000,55]]},
  PL:{year:'2026 · General scale',note:'Includes the PLN 3,600 tax reduction. Excludes solidarity levy, social and health contributions.',
    url:'https://podatki.gov.pl/podatki-firmowe/pit/informacje-podstawowe/co-jest-opodatkowane/rozliczenie-dochodow-opodatkowanych-skala-podatkowa',
    bands:[[0,12],[120000,32]],reduction:3600},
  BE:{year:'2025 income · Federal scale',note:'Before tax-free allowance, reductions and municipal surcharges. Use income net of professional expenses and social charges.',
    url:pwc('belgium'),bands:[[0,25],[16320,40],[28800,45],[49840,50]]},
  BG:{year:'2026 · General rate',note:'Ordinary employment income after allowable deductions. Special income rules excluded.',
    url:pwc('bulgaria'),bands:[[0,10]]},
  HR:{year:'2026 · Default municipal scale',note:'Only for municipalities using the statutory fallback rates. Check your municipality before relying on this scenario.',
    url:pwc('croatia'),bands:[[0,20],[60000,30]]},
  CY:{year:'2026 · Personal income',note:'Chargeable income only. Excludes defence contributions and healthcare charges.',
    url:pwc('cyprus'),bands:[[0,0],[22000,20],[32000,25],[42000,30],[72000,35]]},
  DK:{year:'2026 · National rates only',note:'Personal income after labour market contribution. Before the personal allowance. Excludes municipal and church taxes, capital income and tax ceilings.',
    url:'https://skat.dk/en-us/help/botton-bracket-middle-bracket-top-bracket-and-additional-top-bracket-tax',
    bands:[[0,12.01],[641200,19.51],[777900,27.01],[2592700,32.01]]},
  FI:{year:'2026 · State tax only',note:'Taxable earned income. Excludes municipal tax, church tax, contributions and credits.',
    url:'https://www.finlex.fi/fi/lainsaadanto/2025/1140',
    bands:[[0,12.64],[22000,19],[32600,30.25],[40100,33.25],[52100,37.5]]},
  GR:{year:'2026 · Age 31+, no children',note:'Employment scale before credits. Younger taxpayers and parents have different bands.',
    url:'https://minfin.gov.gr/en/tax-policy/tax-guide/income-taxation/',
    bands:[[0,9],[10000,20],[20000,26],[30000,34],[40000,39],[60000,44]]},
  HU:{year:'2026 · General rate',note:'Taxable income after applicable allowances. Check exemptions for young workers and parents.',
    url:pwc('hungary'),bands:[[0,15]]},
  LV:{year:'2026 · Employment income',note:'Excludes the additional high-income levy and non-employment income.',
    url:'https://www.vid.gov.lv/en/personal-income-tax-rates',bands:[[0,25.5],[105300,33]]},
  LT:{year:'2026 · General employment scale',note:'Annual aggregate subject to the general schedule. Excludes separate-rate income and insurance contributions.',
    url:'https://www.vmi.lt/evmi/tarifai-6-str.-1',bands:[[0,20],[83237.4,25],[138729,32]]},
  LU:{year:'2026 · Class 1',note:'Single taxpayer scale before solidarity surcharge and credits. Small differences may result from official rounding.',
    url:pwc('luxembourg'),bands:[[0,0],[13230,8],[15435,9],[17640,10],[19845,11],[22050,12],
    ...Array.from({length:13},(_,i)=>[24255+i*2295,14+i*2]),[54090,39],[117450,40],[176160,41],[234870,42]]},
  PT:{year:'2026 · Mainland IRS',note:'Individual assessment before credits, minimum income adjustment and solidarity charges. Island rates may differ.',
    url:'https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/Folhetos_informativos/Documents/SFP-Taxas-2026.pdf',
    bands:[[0,12.2],[8342,15.2],[12587,20.7],[17838,23.6],[23089,30.6],[29397,34.6],[43090,43.1],[46566,44.6],[86634,48]]},
  RO:{year:'2026 · General rate',note:'Taxable wages after deductible contributions and allowances. Excludes special regimes.',
    url:pwc('romania'),bands:[[0,10]]},
  SK:{year:'2026 · Employment income',note:'Annual tax base after allowances. Business and separately taxed income excluded.',
    url:'https://www.financnasprava.sk/sk/podnikatelia/dane/dan-z-prijmov/fyzicke-osoby/informovanie-dan-prijem-fo',
    bands:[[0,19],[43983.32,25],[60349.21,30],[75010.32,35]]},
  SI:{year:'2026 · Annual scale',note:'Net annual tax base after allowances. Excludes contributions.',
    url:'https://e-uprava.gov.si/.download/edem/datoteka?disposition=inline&file=771584&lang=si',
    bands:[[0,16],[9721.43,26],[28592.44,33],[57184.88,39],[82346.23,50]]},
  ES:{year:'2025 · State share only',note:'General base before the personal and family minimum. Add the autonomous community share separately. Excludes special regional regimes.',
    url:'https://sede.agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-practicos/irpf-2025/c15-calculo-impuesto-determinacion-cuotas-integras/gravamen-base-liquidable-general/gravamen-estatal.html',
    bands:[[0,9.5],[12450,12],[20200,15],[35200,18.5],[60000,22.5],[300000,24.5]]},
  SE:{year:'2026 · State tax only',note:'Use taxable earned income after basic deduction. Municipal tax is separate and may apply even when state tax is zero.',
    url:'https://www.skatteverket.se/funktioner/svarpavanligafragor/privat/beloppochprocent/privatbeloppfaq/narskamanbetalastatliginkomstskattochhurhogarden.5.10010ec103545f243e8000166.html',
    bands:[[0,0],[643000,20]]},
  MT:{year:'2026 · Single rates',note:'Chargeable income for a single filer before any additional relief.',
    url:'https://mtca.gov.mt/personal-tax/tax-rates/tax-ratesindividuals/2026',
    bands:[[0,0],[12000,15],[16000,25],[60000,35]]},
  EE:{year:'2026 · Personal income',note:'Ordinary taxable income after applicable basic exemption. Excludes social contributions.',
    url:'https://www.emta.ee/en/private-client/taxes-and-payment/declaration-income/tax-rates',bands:[[0,22]]},
  IT:{year:'2026 · National IRPEF',note:'Gross national schedule only. Excludes credits, high-income adjustments and regional and municipal additions.',
    url:'https://agenziaentrate.gov.it/portale/en/web/english/personal-income-tax-rates-and-calculation',
    bands:[[0,23],[28000,33],[50000,43]]},
  CZ:{year:'2026 · Ordinary tariff',note:'Annual personal income tax before credits and payroll contributions.',
    url:'https://financnisprava.gov.cz/cs/dane/dane-z-prijmu/zamestnanci-zamestnavatele/obecne-informace',
    bands:[[0,15],[1762812,23]]}
};

export function tax(id:string,income:number,customRate?:number){
  if(!Number.isFinite(income)||income<0||income>1e12||id==='IN'&&income>5000000) return null;
  const schedule=schedules[id];
  if(!schedule){
    if(customRate===undefined||!Number.isFinite(customRate)||customRate<0||customRate>100) return null;
    return income*customRate/100;
  }
  if(id==='DE'){
    const x=Math.floor(income),y=(x-12348)/10000,z=(x-17799)/10000;
    return Math.floor(x<=12348?0:x<=17799?(914.51*y+1400)*y:x<=69878?(173.1*z+2397)*z+1034.87:x<=277825 ? 0.42*x-11135.63 : 0.45*x-19470.38);
  }
  const bands=schedule.bands!;
  const base=bands.reduce((sum,[low,rate],i)=>sum+Math.max(0,Math.min(income,bands[i+1]?.[0]??Infinity)-low)*rate/100,0);
  if(id==='IN') return Math.min(base,Math.max(0,income-1200000))*1.04;
  return Math.round(Math.max(0,base-(schedule.reduction??0))*100)/100;
}

export function quote(amount:number,reference:number,offered:number,fixed:number,percent:number,receiving:number){
  if(![amount,reference,offered,fixed,percent,receiving].every(n=>Number.isFinite(n)&&n>=0&&n<=1e12)||
    !amount||!reference||!offered||percent>100) return null;
  const fee=fixed+amount*percent/100;
  const received=(amount-fee)*offered-receiving;
  if(received<0||fee>=amount) return null;
  return {fee,received,margin:(1-offered/reference)*100,cost:amount-received/reference,
    effective:received/amount,exchangeCost:(amount-fee)*(1-offered/reference)};
}
