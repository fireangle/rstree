import React, { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useTree } from './useTree';
import { ChevronRightIcon, ChevronDownIcon, FolderIcon, FileIcon } from '../icons';
import type { RsTreeProps, TreeNode, TreeNodeRenderProps } from '../types';
import { cn } from '../utils';

// Fuzzy search utility function
const fuzzyMatch = (text: string, pattern: string): { score: number; matches: number[] } => {
  if (!pattern) return { score: 0, matches: [] };
  
  const lowerText = text.toLowerCase();
  const lowerPattern = pattern.toLowerCase();
  
  // Simple contains check first
  if (lowerText.includes(lowerPattern)) {
    const index = lowerText.indexOf(lowerPattern);
    return {
      score: 100, // High score for exact substring match
      matches: Array.from({ length: lowerPattern.length }, (_, i) => index + i)
    };
  }
  
  // Fuzzy matching algorithm
  let patternIndex = 0;
  let score = 0;
  const matches: number[] = [];
  
  for (let i = 0; i < lowerText.length && patternIndex < lowerPattern.length; i++) {
    if (lowerText[i] === lowerPattern[patternIndex]) {
      matches.push(i);
      score += 1;
      patternIndex++;
    }
  }
  
  // Return score only if all pattern characters were matched
  if (patternIndex === lowerPattern.length) {
    // Bonus for consecutive matches
    let consecutiveBonus = 0;
    for (let i = 1; i < matches.length; i++) {
      if (matches[i] === matches[i - 1] + 1) {
        consecutiveBonus += 5;
      }
    }
    
    // Bonus for match at start
    const startBonus = matches[0] === 0 ? 10 : 0;
    
    return { score: score * 10 + consecutiveBonus + startBonus, matches };
  }
  
  return { score: 0, matches: [] };
};

// Component to render highlighted text
export const HighlightedText: React.FC<{ text: string; matches: number[]; className?: string }> = ({ 
  text, 
  matches, 
  className 
}) => {
  if (!matches.length) {
    return <span className={className}>{text}</span>;
  }

  const elements: React.ReactNode[] = [];
  let lastIndex = 0;

  const sortedMatches = [...new Set(matches)].sort((a, b) => a - b);

  sortedMatches.forEach((matchIndex, i) => {
    // Add text before the highlight
    if (matchIndex > lastIndex) {
      elements.push(text.slice(lastIndex, matchIndex));
    }

    // Add highlighted character
    elements.push(
      <span key={`highlight-${i}`} className="bg-yellow-200 text-yellow-900 rounded-sm px-0.5">
        {text[matchIndex]}
      </span>
    );

    lastIndex = matchIndex + 1;
  });

  // Add remaining text
  if (lastIndex < text.length) {
    elements.push(text.slice(lastIndex));
  }

  return <span className={className}>{elements}</span>;
};

// Flattened tree item for virtualization
interface FlatTreeItem extends TreeNode {
  level: number;
  hasChildren: boolean;
  isExpanded: boolean;
  parentId?: string;
  isLastChild?: boolean;
  ancestorLastFlags?: boolean[];
  searchScore?: number;
  searchMatches?: number[];
}

