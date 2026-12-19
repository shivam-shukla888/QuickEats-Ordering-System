import { Link } from 'react-router-dom';
import { Clock3, Star } from 'lucide-react';
import FoodPhoto from './FoodPhoto';

export default function RestaurantCard({ restaurant:r, dish }) {
  return <Link className="kitchen" to={'/restaurant/'+r.id}>
    <div className="cover"><FoodPhoto name={dish?.itemName}/>
      <span className="eta"><Clock3 size={14}/>{20+(r.id%4)*5}–{30+(r.id%4)*5} min</span>
    </div>
    <div className="line"><h3>{r.name}</h3><b className="rating"><Star size={13} fill="currentColor"/>{r.averageRating?.toFixed(1) || 'New'}</b></div>
    <p>{r.cuisineType}</p>
    {dish && <div className="special">{dish.itemName} <b>₹{dish.price.toFixed(2)}</b></div>}
  </Link>;
}
