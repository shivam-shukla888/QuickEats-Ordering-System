import preview from '../preview.json';

export default function FoodPhoto({ name }) {
  const index = preview.menu.findIndex(item => item.itemName === name);
  return <span aria-hidden="true" className="photo" style={index < 0
    ? {backgroundImage:'url(/feast.webp)',backgroundSize:'cover',backgroundPosition:'right'}
    : {backgroundPosition: (index%4)*100/3+'% '+Math.floor(index/4)*100/3+'%'}}/>;
}
