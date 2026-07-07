import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { Sprout, Menu, X, LogOut, LayoutDashboard, User as UserIcon, Settings, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const Navbar: React.FC = () => {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const handleLogout = () => {
    logout();
    setIsOpen(false);
    setShowDropdown(false);
    navigate('/');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo Section */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2.5 group">
              <div className="w-10 h-10 rounded-xl bg-brand-500 flex items-center justify-center text-white transition-all duration-300 group-hover:scale-105 group-hover:rotate-3 shadow-sm shadow-brand-500/25">
                <Sprout className="w-5.5 h-5.5" />
              </div>
              <div>
                <span className="text-lg font-bold font-display text-stone-900 tracking-tight block leading-tight">
                  AgriAssist
                </span>
                <span className="text-[10px] font-mono text-brand-500 font-semibold uppercase tracking-wider block -mt-0.5">
                  Smart Farming
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            <Link
              to="/"
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200 ${
                isActive('/')
                  ? 'text-brand-500 bg-brand-50'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
              }`}
            >
              Home
            </Link>

            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200 flex items-center space-x-1.5 ${
                    isActive('/dashboard')
                      ? 'text-brand-500 bg-brand-50'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Dashboard</span>
                </Link>

                {/* User Dropdown */}
                <div className="relative ml-2">
                  <button
                    onClick={() => setShowDropdown(!showDropdown)}
                    className="flex items-center space-x-2 p-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 focus:outline-none transition-colors"
                  >
                    <div className="w-7 h-7 rounded-md bg-brand-100 flex items-center justify-center text-brand-600 font-semibold text-xs uppercase">
                      {user?.name.slice(0, 2) || 'US'}
                    </div>
                    <span className="text-sm font-medium text-stone-700 max-w-[100px] truncate">
                      {user?.name.split(' ')[0]}
                    </span>
                  </button>

                  <AnimatePresence>
                    {showDropdown && (
                      <>
                        {/* Overlay to close on outside click */}
                        <div
                          className="fixed inset-0 z-10"
                          onClick={() => setShowDropdown(false)}
                        ></div>
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-stone-200 shadow-xl py-1.5 z-20"
                        >
                          <div className="px-4 py-2.5 border-b border-stone-100">
                            <p className="text-xs text-stone-400 font-medium">Logged in as</p>
                            <p className="text-sm font-semibold text-stone-800 truncate">{user?.email}</p>
                            <span className="inline-block px-2 py-0.5 mt-1 text-[10px] font-semibold tracking-wider text-brand-600 bg-brand-50 rounded-full capitalize">
                              {user?.role}
                            </span>
                          </div>

                          <button
                            onClick={() => {
                              setShowDropdown(false);
                              navigate('/dashboard');
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-stone-700 hover:bg-stone-50 flex items-center space-x-2"
                          >
                            <LayoutDashboard className="w-4 h-4 text-stone-400" />
                            <span>My Dashboard</span>
                          </button>

                          <button
                            onClick={handleLogout}
                            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center space-x-2 border-t border-stone-100 mt-1"
                          >
                            <LogOut className="w-4 h-4 text-red-500" />
                            <span>Log out</span>
                          </button>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-2 ml-4">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-medium text-stone-700 hover:text-stone-900 rounded-lg hover:bg-stone-50 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm font-medium text-white bg-brand-500 hover:bg-brand-600 rounded-lg shadow-sm shadow-brand-500/10 transition-all hover:shadow-brand-500/25 duration-200"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>

          {/* Mobile hamburger button */}
          <div className="flex items-center md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-lg text-stone-600 hover:bg-stone-50 hover:text-stone-900 focus:outline-none transition-colors"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t border-stone-200 bg-white overflow-hidden"
          >
            <div className="px-4 pt-2 pb-4 space-y-1.5">
              <Link
                to="/"
                onClick={() => setIsOpen(false)}
                className={`block px-3 py-2.5 rounded-lg text-base font-medium ${
                  isActive('/') ? 'text-brand-500 bg-brand-50' : 'text-stone-700 hover:bg-stone-50'
                }`}
              >
                Home
              </Link>

              {isAuthenticated ? (
                <>
                  <Link
                    to="/dashboard"
                    onClick={() => setIsOpen(false)}
                    className={`block px-3 py-2.5 rounded-lg text-base font-medium ${
                      isActive('/dashboard') ? 'text-brand-500 bg-brand-50' : 'text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    Dashboard
                  </Link>
                  <div className="border-t border-stone-100 my-2 pt-2 px-3">
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="w-9 h-9 rounded-md bg-brand-100 flex items-center justify-center text-brand-600 font-bold uppercase">
                        {user?.name.slice(0, 2)}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-stone-800 leading-tight">{user?.name}</p>
                        <p className="text-xs text-stone-400">{user?.email}</p>
                      </div>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left py-2 text-sm text-red-600 font-medium flex items-center space-x-2"
                    >
                      <LogOut className="w-4 h-4 text-red-500" />
                      <span>Log out</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-stone-100 mt-2">
                  <Link
                    to="/login"
                    onClick={() => setIsOpen(false)}
                    className="w-full text-center px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 rounded-lg border border-stone-200 transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setIsOpen(false)}
                    className="w-full text-center px-4 py-2 text-sm font-medium text-white bg-brand-500 hover:bg-brand-600 rounded-lg shadow-sm shadow-brand-500/10 transition-colors"
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};
