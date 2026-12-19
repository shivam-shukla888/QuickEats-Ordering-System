import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Plus, Minus } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useCatalogue } from '../hooks/useCatalogue';
import FoodPhoto from '../components/FoodPhoto';
import CatalogueStatus from '../components/CatalogueStatus';

export default function RestaurantDetailPage() {
  const { id } = useParams();
  const catalogue = useCatalogue(id);
  const [query] = useSearchParams();
  const selected = Number(query.get('dish'));
  const dishes = [...catalogue.menu].sort((a,b)=>Number(b.id===selected)-Number(a.id===selected));
  const restaurant = catalogue.restaurants[0];
  const { cartItems, addToCart, updateQuantity, setIsCartOpen } = useCart();
  return <section className="menu">
    <Link to="/"><ArrowLeft size={17}/> All restaurants</Link>
    {catalogue.status==='missing' ? <h2>Restaurant unavailable</h2> : <>
      <h1>{restaurant?.name}</h1><p>{restaurant?.cuisineType} · {restaurant?.address}</p>
      <CatalogueStatus {...catalogue}/>
      <div className="dishes">{dishes.map(m=>{
        const qty = cartItems.find(item=>item.menuId===m.id)?.quantity;
        return <article key={m.id}>
          <FoodPhoto name={m.itemName}/>
          <div><small>{m.isVeg?'Veg':'Non-veg'} · {m.spiceLevel}</small>
            <h3>{m.itemName}</h3><p>{m.description}</p>
            <div className="line"><b>₹{m.price.toLocaleString("en-IN")}</b>
              {qty ? <div className="step"><button aria-label={'Decrease '+m.itemName} onClick={()=>updateQuantity(m.id,-1)}><Minus/></button>{qty}<button aria-label={'Increase '+m.itemName} onClick={()=>updateQuantity(m.id,1)}><Plus/></button></div>
                : <button className="add" onClick={()=>addToCart({menuId:m.id,itemName:m.itemName,price:m.price},restaurant)}>Add <Plus size={16}/></button>}
            </div>
          </div>
        </article>;
      })}</div>
      {!catalogue.menu.length && catalogue.status==='live' && <p>No dishes available today.</p>}
      {!!cartItems.length && <button className="action viewcart" onClick={()=>setIsCartOpen(true)}>View cart · {cartItems.reduce((n,i)=>n+i.quantity,0)} {cartItems.length===1 && cartItems[0].quantity===1?'item':'items'}</button>}
    </>}
  </section>;
}
