import {
  Store, Utensils, ShieldCheck, Truck, Banknote,
  RotateCcw, Star, ArrowRight, UserPlus, LogIn, Sparkles,
} from 'lucide-react';
import RoshMartLogo from './RoshMartLogo';

export default function WelcomeAuthView({
  isLogin,
  onToggleMode,
  form,
  onFormChange,
  onSubmit,
  busy,
  activeUsername = '',
  onContinueSignedIn,
  onContinueGuest,
  productCount,
  restaurantCount,
  dishCount,
  t,
}) {
  const stats = [
    { value: `${productCount > 0 ? productCount : 54}+`, label: 'Products' },
    { value: `${restaurantCount > 0 ? restaurantCount : 10}+`, label: 'Restaurants' },
    { value: `${dishCount > 0 ? dishCount : 64}+`, label: 'Dishes' },
    { value: '100%', label: 'COD Safe' },
  ];

  const features = [
    {
      icon: Store,
      title: 'Smart Product Shopping',
      desc: 'Flipkart-style filters, specs, star ratings, verified reviews & wishlist.',
    },
    {
      icon: Utensils,
      title: 'Hot Food Delivery',
      desc: 'Swiggy/Zomato-style restaurant menus, veg & bestseller filters, instant cart.',
    },
    {
      icon: Banknote,
      title: 'Transparent COD Billing',
      desc: 'Free delivery above ₹499, clear 5% GST summary & Cash on Delivery Only.',
    },
    {
      icon: RotateCcw,
      title: 'Full Order Control',
      desc: 'Cancel orders anytime with auto stock restore, feedback, dark mode & Tamil.',
    },
  ];

  return (
    <section className="welcome-page" aria-label="Welcome to RoshMart">
      <div className="welcome-bg-orb orb-a" aria-hidden="true" />
      <div className="welcome-bg-orb orb-b" aria-hidden="true" />

      <div className="welcome-grid">
        {/* Left: About RoshMart */}
        <div className="welcome-hero">
          <div className="welcome-brand-row">
            <RoshMartLogo size={46} className="brand-logo-svg" />
            <div>
              <strong className="welcome-brand-name">
                Rosh<em>Mart</em>
              </strong>
              <span>Shop Smart • Eat Fresh • Delivered</span>
            </div>
          </div>

          <span className="welcome-pill">
            <Sparkles size={13} /> All-in-One Shopping &amp; Food Platform
          </span>

          <h1>Everything you shop &amp; crave, in one place.</h1>
          <p className="welcome-lead">
            Sign in or create your free RoshMart account to explore electronics, fashion,
            everyday essentials, and freshly prepared food from top local kitchens — all
            with simple Cash on Delivery checkout.
          </p>

          <div className="welcome-stats">
            {stats.map((s) => (
              <div className="welcome-stat-card" key={s.label}>
                <strong>{s.value}</strong>
                <span>{s.label}</span>
              </div>
            ))}
          </div>

          <div className="welcome-features">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div className="welcome-feature" key={f.title}>
                  <span className="welcome-feature-icon">
                    <Icon size={17} />
                  </span>
                  <div>
                    <strong>{f.title}</strong>
                    <p>{f.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="welcome-trust-row">
            <span><ShieldCheck size={14} /> Secure Account &amp; Orders</span>
            <span><Truck size={14} /> Free Delivery ₹499+</span>
            <span><Star size={14} /> Ratings &amp; Reviews</span>
          </div>
        </div>

        {/* Right: Sign In / Create Account Card */}
        <div className="welcome-auth-card">
          {activeUsername && (
            <div className="welcome-session-box">
              <div>
                <span>Signed in as</span>
                <strong>@{activeUsername}</strong>
              </div>
              <button
                type="button"
                className="btn welcome-continue-btn"
                onClick={onContinueSignedIn}
              >
                Continue to Shop <ArrowRight size={15} />
              </button>
            </div>
          )}

          <div className="welcome-mode-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={isLogin}
              className={isLogin ? 'active' : ''}
              onClick={() => onToggleMode(true)}
            >
              <LogIn size={15} /> Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isLogin}
              className={!isLogin ? 'active' : ''}
              onClick={() => onToggleMode(false)}
            >
              <UserPlus size={15} /> Create Account
            </button>
          </div>

          <div className="welcome-auth-head">
            <h2>{isLogin ? 'Welcome back!' : 'Create your account'}</h2>
            <p>
              {isLogin
                ? 'Sign in to access products, restaurants, wishlist, and orders.'
                : 'Join RoshMart in seconds — free account with multi-account switching.'}
            </p>
          </div>

          <form className="welcome-auth-form" onSubmit={onSubmit}>
            <label className="welcome-field">
              <span>Username</span>
              <input
                className="input"
                type="text"
                placeholder="Enter your username"
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="username"
                required
                value={form.username}
                onChange={(e) => onFormChange({ ...form, username: e.target.value })}
              />
            </label>

            {!isLogin && (
              <label className="welcome-field">
                <span>Email address</span>
                <input
                  className="input"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => onFormChange({ ...form, email: e.target.value })}
                />
              </label>
            )}

            <label className="welcome-field">
              <span>Password</span>
              <input
                className="input"
                type="password"
                placeholder={isLogin ? 'Enter your password' : 'Minimum 8 characters'}
                minLength={isLogin ? undefined : 8}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                enterKeyHint="done"
                required
                value={form.password}
                onChange={(e) => onFormChange({ ...form, password: e.target.value })}
              />
            </label>

            <button className="btn welcome-submit-btn" type="submit" disabled={busy}>
              {busy
                ? 'Please wait…'
                : isLogin
                  ? (
                    <>
                      {t.login} <ArrowRight size={17} />
                    </>
                  )
                  : (
                    <>
                      Create Account <ArrowRight size={17} />
                    </>
                  )}
            </button>
          </form>

          <p className="welcome-switch-line">
            {isLogin ? 'New to RoshMart? ' : 'Already have an account? '}
            <button type="button" className="link-btn" onClick={() => onToggleMode(!isLogin)}>
              {isLogin ? 'Create an account' : 'Sign in instead'}
            </button>
          </p>

          <div className="welcome-divider">
            <span>OR</span>
          </div>

          <button type="button" className="welcome-guest-btn" onClick={onContinueGuest}>
            Browse Products &amp; Food without Signing In <ArrowRight size={16} />
          </button>

          <p className="welcome-cod-note">
            <Banknote size={14} /> Cash on Delivery Only — No Online Payment required.
          </p>
        </div>
      </div>
    </section>
  );
}
