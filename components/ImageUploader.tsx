
import React, { useRef } from 'react';

interface ImageUploaderProps {
  images: (string | null)[];
  onImagesChange: (images: (string | null)[]) => void;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ images, onImagesChange }) => {
  const fileInputRefs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)];

  const handleFileChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const newImages = [...images];
        newImages[index] = event.target?.result as string;
        onImagesChange(newImages);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = (index: number) => {
    const newImages = [...images];
    newImages[index] = null;
    onImagesChange(newImages);
  };

  return (
    <div className="grid grid-cols-3 gap-3">
      {images.map((img, idx) => (
        <div key={idx} className="relative group">
          <input
            type="file"
            accept="image/*"
            className="hidden"
            ref={fileInputRefs[idx]}
            onChange={(e) => handleFileChange(idx, e)}
          />
          
          {img ? (
            <div className="relative w-full aspect-[3/4] rounded-xl overflow-hidden border border-white/10">
              <img src={img} alt={`Source ${idx + 1}`} className="w-full h-full object-cover" />
              <button 
                onClick={() => removeImage(idx)}
                className="absolute top-1 right-1 bg-black/50 hover:bg-red-500 text-white rounded-full p-1 transition-colors"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>
          ) : (
            <div 
              onClick={() => fileInputRefs[idx].current?.click()}
              className="w-full aspect-[3/4] bg-white/5 border-2 border-dashed border-white/10 rounded-xl flex items-center justify-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all group"
            >
              <div className="flex flex-col items-center gap-2">
                <span className="material-symbols-outlined text-slate-500 text-3xl group-hover:text-primary transition-colors">add_a_photo</span>
                <span className="text-[10px] text-slate-600 uppercase font-bold tracking-widest">Frame {idx + 1}</span>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default ImageUploader;
