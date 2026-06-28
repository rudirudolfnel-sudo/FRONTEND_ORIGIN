// Virtualized list component for performance optimization

import React, { useState, useEffect, useRef, useCallback } from 'react';

/**
 * VirtualizedList - Renders only visible items for performance
 * @param {Object} props - Component props
 * @param {Array} props.items - Array of items to render
 * @param {Function} props.renderItem - Function to render each item
 * @param {number} props.itemHeight - Height of each item in pixels
 * @param {number} props.height - Height of the visible viewport
 * @param {number} props.overscan - Number of extra items to render outside viewport
 * @returns {JSX.Element} - Virtualized list component
 */
function VirtualizedList({
  items,
  renderItem,
  itemHeight = 32,
  height = 400,
  overscan = 3,
}) {
  const [scrollTop, setScrollTop] = useState(0);
  const containerRef = useRef(null);

  const totalHeight = items.length * itemHeight;
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const endIndex = Math.min(
    items.length - 1,
    Math.floor((scrollTop + height) / itemHeight) + overscan
  );

  const visibleItems = items.slice(startIndex, endIndex + 1);
  const offsetY = startIndex * itemHeight;

  const handleScroll = useCallback((e) => {
    setScrollTop(e.target.scrollTop);
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        height,
        overflow: 'auto',
        position: 'relative',
      }}
      onScroll={handleScroll}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        <div
          style={{
            transform: `translateY(${offsetY}px)`,
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
          }}
        >
          {visibleItems.map((item, index) =>
            renderItem(item, startIndex + index)
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * VirtualizedTree - Virtualized tree component for hierarchical data
 * @param {Object} props - Component props
 * @param {Array} props.items - Array of tree items
 * @param {Function} props.renderItem - Function to render each item
 * @param {Function} props.getItemKey - Function to get unique key for item
 * @param {Function} props.getItemChildren - Function to get children of item
 * @param {Function} props.isItemExpanded - Function to check if item is expanded
 * @param {Function} props.onToggleItem - Function to toggle item expansion
 * @param {number} props.itemHeight - Height of each item
 * @param {number} props.height - Height of viewport
 * @param {number} props.indent - Indent per level in pixels
 * @returns {JSX.Element} - Virtualized tree component
 */
function VirtualizedTree({
  items,
  renderItem,
  getItemKey,
  getItemChildren,
  isItemExpanded,
  onToggleItem,
  itemHeight = 32,
  height = 400,
  indent = 16,
}) {
  const [scrollTop, setScrollTop] = useState(0);
  const [flattenedItems, setFlattenedItems] = useState([]);
  const containerRef = useRef(null);

  // Flatten the tree into a linear list
  const flattenTree = useCallback(() => {
    const result = [];
    const stack = [...items.map(item => ({ item, level: 0 }))];
    
    while (stack.length > 0) {
      const { item, level } = stack.pop();
      result.push({ item, level });
      
      if (isItemExpanded(item)) {
        const children = getItemChildren(item) || [];
        // Add children in reverse order so they appear in correct order
        for (let i = children.length - 1; i >= 0; i--) {
          stack.push({ item: children[i], level: level + 1 });
        }
      }
    }
    
    return result;
  }, [items, isItemExpanded, getItemChildren]);

  useEffect(() => {
    setFlattenedItems(flattenTree());
  }, [flattenTree]);

  const totalHeight = flattenedItems.length * itemHeight;
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - 2);
  const endIndex = Math.min(
    flattenedItems.length - 1,
    Math.floor((scrollTop + height) / itemHeight) + 2
  );

  const visibleItems = flattenedItems.slice(startIndex, endIndex + 1);
  const offsetY = startIndex * itemHeight;

  const handleScroll = useCallback((e) => {
    setScrollTop(e.target.scrollTop);
  }, []);

  const handleToggle = useCallback((item) => {
    if (onToggleItem) {
      onToggleItem(item);
    }
  }, [onToggleItem]);

  return (
    <div
      ref={containerRef}
      style={{
        height,
        overflow: 'auto',
        position: 'relative',
      }}
      onScroll={handleScroll}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        <div
          style={{
            transform: `translateY(${offsetY}px)`,
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
          }}
        >
          {visibleItems.map(({ item, level }, index) =>
            renderItem(
              item,
              startIndex + index,
              level,
              handleToggle
            )
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * useVirtualizedList - Hook for virtualized list logic
 * @param {Object} options - Options
 * @param {Array} options.items - Items to virtualize
 * @param {number} options.itemHeight - Height of each item
 * @param {number} options.viewportHeight - Height of viewport
 * @param {number} options.overscan - Overscan count
 * @returns {Object} - Virtualization state and helpers
 */
function useVirtualizedList({
  items,
  itemHeight = 32,
  viewportHeight = 400,
  overscan = 3,
}) {
  const [scrollTop, setScrollTop] = useState(0);

  const totalHeight = items.length * itemHeight;
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const endIndex = Math.min(
    items.length - 1,
    Math.floor((scrollTop + viewportHeight) / itemHeight) + overscan
  );

  const visibleItems = items.slice(startIndex, endIndex + 1);
  const offsetY = startIndex * itemHeight;

  const handleScroll = useCallback((e) => {
    setScrollTop(e.target.scrollTop);
  }, []);

  return {
    visibleItems,
    offsetY,
    totalHeight,
    handleScroll,
    startIndex,
    endIndex,
  };
}

/**
 * MemoizedTreeItem - Memoized tree item component
 * @param {Object} props - Component props
 */
const MemoizedTreeItem = React.memo(function MemoizedTreeItem({
  item,
  index,
  level,
  isExpanded,
  isSelected,
  isHovered,
  onToggle,
  onSelect,
  children,
}) {
  return (
    <div
      style={{
        paddingLeft: `${level * 16 + 8}px`,
        height: '32px',
        display: 'flex',
        alignItems: 'center',
      }}
    >
      {children}
    </div>
  );
});

export {
  VirtualizedList,
  VirtualizedTree,
  useVirtualizedList,
  MemoizedTreeItem,
};
