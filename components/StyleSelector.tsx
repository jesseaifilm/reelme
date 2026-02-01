
import React from 'react';
import { MOVIE_STYLES } from '../constants';
import { MovieStyle } from '../types';

interface StyleSelectorProps {
  selected: MovieStyle;
  onSelect: (style: MovieStyle) => void;
}

const StyleSelector: React.FC<StyleSelectorProps> = ({ selected, onSelect }) => {
  return (
    <div className="grid grid-cols-3 gap-3">
      {MOVIE_STYLES.map((style) => (
        <div 
          key={style.id} 
          onClick={() => onSelect(style.id)}
          className={`relative group cursor-pointer transition-all duration-300 ${selected !== style.id ? 'opacity-50 grayscale hover:opacity-100 hover:grayscale-0' : ''}`}
        >
          <div 
            className={`bg-cover bg-center flex flex-col gap-3 rounded-xl justify-end p-2 aspect-[3/4.5] transition-all duration-300 ${selected === style.id ? 'selected-glow scale-105' : 'border-2 border-transparent'}`}
            style={{ 
              backgroundImage: `linear-gradient(0deg, rgba(0, 0, 0, 0.8) 0%, rgba(0, 0, 0, 0) 70%), url("${style.image}")` 
            }}
          >
            <p className="text-white text-[10px] md:text-xs font-bold leading-tight uppercase tracking-wider text-center">
              {style.name}
            </p>
          </div>
          {selected === style.id && (
            <div className="absolute -top-1 -right-1 bg-primary text-white rounded-full p-1 flex items-center justify-center shadow-lg z-10">
              <span className="material-symbols-outlined text-xs font-bold">check</span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default StyleSelector;
