import React from 'react';

interface CartIconProps {
  cartItemsCount: number;
  onClick: () => void;
}

const CartIcon: React.FC<CartIconProps> = ({ cartItemsCount, onClick }) => {
  return (
    <div className="relative">
      <button
        onClick={onClick}
        className="bg-white/95 backdrop-blur-sm rounded-full p-3 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-110 border border-gray-200"
      >
        <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-1.8 5.2M7 13l-2.35-2.65M15 17a2 2 0 104 0 2 2 0 00-4 0zM9 17a2 2 0 104 0 2 2 0 00-4 0z" />
        </svg>
        {cartItemsCount > 0 && (
          <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
            {cartItemsCount}
          </span>
        )}
      </button>
    </div>
  );
};

export default CartIcon;
