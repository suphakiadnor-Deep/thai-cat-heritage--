import React from 'react';
import { CatBreedRaw } from '../types';

interface CatCardProps {
  cat: CatBreedRaw;
  onClick: (cat: CatBreedRaw) => void;
}

const CatCard: React.FC<CatCardProps> = ({ cat, onClick }) => {
  return (
    <div 
      onClick={() => onClick(cat)}
      className="group bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden cursor-pointer border border-gray-100 transform hover:-translate-y-1"
    >
      <div className={`h-32 w-full flex items-center justify-center bg-gradient-to-br ${cat.isAuspicious ? 'from-yellow-50 to-amber-100' : 'from-gray-100 to-gray-200'}`}>
        <span className="text-5xl drop-shadow-sm group-hover:scale-110 transition-transform duration-300">
           {/* Fallback emoji/icon since we generate real images on click to save tokens/time on list view */}
           🐱
        </span>
      </div>
      
      <div className="p-5">
        <div className="flex justify-between items-start mb-2">
            <h3 className="text-xl font-bold text-gray-800 font-sans">{cat.nameTh}</h3>
            {cat.isAuspicious && (
                <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full font-medium border border-yellow-200">
                    แมวมงคล
                </span>
            )}
        </div>
        <p className="text-sm text-gray-500 font-medium mb-3">{cat.nameEn}</p>
        <p className="text-gray-600 text-sm line-clamp-2 leading-relaxed">
          {cat.shortDesc}
        </p>
        <div className="mt-4 flex items-center text-thai-gold-dark text-sm font-semibold group-hover:text-thai-gold transition-colors">
            ดูข้อมูลเพิ่มเติม 
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-1 transform group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
        </div>
      </div>
    </div>
  );
};

export default CatCard;