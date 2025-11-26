import React, { useState } from 'react';
import { THAI_CAT_BREEDS } from './constants';
import { CatBreedRaw } from './types';
import CatCard from './components/CatCard';
import CatModal from './components/CatModal';

const App: React.FC = () => {
  const [selectedCat, setSelectedCat] = useState<CatBreedRaw | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredBreeds = THAI_CAT_BREEDS.filter(cat => 
    cat.nameTh.includes(searchTerm) || 
    cat.nameEn.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen font-sans bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-3xl">🐈</span>
            <div>
              <h1 className="text-xl font-bold text-gray-900 leading-none">Thai Cat Heritage</h1>
              <p className="text-xs text-thai-gold-dark font-medium">มรดกแมวไทย</p>
            </div>
          </div>
          
          <div className="hidden sm:block text-xs text-gray-400">
            Powered by Google Gemini
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <div className="bg-deep-blue text-white py-12 md:py-16 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-thai-gold rounded-full opacity-10 blur-3xl"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-4 font-sans">
             ตำราแมวไทยโบราณ
          </h2>
          <p className="text-lg md:text-xl text-blue-100 max-w-2xl mx-auto mb-8 font-light">
            เรียนรู้ประวัติศาสตร์ ลักษณะ และความเชื่อของแมวมงคลและแมวไทยโบราณ ผ่านเทคโนโลยี AI อัจฉริยะ
          </p>

          <div className="max-w-lg mx-auto relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
              </svg>
            </div>
            <input
              type="text"
              className="block w-full pl-10 pr-3 py-4 border-none rounded-full leading-5 bg-white/10 text-white placeholder-blue-200 focus:outline-none focus:bg-white focus:text-gray-900 focus:ring-4 focus:ring-thai-gold/50 transition-all shadow-lg backdrop-blur-sm"
              placeholder="ค้นหาชื่อแมว (เช่น วิเชียรมาศ, Korat)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Grid Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center justify-between mb-8">
            <h3 className="text-2xl font-bold text-gray-800 border-l-4 border-thai-gold pl-3">
                รายชื่อสายพันธุ์แมว
            </h3>
            <span className="text-sm text-gray-500 bg-white px-3 py-1 rounded-full shadow-sm border border-gray-100">
                ทั้งหมด {filteredBreeds.length} สายพันธุ์
            </span>
        </div>
        
        {filteredBreeds.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredBreeds.map((cat) => (
              <CatCard 
                key={cat.id} 
                cat={cat} 
                onClick={setSelectedCat} 
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-xl shadow-sm border border-dashed border-gray-300">
            <span className="text-4xl block mb-4">😿</span>
            <p className="text-gray-500 text-lg">ไม่พบข้อมูลแมวที่ค้นหา</p>
            <button 
                onClick={() => setSearchTerm('')}
                className="mt-4 text-thai-gold hover:underline font-medium"
            >
                แสดงทั้งหมด
            </button>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-8 mt-auto">
         <div className="max-w-7xl mx-auto px-4 text-center">
            <p className="text-gray-500 text-sm">
                &copy; {new Date().getFullYear()} Thai Cat Heritage. Created with ❤️ using React & Gemini API.
            </p>
         </div>
      </footer>

      {/* Modal */}
      {selectedCat && (
        <CatModal 
          cat={selectedCat} 
          onClose={() => setSelectedCat(null)} 
        />
      )}
    </div>
  );
};

export default App;