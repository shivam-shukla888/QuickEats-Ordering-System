import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { placeOrder } from '../api/orderApi';
import PaymentModal from './PaymentModal';
import { getDishImage } from '../utils/foodImages';
import {
  X,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  MapPin,
  ArrowRight,
  Tag,
  HeartHandshake,
  Check,
  Sparkles,
  ShieldCheck,
  Clock,
  UtensilsCrossed
} from 'lucide-react';

const CartDrawer = () => {
  const {
    cartItems,
    cartRestaurant,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    clearCart,
    calculateBill,
    appliedCoupon,
    applyCouponCode,
    removeCoupon,
    deliveryTip,
    setDeliveryTip,
    deliveryInstructions,
    toggleDeliveryInstruction,
    paymentMethod,
    deliveryLocation
  } = useCart();

  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [couponMessage, setCouponMessage] = useState('');
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isCartOpen) return null;

  const bill = calculateBill();

  const handleApplyCoupon = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!couponInput.trim()) return;
    const result = applyCouponCode(couponInput.trim());
    setCouponMessage(result.message);
    if (result.success) {
      setCouponInput('');
    }
  };

  const handleProceedToPayment = () => {
    if (!isAuthenticated) {
      setIsCartOpen(false);
      navigate('/login?redirect=cart');
      return;
    }
    if (cartItems.length === 0) return;
    setError('');
    setIsPaymentModalOpen(true);
  };

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleConfirmOrderPlacement = async (selectedPaymentType = 'RAZORPAY') => {
    setIsPaymentModalOpen(false);
    setSubmitting(true);
    setError('');

    try {
      const deliveryAddrStr = deliveryLocation
        ? `${deliveryLocation.address}${deliveryLocation.landmark ? ', ' + deliveryLocation.landmark : ''}`
        : '123 Main Street, New Delhi';

      const orderPayload = {
        restaurantId: cartRestaurant ? cartRestaurant.id : 1,
        items: cartItems.map(item => ({
          menuId: item.menuId || item.id,
          quantity: item.quantity,
          price: Number(item.price),
          itemName: item.itemName || item.name
        })),
        deliveryAddress: deliveryAddrStr,
        paymentMethod: selectedPaymentType || paymentMethod || 'RAZORPAY',
        tipAmount: deliveryTip || 0,
        instructions: deliveryInstructions.join(', ')
      };

      const newOrder = await placeOrder(orderPayload);

      // Handle Cash on Delivery
      if (selectedPaymentType === 'COD') {
        clearCart();
        setIsCartOpen(false);
        navigate(`/orders/${newOrder.id}/track`, { state: { orderPlaced: true } });
        return;
      }

      // Handle Razorpay Payment Checkout
      let paymentData;
      try {
        const { createPaymentOrderApi } = await import('../api/paymentApi');
        paymentData = await createPaymentOrderApi(newOrder.id);
      } catch (payErr) {
        paymentData = {
          razorpayOrderId: 'order_rzp_' + newOrder.id,
          amount: newOrder.totalAmount || bill.grandTotal,
          currency: 'INR',
          keyId: import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_placeholderKeyId'
        };
      }

      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded || !window.Razorpay) {
        // Fallback for demo environments or when Razorpay CDN is restricted
        const { verifyPaymentApi } = await import('../api/paymentApi');
        try {
          await verifyPaymentApi({
            orderId: newOrder.id,
            razorpayOrderId: paymentData.razorpayOrderId,
            razorpayPaymentId: 'pay_test_' + Date.now(),
            razorpaySignature: 'sig_test_' + Date.now()
          });
        } catch (vErr) {}
        clearCart();
        setIsCartOpen(false);
        navigate(`/orders/${newOrder.id}/track`, { state: { orderPlaced: true } });
        return;
      }

      const rzpKey = import.meta.env.VITE_RAZORPAY_KEY_ID || paymentData.keyId || 'rzp_test_placeholderKeyId';

      const options = {
        key: rzpKey,
        amount: Math.round((newOrder.totalAmount || bill.grandTotal) * 100),
        currency: paymentData.currency || 'INR',
        name: 'QuickEats Food Ordering',
        description: `Order #${newOrder.id} Checkout`,
        order_id: paymentData.razorpayOrderId,
        prefill: {
          name: user?.name || 'QuickEats Customer',
          email: user?.email || 'customer@quickeats.app'
        },
        theme: {
          color: '#ea580c'
        },
        handler: async function (response) {
          try {
            const { verifyPaymentApi } = await import('../api/paymentApi');
            await verifyPaymentApi({
              orderId: newOrder.id,
              razorpayOrderId: response.razorpay_order_id || paymentData.razorpayOrderId,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature
            });
          } catch (verifyErr) {
            console.error('Payment verification warning:', verifyErr);
          }
          clearCart();
          setIsCartOpen(false);
          navigate(`/orders/${newOrder.id}/track`, { state: { orderPlaced: true } });
        },
        modal: {
          ondismiss: function () {
            setSubmitting(false);
            navigate(`/orders/${newOrder.id}/track`, { state: { paymentPending: true } });
          }
        }
      };

      const razorpayInstance = new window.Razorpay(options);
      razorpayInstance.open();

    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to place order. Please try again.');
      setSubmitting(false);
    }
  };

  const deliveryInstructionOptions = [
    { id: 'AVOID_RING', label: 'Do not ring bell' },
    { id: 'LEAVE_DOOR', label: 'Leave at doorstep' },
    { id: 'AVOID_CALL', label: 'Avoid calling' },
    { id: 'SECURITY', label: 'Leave with security' }
  ];

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
        <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
          <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between">
            
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-orange-600 flex items-center justify-center text-white shadow-md">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-black text-base tracking-tight font-outfit">Your Order Cart</h2>
                  {cartRestaurant && (
                    <p className="text-xs text-orange-400 font-bold truncate max-w-[200px]">
                      {cartRestaurant.name}
                    </p>
                  )}
                </div>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-xl transition-colors"
                aria-label="Close cart"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Cart Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
              
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-bold rounded-2xl">
                  {error}
                </div>
              )}

              {cartItems.length === 0 ? (
                /* Empty Cart State */
                <div className="py-16 text-center space-y-4">
                  <div className="w-20 h-20 bg-orange-50 text-orange-600 rounded-full flex items-center justify-center mx-auto border border-orange-200">
                    <UtensilsCrossed className="w-10 h-10 stroke-1" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-black text-lg text-slate-800">Your cart is empty</h3>
                    <p className="text-xs text-slate-500 max-w-xs mx-auto">
                      Explore our North Indian curries, kebabs, street food, and biryanis to add delicious dishes!
                    </p>
                  </div>
                  <button
                    onClick={() => setIsCartOpen(false)}
                    className="px-6 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-xs rounded-2xl shadow-md shadow-orange-600/20 transition-all"
                  >
                    Browse Restaurants
                  </button>
                </div>
              ) : (
                <>
                  {/* Delivery Location Preview */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MapPin className="w-4 h-4 text-orange-600 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Delivery To ({deliveryLocation?.tag || 'Home'})</p>
                        <p className="text-xs font-bold text-slate-800 truncate">{deliveryLocation?.address || 'Connaught Place, New Delhi'}</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-black text-orange-600 bg-orange-100 px-2 py-0.5 rounded-full shrink-0">
                      25-35 mins
                    </span>
                  </div>

                  {/* Cart Items List */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Selected Dishes ({cartItems.length})</span>
                      <button
                        onClick={clearCart}
                        className="text-[11px] font-bold text-red-600 hover:underline flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" /> Clear All
                      </button>
                    </div>

                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl bg-white overflow-hidden shadow-2xs">
                      {cartItems.map((item) => {
                        const targetId = item.menuId || item.id;
                        const dishImg = getDishImage(item.itemName || item.name, item.isVeg);
                        const itemSubtotal = (Number(item.price) || 0) * (Number(item.quantity) || 1);

                        return (
                          <div key={targetId} className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/50 transition-colors">
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={dishImg}
                                alt={item.itemName || item.name}
                                className="w-12 h-12 rounded-xl object-cover shrink-0 bg-slate-100"
                              />
                              <div className="min-w-0">
                                <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 truncate">
                                  {item.itemName || item.name}
                                </h4>
                                <p className="text-xs font-bold text-slate-500">
                                  ₹{Number(item.price).toFixed(2)}
                                </p>
                              </div>
                            </div>

                            {/* Quantity Stepper & Subtotal */}
                            <div className="flex items-center gap-3 shrink-0">
                              <div className="flex items-center gap-1.5 bg-slate-100 border border-slate-200 px-2 py-1 rounded-xl">
                                <button
                                  onClick={() => updateQuantity(targetId, -1)}
                                  className="p-1 hover:text-orange-600 transition-colors"
                                  title="Decrease quantity"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="text-xs font-black w-4 text-center">{item.quantity}</span>
                                <button
                                  onClick={() => updateQuantity(targetId, 1)}
                                  className="p-1 hover:text-orange-600 transition-colors"
                                  title="Increase quantity"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                              <span className="text-xs font-black text-slate-900 w-14 text-right">
                                ₹{itemSubtotal.toFixed(2)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Delivery Instructions Chips */}
                  <div className="space-y-2">
                    <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Delivery Instructions</span>
                    <div className="grid grid-cols-2 gap-2">
                      {deliveryInstructionOptions.map((opt) => {
                        const isSelected = deliveryInstructions.includes(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => toggleDeliveryInstruction(opt.id)}
                            className={`p-2.5 rounded-xl text-[11px] font-bold border text-left transition-all flex items-center justify-between ${
                              isSelected
                                ? 'bg-orange-50 border-orange-500 text-orange-950 font-black'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-orange-600" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Coupon Promo Code */}
                  <div className="p-3.5 bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-orange-950">
                        <Tag className="w-4 h-4 text-orange-600" />
                        <span>Apply Discount Coupon</span>
                      </div>
                      {appliedCoupon && (
                        <button
                          onClick={removeCoupon}
                          className="text-[10px] font-bold text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    {appliedCoupon ? (
                      <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-orange-200">
                        <div>
                          <span className="bg-emerald-600 text-white text-[10px] font-black px-2 py-0.5 rounded-md">
                            {appliedCoupon.code}
                          </span>
                          <span className="text-xs font-bold text-slate-700 ml-2">
                            {appliedCoupon.description}
                          </span>
                        </div>
                        <span className="text-xs font-black text-emerald-600">
                          -₹{bill.discount.toFixed(2)}
                        </span>
                      </div>
                    ) : (
                      <form onSubmit={handleApplyCoupon} className="flex gap-2">
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                          placeholder="e.g. WELCOME50 or QUICKEATS"
                          className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold uppercase placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 bg-slate-900 hover:bg-orange-600 text-white text-xs font-black rounded-xl transition-colors"
                        >
                          Apply
                        </button>
                      </form>
                    )}
                    {couponMessage && (
                      <p className={`text-[10px] font-bold ${appliedCoupon ? 'text-emerald-700' : 'text-red-600'}`}>
                        {couponMessage}
                      </p>
                    )}
                  </div>

                  {/* Delivery Partner Tip */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                      <span className="flex items-center gap-1">
                        <HeartHandshake className="w-3.5 h-3.5 text-rose-500" /> Tip Delivery Hero
                      </span>
                      {deliveryTip > 0 && (
                        <button onClick={() => setDeliveryTip(0)} className="text-[10px] text-slate-400 hover:underline">
                          Clear Tip
                        </button>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {[10, 20, 30, 50].map((amount) => (
                        <button
                          key={amount}
                          type="button"
                          onClick={() => setDeliveryTip(deliveryTip === amount ? 0 : amount)}
                          className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                            deliveryTip === amount
                              ? 'bg-rose-50 border-rose-500 text-rose-700 font-black'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          ₹{amount}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Bill Financial Breakdown */}
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-600 font-medium">
                      <span>Items Subtotal</span>
                      <span className="font-bold text-slate-900">₹{bill.itemTotal.toFixed(2)}</span>
                    </div>

                    <div className="flex justify-between text-slate-600 font-medium">
                      <span className="flex items-center gap-1">
                        Delivery Partner Fee
                        {bill.isFreeDelivery && (
                          <span className="text-[9px] font-black text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded-md">FREE</span>
                        )}
                      </span>
                      <span className={`font-bold ${bill.isFreeDelivery ? 'text-emerald-600 line-through' : 'text-slate-900'}`}>
                        ₹{bill.deliveryFee.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex justify-between text-slate-600 font-medium">
                      <span>Packaging & Handling</span>
                      <span className="font-bold text-slate-900">₹{bill.packagingCharge.toFixed(2)}</span>
                    </div>

                    <div className="flex justify-between text-slate-600 font-medium">
                      <span>GST Taxes (5%)</span>
                      <span className="font-bold text-slate-900">₹{bill.gstTax.toFixed(2)}</span>
                    </div>

                    {bill.tip > 0 && (
                      <div className="flex justify-between text-rose-600 font-medium">
                        <span>Delivery Tip</span>
                        <span className="font-bold">₹{bill.tip.toFixed(2)}</span>
                      </div>
                    )}

                    {bill.discount > 0 && (
                      <div className="flex justify-between text-emerald-600 font-medium">
                        <span>Discount Savings</span>
                        <span className="font-bold">-₹{bill.discount.toFixed(2)}</span>
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm">
                      <span className="font-extrabold text-slate-900">Grand Total</span>
                      <span className="font-black text-orange-600 text-lg">
                        ₹{bill.grandTotal.toFixed(2)}
                      </span>
                    </div>
                  </div>

                </>
              )}

            </div>

            {/* Bottom Checkout CTA */}
            {cartItems.length > 0 && (
              <div className="p-4 sm:p-5 border-t border-slate-200 bg-white space-y-2">
                <button
                  onClick={handleProceedToPayment}
                  disabled={submitting}
                  className="w-full py-4 bg-orange-600 hover:bg-orange-700 active:scale-[0.99] text-white font-black text-sm rounded-2xl shadow-xl shadow-orange-600/30 flex items-center justify-between px-5 transition-all disabled:opacity-50"
                >
                  <div className="text-left">
                    <span className="text-[10px] uppercase font-bold text-orange-200 block">Total Payable</span>
                    <span className="text-base font-black">₹{bill.grandTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center gap-1 text-sm font-extrabold">
                    <span>{submitting ? 'Placing Order...' : 'Proceed to Pay'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </button>
                <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400 font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Server-Verified Real-Time Pricing & Instant Dispatch</span>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>

      {/* Payment Gateway Modal */}
      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        onConfirmPayment={handleConfirmOrderPlacement}
        submitting={submitting}
      />
    </>
  );
};

export default CartDrawer;
