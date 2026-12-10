import { Store, Package, Heart, ShoppingCart, User } from 'lucide-react';

/**
 * Sticky mobile-first bottom navigation bar for ergonomic one-handed browsing on small screens.
 */
export default function MobileBottomNav({
  activeView,
  onViewChange,
  cartCount,
  wishlistCount,
  ordersCount,
  isSignedIn,
  onOpenWishlist,
  onOpenCart,
  onOpenProfile,
}) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="no-print fixed bottom-0 left-0 right-0 z-30 border-t border-outline-variant bg-surface-lowest/95 backdrop-blur-md sm:hidden"
    >
      <div className="grid grid-cols-5 py-1.5 text-[10px] font-semibold">
        <button
          type="button"
          onClick={() => onViewChange('store')}
          aria-current={activeView === 'store' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 ${
            activeView === 'store' ? 'text-primary' : 'text-on-surface-variant'
          }`}
        >
          <Store className="h-4 w-4" />
          <span>Shop</span>
        </button>

        <button
          type="button"
          onClick={() => onViewChange('orders')}
          aria-current={activeView === 'orders' ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center gap-0.5 py-1 ${
            activeView === 'orders' ? 'text-primary' : 'text-on-surface-variant'
          }`}
        >
          <Package className="h-4 w-4" />
          <span>Orders</span>
          {ordersCount > 0 && (
            <span className="absolute right-4 top-0.5 rounded-full bg-surface-container px-1 font-mono text-[9px] font-bold text-on-surface">
              {ordersCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenWishlist}
          className="relative flex flex-col items-center justify-center gap-0.5 py-1 text-on-surface-variant"
        >
          <Heart className="h-4 w-4" />
          <span>Saved</span>
          {wishlistCount > 0 && (
            <span className="absolute right-4 top-0.5 rounded-full bg-secondary px-1 font-mono text-[9px] font-bold text-on-secondary">
              {wishlistCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenCart}
          className="relative flex flex-col items-center justify-center gap-0.5 py-1 text-on-surface-variant"
        >
          <ShoppingCart className="h-4 w-4 text-primary" />
          <span>Cart</span>
          {cartCount > 0 && (
            <span className="absolute right-4 top-0.5 rounded-full bg-primary px-1 font-mono text-[9px] font-bold text-on-primary">
              {cartCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenProfile}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 ${
            isSignedIn ? 'text-primary' : 'text-on-surface-variant'
          }`}
        >
          <User className="h-4 w-4" />
          <span>{isSignedIn ? 'Account' : 'Sign In'}</span>
        </button>
      </div>
    </nav>
  );
}
