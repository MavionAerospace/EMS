import { useState } from 'react';
import { useAuth } from './AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Mail,
  Lock,
  Loader2,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  X,
  Users,
  TrendingUp
} from 'lucide-react';
import './Login.css';

export default function Login() {
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await axios.post('/api/auth/login', {
        email,
        password
      });

      login(response.data.user, response.data.access_token);

      if (response.data.user.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/employee');
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        'Login failed. Please check your credentials.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="login-page">

      {/* Background overlays */}
      <div className="login-overlay" />
      <div className="login-glow login-glow-one" />
      <div className="login-glow login-glow-two" />

      {/* Decorative grid */}
      <div className="login-grid" />

      {/* Main Layout */}
      <div className="login-layout">

        {/* LEFT BRANDING SECTION */}
        <section className="login-brand">

          <div className="brand-content">

            <div className="brand-logo-wrapper">
              <img
                src="/mavion-logo1.png"
                alt="Mavion Aerospace"
                className="brand-logo"
              />
            </div>

            <p className="brand-eyebrow">
              EMPLOYEE MANAGEMENT
            </p>

            <div className="brand-divider" />

            <h1>Welcome Back!</h1>

            <p className="brand-description">
              Sign in to your workspace and
              <br />
              continue your journey with Mavion.
            </p>

            <div className="brand-feature">
              <div className="feature-item">
                <div className="feature-icon">
                  <Users size={22} />
                </div>
                <h4>Manage</h4>
                <p>Your Profile</p>
              </div>

              <div className="feature-item">
                <div className="feature-icon">
                  <TrendingUp size={22} />
                </div>
                <h4>Track</h4>
                <p>Performance</p>
              </div>

              <div className="feature-item">
                <div className="feature-icon">
                  <ShieldCheck size={22} />
                </div>
                <h4>Stay Connected</h4>
              </div>
            </div>

          </div>

        </section>

        {/* RIGHT LOGIN SECTION */}
        <section className="login-form-section">

          <div className="login-card">

            <div className="login-heading">
              <h2>Sign In</h2>
              <p>Enter your credentials to access your workspace.</p>
            </div>

            {error && (
              <div className="login-error" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin}>

              {/* EMAIL */}
              <div className="form-group">
                <label htmlFor="email">Email Address</label>

                <div className="input-wrapper">
                  <Mail className="input-icon" size={18} />

                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div className="form-group">
                <label htmlFor="password">Password</label>

                <div className="input-wrapper">
                  <Lock className="input-icon" size={18} />

                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword
                      ? <EyeOff size={18} />
                      : <Eye size={18} />
                    }
                  </button>
                </div>
              </div>

              {/* REMEMBER ME + FORGOT PASSWORD */}
              <div className="forgot-row">
                <label className="remember-me">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  Remember me
                </label>

                <button
                  type="button"
                  onClick={() => setShowForgotModal(true)}
                >
                  Forgot Password?
                </button>
              </div>

              {/* SIGN IN BUTTON */}
              <button
                type="submit"
                className="login-button"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 size={20} className="spin-icon" />
                    Authenticating...
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight size={19} className="button-arrow" />
                  </>
                )}
              </button>

            </form>

            <div className="card-footer">
              <div className="footer-shield">
                <ShieldCheck size={16} />
                Secure &amp; Protected
              </div>
            </div>

          </div>

        </section>

      </div>

      {/* COPYRIGHT */}
      <div className="login-copyright">
        © {new Date().getFullYear()} Mavion Aerospace. All rights reserved.
      </div>

      {/* FORGOT PASSWORD MODAL */}
      {showForgotModal && (
        <div
          className="forgot-modal-overlay"
          onClick={() => setShowForgotModal(false)}
        >
          <div
            className="forgot-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="forgot-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setShowForgotModal(false)}
              aria-label="Close dialog"
            >
              <X size={20} />
            </button>

            <div className="modal-icon">
              <Lock size={25} />
            </div>

            <h3 id="forgot-title">Forgot Password?</h3>

            <p>
              For security reasons, password resets are handled manually.
              Please contact your HR or Admin to reset your password.
            </p>

            <div className="admin-tip">
              <strong>ADMIN TIP</strong>
              <span>
                You can reset any employee's password from the
                Employees List page.
              </span>
            </div>

            <button
              className="modal-button"
              onClick={() => setShowForgotModal(false)}
            >
              Got it
            </button>
          </div>
        </div>
      )}

    </main>
  );
}