// Default node renderer component that uses the existing CSS classes
const DefaultTreeNode: React.FC<{
  node: FlatTreeItem;
  isSelected: boolean;
  isExpanded: boolean;
  isChecked?: boolean;
  onToggle: () => void;
  onSelect: (event: React.MouseEvent) => void;
  onCheck?: (checked: boolean) => void;
  showTreeLines?: boolean;
  clickToToggle?: boolean;
  showIcons?: boolean;
  checkable?: boolean;
  disabled?: boolean;
  expandIcon?: React.ReactNode;
  collapseIcon?: React.ReactNode;
  folderIcon?: React.ReactNode;
  fileIcon?: React.ReactNode;
  className?: string;
}> = ({ 
  node, 
  isSelected, 
  isExpanded,
  isChecked = false,
  onToggle, 
  onSelect,
  onCheck,
  clickToToggle = false,
  showIcons = true,
  checkable = false,
  disabled = false,
  expandIcon,
  collapseIcon,
  folderIcon,
  fileIcon,
  className
}) => {
  const nodeDisabled = disabled || node.disabled;

  const handleClick = (event: React.MouseEvent) => {
    if (nodeDisabled) return;
    
    if (clickToToggle && node.hasChildren) {
      onToggle();
    } else {
      onSelect(event);
    }
  };

  const handleToggleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (nodeDisabled) return;
    onToggle();
  };

  const handleCheckChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (nodeDisabled || !onCheck) return;
    onCheck(e.target.checked);
  };

  const getNodeIcon = () => {
    if (node.icon) {
      if (React.isValidElement(node.icon)) {
        return node.icon;
      }
      
      if (typeof node.icon === 'function') {
        const IconComponent = node.icon as React.ComponentType<{ className?: string }>;
        return <IconComponent className="w-4 h-4 text-gray-500" />;
      }
      
      if (typeof node.icon === 'string') {
        if (node.icon === 'folder') {
          return folderIcon || <FolderIcon className="w-4 h-4 text-gray-500" />;
        }
        if (node.icon === 'file') {
          return fileIcon || <FileIcon className="w-4 h-4 text-gray-500" />;
        }
        // For emoji or other string icons
        return <span className="w-4 h-4 text-xs text-gray-500">{node.icon}</span>;
      }
      
      if (typeof node.icon === 'number') {
        return <span className="w-4 h-4 text-xs text-gray-500">{node.icon}</span>;
      }
      
      return null;
    }

    if (node.hasChildren) {
      return folderIcon || <FolderIcon className="w-4 h-4 text-gray-500" />;
    }

    return fileIcon || <FileIcon className="w-4 h-4 text-gray-500" />;
  };

  const getExpandIcon = () => {
    if (!node.hasChildren) return <div className="w-4 h-4" />;

    const iconContent = isExpanded 
      ? (collapseIcon || <ChevronDownIcon className="w-4 h-4" />)
      : (expandIcon || <ChevronRightIcon className="w-4 h-4" />);

    return (
      <button
        type="button"
        onClick={!clickToToggle ? handleToggleClick : undefined}
        className="flex w-4 h-4 items-center justify-center text-gray-500 hover:text-gray-700 transition-colors flex-shrink-0"
        disabled={nodeDisabled}
        aria-label={isExpanded ? 'Collapse' : 'Expand'}
      >
        {iconContent}
      </button>
    );
  };

  return (
    <div
      className={cn(
        'tree-node relative flex flex-row w-full items-center py-1 px-2 gap-2 rounded-md cursor-pointer transition-colors text-gray-700 overflow-visible',
        isSelected ? 'bg-gray-200 text-gray-900' : 'hover:bg-gray-100',
        nodeDisabled && 'opacity-50 cursor-not-allowed',
        className
      )}
      style={{ 
        paddingLeft: `${node.level * 1.5 + 0.5}rem`, 
        minWidth: 0
      }}
      onClick={handleClick}
      role="treeitem"
      aria-selected={isSelected}
      aria-expanded={node.hasChildren ? isExpanded : undefined}
      aria-disabled={nodeDisabled}
      tabIndex={nodeDisabled ? -1 : 0}
    >
      <div className="flex items-center gap-2 flex-shrink-0 relative z-20">
        {getExpandIcon()}
        
        {checkable && (
          <input
            type="checkbox"
            checked={isChecked}
            onChange={handleCheckChange}
            disabled={nodeDisabled}
            className="w-4 h-4 rounded border border-gray-300 accent-blue-600 flex-shrink-0"
            onClick={(e) => e.stopPropagation()}
          />
        )}
        
        {showIcons && (
          <div className="flex-shrink-0">
            {getNodeIcon()}
          </div>
        )}
      </div>
      
      <span className="flex-1 text-sm select-none truncate relative z-20 min-w-0">
        <HighlightedText 
          text={node.label} 
          matches={node.searchMatches || []} 
        />
      </span>
    </div>
  );
};

