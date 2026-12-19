import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, MapPin, ChevronDown, LogOut, ChefHat, UserRound, ReceiptText } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import LocationModal from './LocationModal';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { cartItems, clearCart, setIsCartOpen, deliveryLocation } = useCart();
  const navigate = useNavigate();
  const count = cartItems.reduce((sum,item)=>sum+item.quantity,0);
  return <>
    <header className="mast">
      <nav>
        <Link className="brand" to="/"><ChefHat size={34} strokeWidth={2.5}/>Quick<span>Eats</span></Link>
        <button className="where" onClick={()=>setOpen(true)}><MapPin size={18}/><span>{deliveryLocation.address}</span><ChevronDown size={16}/></button>
        {user ? <>
          {['ADMIN','RESTAURANT_OWNER'].includes(user.role) && <Link to="/admin">Admin</Link>}
          <Link to="/orders/history" aria-label="Orders"><ReceiptText/><span>Orders</span></Link>
          <button aria-label="Sign out" title="Sign out" onClick={()=>{clearCart();logout();navigate('/login');}}><LogOut size={20}/></button>
        </> : <Link to="/login" aria-label="Sign in"><UserRound size={20}/>Sign in</Link>}
        <button className="action" aria-label="Open cart" onClick={()=>setIsCartOpen(true)}><ShoppingBag size={18}/>Cart <b>{count}</b></button>
      </nav>
    </header>
    <LocationModal isOpen={open} onClose={()=>setOpen(false)}/>
  </>;
}
