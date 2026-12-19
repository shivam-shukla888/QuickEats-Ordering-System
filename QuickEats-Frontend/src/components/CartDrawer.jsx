import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { createPaymentOrderApi, verifyPaymentApi } from '../api/paymentApi';
import { placeOrder } from '../api/orderApi';
import FoodPhoto from './FoodPhoto';
import PaymentModal from './PaymentModal';
import { X, ShoppingBag, Plus, Minus, Trash2, MapPin } from 'lucide-react';

const CartDrawer = () => {
  const {
    pricing,
    cartItems,
    cartRestaurant,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    retryPricing, revisedTotal, acceptQuote,
    clearCart,
    calculateBill,
    appliedCoupon,
    applyCouponCode,
    removeCoupon,
    deliveryTip,
    setDeliveryTip,
    deliveryInstructions,
    toggleDeliveryInstruction,
    deliveryLocation
  } = useCart();

  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [couponMessage, setCouponMessage] = useState('');
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const drawer = React.useRef(null);
  React.useEffect(() => {
    if (!isCartOpen) return;
    const dialog = drawer.current;
    dialog.showModal();
    setError('');
    setCouponMessage('');
    return () => dialog.close();
  }, [isCartOpen]);

  if (!isCartOpen) return null;

  const bill = calculateBill();

  const handleApplyCoupon = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!couponInput.trim()) return;
    const result = applyCouponCode(couponInput.trim());
    setCouponMessage(result.success ? '' : result.message);
    if (result.success) {
      setCouponInput('');
    }
  };

  const handleProceedToPayment = () => {
    if (submitting) return;
    if (!isAuthenticated) {
      setIsCartOpen(false);
      navigate('/login?redirect=cart');
      return;
    }
    if (cartItems.length === 0) return;
    setError('');
    setIsPaymentModalOpen(true);
  };

  const handleConfirmOrderPlacement = async method => {
    if (submitting || !cartRestaurant?.id || !cartItems.length) return;
    setIsPaymentModalOpen(false);
    setSubmitting(true);
    setError('');
    let order;
    try {
      order = await placeOrder({
        restaurantId: cartRestaurant.id,
        items: cartItems.map(({ menuId, quantity, price, itemName }) => ({ menuId, quantity, price, itemName })),
        deliveryAddress: [deliveryLocation.address, deliveryLocation.landmark].filter(Boolean).join(', '),
        paymentMethod: method,
        tipAmount: bill.tip,
        couponCode: pricing === 'full' ? appliedCoupon?.code : undefined,
        expectedTotal: bill.grandTotal,
        instructions: deliveryInstructions.join(','),
      });
      if (!order?.id || Math.round(order.totalAmount * 100) !== Math.round(bill.grandTotal * 100)) {
        throw new Error('Order amount changed. Check your order history.');
      }
      if (method !== 'COD') {
        const payment = await createPaymentOrderApi(order.id);
        if (!payment.razorpayOrderId || Math.round(payment.amount * 100) !== Math.round(bill.grandTotal * 100)) {
          throw new Error('Could not confirm the demo payment amount.');
        }
        const result = await verifyPaymentApi({
          orderId: order.id,
          razorpayOrderId: payment.razorpayOrderId,
          razorpayPaymentId: 'demo_' + crypto.randomUUID(),
        });
        if (result.status !== 'SUCCESS' || result.orderId !== order.id) {
          throw new Error('Demo payment was not confirmed.');
        }
      }
      clearCart();
      setIsCartOpen(false);
      navigate(`/orders/${order.id}/track`, { state: { orderPlaced: true } });
    } catch (err) {
      if (order?.id) {
        setError(`Order #${order.id} was created. Payment was not confirmed. Check Orders before trying again.`);
      } else {
        setError(err.response?.data?.message || 'Could not confirm your order. Check Orders before retrying.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const count = cartItems.reduce((n,item)=>n+item.quantity,0);
  const close = () => { if (!submitting) setIsCartOpen(false); };
  return <>
    <dialog className="bag" ref={drawer} aria-labelledby="bag-title" onCancel={e=>{e.preventDefault();close();}}
      onClick={e=>{if(e.target===drawer.current && e.clientX<drawer.current.getBoundingClientRect().left) close();}}>
      <div className="line baghead"><h2 id="bag-title">Your cart · {count}</h2><button onClick={close} aria-label="Close cart"><X/></button></div>
      {!count ? <div className="empty"><ShoppingBag size={54}/><h3>Your cart is empty</h3>
        <button onClick={()=>{close();navigate('/');}}>Explore restaurants</button></div> : <>
        <div className="bagbody" inert={submitting}>
          <h3>{cartRestaurant.name}</h3>
          {cartItems.map(item=><div className="line basketitem" key={item.menuId}>
            <FoodPhoto name={item.itemName}/>
            <div className="flex-1"><b>{item.itemName}</b><p>₹{(item.price*item.quantity).toFixed(2)}</p></div>
            <div className="step">
              <button aria-label={'Decrease '+item.itemName} onClick={()=>updateQuantity(item.menuId,-1)}>{item.quantity===1?<Trash2/>:<Minus/>}</button>
              {item.quantity}
              <button aria-label={'Increase '+item.itemName} onClick={()=>updateQuantity(item.menuId,1)}><Plus/></button>
            </div>
          </div>)}
          <button className="more" onClick={()=>{close(); navigate('/restaurant/'+cartRestaurant.id);}}>+ Add more dishes</button>
          <p className="text-sm text-green-800">{bill.deliveryFee
            ? 'Add ₹'+(299-bill.itemTotal).toLocaleString('en-IN')+' more for free delivery'
            : 'Free delivery applied'}</p>
          <div className="destination"><MapPin size={18}/>{deliveryLocation.address}</div>
          {appliedCoupon ? <div className="line deal">{appliedCoupon.code} applied <button onClick={removeCoupon}>Remove</button></div> :
            <form className="line" onSubmit={handleApplyCoupon}>
              <input aria-label="Coupon code" placeholder="Try WELCOME50 or QUICKEATS" value={couponInput} onChange={e=>setCouponInput(e.target.value)}/>
              <button>Apply</button>
            </form>}
          {!appliedCoupon && <p className="text-xs text-stone-600 mt-2">WELCOME50 · 50% off up to ₹100<br/>QUICKEATS · Up to ₹50 off<br/>FREEDEL · Free delivery</p>}
          {couponMessage && <p role="status">{couponMessage}</p>}
          <details><summary>Delivery instructions &amp; tip</summary>
            {Object.entries({DONT_RING:'Don’t ring bell',LEAVE_DOOR:'Leave with guard',CALL_ARRIVE:'Call on arrival',NO_CUTLERY:'Skip cutlery'}).map(([id,label])=>
              <label key={id}><input type="checkbox" checked={deliveryInstructions.includes(id)} onChange={()=>toggleDeliveryInstruction(id)}/> {label}</label>)}
            <div className="line">Tip {[20,30,50].map(t=><button key={t} aria-pressed={t===deliveryTip} onClick={()=>setDeliveryTip(t===deliveryTip?0:t)}>₹{t}</button>)}</div>
          </details>
          <h3>Bill details</h3>
          {Object.entries({'Items':bill.itemTotal,'Delivery':bill.deliveryFee,'Packaging':bill.packagingCharge,'GST':bill.gstTax,'Tip':bill.tip,'Coupon':-bill.discount}).map(([label,value])=>
            (value!==0 || label==='Delivery') && <div key={label} className="line billrow">{label}<span>{value===0?'Free':(value<0?'−':'')+'₹'+Math.abs(value).toFixed(2)}</span></div>)}
        </div>
        <div className="bagfoot">
          {error && <p role="alert">{error}</p>}
          {pricing==='offline' && <button onClick={retryPricing}>Couldn’t verify prices. Retry</button>}
          {pricing==='reprice' && <button onClick={acceptQuote}>Prices changed. Update cart to ₹{revisedTotal.toFixed(2)}</button>}
          {pricing==='changed' && <button onClick={clearCart}>Menu changed. Clear outdated cart</button>}
          <button className="action" disabled={submitting || pricing!=='full'} onClick={handleProceedToPayment}>
            {submitting?'Placing order…':pricing==='loading'?'Checking prices…':!isAuthenticated?'Sign in to checkout':'Select Payment Method'} • ₹{bill.grandTotal.toFixed(2)}
          </button>
        </div>
      </>}
    </dialog>
    <PaymentModal isOpen={isPaymentModalOpen} onClose={()=>setIsPaymentModalOpen(false)} onConfirmPayment={handleConfirmOrderPlacement} submitting={submitting}/>
  </>;
};
export default CartDrawer;
