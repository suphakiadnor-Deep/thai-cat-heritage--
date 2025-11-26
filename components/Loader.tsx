import React from 'react';

const Loader: React.FC<{ text?: string }> = ({ text }) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 space-y-4">
      <div className="relative w-16 h-16">
        <div className="absolute top-0 left-0 w-full h-full border-4 border-thai-gold/30 rounded-full"></div>
        <div className="absolute top-0 left-0 w-full h-full border-4 border-thai-gold rounded-full animate-spin border-t-transparent"></div>
      </div>
      {text && <p className="text-thai-gold-dark font-medium animate-pulse">{text}</p>}
    </div>
  );
};

export default Loader;