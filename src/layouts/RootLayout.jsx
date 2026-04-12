import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
    LogOut, 
    Home, 
    Search, 
    PlusCircle, 
    User, 
    Bell,
    ShieldCheck
} from 'lucide-react';

export default function RootLayout() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const isActive = (path) => location.pathname === path;

  const NavLink = ({ to, icon: Icon, label, mobile = false }) => {
    const active = isActive(to);
    
    if (mobile) {
        return (
            <Link 
                to={to} 
                className={`flex flex-col items-center justify-center w-full h-full transition-all duration-300 ${active ? 'text-primary-400 scale-110' : 'text-gray-500 hover:text-gray-300'}`}
            >
                <Icon size={22} fill={active ? "currentColor" : "none"} strokeWidth={active ? 2.5 : 2} />
                <span className={`text-[10px] mt-1 font-black uppercase tracking-widest ${active ? 'opacity-100' : 'opacity-60'}`}>{label}</span>
                {active && <div className="absolute top-0 w-8 h-1 bg-primary-500 rounded-b-full shadow-[0_0_10px_rgba(14,165,233,0.5)]"></div>}
            </Link>
        );
    }

    return (
        <Link 
            to={to} 
            className={`flex items-center gap-2.5 px-4 py-2 rounded-xl transition-all duration-300 font-bold text-sm tracking-wide ${active ? 'bg-primary-500/10 text-primary-400 border border-primary-500/20' : 'text-gray-400 hover:text-white hover:bg-gray-900'}`}
        >
            <Icon size={18} strokeWidth={active ? 2.5 : 2} />
            {label}
        </Link>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-950 text-gray-100 font-sans selection:bg-primary-500/30">
      {/* Desktop Navigation */}
      <nav className="sticky top-0 z-50 glass border-b border-gray-800/50 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-between h-20">
            <div className="flex items-center gap-10">
              <Link to={user ? "/home" : "/"} className="group flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center font-black text-white shadow-xl shadow-primary-500/20 group-hover:scale-110 transition-transform duration-500">
                  D
                </div>
                <div className="flex flex-col">
                    <span className="text-xl font-black tracking-tighter leading-none">dubLU</span>
                    <span className="text-[10px] uppercase font-bold text-gray-500 tracking-[0.2em]">Campus App</span>
                </div>
              </Link>

              {user && (
                <div className="hidden md:flex items-center gap-2">
                    <NavLink to="/home" icon={Home} label="Feed" />
                    <NavLink to="/search" icon={Search} label="Explore" />
                    <NavLink to="/create-event" icon={PlusCircle} label="Broadcast" />
                </div>
              )}
            </div>
            
            <div className="flex items-center gap-4">
              {user ? (
                <>
                  <Link to="/notifications" className={`p-3 rounded-xl transition-all relative ${isActive('/notifications') ? 'bg-primary-500/10 text-primary-400' : 'text-gray-400 hover:bg-gray-900 hover:text-white'}`}>
                    <Bell size={20} />
                    <span className="absolute top-3 right-3 w-2 h-2 bg-primary-500 rounded-full border-2 border-gray-950"></span>
                  </Link>

                  <div className="h-8 w-px bg-gray-800 mx-2 hidden md:block"></div>

                  <Link to="/profile" className="hidden md:flex items-center gap-3 p-1.5 pr-4 rounded-2xl bg-gray-900/50 border border-gray-800 hover:border-primary-500/50 transition-all group">
                    <div className="w-8 h-8 rounded-xl overflow-hidden bg-gray-800">
                        <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.id}`} alt="me" />
                    </div>
                    <div>
                        <p className="text-xs font-black text-white leading-none mb-0.5 group-hover:text-primary-400 transition-colors">
                            {user?.user_metadata?.full_name?.split(' ')[0] || 'User'}
                        </p>
                        <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest leading-none">Profile</p>
                    </div>
                  </Link>
                </>
              ) : (
                <div className="flex items-center gap-6">
                  <Link to="/auth" className="text-sm font-black text-gray-400 hover:text-white tracking-widest uppercase transition-colors">
                    Access
                  </Link>
                  <Link to="/auth" className="bg-primary-500 hover:bg-primary-400 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-2xl shadow-primary-500/20 active:scale-95">
                    Join Now
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-8 lg:p-10">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation */}
      {user && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 glass border-t border-gray-800/50 pb-safe shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
          <div className="flex justify-around items-center h-20 relative">
            <NavLink to="/home" icon={Home} label="Home" mobile />
            <NavLink to="/search" icon={Search} label="Explore" mobile />
            <NavLink to="/create-event" icon={PlusCircle} label="Post" mobile />
            <NavLink to="/profile" icon={User} label="Profile" mobile />
          </div>
        </div>
      )}
    </div>
  );
}
