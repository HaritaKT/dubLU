import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Eye, EyeOff, CheckCircle2, User, Building2, ShieldCheck, AlertCircle } from 'lucide-react';

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [signupType, setSignupType] = useState('user'); // 'user' | 'host'
  const [hostType, setHostType] = useState('unofficial'); // 'official' | 'unofficial'

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [clubName, setClubName] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [loading, setLoading] = useState(false);

  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const { user, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect automatically when user object is available
  useEffect(() => {
    if (user) {
      if (location.pathname === '/auth') {
        navigate('/discover');
      }
    }
  }, [user, navigate, location]);

  // Real-time validation
  useEffect(() => {
    if (!isLogin) {
      if (email && !email.endsWith('@rvu.edu.in')) {
        setEmailError('Use your @rvu.edu.in university email');
      } else {
        setEmailError('');
      }

      if (password && password.length > 0 && password.length < 6) {
        setPasswordError('Password must be at least 6 characters');
      } else {
        setPasswordError('');
      }
    } else {
      setEmailError('');
      setPasswordError('');
    }
  }, [email, password, isLogin]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isLogin && (emailError || passwordError)) {
      setError('Please fix the validation errors first.');
      return;
    }

    setLoading(true);

    try {
      if (isLogin) {
        const { error: signInError } = await signIn(email, password);
        if (signInError) throw signInError;
        // Navigation is handled by the useEffect above when user state updates
      } else {
        // Collect specific metadata based on account type
        let metadata = {};
        if (signupType === 'user') {
          metadata = {
            full_name: fullName,
            role: 'user'
          };
        } else {
          metadata = {
            full_name: clubName,
            club_name: clubName,
            role: 'host',
            host_type: hostType,
            is_official: hostType === 'official' // We'll use this for badge rendering logic later
          };
        }

        const { error: signUpError } = await signUp(email, password, metadata);
        if (signUpError) throw signUpError;

        if (signupType === 'host' && hostType === 'official') {
          setSuccess('Signup successful! Your Official Host request has been sent for verification.');
        } else {
          setSuccess('Account created successfully! You can now sign in.');
        }
        setIsLogin(true);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleAuthMode = () => {
    setIsLogin(!isLogin);
    setError(null);
    setSuccess(null);
    setEmail('');
    setPassword('');
    setFullName('');
    setClubName('');
  };

  return (
    <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative min-h-[calc(100vh-4rem)] bg-gray-950">
      {/* Dynamic Background */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary-900/20 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-900/10 blur-[120px] rounded-full"></div>
      </div>

      <div className={`w-full space-y-6 glass-card p-6 sm:p-10 rounded-3xl relative z-10 transition-all duration-500 shadow-2xl ${isLogin ? 'max-w-md' : 'max-w-xl'}`}>
        <div className="text-center relative">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 shadow-lg shadow-primary-500/20 mb-4 animate-bounce-subtle">
            <ShieldCheck className="text-white w-8 h-8" />
          </div>
          <h2 className="text-3xl font-black text-white tracking-tight">
            {isLogin ? 'Welcome Back' : 'Join dubLU'}
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            {isLogin ? 'Enter your credentials to access your account' : 'Join the most vibrant campus community today'}
          </p>
        </div>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          {error && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/50 text-red-400 text-sm flex items-center gap-3 animate-shake">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/50 text-green-400 text-sm flex items-center gap-3 slide-in-top">
              <CheckCircle2 size={18} />
              <span>{success}</span>
            </div>
          )}

          <div className="space-y-4">
            {!isLogin && (
              <div className="space-y-4 slide-in-bottom">
                {/* User / Host Toggle */}
                <div className="grid grid-cols-2 gap-2 bg-gray-900/80 p-1.5 rounded-2xl border border-gray-800">
                  <button
                    type="button"
                    onClick={() => setSignupType('user')}
                    className={`flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-xl transition-all duration-300 ${signupType === 'user' ? 'bg-primary-500 text-white shadow-xl shadow-primary-500/30' : 'text-gray-400 hover:text-gray-200'}`}
                  >
                    <User size={16} /> User
                  </button>
                  <button
                    type="button"
                    onClick={() => setSignupType('host')}
                    className={`flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-xl transition-all duration-300 ${signupType === 'host' ? 'bg-primary-500 text-white shadow-xl shadow-primary-500/30' : 'text-gray-400 hover:text-gray-200'}`}
                  >
                    <Building2 size={16} /> Host
                  </button>
                </div>

                {/* Host Type Options */}
                {signupType === 'host' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 transition-all">
                    <button
                      type="button"
                      onClick={() => setHostType('official')}
                      className={`relative p-4 rounded-2xl border text-left transition-all duration-300 group ${hostType === 'official' ? 'border-primary-500 bg-primary-500/5' : 'border-gray-800 bg-gray-900/40 hover:border-gray-700'}`}
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 transition-all ${hostType === 'official' ? 'bg-primary-500 text-white' : 'bg-gray-800 text-gray-500'}`}>
                        <ShieldCheck size={20} />
                      </div>
                      <p className="text-sm font-bold text-white uppercase tracking-wider">Official Host</p>
                      <p className="text-[11px] text-gray-500 group-hover:text-gray-400">Gets a verified green badge</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setHostType('unofficial')}
                      className={`relative p-4 rounded-2xl border text-left transition-all duration-300 group ${hostType === 'unofficial' ? 'border-primary-500 bg-primary-500/5' : 'border-gray-800 bg-gray-900/40 hover:border-gray-700'}`}
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 transition-all ${hostType === 'unofficial' ? 'bg-primary-500 text-white' : 'bg-gray-800 text-gray-500'}`}>
                        <User size={20} />
                      </div>
                      <p className="text-sm font-bold text-white uppercase tracking-wider">Unofficial Host</p>
                      <p className="text-[11px] text-gray-500 group-hover:text-gray-400">Standard host account</p>
                    </button>
                  </div>
                )}

                {signupType === 'user' ? (
                  <Input
                    label="Full Name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                  />
                ) : (
                  <Input
                    label="Club / Society / Group Name"
                    required
                    value={clubName}
                    onChange={(e) => setClubName(e.target.value)}
                    placeholder="Enter organization name"
                  />
                )}
              </div>
            )}

            <Input
              label={!isLogin && signupType === 'host' ? "Organization Email" : "University Email"}
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="username@rvu.edu.in"
              error={!isLogin ? emailError : ''}
            />

            <div className="relative group">
              <Input
                label="Password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                error={!isLogin ? passwordError : ''}
              />
              <button
                type="button"
                className="absolute right-3 top-9 text-gray-500 hover:text-white transition-colors"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex="-1"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              className="w-full py-4 text-sm font-bold uppercase tracking-widest shadow-xl shadow-primary-500/20 hover:scale-[1.01] active:scale-[0.98] transition-all"
              isLoading={loading}
              size="lg"
            >
              {isLogin ? 'Access Account' : 'Initialize Signup'}
            </Button>
          </div>
        </form>

        <div className="mt-8 pt-6 border-t border-gray-800/50 text-center">
          <p className="text-gray-500 text-sm">
            {isLogin ? "New to the platform?" : "Already member of dubLU?"}
            <button
              type="button"
              onClick={toggleAuthMode}
              className="ml-2 font-black text-primary-400 hover:text-primary-300 underline underline-offset-4 transition-all"
            >
              {isLogin ? "Create New Account" : "Sign In Here"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
