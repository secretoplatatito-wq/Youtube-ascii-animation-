import React from 'react';
import { Upload } from 'lucide-react';

interface TopBarProps {
  onTriggerUpload: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onTriggerUpload }) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[#1E222E] bg-[#090A0D]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        <a
          href="#top"
          className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500 rounded"
        >
          <img
            src="./logo.svg"
            alt=""
            className="h-7 w-7 rounded-md shrink-0"
            referrerPolicy="no-referrer"
          />
          <span>ASCII Motion Studio</span>
        </a>

        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#94A3B8]"
        >
          <a
            href="#workspace"
            className="hover:text-[#F8FAFC] transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Workspace
          </a>
          <a
            href="#settings"
            className="hover:text-[#F8FAFC] transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Settings
          </a>
          <a
            href="#exports"
            className="hover:text-[#F8FAFC] transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Exports
          </a>
          <a
            href="#architecture"
            className="hover:text-[#F8FAFC] transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Architecture
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onTriggerUpload}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Load Video</span>
          </button>
        </div>
      </div>
    </header>
  );
};
