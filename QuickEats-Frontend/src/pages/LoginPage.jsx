import { ensureReady } from '../api/readiness';
import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { loginUser, registerUser } from '../api/authApi';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function LoginPage({ register = false }) {
  const { login } = useAuth();
  const { setIsCartOpen } = useCart();
  const navigate = useNavigate();
  const { state, search } = useLocation();
  const [visible, show] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    ensureReady().catch(() => {});
    return () => { mounted.current = false; };
  }, []);
  const mode = register ? 'register' : 'login';
  const cart = new URLSearchParams(search).get('redirect') === 'cart';

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    data.email = data.email.trim();
    if (register) data.name = data.name.trim();
    if ((register && !data.name) || !data.password.trim()) return setError('Please fill in all fields.');
    setBusy(true);
    setError('');
    try {
      await ensureReady();
      if (!mounted.current) return;
      const session = await (register ? registerUser : loginUser)(data);
      if (!mounted.current) return;
      login(session);
      navigate(state?.from?.pathname || '/', { replace: true });
      if (cart) setIsCartOpen(true);
    } catch (err) {
      const status = err.response?.status;
      if (!register && [401,403].includes(status)) setError('Email or password didn’t match. Demo accounts can expire after a server restart.');
      else if (register && /already exists/i.test(err.customMessage)) setError('This email is registered. Sign in instead.');
      else setError('Couldn’t sign you in. Please check your details or try again in a moment.');
    } finally { setBusy(false); }
  }

  return <section className="auth">
    <div className="auth-photo" />
    <form onSubmit={submit}>
      <h1>{register ? 'Create an account' : 'Welcome back'}</h1>
      <p>{cart ? 'Your cart is saved. Sign in or register to finish checkout.' : 'Order your favourites and track each delivery.'}</p>
      {register && <label>Full name<input name="name" id="register-name" autoComplete="name" maxLength={100} required /></label>}
      <label>Email address<input name="email" id={mode+'-email'} type="email" autoComplete="email" required /></label>
      <label>Password
        <input name="password" id={mode+'-password'} type={visible?'text':'password'} minLength={register?6:1}
          placeholder={register?'At least 6 characters':''} autoComplete={register?'new-password':'current-password'} required />
      </label>
      <button className="reveal" type="button" aria-label={visible?'Hide password':'Show password'} onClick={()=>show(!visible)}>{visible?<EyeOff/>:<Eye/>}</button>
      {busy && <p role="status">The demo server can take a few minutes to start. Keep this page open.</p>}
      {error && <p role="alert">{error}</p>}
      <button className="action" disabled={busy}>{busy ? 'Connecting to QuickEats…' : register ? 'Create Account' : 'Sign In'}</button>
      <p>{register?'Already registered? ':'New to QuickEats? '}<Link state={state} to={(register?'/login':'/register')+search}>{register?'Sign in':'Create an account'}</Link></p>
      <small>Demo store · Use test details. Accounts may reset when the server restarts.</small>
    </form>
  </section>;
}
