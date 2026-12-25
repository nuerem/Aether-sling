import React from 'react';
import { ASSET_MANIFEST, type AssetKey } from '../assets/manifest';

interface SpriteSliceProps {
  sheet: AssetKey;
  index: number;
  size?: number;
  className?: string;
  alt?: string;
  bgColor?: string;
}

/**
 * Renders an exact dynamically-sliced cell from a 4x2 or 4x1 PNG spritesheet inside DOM UI
 * using pure CSS background-position percentage math (zero broken crops, zero distortion).
 */
export const SpriteSlice: React.FC<SpriteSliceProps> = ({ sheet, index, size, className = '', alt = '', bgColor }) => {
  const spec = ASSET_MANIFEST[sheet];
  const col = index % spec.cols;
  const row = Math.floor(index / spec.cols);
  const bgPosX = spec.cols > 1 ? (col / (spec.cols - 1)) * 100 : 0;
  const bgPosY = spec.rows > 1 ? (row / (spec.rows - 1)) * 100 : 0;

  return (
    <div
      role="img"
      aria-label={alt || `${sheet}-${index}`}
      className={`shrink-0 bg-no-repeat ${className}`}
      style={{
        width: size !== undefined ? size : '100%',
        height: size !== undefined ? size : '100%',
        backgroundColor: bgColor,
        backgroundImage: `url(${spec.src})`,
        backgroundSize: `${spec.cols * 100}% ${spec.rows * 100}%`,
        backgroundPosition: `${bgPosX}% ${bgPosY}%`,
      }}
    />
  );
};
