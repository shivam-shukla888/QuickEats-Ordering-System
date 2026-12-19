import { useState } from 'react';
import { Search, X, Leaf, Flame, Soup, Drumstick, IceCreamBowl, LayoutGrid, ArrowRight, Bike, Pizza, Hamburger, Coffee } from 'lucide-react';
import RestaurantCard from '../components/RestaurantCard';
import CatalogueStatus from '../components/CatalogueStatus';
import { useCatalogue } from '../hooks/useCatalogue';

const filters = [
  ['All',LayoutGrid,()=>true], ['Veg',Leaf,m=>m.isVeg], ['Chicken',Drumstick,m=>m.tags?.includes('chicken')],
  ['Biryani',Soup,m=>m.tags?.includes('biryani')], ['Spicy',Flame,m=>m.spiceLevel==='HOT'],
  ['Pizza',Pizza,m=>m.tags?.includes('pizza')], ['Burgers',Hamburger,m=>m.tags?.includes('burger')],
  ['Drinks',Coffee,m=>m.tags?.includes('beverage')], ['Sweets',IceCreamBowl,m=>m.tags?.includes('sweet')]
];

export default function HomePage() {
  const catalogue = useCatalogue();
  const [text, search] = useState('');
  const [filter, choose] = useState(0);
  const [sort, order] = useState('');
  const [limit, setLimit] = useState('');
  const words = text.toLowerCase().trim().split(/\s+/).filter(w=>!['pure','food','with'].includes(w));
  const results = catalogue.restaurants.flatMap(r=>{
    const matches = catalogue.menu.filter(m=>m.restaurantId===r.id && (!limit || m.price<=Number(limit)) && filters[filter][2](m) &&
      words.every(w=>w==='veg'?m.isVeg : [r.name,r.cuisineType,m.itemName,m.tags,m.description,m.spiceLevel==='HOT'?'spicy':''].join(' ').toLowerCase().includes(w)));
    if (!matches.length && (filter || limit || text.trim())) return [];
    if (sort==='price') matches.sort((a,b)=>a.price-b.price);
    return [{r, dish:matches[0]}];
  });
  if (sort==='rating') results.sort((a,b)=>b.r.averageRating-a.r.averageRating);
  if (sort==='price') results.sort((a,b)=>(a.dish?.price??Infinity)-(b.dish?.price??Infinity));

  return <>
    <section className="feast">
      <div className="eyebrow"><Bike size={20}/> Food delivery</div>
      <h1>Good food,<br/><em>delivered.</em></h1>
      <form role="search" onSubmit={e=>{e.preventDefault(); document.getElementById('restaurants').scrollIntoView({behavior:'smooth'});}}>
        <Search size={21}/><input aria-label="Search dishes and restaurants" placeholder="Search dishes or restaurants" value={text} onChange={e=>search(e.target.value)}/>
        {text && <button type="button" aria-label="Clear search" onClick={()=>search('')}><X size={18}/></button>}
        <button className="action" aria-label="Search"><ArrowRight size={21}/></button>
      </form>
    </section>
    <section id="restaurants">
      <div className="line explore-head"><h2>{text || filter || limit ? 'Matching restaurants' : 'Explore restaurants'}</h2>
        <div className="line">
        <select aria-label="Dish budget" value={limit} onChange={e=>setLimit(e.target.value)}>
          <option value="">Any price</option>
          {[99,199,299].map(price=><option key={price} value={price}>Up to ₹{price}</option>)}
        </select>
        <select aria-label="Sort restaurants" value={sort} onChange={e=>order(e.target.value)}>
          <option value="">Sort by</option><option value="rating">Top rated</option><option value="price">Lowest price</option>
        </select></div>
      </div>
      <div className="filters">{filters.map(([label,Icon],i)=><button key={label} aria-pressed={i===filter} onClick={()=>choose(i)}><Icon size={17}/>{label}</button>)}</div>
      <CatalogueStatus {...catalogue}/>
      <div className="kitchens">{results.map(({r,dish})=><RestaurantCard key={r.id} restaurant={r} dish={dish} prioritise={Boolean(text || filter || limit || sort==="price")}/>)}</div>
      {!results.length && <div className="empty">No restaurants found. <button onClick={()=>{search('');choose(0);setLimit('');}}>Clear filters</button></div>}
    </section>
  </>;
}
