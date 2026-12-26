import { Link } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';
import { ArrowLeft, Home, LayoutDashboard } from 'lucide-react';
import AppNavbar from '../components/app/AppNavbar';
import Navbar from '../components/landing/Navbar';
import useTheme from '../hooks/useTheme';

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;1,400&family=IBM+Plex+Mono:wght@400;500&display=swap');

.nf-page {
  min-height: 100vh;
  background: #f5f0e8;
  color: #1e1a14;
  display: flex;
  flex-direction: column;
}
.dark .nf-page {
  background: #15120c;
  color: #f0ead8;
}

.nf-main {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 96px 24px 72px;
}

.nf-card {
  width: 100%;
  max-width: 520px;
  background: #faf7f2;
  border: 1px solid #ddd5c4;
  border-radius: 14px;
  padding: 44px 36px;
  text-align: center;
  box-shadow: 0 14px 40px rgba(30, 26, 20, 0.08);
}
.dark .nf-card {
  background: #1c1912;
  border-color: #2e2a20;
  box-shadow: 0 14px 40px rgba(0, 0, 0, 0.35);
}

.nf-code {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 0.72rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #c4913a;
  margin-bottom: 14px;
}

.nf-title {
  font-family: 'Playfair Display', Georgia, serif;
  font-size: clamp(2rem, 5vw, 2.75rem);
  font-weight: 700;
  line-height: 1.1;
  margin-bottom: 14px;
}
.nf-title em {
  font-style: italic;
  color: #c4913a;
  font-weight: 400;
}

.nf-desc {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 0.75rem;
  line-height: 1.8;
  color: #5c5445;
  margin-bottom: 28px;
}
.dark .nf-desc {
  color: #b8aa94;
}

.nf-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}

.nf-btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 11px 20px;
  border-radius: 6px;
  background: #c4913a;
  color: #fff;
  text-decoration: none;
  font-family: 'IBM Plex Mono', monospace;
  font-size: 0.7rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  transition: background 0.2s, transform 0.15s;
}
.nf-btn-primary:hover {
  background: #a87830;
  transform: translateY(-1px);
}

.nf-btn-ghost {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px;
  border-radius: 6px;
  border: 1px solid #ddd5c4;
  color: #5c5445;
  text-decoration: none;
  font-family: 'IBM Plex Mono', monospace;
  font-size: 0.7rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  transition: border-color 0.2s, color 0.2s;
}
.dark .nf-btn-ghost {
  border-color: #2e2a20;
  color: #b8aa94;
}
.nf-btn-ghost:hover {
  border-color: #c4913a;
  color: #c4913a;
}
`;

export default function NotFound() {
  const { isSignedIn } = useAuth();
  useTheme();

  return (
    <>
      <style>{CSS}</style>
      <div className="nf-page">
        {isSignedIn ? <AppNavbar /> : <Navbar />}

        <main className="nf-main">
          <div className="nf-card">
            <div className="nf-code">404 · Not Found</div>
            <h1 className="nf-title">
              Lost your <em>place?</em>
            </h1>
            <p className="nf-desc">
              The page you requested does not exist or may have moved.
            </p>
            <div className="nf-actions">
              {isSignedIn ? (
                <>
                  <Link to="/dashboard" className="nf-btn-primary">
                    <LayoutDashboard size={14} />
                    Back to Dashboard
                  </Link>
                  <Link to="/sessions" className="nf-btn-ghost">
                    <ArrowLeft size={14} />
                    View Sessions
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/" className="nf-btn-primary">
                    <Home size={14} />
                    Back to Home
                  </Link>
                  <Link to="/login" className="nf-btn-ghost">
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </div>
        </main>
      </div>
    </>
  );
}
