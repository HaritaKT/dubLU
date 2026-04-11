import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, Home, Compass, PlusSquare, User, Bell } from 'lucide-react';

export default function RootLayout() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-950 text-gray-100 font-sans">
      <nav className="sticky top-0 z-50 glass border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Link to={user ? "/discover" : "/"} className="flex-shrink-0 flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center font-bold text-white shadow-lg shadow-primary-500/20">
                  d
                </div>
                <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
                  dubLU
                </span>
              </Link>
            </div>
            
            <div className="flex md:hidden">
              {/* Mobile menu button could go here */}
            </div>

            <div className="hidden md:flex items-center space-x-4">
              {user ? (
                <>
                  <Link to="/discover" className="text-gray-300 hover:text-white hover:bg-gray-800 px-3 py-2 rounded-md transition-colors flex items-center gap-2">
                    <Compass size={18} /> Discover
                  </Link>
                  <Link to="/create-event" className="text-gray-300 hover:text-white hover:bg-gray-800 px-3 py-2 rounded-md transition-colors flex items-center gap-2">
                    <PlusSquare size={18} /> Create Event
                  </Link>
                  <Link to="/notifications" className="text-gray-300 hover:text-white hover:bg-gray-800 px-3 py-2 rounded-md transition-colors flex items-center gap-2">
                    <Bell size={18} />
                  </Link>
                  <div className="h-6 w-px bg-gray-700 mx-2"></div>
                  <Link to="/profile" className="flex items-center gap-2 text-sm font-medium text-gray-300 hover:text-white transition-colors">
                    <User size={18} />
                    {profile?.full_name || 'Profile'}
                  </Link>
                  <button 
                    onClick={handleSignOut}
                    className="ml-4 text-gray-400 hover:text-red-400 p-2 rounded-md hover:bg-gray-800 transition-colors"
                  >
                    <LogOut size={18} />
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-4">
                  <Link to="/auth" className="text-gray-300 hover:text-white font-medium transition-colors">
                    Log in
                  </Link>
                  <Link to="/auth" className="bg-primary-600 hover:bg-primary-500 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-lg shadow-primary-600/20">
                    Sign up
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation (Only visible when logged in on small screens) */}
      {user && (
        <div className="md:hidden sticky bottom-0 z-50 glass border-t border-gray-800 pb-safe">
          <div className="flex justify-around items-center h-16">
            <Link to="/discover" className="flex flex-col items-center justify-center w-full h-full text-gray-400 hover:text-primary-400">
              <Compass size={24} />
              <span className="text-[10px] mt-1 font-medium">Discover</span>
            </Link>
            <Link to="/create-event" className="flex flex-col items-center justify-center w-full h-full text-gray-400 hover:text-primary-400">
              <PlusSquare size={24} />
              <span className="text-[10px] mt-1 font-medium">Create</span>
            </Link>
            <Link to="/notifications" className="flex flex-col items-center justify-center w-full h-full text-gray-400 hover:text-primary-400">
              <Bell size={24} />
              <span className="text-[10px] mt-1 font-medium">Alerts</span>
            </Link>
            <Link to="/profile" className="flex flex-col items-center justify-center w-full h-full text-gray-400 hover:text-primary-400">
              <User size={24} />
              <span className="text-[10px] mt-1 font-medium">Profile</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
