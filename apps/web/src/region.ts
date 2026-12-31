import regions from '../../api/app/regions.json';

export const countries:Record<string,{name:string,locale:string,currency:string}>=regions;
const saved=sessionStorage.getItem('country') || 'IN';
export const code=Object.prototype.hasOwnProperty.call(regions,saved)?saved:'IN';
export const country=countries[code];
export const eu=!['IN','US','AU'].includes(code);
export function selectCountry(next:string){
  sessionStorage.setItem('country',next);
  // Reload the app so cached queries, forms and unsaved values stay in their original country.
  window.location.reload();
}
export const formatMoney=(value:number,currency=country.currency)=>
  new Intl.NumberFormat(country.locale,{style:'currency',currency,minimumFractionDigits:0,maximumFractionDigits:['JPY','KRW'].includes(currency)?0:2}).format(value);
export const localDate=(day:string)=>new Date(day+'T12:00:00').toLocaleDateString(country.locale);
