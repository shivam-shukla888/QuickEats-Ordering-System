import React, { useState, useEffect, useRef } from 'react';
import { getRestaurants, getCuisines, getRestaurantsByCuisine } from '../api/restaurantApi';
import { searchMenuItemsAi } from '../api/searchApi';
import { useCart } from '../context/CartContext';
import RestaurantCard from '../components/RestaurantCard';
import FoodPhoto from '../components/FoodPhoto';
import {
  Search,
  Utensils,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Sparkles,
  X,
  Plus,
  Flame,
  Leaf,
  Clock,
  RefreshCw,
  AlertTriangle
} from 'lucide-react';

const HomePage = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [dishResults, setDishResults] = useState([]);
  const [cuisines, setCuisines] = useState([]);
  const [selectedCuisine, setSelectedCuisine] = useState('');
  
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isAiSearch, setIsAiSearch] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadingSeconds, setLoadingSeconds] = useState(0);

  useEffect(() => {
    let interval;
    if (loading) {
      setLoadingSeconds(0);
      interval = setInterval(() => {
        setLoadingSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setLoadingSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [loading]);

  // Pagination state
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const pageSize = 12;

  const { addToCart, deliveryLocation } = useCart();

  const latest = useRef(0);
  useEffect(() => {
    setPage(0);
  }, [deliveryLocation]);

  // Debounce search query input by 400ms
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setPage(0);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Load initial cuisines list
  useEffect(() => {
    fetchCuisinesList();
  }, []);

  // Fetch data whenever page, cuisine, or debounced search query changes
  useEffect(() => {
    if (debouncedQuery.trim()) {
      setIsAiSearch(true);
      fetchAiSearchResults();
    } else {
      setIsAiSearch(false);
      fetchRestaurantsList();
    }
    return () => { latest.current++; };
  }, [page, selectedCuisine, debouncedQuery]);

  const fetchCuisinesList = async () => {
    try {
      const data = await getCuisines();
      const list = Array.isArray(data) ? data : (data?.content || []);
      setCuisines(list);
    } catch (err) {
      setCuisines([]);
    }
  };

  const fetchRestaurantsList = async () => {
    const request = ++latest.current;
    setLoading(true);
    setError('');
    try {
      let pageData;
      if (selectedCuisine) {
        pageData = await getRestaurantsByCuisine(selectedCuisine, page, pageSize);
      } else {
        pageData = await getRestaurants(page, pageSize);
      }
      if (request !== latest.current) return;
      const list = Array.isArray(pageData) ? pageData : (pageData?.content || []);
      setRestaurants(list);
      setTotalPages(pageData?.totalPages || 0);
      setTotalElements(pageData?.totalElements || list.length);
    } catch (err) {
      if (request !== latest.current) return;
      setTotalPages(0);
      setError(err.response?.status === 403
        ? 'Restaurant access was denied. Check the API connection for this site.'
        : 'Could not load restaurants. Check your connection and retry.');
      setRestaurants([]);
    } finally {
      if (request === latest.current) setLoading(false);
    }
  };

  const fetchAiSearchResults = async () => {
    const request = ++latest.current;
    setLoading(true);
    setError('');
    try {
      const pageData = await searchMenuItemsAi(debouncedQuery.trim(), page, pageSize);
      if (request !== latest.current) return;
      const list = Array.isArray(pageData) ? pageData : (pageData?.content || []);
      setDishResults(list);
      setTotalPages(pageData?.totalPages || 0);
      setTotalElements(pageData?.totalElements || list.length);
    } catch (err) {
      if (request !== latest.current) return;
      setTotalPages(0);
      setError('QuickEats AI assistant is currently unavailable. Please retry.');
      setDishResults([]);
    } finally {
      if (request === latest.current) setLoading(false);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setDebouncedQuery('');
    setDishResults([]);
  };

  const handleCuisineSelect = (cuisine) => {
    setSelectedCuisine(cuisine);
    setPage(0);
  };

  const quickSearchPrompts = [
    'Butter Chicken & Naan',
    'Lucknowi Dum Biryani',
    'Dal Makhani & Chawal',
    'Amritsari Kulcha',
    'Chole Bhature'
  ];

  return (
    <div className="space-y-8 sm:space-y-10 pb-12">
      
      {/* Hero Section with AI Culinary Search */}
      <section className="relative rounded-3xl bg-gradient-to-r from-slate-900 via-orange-950 to-slate-900 text-white p-6 sm:p-12 lg:p-14 overflow-hidden shadow-2xl border border-slate-800">
        <div className="absolute -right-20 -bottom-20 w-96 h-96 bg-orange-600/20 rounded-full blur-3xl pointer-events-none" />
        
        <div className="max-w-2xl space-y-4 sm:space-y-6 relative z-10">
          <div className="inline-flex items-center gap-2 bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-bold px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full">
            <Sparkles className="w-3.5 h-3.5 text-orange-400" />
            <span>AI Culinary Search & Instant Delivery</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight text-white font-outfit">
            Craving something? <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-300 to-yellow-200">
              Order with QuickEats.
            </span>
          </h1>

          <p className="text-slate-300 text-xs sm:text-base font-medium">
            Search naturally by dish, spice level, or budget — e.g.{' '}
            <button
              onClick={() => setSearchQuery('spicy chicken biryani under 15')}
              className="text-orange-300 font-bold hover:underline"
            >
              "spicy chicken biryani under 15"
            </button>{' '}
            or{' '}
            <button
              onClick={() => setSearchQuery('pure veg dal makhani')}
              className="text-orange-300 font-bold hover:underline"
            >
              "pure veg dal makhani"
            </button>!
          </p>

          {/* AI Search Bar */}
          <div className="relative max-w-xl pt-2">
            <div className="relative flex items-center">
              <Search className="w-5 h-5 text-orange-500 absolute left-4 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder='Search dishes (e.g. "butter chicken", "biryani", "chole bhature")...'
                className="w-full pl-12 pr-12 py-3.5 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 shadow-inner"
              />
              {searchQuery && (
                <button
                  onClick={handleClearSearch}
                  className="absolute right-4 text-slate-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Quick search chips */}
            <div className="flex flex-wrap gap-2 pt-3">
              {quickSearchPrompts.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => setSearchQuery(prompt)}
                  className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white text-[11px] font-medium transition-all"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Backend Free-Tier Wake-Up Notice if delayed */}
      {loading && loadingSeconds >= 10 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3 text-amber-900 text-xs font-semibold animate-in fade-in">
          <Clock className="w-5 h-5 text-amber-600 shrink-0 animate-spin" />
          <div>
            <p className="font-bold">Still waiting for results ({loadingSeconds}s)...</p>
            <p className="text-amber-700">The first request can take a little longer.</p>
          </div>
        </div>
      )}

      {/* Cuisine Filter Pills (visible when not AI searching) */}
      {!isAiSearch && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2 font-outfit">
              <SlidersHorizontal className="w-4 h-4 text-orange-600" />
              Browse by Cuisine
            </h2>
            {selectedCuisine && (
              <button
                onClick={() => setSelectedCuisine('')}
                className="text-xs font-semibold text-orange-600 hover:underline"
              >
                Clear Filter
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none snap-x snap-mandatory">
            <button
              onClick={() => handleCuisineSelect('')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all shrink-0 snap-start ${
                selectedCuisine === ''
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              All Cuisines
            </button>
            {Array.isArray(cuisines) && cuisines.map((cuisine) => (
              <button
                key={cuisine}
                onClick={() => handleCuisineSelect(cuisine)}
                className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all shrink-0 snap-start ${
                  selectedCuisine === cuisine
                    ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {cuisine}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Search Header Banner if AI Search is Active */}
      {isAiSearch && (
        <div className="p-4 bg-orange-50 border border-orange-200 rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-orange-950">
            <Sparkles className="w-4 h-4 text-orange-600 animate-pulse shrink-0" />
            <span>Showing search results for: <span className="text-orange-700 italic">"{debouncedQuery}"</span></span>
          </div>
          <button
            onClick={handleClearSearch}
            className="text-xs font-bold text-orange-700 hover:text-orange-900 underline"
          >
            Clear Search
          </button>
        </div>
      )}

      {/* Content Section: Dishes (AI Search) OR Restaurants */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-outfit">
            {isAiSearch
              ? 'Dishes Found'
              : selectedCuisine
              ? `${selectedCuisine} Spots`
              : 'Popular Restaurants Near You'}
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            {loading ? 'Loading…' : error ? null : (
              <>Showing {isAiSearch ? dishResults.length : restaurants.length} of {totalElements} {isAiSearch ? 'dishes' : 'spots'}</>
            )}
          </span>
        </div>

        {/* Loading Skeletons */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div key={n} className="bg-white rounded-3xl border border-slate-200 p-4 space-y-4 animate-pulse">
                <div className="h-44 bg-slate-200 rounded-2xl w-full" />
                <div className="space-y-2">
                  <div className="h-4 bg-slate-200 rounded-md w-3/4" />
                  <div className="h-3 bg-slate-200 rounded-md w-1/2" />
                </div>
                <div className="h-9 bg-slate-200 rounded-xl w-full" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-8 bg-red-50 border border-red-200 rounded-3xl text-center text-red-700 space-y-3">
            <AlertTriangle className="w-8 h-8 mx-auto text-red-500" />
            <p className="font-bold text-sm">{error}</p>
            <button
              onClick={() => { fetchCuisinesList(); if (isAiSearch) fetchAiSearchResults(); else fetchRestaurantsList(); }}
              className="px-5 py-2.5 bg-red-600 text-white text-xs font-bold rounded-2xl hover:bg-red-700 transition-all flex items-center gap-2 mx-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Request</span>
            </button>
          </div>
        ) : isAiSearch ? (
          /* Dish Cards Grid for AI Search */
          dishResults.length === 0 ? (
            <div className="text-center py-16 bg-white border border-slate-200 rounded-3xl text-slate-400">
              <Utensils className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-700">No dishes matched your search</h3>
              <p className="text-xs text-slate-400 mt-1">Try searching for butter chicken, dal makhani, or biryani!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {dishResults.map((dish) => {

                return (
                  <div
                    key={dish.id}
                    className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
                  >
                    <div className="relative h-40 w-full overflow-hidden bg-slate-100">
                      <FoodPhoto name={dish.itemName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute top-3 left-3 flex gap-1.5">
                        <div className={`w-4 h-4 rounded-xs border flex items-center justify-center bg-white ${
                          dish.isVeg ? 'border-emerald-600' : 'border-red-600'
                        }`}>
                          <div className={`w-2 h-2 rounded-full ${dish.isVeg ? 'bg-emerald-600' : 'bg-red-600'}`} />
                        </div>
                        {dish.spiceLevel && (
                          <span className="bg-amber-100 text-amber-900 border border-amber-200 font-extrabold text-[10px] px-2 py-0.5 rounded-md flex items-center gap-1">
                            <Flame className="w-3 h-3 text-orange-500" /> {dish.spiceLevel}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="font-extrabold text-sm sm:text-base text-slate-900 leading-snug group-hover:text-orange-600 transition-colors">
                          {dish.itemName}
                        </h3>
                        <p className="text-xs text-slate-400 font-medium mt-0.5">
                          from <span className="text-slate-700 font-bold">{dish.restaurantName}</span>
                        </p>
                        {dish.description && (
                          <p className="text-xs text-slate-500 line-clamp-2 mt-1.5">{dish.description}</p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-base font-black text-slate-900">₹{Number(dish.price).toFixed(2)}</span>
                        <button
                          onClick={() => addToCart({
                            menuId: dish.id,
                            id: dish.id,
                            itemName: dish.itemName,
                            name: dish.itemName,
                            price: dish.price
                          }, { id: dish.restaurantId, name: dish.restaurantName })}
                          className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-orange-600/20 flex items-center gap-1 transition-all active:scale-95"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          /* Restaurant Cards Grid */
          restaurants.length === 0 ? (
            <div className="text-center py-16 bg-white border border-slate-200 rounded-3xl text-slate-400">
              <Utensils className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-700">No restaurants found</h3>
              <p className="text-xs text-slate-400 mt-1">Try clearing your filters or changing location.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
              {restaurants.map((restaurant) => (
                <RestaurantCard key={restaurant.id} restaurant={restaurant} />
              ))}
            </div>
          )
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-6">
            <button
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
              className="p-2.5 bg-white border border-slate-200 rounded-xl font-bold text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-slate-600">
              Page {page + 1} of {totalPages}
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="p-2.5 bg-white border border-slate-200 rounded-xl font-bold text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

    </div>
  );
};

export default HomePage;
