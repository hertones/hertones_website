import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
  CartItem,
  ShopifyProduct,
  createShopifyCart,
  addLineToShopifyCart,
  updateShopifyCartLine,
  removeLineFromShopifyCart,
  fetchCart,
} from '@/lib/shopify';
import { isLocalBagItem } from '@/lib/localBag';
import { trackAnalytics } from '@/lib/analyticsTracker';
import { ACTIVE_TONES, renameCut } from '@/lib/productCatalog';

function trackAddedItem(item: Omit<CartItem, 'lineId'>) {
  const options = item.selectedOptions ?? [];
  const title = item.product.node.title;
  const optionTone = options.find((option) => option.name === 'Tone' || option.name === 'Color')?.value;
  const titleTone = ACTIVE_TONES.find((tone) => title.toLowerCase().startsWith(tone.name.toLowerCase()))?.name ??
    (title.toLowerCase().startsWith('ivory ') ? 'Nude' : title.toLowerCase().startsWith('sand ') ? 'Almond' : undefined);
  const tone = optionTone ?? titleTone;
  const cut = options.find((option) => option.name === 'Cut')?.value ?? renameCut(title);
  void trackAnalytics('add_to_cart', { product: item.product.node.handle, tone: tone ?? undefined, cut });
}

export type { CartItem, ShopifyProduct };

interface CartStore {
  items: CartItem[];
  cartId: string | null;
  checkoutUrl: string | null;
  isLoading: boolean;
  isSyncing: boolean;
  addItem: (item: Omit<CartItem, 'lineId'>) => Promise<void>;
  updateQuantity: (variantId: string, quantity: number) => Promise<void>;
  removeItem: (variantId: string) => Promise<void>;
  clearCart: () => void;
  dropStoreLines: () => void;
  syncCart: () => Promise<void>;
  getCheckoutUrl: () => string | null;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      cartId: null,
      checkoutUrl: null,
      isLoading: false,
      isSyncing: false,

      addItem: async (item) => {
        const { items, cartId, dropStoreLines } = get();
        const existingItem = items.find(i => i.variantId === item.variantId);

        // Lines without a store listing stay in the browser's bag only.
        if (isLocalBagItem(item.variantId)) {
          set({
            items: existingItem
              ? items.map(i => i.variantId === item.variantId ? { ...i, quantity: i.quantity + item.quantity } : i)
              : [...items, { ...item, lineId: null }],
          });
          trackAddedItem(item);
          return;
        }

        set({ isLoading: true });
        try {
          if (!cartId) {
            const result = await createShopifyCart({ ...item, lineId: null });
            if (result) {
              set({
                cartId: result.cartId,
                checkoutUrl: result.checkoutUrl,
                items: [...get().items.filter(i => isLocalBagItem(i.variantId)), { ...item, lineId: result.lineId }],
              });
              trackAddedItem(item);
            }
          } else if (existingItem) {
            const newQuantity = existingItem.quantity + item.quantity;
            if (!existingItem.lineId) return;
            const result = await updateShopifyCartLine(cartId, existingItem.lineId, newQuantity);
            if (result.success) {
              set({ items: get().items.map(i => i.variantId === item.variantId ? { ...i, quantity: newQuantity } : i) });
              trackAddedItem(item);
            } else if (result.cartNotFound) {
              dropStoreLines();
            }
          } else {
            const result = await addLineToShopifyCart(cartId, { ...item, lineId: null });
            if (result.success) {
              set({ items: [...get().items, { ...item, lineId: result.lineId ?? null }] });
              trackAddedItem(item);
            } else if (result.cartNotFound) {
              dropStoreLines();
            }
          }
        } catch (error) {
          console.error('Failed to add item:', error);
        } finally {
          set({ isLoading: false });
        }
      },

      updateQuantity: async (variantId, quantity) => {
        if (quantity <= 0) {
          await get().removeItem(variantId);
          return;
        }
        const { items, cartId, dropStoreLines } = get();
        const item = items.find(i => i.variantId === variantId);
        if (isLocalBagItem(variantId)) {
          set({ items: items.map(i => i.variantId === variantId ? { ...i, quantity } : i) });
          return;
        }
        if (!item?.lineId || !cartId) return;

        set({ isLoading: true });
        try {
          const result = await updateShopifyCartLine(cartId, item.lineId, quantity);
          if (result.success) {
            set({ items: get().items.map(i => i.variantId === variantId ? { ...i, quantity } : i) });
          } else if (result.cartNotFound) {
            dropStoreLines();
          }
        } catch (error) {
          console.error('Failed to update quantity:', error);
        } finally {
          set({ isLoading: false });
        }
      },

      removeItem: async (variantId) => {
        const { items, cartId, dropStoreLines } = get();
        const item = items.find(i => i.variantId === variantId);
        if (isLocalBagItem(variantId)) {
          set({ items: items.filter(i => i.variantId !== variantId) });
          return;
        }
        if (!item?.lineId || !cartId) return;

        set({ isLoading: true });
        try {
          const result = await removeLineFromShopifyCart(cartId, item.lineId);
          if (result.success) {
            const newItems = get().items.filter(i => i.variantId !== variantId);
            newItems.some(i => !isLocalBagItem(i.variantId)) ? set({ items: newItems }) : set({ items: newItems, cartId: null, checkoutUrl: null });
          } else if (result.cartNotFound) {
            dropStoreLines();
          }
        } catch (error) {
          console.error('Failed to remove item:', error);
        } finally {
          set({ isLoading: false });
        }
      },

      clearCart: () => set({ items: [], cartId: null, checkoutUrl: null }),
      // The store bag is gone or empty: forget it but keep lines that never lived there.
      dropStoreLines: () => set({ items: get().items.filter(i => isLocalBagItem(i.variantId)), cartId: null, checkoutUrl: null }),
      getCheckoutUrl: () => get().checkoutUrl,

      syncCart: async () => {
        const { cartId, isSyncing, dropStoreLines } = get();
        if (!cartId || isSyncing) return;

        set({ isSyncing: true });
        try {
          const cart = await fetchCart(cartId);
          if (!cart || cart.totalQuantity === 0) dropStoreLines();
        } catch (error) {
          console.error('Failed to sync cart:', error);
        } finally {
          set({ isSyncing: false });
        }
      },
    }),
    {
      name: 'hertones-cart',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items, cartId: state.cartId, checkoutUrl: state.checkoutUrl }),
    }
  )
);
