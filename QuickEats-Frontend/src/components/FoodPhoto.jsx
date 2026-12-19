import preview from '../preview.json';

// Each WebP holds a four-by-four grid, in the order of the seeded menu.
const photos = new Map(preview.menu.map(({ itemName, id }) => {
  const sheet = Math.floor((id - 1) / 16);
  const tile = (id - 1) % 16;
  return [itemName, {
    backgroundImage: sheet ? 'url(/menu-' + sheet + '.webp)' : 'url(/dishes.webp)',
    backgroundPosition: (tile % 4) * 100 / 3 + '% ' + Math.floor(tile / 4) * 100 / 3 + '%'
  }];
}));
const fallback = { backgroundImage:'url(/feast.webp)', backgroundSize:'cover', backgroundPosition:'right' };

export default function FoodPhoto({ name }) {
  return <span aria-hidden="true" className="photo" style={photos.get(name) ?? fallback}/>;
}
