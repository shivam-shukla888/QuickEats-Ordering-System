import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getRestaurantById } from '../api/restaurantApi';
import { getMenuByRestaurant } from '../api/menuApi';
import { useCart } from '../context/CartContext';
import LoadingSpinner from '../components/LoadingSpinner';
import { getRestaurantImage, getDishImage } from '../utils/foodImages';
import { MapPin, Utensils, Star, Plus, Minus, ArrowLeft, Search, Clock, ShieldCheck, Flame, Leaf, X } from 'lucide-react';

const RestaurantDetailPage = () => {
  const { id } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search & Filter State
  const [menuSearch, setMenuSearch] = useState('');
  const [dietaryFilter, setDietaryFilter] = useState('ALL'); // 'ALL' | 'VEG' | 'NON_VEG'

  const { cartItems, addToCart, updateQuantity } = useCart();

  useEffect(() => {
    fetchRestaurantAndMenu();
  }, [id]);

  const fetchRestaurantAndMenu = async () => {
    setLoading(true);
    setError('');
    try {
      const [restaurantData, menuData] = await Promise.all([
        getRestaurantById(id),
        getMenuByRestaurant(id)
      ]);
      setRestaurant(restaurantData);
      setMenuItems(menuData || []);
    } catch (err) {
      setError('Failed to load restaurant menu. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getItemCartQuantity = (menuId) => {
    const item = cartItems.find(i => (i.menuId || i.id) === menuId);
    return item ? item.quantity : 0;
  };

  if (loading) return <LoadingSpinner message="Loading authentic delicacies and verified reviews..." />;
  if (error) {
    return (
      <div className="max-w-md mx-auto my-12 p-8 bg-red-50 border border-red-200 rounded-3xl text-center text-red-700">
        <p className="font-bold">{error}</p>
        <Link to="/" className="inline-block mt-4 text-xs font-bold text-slate-800 underline">
          Back to Restaurants
        </Link>
      </div>
    );
  }

  // Filtered Menu Items
  const filteredMenu = menuItems.filter((item) => {
    const matchesSearch = menuSearch.trim() === '' ||
      item.itemName?.toLowerCase().includes(menuSearch.toLowerCase()) ||
      item.description?.toLowerCase().includes(menuSearch.toLowerCase());

    const matchesDiet = dietaryFilter === 'ALL' ||
      (dietaryFilter === 'VEG' && item.isVeg === true) ||
      (dietaryFilter === 'NON_VEG' && item.isVeg === false);

    return matchesSearch && matchesDiet;
  });

  const bannerImg = getRestaurantImage(restaurant?.cuisineType, restaurant?.id || 1);

  return (
    <div className="space-y-8 pb-16">
      
      {/* Back Button */}
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-orange-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to all restaurants</span>
      </Link>

      {/* Restaurant Header Hero */}
      {restaurant && (
        <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-slate-900 text-white border border-slate-800">
          <div className="absolute inset-0">
            <img
              src={bannerImg}
              alt={restaurant.name}
              className="w-full h-full object-cover opacity-25 filter blur-xs"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/80 to-slate-900/40" />
          </div>

          <div className="relative z-10 p-6 sm:p-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
            <div className="space-y-3 max-w-xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-orange-600 text-white font-extrabold text-xs px-3 py-1 rounded-full shadow-md flex items-center gap-1.5">
                  <Utensils className="w-3.5 h-3.5" />
                  {restaurant.cuisineType}
                </span>
                <span className="bg-white/10 backdrop-blur-md text-slate-200 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 border border-white/10">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  25–35 mins delivery
                </span>
                <span className="bg-emerald-500/20 text-emerald-300 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 border border-emerald-500/30">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified Kitchen
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white font-outfit">
                {restaurant.name}
              </h1>

              <p className="text-slate-300 text-xs sm:text-sm flex items-center gap-2">
                <MapPin className="w-4 h-4 text-orange-400 shrink-0" />
                <span>{restaurant.address}</span>
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-md border border-white/20 p-4 rounded-2xl flex items-center gap-3.5 shrink-0 shadow-lg">
              <div className="w-12 h-12 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center font-bold">
                <Star className="w-6 h-6 fill-amber-400 text-amber-400" />
              </div>
              <div>
                <p className="text-xl font-black text-white">4.8 / 5.0</p>
                <p className="text-[11px] text-slate-300 font-medium">Customer Ratings</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Menu Search & Dietary Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Search within Menu */}
        <div className="relative w-full sm:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={menuSearch}
            onChange={(e) => setMenuSearch(e.target.value)}
            placeholder="Search within this restaurant's menu..."
            className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
          {menuSearch && (
            <button
              onClick={() => setMenuSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Dietary Filters */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setDietaryFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              dietaryFilter === 'ALL'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Items ({menuItems.length})
          </button>
          <button
            onClick={() => setDietaryFilter('VEG')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              dietaryFilter === 'VEG'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            <Leaf className="w-3.5 h-3.5" /> Pure Veg
          </button>
          <button
            onClick={() => setDietaryFilter('NON_VEG')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              dietaryFilter === 'NON_VEG'
                ? 'bg-red-600 text-white shadow-sm'
                : 'bg-red-50 text-red-800 border border-red-200 hover:bg-red-100'
            }`}
          >
            Non-Veg
          </button>
        </div>
      </div>

      {/* Menu List Section */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-outfit">
            Menu Dishes
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            Showing {filteredMenu.length} of {menuItems.length} items
          </span>
        </div>

        {filteredMenu.length === 0 ? (
          <div className="text-center py-16 bg-white border border-slate-200 rounded-3xl text-slate-400">
            <Utensils className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p className="text-sm font-bold text-slate-600">No dishes matched your filter</p>
            <button
              onClick={() => { setMenuSearch(''); setDietaryFilter('ALL'); }}
              className="mt-3 text-xs font-bold text-orange-600 hover:underline"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {filteredMenu.map((menu) => {
              const qty = getItemCartQuantity(menu.id);
              const dishImg = getDishImage(menu.itemName, menu.isVeg);

              return (
                <div
                  key={menu.id}
                  className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 flex gap-4 items-center justify-between group"
                >
                  {/* Left Text Info */}
                  <div className="space-y-1.5 flex-1 min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      {/* Veg / Non-Veg Standard Icon */}
                      <div className={`w-4 h-4 rounded-xs border flex items-center justify-center ${
                        menu.isVeg ? 'border-emerald-600 bg-emerald-50' : 'border-red-600 bg-red-50'
                      }`}>
                        <div className={`w-2 h-2 rounded-full ${menu.isVeg ? 'bg-emerald-600' : 'bg-red-600'}`} />
                      </div>

                      {menu.spiceLevel && (
                        <span className="bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-black px-2 py-0.5 rounded-md flex items-center gap-1">
                          <Flame className="w-3 h-3 text-orange-500" /> {menu.spiceLevel}
                        </span>
                      )}
                    </div>

                    <h3 className="font-extrabold text-sm sm:text-base text-slate-900 leading-snug group-hover:text-orange-600 transition-colors">
                      {menu.itemName}
                    </h3>

                    {menu.description && (
                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {menu.description}
                      </p>
                    )}

                    <div className="pt-1">
                      <span className="text-base sm:text-lg font-black text-slate-900">
                        ₹{Number(menu.price).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Right Image & Add-to-Cart Button */}
                  <div className="relative shrink-0 flex flex-col items-center">
                    <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl overflow-hidden bg-slate-100 shadow-sm">
                      <img
                        src={dishImg}
                        alt={menu.itemName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>

                    <div className="absolute -bottom-3">
                      {qty === 0 ? (
                        <button
                          onClick={() => addToCart({
                            menuId: menu.id,
                            id: menu.id,
                            itemName: menu.itemName,
                            name: menu.itemName,
                            price: menu.price
                          }, { id: restaurant.id, name: restaurant.name })}
                          className="px-5 py-1.5 bg-white hover:bg-orange-50 text-orange-600 hover:text-orange-700 font-extrabold text-xs rounded-xl shadow-md border border-slate-200 hover:border-orange-200 transition-all flex items-center gap-1 active:scale-95 uppercase tracking-wide"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-2 bg-slate-900 text-white px-3 py-1 rounded-xl shadow-md">
                          <button
                            onClick={() => updateQuantity(menu.id, -1)}
                            className="p-1 hover:text-orange-400 transition-colors"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-black w-4 text-center">{qty}</span>
                          <button
                            onClick={() => updateQuantity(menu.id, 1)}
                            className="p-1 hover:text-orange-400 transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Customer Reviews & Ratings Section */}
      <ReviewsSection restaurantId={id} />

    </div>
  );
};

const ReviewsSection = ({ restaurantId }) => {
  const [reviews, setReviews] = useState([]);
  const [ratingSummary, setRatingSummary] = useState({ averageRating: 4.5, totalReviews: 0 });
  const [eligibleOrders, setEligibleOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState('');
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');

  useEffect(() => {
    fetchReviewsData();
  }, [restaurantId]);

  const fetchReviewsData = async () => {
    try {
      const { getRestaurantReviewsApi, getRestaurantRatingApi } = await import('../api/reviewApi');
      const { getMyOrders } = await import('../api/orderApi');

      const [reviewsData, ratingData] = await Promise.all([
        getRestaurantReviewsApi(restaurantId).catch(() => []),
        getRestaurantRatingApi(restaurantId).catch(() => ({ averageRating: 4.5, totalReviews: 0 }))
      ]);

      setReviews(reviewsData || []);
      setRatingSummary(ratingData || { averageRating: 4.5, totalReviews: 0 });

      // Check for user's delivered orders for this restaurant
      try {
        const myOrders = await getMyOrders();
        const ordersList = Array.isArray(myOrders) ? myOrders : (myOrders.content || []);
        const delivered = ordersList.filter(o =>
          (o.status === 'DELIVERED') &&
          ((o.restaurantId && String(o.restaurantId) === String(restaurantId)) ||
           (o.restaurant && String(o.restaurant.id) === String(restaurantId)))
        );

        // Filter out orders that have already been reviewed
        const reviewedOrderIds = new Set(reviewsData.map(r => r.orderId));
        const unreviewedDelivered = delivered.filter(o => !reviewedOrderIds.has(o.id));

        setEligibleOrders(unreviewedDelivered);
        if (unreviewedDelivered.length > 0) {
          setSelectedOrder(unreviewedDelivered[0].id);
        }
      } catch (err) {
        setEligibleOrders([]);
      }
    } catch (err) {
      console.warn('Reviews section fetch notice:', err);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedOrder) {
      setSubmitError('Please select a delivered order to review.');
      return;
    }
    setSubmitting(true);
    setSubmitError('');
    setSubmitSuccess('');

    try {
      const { createReviewApi } = await import('../api/reviewApi');
      const newReview = await createReviewApi({
        restaurantId: Number(restaurantId),
        orderId: Number(selectedOrder),
        rating: ratingInput,
        comment: commentInput.trim()
      });

      setSubmitSuccess('Thank you! Your verified review has been submitted.');
      setCommentInput('');
      setReviews(prev => [newReview, ...prev]);
      setEligibleOrders(prev => prev.filter(o => o.id !== Number(selectedOrder)));
      if (eligibleOrders.length > 1) {
        setSelectedOrder(eligibleOrders[1].id);
      } else {
        setSelectedOrder('');
      }
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-8 border-t border-slate-200 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-outfit">
            Customer Reviews & Ratings
          </h2>
          <p className="text-xs text-slate-500">Authentic feedback from verified diners</p>
        </div>

        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 px-3.5 py-1.5 rounded-2xl w-fit">
          <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
          <span className="text-sm font-black text-amber-900">{ratingSummary.averageRating?.toFixed(1) || '4.5'}</span>
          <span className="text-xs text-amber-700 font-medium">({reviews.length} reviews)</span>
        </div>
      </div>

      {/* Review Submission Form if Eligible */}
      {eligibleOrders.length > 0 && (
        <div className="bg-gradient-to-br from-amber-50/60 to-orange-50/60 p-5 sm:p-6 rounded-3xl border border-orange-200/80 space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Write a Verified Review</h3>
            <p className="text-xs text-slate-500">You recently ordered from this restaurant. How was your experience?</p>
          </div>

          {submitSuccess && (
            <div className="p-3 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-300">
              {submitSuccess}
            </div>
          )}

          {submitError && (
            <div className="p-3 bg-red-100 text-red-800 text-xs font-bold rounded-xl border border-red-300">
              {submitError}
            </div>
          )}

          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Delivered Order</label>
                <select
                  value={selectedOrder}
                  onChange={(e) => setSelectedOrder(e.target.value)}
                  className="w-full text-xs bg-white border border-slate-300 rounded-xl p-2.5 focus:outline-none focus:border-orange-500"
                >
                  {eligibleOrders.map(o => (
                    <option key={o.id} value={o.id}>
                      Order #{o.id} ({o.orderTime ? new Date(o.orderTime).toLocaleDateString() : 'Delivered'}) - ₹{o.totalAmount?.toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Rating</label>
                <div className="flex items-center gap-1.5 pt-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRatingInput(star)}
                      className="p-1 hover:scale-110 transition-transform"
                    >
                      <Star className={`w-6 h-6 ${star <= ratingInput ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`} />
                    </button>
                  ))}
                  <span className="text-xs font-black text-amber-800 ml-2">{ratingInput} Stars</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Your Review / Feedback</label>
              <textarea
                rows={3}
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Share your feedback about the food quality, taste, and delivery experience..."
                className="w-full text-xs bg-white border border-slate-300 rounded-xl p-3 focus:outline-none focus:border-orange-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Verified Review'}
            </button>
          </form>
        </div>
      )}

      {/* Reviews List */}
      {reviews.length === 0 ? (
        <div className="text-center py-10 bg-slate-50 border border-slate-200 rounded-2xl text-slate-400">
          <Star className="w-8 h-8 mx-auto mb-2 text-slate-300" />
          <p className="text-xs font-bold text-slate-500">No reviews yet for this restaurant</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div key={rev.id || rev.createdAt} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-orange-100 text-orange-800 font-black text-xs flex items-center justify-center">
                    {(rev.userName || 'Customer').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">{rev.userName || 'Verified Buyer'}</h4>
                    <span className="text-[10px] text-slate-400">{rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : 'Recently'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1 bg-amber-50 px-2 py-1 rounded-lg border border-amber-200">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                  <span className="text-xs font-black text-amber-900">{rev.rating}.0</span>
                </div>
              </div>

              {rev.comment && (
                <p className="text-xs text-slate-600 font-medium pl-9">{rev.comment}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RestaurantDetailPage;
