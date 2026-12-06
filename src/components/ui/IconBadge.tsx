import React from 'react';
import {
  Briefcase,
  Car,
  Coffee,
  CreditCard,
  GraduationCap,
  HeartPulse,
  Home,
  Layers,
  Palmtree,
  Shield,
  Shirt,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';

interface IconBadgeProps {
  icon: string;
  color: string;
  size?: number;
  iconSize?: number;
}

export const IconBadge: React.FC<IconBadgeProps> = ({
  icon,
  color,
  size = 48,
  iconSize = 22,
}) => {
  const renderIcon = () => {
    const props = { size: iconSize, color, strokeWidth: 2.1 };
    switch (icon) {
      case 'shopping-cart':
        return <ShoppingCart {...props} />;
      case 'shirt':
        return <Shirt {...props} />;
      case 'home':
        return <Home {...props} />;
      case 'car':
        return <Car {...props} />;
      case 'coffee':
        return <Coffee {...props} />;
      case 'credit-card':
        return <CreditCard {...props} />;
      case 'briefcase':
        return <Briefcase {...props} />;
      case 'sparkles':
        return <Sparkles {...props} />;
      case 'trending-up':
        return <TrendingUp {...props} />;
      case 'graduation-cap':
        return <GraduationCap {...props} />;
      case 'palmtree':
        return <Palmtree {...props} />;
      case 'heart-pulse':
        return <HeartPulse {...props} />;
      case 'shield':
        return <Shield {...props} />;
      case 'layers':
        return <Layers {...props} />;
      case 'wallet':
      default:
        return <Wallet {...props} />;
    }
  };

  return (
    <div
      className="icon-tile"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.34),
        backgroundColor: `${color}1F`,
      }}
      aria-hidden="true"
    >
      {renderIcon()}
    </div>
  );
};
