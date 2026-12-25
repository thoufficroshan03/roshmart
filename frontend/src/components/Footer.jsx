import { ShieldCheck, Truck, RotateCcw, Banknote } from 'lucide-react';
import RoshMartLogo from './RoshMartLogo';

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer({ onNavigate }) {
  return (
    <footer className="site-footer">
      <div className="footer-trust-strip">
        <div className="trust-item">
          <Banknote size={22} />
          <div>
            <strong>Cash on Delivery</strong>
            <span>Pay when it reaches your door</span>
          </div>
        </div>
        <div className="trust-item">
          <Truck size={22} />
          <div>
            <strong>Fast Delivery</strong>
            <span>Products &amp; hot food delivered fast</span>
          </div>
        </div>
        <div className="trust-item">
          <RotateCcw size={22} />
          <div>
            <strong>7-Day Easy Returns</strong>
            <span>Hassle-free product replacements</span>
          </div>
        </div>
        <div className="trust-item">
          <ShieldCheck size={22} />
          <div>
            <strong>RoshMart Assured</strong>
            <span>Verified quality &amp; trusted kitchens</span>
          </div>
        </div>
      </div>

      <div className="footer-grid">
        <div className="footer-col">
          <h4>ABOUT</h4>
          <button type="button" onClick={() => onNavigate('products')}>About RoshMart</button>
          <button type="button" onClick={() => onNavigate('intro')}>Replay Intro</button>
          <button type="button" onClick={() => onNavigate('products')}>Trending Deals</button>
          <button type="button" onClick={() => onNavigate('restaurants')}>Partner Restaurants</button>
          <button type="button" onClick={() => onNavigate('orders')}>Track My Order</button>
        </div>
        <div className="footer-col">
          <h4>HELP</h4>
          <button type="button" onClick={() => onNavigate('orders')}>Orders &amp; Delivery</button>
          <button type="button" onClick={() => onNavigate('cart')}>Cash on Delivery</button>
          <button type="button" onClick={() => onNavigate('products')}>Returns &amp; Refunds</button>
          <button type="button" onClick={() => onNavigate('auth')}>Account &amp; Login</button>
        </div>
        <div className="footer-col">
          <h4>SHOP</h4>
          <button type="button" onClick={() => onNavigate('products')}>Mobiles &amp; Tablets</button>
          <button type="button" onClick={() => onNavigate('products')}>Electronics &amp; Audio</button>
          <button type="button" onClick={() => onNavigate('products')}>Fashion &amp; Footwear</button>
          <button type="button" onClick={() => onNavigate('products')}>Home &amp; Appliances</button>
        </div>
        <div className="footer-col">
          <h4>FOOD</h4>
          <button type="button" onClick={() => onNavigate('restaurants')}>Biryani &amp; South Indian</button>
          <button type="button" onClick={() => onNavigate('restaurants')}>Pizza &amp; Burgers</button>
          <button type="button" onClick={() => onNavigate('restaurants')}>North Indian &amp; Tandoor</button>
          <button type="button" onClick={() => onNavigate('restaurants')}>Chinese &amp; Momos</button>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="footer-brand">
          <RoshMartLogo size={24} />
          <span><strong>RoshMart</strong> — Shop Smart. Eat Happy.</span>
        </div>
        <div className="footer-meta">
          © {CURRENT_YEAR} RoshMart. Made for seamless shopping &amp; food delivery.
        </div>
      </div>
    </footer>
  );
}
