import { useEffect, useRef, useState } from 'react';
import { useCart } from '../context/CartContext';
import { X } from 'lucide-react';

export default function PaymentModal({ isOpen, onClose, onConfirmPayment, submitting }) {
  const { calculateBill } = useCart();
  const [method, setMethod] = useState('COD');
  const dialog = useRef(null);
  useEffect(() => {
    if (isOpen) dialog.current.showModal();
    else dialog.current.close();
  }, [isOpen]);

  return (
    <dialog ref={dialog} aria-labelledby="payment-title" onCancel={onClose}
      className="m-auto w-11/12 max-w-md rounded-3xl p-6 text-slate-900 backdrop:bg-black/60">
      <div className="flex justify-between items-center">
        <h2 id="payment-title" className="font-black text-xl">Payment method</h2>
        <button aria-label="Close payment options" onClick={onClose} className="p-2"><X /></button>
      </div>
      <p className="text-sm my-4 text-slate-600">Demo order only. No real payment or delivery will take place.</p>
      {Object.entries({ COD: 'Cash on delivery', UPI: 'UPI simulator', CARD: 'Card simulator', RAZORPAY: 'Razorpay simulator' }).map(([value, label]) => (
        <label key={value} className="flex gap-3 cursor-pointer items-center py-3 font-semibold">
          <input type="radio" name="method" value={value} checked={method === value}
            onChange={() => setMethod(value)} className="accent-orange-600" />
          {label}
        </label>
      ))}
      <button disabled={submitting} onClick={() => onConfirmPayment(method)}
        className="w-full rounded-xl bg-orange-700 text-white font-bold py-3 mt-4">
        Place demo order · ₹{calculateBill().grandTotal.toFixed(2)}
      </button>
    </dialog>
  );
}
