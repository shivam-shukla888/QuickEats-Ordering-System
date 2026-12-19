import { useState, useEffect } from 'react';
import api from '../api/axiosInstance';
import { getRestaurantById } from '../api/restaurantApi';
import { getMenuByRestaurant } from '../api/menuApi';
import preview from '../preview.json';

async function loadCatalogue(id) {
  if (!id) {
    const { data } = await api.get('/api/restaurants/catalogue');
    if (!Array.isArray(data.menu) || !Array.isArray(data.restaurants)) throw new Error('Catalogue unavailable');
    return data;
  }
  const [restaurant, menu] = await Promise.all([getRestaurantById(id), getMenuByRestaurant(id)]);
  if (!Array.isArray(menu)) throw new Error('Menu unavailable');
  return { restaurants: [restaurant], menu };
}

export function useCatalogue(id) {
  const [result, setResult] = useState({});
  const [attempt, retry] = useState(0);
  useEffect(()=>{
    let active = true;
    loadCatalogue(id).then(data=>{
      if (active) setResult({id, ...data, status:'live'});
    }).catch(error=>{
      if (active) setResult({id, status:error.response?.status===404?'missing':'offline'});
    });
    return ()=>{ active=false; };
  },[id,attempt]);
  const current = result.id === id ? result : {};
  return {
    restaurants: current.restaurants ?? preview.restaurants.filter(r=>!id || r.id===Number(id)),
    menu: current.menu ?? preview.menu.filter(m=>!id || m.restaurantId===Number(id)),
    status: current.status || 'connecting',
    retry: ()=>{setResult({}); retry(n=>n+1);}
  };
}
