import React from 'react';
import { Sprout, Mail, Shield, AlertCircle } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-stone-900 text-stone-400 border-t border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-stone-800">
          
          {/* Logo & Slogan */}
          <div className="flex flex-col space-y-3">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center text-white">
                <Sprout className="w-4.5 h-4.5" />
              </div>
              <span className="text-white font-bold font-display text-base tracking-tight">
                AgriAssist Full-Stack
              </span>
            </div>
            <p className="text-sm text-stone-400 leading-relaxed max-w-sm">
              Empowering farmers with intelligent soil telemetry analysis, agronomic crop health diagnostics, and smart real-time recommendations.
            </p>
          </div>

          {/* Quick Info & Tech Stack */}
          <div className="flex flex-col space-y-3">
            <span className="text-white text-sm font-semibold tracking-wider uppercase font-display">
              Technical Architecture
            </span>
            <div className="text-sm space-y-1.5 font-mono">
              <div className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-500"></span>
                <span>Node.js / Express Server Core</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-500"></span>
                <span>MERN Dual Database Bridge</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-500"></span>
                <span>JWT Secure Authorization</span>
              </div>
            </div>
          </div>

          {/* Support and Safety */}
          <div className="flex flex-col space-y-3">
            <span className="text-white text-sm font-semibold tracking-wider uppercase font-display">
              Privacy & Security
            </span>
            <div className="text-sm space-y-2">
              <p className="text-xs text-stone-400 leading-relaxed">
                All agricultural telemetry logs, farm dimensions, and crop profiles are protected with strict industry-standard salt-hashed security.
              </p>
              <div className="flex items-center space-x-1.5 text-[11px] text-stone-500 font-mono">
                <Shield className="w-3.5 h-3.5 text-brand-500" />
                <span>JWT Encryption Secured</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Credits */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-500">
          <p>© {new Date().getFullYear()} AgriAssist Inc. Smart Agriculture Assistant.</p>
          <div className="flex items-center space-x-4 mt-4 sm:mt-0">
            <span className="hover:text-stone-300 cursor-pointer">Security Protocol</span>
            <span className="hover:text-stone-300 cursor-pointer">Farmer Terms</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