// Main RsTree component
export const RsTree: React.FC<RsTreeProps> = ({
  data,
  selectedIds = [],
  expandedIds = [],
  checkedIds = [],
  multiSelect = false,
  disabled = false,
  showIcons = true,
  checkable = false,
  className = '',
  treeLineClassName,
  treeNodeClassName,
  onSelect,
  onExpand,
  onNodeClick,
  onCheck,
  renderNode,
  expandIcon,
  collapseIcon,
  folderIcon,
  fileIcon,
  // Enhanced features
  searchTerm = '',
  height = 400,
  itemHeight = 32,
  autoHeight = false,
  maxHeight = 400,
  minHeight = 100,
  showTreeLines = false,
  clickToToggle = false,
  onSearchMatch,
  autoExpandSearch = true,
  virtualizeEnabled = true
}) => {

  const parentRef = useRef<HTMLDivElement>(null);
  // Initialize stable height based on autoHeight setting
  const [stableHeight, setStableHeight] = useState(() => 
    autoHeight ? Math.max(minHeight, Math.min(height, maxHeight)) : height
  );
  const tree = useTree({
    data,
    selectedIds,
    expandedIds,
    checkedIds,
    multiSelect,
    checkable
  });

  const [searchExpandedIds, setSearchExpandedIds] = useState<Set<string>>(new Set());

  // Search functionality
  const searchResults = useMemo(() => {
    if (!searchTerm) return new Map();
    
    const results = new Map<string, { score: number; matches: number[]; node: TreeNode; path: string[] }>();
    
    const searchInTree = (nodes: TreeNode[], path: string[] = []) => {
      for (const node of nodes) {
        const match = fuzzyMatch(node.label, searchTerm);
        if (match.score > 0) {
          results.set(node.id, {
            score: match.score,
            matches: match.matches,
            node,
            path: [...path, node.id]
          });
        }
        
        if (node.children) {
          searchInTree(node.children, [...path, node.id]);
        }
      }
    };
    
    searchInTree(data);
    return results;
  }, [data, searchTerm]);

  // Get best match for auto-selection
  const bestMatch = useMemo(() => {
    if (searchResults.size === 0) return null;
    
    const sortedResults = Array.from(searchResults.entries())
      .sort(([, a], [, b]) => b.score - a.score);
    
    return sortedResults[0] ? sortedResults[0][0] : null;
  }, [searchResults]);

  // Auto-expand parents of search matches
  useEffect(() => {
    if (!autoExpandSearch || !searchTerm || searchResults.size === 0) {
      setSearchExpandedIds(new Set());
      return;
    }
    
    const expandIds = new Set<string>();
    
    for (const result of searchResults.values()) {
      // Expand all ancestors of matching nodes
      for (let i = 0; i < result.path.length - 1; i++) {
        expandIds.add(result.path[i]);
      }
    }
    
    setSearchExpandedIds(expandIds);
  }, [searchResults, searchTerm, autoExpandSearch]);

  // Auto-select best match
  useEffect(() => {
    if (bestMatch && autoExpandSearch && !selectedIds.length) {
      onSearchMatch?.(bestMatch);
    } else if (!searchTerm) {
      onSearchMatch?.(null);
    }
  }, [bestMatch, autoExpandSearch, selectedIds.length, searchTerm, onSearchMatch]);

  // Helper functions for search visibility
  const hasMatchingDescendants = useCallback((node: TreeNode, searchResults: Map<string, unknown>): boolean => {
    if (!node.children) return false;
    
    for (const child of node.children) {
      if (searchResults.has(child.id) || hasMatchingDescendants(child, searchResults)) {
        return true;
      }
    }
    return false;
  }, []);

  const hasMatchingAncestors = useCallback((_nodeId: string, parentPath: string[], searchResults: Map<string, unknown>): boolean => {
    return parentPath.some(ancestorId => searchResults.has(ancestorId));
  }, []);

  const shouldShowNodeInSearch = useCallback((node: TreeNode, parentPath: string[], searchResults: Map<string, unknown>): boolean => {
    // Show if node itself matches
    if (searchResults.has(node.id)) return true;
    
    // Show if node has matching descendants
    if (hasMatchingDescendants(node, searchResults)) return true;
    
    // Show if any ancestor matches
    if (hasMatchingAncestors(node.id, parentPath, searchResults)) return true;
    
    return false;
  }, [hasMatchingDescendants, hasMatchingAncestors]);
  
  // Flatten tree data for virtualization
  const flattenedItems = useMemo(() => {
    const result: FlatTreeItem[] = [];
    
    // Merge expanded state with search-expanded state
    const finalExpandedSet = new Set([...tree.expandedIds, ...searchExpandedIds]);
    
    const flatten = (nodes: TreeNode[], level = 0, parentId?: string, ancestorLastFlags: boolean[] = [], parentPath: string[] = []) => {
      // Filter nodes based on search first
      const visibleNodes = searchTerm ? nodes.filter(node => {
        return shouldShowNodeInSearch(node, parentPath, searchResults);
      }) : nodes;

      for (let i = 0; i < visibleNodes.length; i++) {
        const node = visibleNodes[i];
        const isLastChild = i === visibleNodes.length - 1;
        const hasChildren = node.children && node.children.length > 0;
        const isExpanded = finalExpandedSet.has(node.id);
        
        // Get search result for this node
        const searchResult = searchResults.get(node.id);
        
        result.push({
          ...node,
          level,
          hasChildren: Boolean(hasChildren),
          isExpanded,
          parentId,
          isLastChild,
          ancestorLastFlags: [...ancestorLastFlags],
          searchScore: searchResult?.score,
          searchMatches: searchResult?.matches
        });
        
        if (hasChildren && isExpanded) {
          flatten(node.children!, level + 1, node.id, [...ancestorLastFlags, isLastChild], [...parentPath, node.id]);
        }
      }
    };
    
    flatten(data);
    return result;
  }, [data, tree.expandedIds, searchExpandedIds, searchTerm, searchResults, shouldShowNodeInSearch]);

  // Calculate container height and virtualization settings
  const actualContentHeight = flattenedItems.length * itemHeight;
  const shouldUseVirtualization = virtualizeEnabled && (autoHeight ? actualContentHeight > maxHeight : flattenedItems.length > 20);
  const containerHeight = autoHeight ? stableHeight : height;
  
  // Setup virtualizer with dynamic height support
  const rowVirtualizer = useVirtualizer({
    count: flattenedItems.length,
    getScrollElement: () => parentRef.current,
    estimateSize: useCallback(() => itemHeight, [itemHeight]), // Use as initial estimate
    measureElement: useCallback((element: Element | null) => {
      // Auto-measure actual element height for dynamic sizing
      return element?.getBoundingClientRect().height ?? itemHeight;
    }, [itemHeight]),
    overscan: 10,
  });

  // Stable height calculation to prevent jumping
  useEffect(() => {
    if (autoHeight) {
      const newContentHeight = flattenedItems.length * itemHeight;
      const calculatedHeight = Math.max(minHeight, Math.min(newContentHeight, maxHeight));
      
      // Only update height if the change is significant (more than 2 item heights)
      // This prevents minor fluctuations from causing height jumps
      if (Math.abs(calculatedHeight - stableHeight) > itemHeight * 2) {
        setStableHeight(calculatedHeight);
      }
    }
  }, [flattenedItems.length, itemHeight, maxHeight, minHeight, autoHeight, stableHeight]);

  // Debounced virtualizer measurement to reduce jitter
  useEffect(() => {
    if (!shouldUseVirtualization || !rowVirtualizer) return;

    const timeoutId = setTimeout(() => {
      rowVirtualizer.measure();
    }, 16); // Single frame delay to batch updates

    return () => clearTimeout(timeoutId);
  }, [searchTerm, flattenedItems.length, rowVirtualizer, shouldUseVirtualization]);

  // Handle node selection
  const handleNodeSelect = useCallback((node: TreeNode, event: React.MouseEvent) => {
    tree.toggleSelection(node, event);
    if (onNodeClick) {
      onNodeClick(node, event);
    }
  }, [tree, onNodeClick]);

  // Sync with parent component callbacks
  useEffect(() => {
    if (onSelect) {
      onSelect(tree.selectedIds);
    }
  }, [tree.selectedIds, onSelect]);

  useEffect(() => {
    if (onExpand) {
      onExpand(tree.expandedIds);
    }
  }, [tree.expandedIds, onExpand]);

  useEffect(() => {
    if (onCheck && checkable) {
      onCheck(tree.checkedIds);
    }
  }, [tree.checkedIds, onCheck, checkable]);

  // Wrapper component for custom node content that maintains layout structure
  const NodeContentWrapper: React.FC<{
    item: FlatTreeItem;
    isSelected: boolean;
    isChecked: boolean;
    children: React.ReactNode;
  }> = useCallback(({ item, isSelected, isChecked, children }) => {
    const nodeDisabled = disabled || item.disabled;

    const handleClick = (event: React.MouseEvent) => {
      if (nodeDisabled) return;
      
      if (clickToToggle && item.hasChildren) {
        tree.toggleExpansion(item);
      } else {
        handleNodeSelect(item, event);
      }
    };

    const handleToggleClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (nodeDisabled) return;
      tree.toggleExpansion(item);
    };

    const handleCheckChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      e.stopPropagation();
      if (nodeDisabled || !checkable) return;
      tree.toggleCheck(item, e.target.checked);
    };

    const getExpandIcon = () => {
      if (!item.hasChildren) return <div className="w-4 h-4" />;

      const iconContent = item.isExpanded 
        ? (collapseIcon || <ChevronDownIcon className="w-4 h-4" />)
        : (expandIcon || <ChevronRightIcon className="w-4 h-4" />);

      return (
        <button
          type="button"
          onClick={!clickToToggle ? handleToggleClick : undefined}
          className="flex w-4 h-4 items-center justify-center text-gray-500 hover:text-gray-700 transition-colors flex-shrink-0"
          disabled={nodeDisabled}
          aria-label={item.isExpanded ? 'Collapse' : 'Expand'}
        >
          {iconContent}
        </button>
      );
    };

    return (
      <div
        className={cn(
          'rs-tree-node relative flex flex-row w-full items-center py-1 px-2 gap-2 rounded-md cursor-pointer transition-colors text-gray-700 overflow-visible',
          isSelected ? 'bg-gray-200 text-gray-900' : 'hover:bg-gray-100',
          nodeDisabled && 'opacity-50 cursor-not-allowed',
          treeNodeClassName
        )}
        style={{ 
          paddingLeft: `${item.level * 1.5 + 0.5}rem`, 
          minWidth: 0
        }}
        onClick={handleClick}
        role="treeitem"
        aria-selected={isSelected}
        aria-expanded={item.hasChildren ? item.isExpanded : undefined}
        aria-disabled={nodeDisabled}
        tabIndex={nodeDisabled ? -1 : 0}
      >
        <div className="flex items-center gap-2 flex-shrink-0 relative z-20">
          {getExpandIcon()}
          
          {checkable && (
            <input
              type="checkbox"
              checked={isChecked}
              onChange={handleCheckChange}
              disabled={nodeDisabled}
              className="w-4 h-4 rounded border border-gray-300 accent-blue-600 flex-shrink-0"
              onClick={(e) => e.stopPropagation()}
            />
          )}
        </div>
        
        {/* Custom content area */}
        <div className="flex-1 min-w-0 relative z-20">
          {children}
        </div>
      </div>
    );
  }, [disabled, checkable, clickToToggle, tree, handleNodeSelect, expandIcon, collapseIcon, treeNodeClassName]);

  // Render individual tree node
  const renderTreeNode = useCallback((item: FlatTreeItem) => {
    const isSelected = tree.isSelected(item.id);
    const isChecked = tree.isChecked(item.id);

    // Use custom render function if provided
    if (renderNode) {
      const nodeProps: TreeNodeRenderProps = {
        node: {
          id: item.id,
          label: item.label,
          level: item.level,
          hasChildren: item.hasChildren,
          isExpanded: item.isExpanded,
          disabled: item.disabled,
          icon: item.icon,
          searchMatches: item.searchMatches,
          originalNode: item
        },
        isSelected,
        isExpanded: item.isExpanded,
        isChecked,
        onToggle: () => tree.toggleExpansion(item),
        onSelect: (event) => handleNodeSelect(item, event),
        onCheck: checkable ? (checked) => tree.toggleCheck(item, checked) : undefined,
        style: {},
        showTreeLines,
        clickToToggle
      };
    
      // Wrap custom content in the layout structure
      return (
        <NodeContentWrapper 
          item={item} 
          isSelected={isSelected} 
          isChecked={isChecked}
        >
          {renderNode(item, nodeProps)}
        </NodeContentWrapper>
      );
    }

    // Use default renderer
    return (
      <DefaultTreeNode
        node={item}
        isSelected={isSelected}
        isExpanded={item.isExpanded}
        isChecked={isChecked}
        onToggle={() => tree.toggleExpansion(item)}
        onSelect={(event) => handleNodeSelect(item, event)}
        onCheck={checkable ? (checked) => tree.toggleCheck(item, checked) : undefined}
        showTreeLines={false} // Disable tree lines in default renderer since we handle them externally
        clickToToggle={clickToToggle}
        showIcons={showIcons}
        checkable={checkable}
        disabled={disabled}
        expandIcon={expandIcon}
        collapseIcon={collapseIcon}
        folderIcon={folderIcon}
        fileIcon={fileIcon}
        className={treeNodeClassName}
      />
    );
  }, [tree, renderNode, handleNodeSelect, checkable, showTreeLines, clickToToggle, showIcons, disabled, expandIcon, collapseIcon, folderIcon, fileIcon, NodeContentWrapper, treeNodeClassName]);

  // Wrapper component that adds tree lines around any node renderer
  const TreeNodeWithLines: React.FC<{ item: FlatTreeItem }> = ({ item }) => {
    return (
      <div 
        className="relative" 
        style={{ 
          minHeight: `${itemHeight}px`
        }}
      >
        {/* Tree lines rendered at wrapper level */}
        {showTreeLines && Array.from({ length: item.level }, (_, i) => (
          <div 
            key={`tree-line-${item.id}-${i}`}
            className={cn(
              'rs-tree-line absolute border-l border-gray-300 h-full top-0 pointer-events-none z-10',
              treeLineClassName
            )}
            style={{ left: `${i * 1.5 + 0.9}rem` }}
          />
        ))}
        
        {/* Node content */}
        {renderTreeNode(item)}
      </div>
    );
  };

  if (!data || data.length === 0) {
    return (
      <div className={cn('flex items-center justify-center p-4', className)}>
        <p className="text-sm text-gray-500">No data to display</p>
      </div>
    );
  }

  return (
    <div
      ref={parentRef}
      className={cn('bg-white', className)}
      style={{ 
        height: containerHeight,
        maxHeight: autoHeight ? maxHeight : undefined,
        minHeight: autoHeight ? minHeight : undefined,
        overflow: 'auto'
      }}
      role="tree"
      aria-multiselectable={multiSelect}
    >
      {shouldUseVirtualization ? (
        // Virtualized rendering for large lists
        <div
          style={{
            height: `${rowVirtualizer.getTotalSize()}px`,
            width: '100%',
            position: 'relative'
          }}
        >
          {rowVirtualizer.getVirtualItems().map((virtualItem) => {
            const item = flattenedItems[virtualItem.index];
            if (!item) return null;
            
            return (
              <div
                key={item.id}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: `${virtualItem.size}px`,
                  transform: `translateY(${virtualItem.start}px)`,
                }}
              >
                <TreeNodeWithLines item={item} />
              </div>
            );
          })}
        </div>
      ) : (
        // Direct rendering for small lists (auto-height or disabled virtualization)
        <div className="w-full min-w-0">
          {flattenedItems.map((item) => (
            <TreeNodeWithLines key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}; 