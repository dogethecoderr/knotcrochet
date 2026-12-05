// The catalogue and the cart maths, kept free of the page so `node --test` can check them.
// Prices are whole cents so totals never pick up floating-point error.
// Keep these in step with the names and prices written in shop.html. Items without a fixed price are left out.
export const PRODUCTS = {
  'baby-dragon': { name: 'Baby Dragon', cents: 3000, img: 'images/baby-dragon.webp' },
  'capybara': { name: 'Capybara', cents: 500, img: 'images/capybara.webp' },
  'chick-keychain': { name: 'Chick Keychain', cents: 500, img: 'images/chick-keychain.webp' },
  'chickens': { name: 'Chickens', cents: 700, img: 'images/chickens.webp' },
  'jumbo-jellyfish': { name: 'Jumbo Jellyfish', cents: 1500, img: 'images/jumbo-jellyfish.webp' },
  'jumbo-pickle': { name: 'Jumbo Pickle', cents: 1000, img: 'images/jumbo-pickle.webp' },
  'jumbo-strawberries': { name: 'Jumbo Strawberries', cents: 1000, img: 'images/jumbo-strawberries.webp' },
  'land-turtle': { name: 'Land Turtle', cents: 1000, img: 'images/land-turtle.webp' },
  'loaf-cats': { name: 'Loaf Cats', cents: 700, img: 'images/loaf-cats.webp' },
  'mini-chickens': { name: 'Mini Chickens', cents: 500, img: 'images/mini-chickens.webp' },
  'pocket-frog': { name: 'Pocket Frog', cents: 500, img: 'images/pocket-frog.webp' },
  'sea-turtles': { name: 'Sea Turtles', cents: 1500, img: 'images/sea-turtles.webp' },
};

export const MAX_EACH = 10;

export const money = (cents) => '$' + (cents % 100 ? (cents / 100).toFixed(2) : cents / 100);

// Whatever comes out of browser storage is untrusted: keep only known items
// with a whole quantity from 1 to MAX_EACH.
export function clean(raw) {
  const cart = {};
  if (!raw || typeof raw !== 'object') return cart;
  for (const id of Object.keys(PRODUCTS)) {
    const n = Number(raw[id]);
    if (Number.isInteger(n) && n >= 1) cart[id] = Math.min(n, MAX_EACH);
  }
  return cart;
}

export const count = (cart) => Object.values(cart).reduce((sum, n) => sum + n, 0);

export const total = (cart) => Object.entries(cart).reduce((sum, [id, n]) => sum + n * PRODUCTS[id].cents, 0);
