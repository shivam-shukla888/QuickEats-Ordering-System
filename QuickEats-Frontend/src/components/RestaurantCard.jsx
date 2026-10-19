import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Utensils, Star, ArrowRight, Clock, ShieldCheck, Heart } from 'lucide-react';
import { getRestaurantImage } from '../utils/foodImages';

const RestaurantCard = ({ restaurant }) => {
  const [isLiked, setIsLiked] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const imageUrl = getRestaurantImage(restaurant.cuisineType, restaurant.id);
  const rating = (4.5 + ((restaurant.id * 3) % 5) * 0.1).toFixed(1);
  const deliveryMinutes = 25 + ((restaurant.id * 7) % 20);
  const priceForTwo = 300 + ((restaurant.id * 50) % 250);

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 overflow-hidden flex flex-col group">
      
      {/* Visual Image Header */}
      <div className="relative h-48 w-full overflow-hidden bg-slate-100">
        <img
          src={imageUrl}
          alt={restaurant.name}
          onLoad={() => setImageLoaded(true)}
          className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${
            imageLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {!imageLoaded && (
          <div className="absolute inset-0 bg-slate-200 animate-pulse" />
        )}

        {/* Gradient Overlay for Legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex justify-between items-center z-10">
          <span className="bg-white/95 backdrop-blur-md text-slate-900 font-extrabold text-[11px] px-3 py-1 rounded-full shadow-md flex items-center gap-1.5 border border-white/50">
            <Utensils className="w-3 h-3 text-orange-600" />
            {restaurant.cuisineType}
          </span>
          <button
            onClick={(e) => {
              e.preventDefault();
              setIsLiked(!isLiked);
            }}
            className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition-all shadow-md ${
              isLiked ? 'bg-rose-500 text-white' : 'bg-black/40 text-white hover:bg-black/60'
            }`}
            title="Save to Favorites"
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Bottom Image Info: Name and Delivery Time */}
        <div className="absolute bottom-3 left-3 right-3 text-white z-10">
          <h3 className="text-lg font-black tracking-tight leading-tight drop-shadow-md group-hover:text-amber-300 transition-colors">
            {restaurant.name}
          </h3>
          <div className="flex items-center gap-2 mt-1 text-xs text-slate-200 font-medium">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              {deliveryMinutes}–{deliveryMinutes + 10} mins
            </span>
            <span>•</span>
            <span>₹{priceForTwo} for two</span>
          </div>
        </div>
      </div>

      {/* Body Details */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3.5">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-lg text-xs font-black">
              <Star className="w-3.5 h-3.5 fill-emerald-600 text-emerald-600" />
              <span>{rating}</span>
              <span className="text-emerald-600 font-normal text-[10px]">(100+ ratings)</span>
            </div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-500" /> QuickEats Assured
            </span>
          </div>

          <div className="flex items-start gap-1.5 text-slate-500 text-xs font-medium">
            <MapPin className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
            <span className="line-clamp-1">{restaurant.address}</span>
          </div>
        </div>

        {/* Action Button */}
        <Link
          to={`/restaurant/${restaurant.id}`}
          className="w-full py-2.5 px-4 bg-slate-900 hover:bg-orange-600 text-white font-bold text-xs rounded-2xl flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-orange-600/30 group-hover:scale-[1.01]"
        >
          <span>Explore Menu</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

    </div>
  );
};

export default RestaurantCard;
