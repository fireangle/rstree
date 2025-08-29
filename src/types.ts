import React from 'react';

// Core tree node interface
export interface TreeNode<T = unknown> {
  id: string;
  label: string;
  children?: TreeNode<T>[];
  icon?: React.ComponentType<{ className?: string }> | React.ReactNode;
  disabled?: boolean;
  metadata?: Record<string, unknown>;
  data?: T;
}

// Flattened tree item for internal use (virtualization and rendering)
export interface FlatTreeItem<T = unknown> extends TreeNode<T> {
  level: number;
  hasChildren: boolean;
  isExpanded: boolean;
  parentId?: string;
  isLastChild?: boolean;
  ancestorLastFlags?: boolean[];
  searchScore?: number;
  searchMatches?: number[];
}

// Props for custom node renderer
export interface TreeNodeRenderProps<T = unknown> {
  node: {
    id: string;
    label: string;
    level: number;
    hasChildren: boolean;
    isExpanded: boolean;
    disabled?: boolean;
    icon?: React.ComponentType<{ className?: string }> | React.ReactNode;
    searchMatches?: number[];
    originalNode: TreeNode<T>;
  };
  isSelected: boolean;
  isExpanded: boolean;
  isChecked: boolean;
  onToggle: () => void;
  onSelect: (event: React.MouseEvent) => void;
  onCheck?: (checked: boolean) => void;
  style: React.CSSProperties;
  showTreeLines?: boolean;
  clickToToggle?: boolean;
}

// Main RsTree component props
export interface RsTreeProps<T = unknown> {
  // Core data
  data: TreeNode<T>[];
  
  // Selection management
  selectedIds?: string[];
  onSelect?: (selectedIds: string[]) => void;
  multiSelect?: boolean;
  
  // Expansion management
  expandedIds?: string[];
  onExpand?: (expandedIds: string[]) => void;
  
  // Check/uncheck management
  checkedIds?: string[];
  onCheck?: (checkedIds: string[]) => void;
  checkable?: boolean;
  
  // Node interaction
  onNodeClick?: (node: TreeNode<T>, event: React.MouseEvent) => void;
  clickToToggle?: boolean;
  disabled?: boolean;
  
  // Visual customization
  showIcons?: boolean;
  showTreeLines?: boolean;
  className?: string;
  treeLineClassName?: string;
  treeNodeClassName?: string;
  // Icon customization
  expandIcon?: React.ReactNode;
  collapseIcon?: React.ReactNode;
  folderIcon?: React.ReactNode;
  fileIcon?: React.ReactNode;
  
  // Custom rendering
  renderNode?: (node: TreeNode<T>, props: TreeNodeRenderProps<T>) => React.ReactNode;
  
  // Search functionality
  searchTerm?: string;
  onSearchMatch?: (nodeId: string | null) => void;
  autoExpandSearch?: boolean;
  
  // Size and layout
  height?: number;
  itemHeight?: number;
  autoHeight?: boolean;
  maxHeight?: number;
  minHeight?: number;
  
  // Performance
  virtualizeEnabled?: boolean;
}

// Legacy TreeProps for backward compatibility
export type TreeProps<T = unknown> = RsTreeProps<T>;

// Hook options for useTree
export interface UseTreeOptions<T = unknown> {
  data: TreeNode<T>[];
  selectedIds?: string[];
  expandedIds?: string[];
  checkedIds?: string[];
  multiSelect?: boolean;
  checkable?: boolean;
}

// Hook return type for useTree
export interface UseTreeReturn<T = unknown> {
  selectedIds: string[];
  expandedIds: string[];
  checkedIds: string[];
  isSelected: (id: string) => boolean;
  isExpanded: (id: string) => boolean;
  isChecked: (id: string) => boolean;
  toggleSelection: (node: TreeNode<T>, event: React.MouseEvent) => void;
  toggleExpansion: (node: TreeNode<T>) => void;
  toggleCheck: (node: TreeNode<T>, checked: boolean) => void;
  selectAll: () => void;
  deselectAll: () => void;
  expandAll: () => void;
  collapseAll: () => void;
}

// Search result interface
export interface SearchResult<T = unknown> {
  score: number;
  matches: number[];
  node: TreeNode<T>;
  path: string[];
}

// Internal tree node props (for TreeNode component compatibility)
export interface TreeNodeProps<T = unknown> {
  node: TreeNode<T>;
  level: number;
  isSelected: boolean;
  isExpanded: boolean;
  isChecked?: boolean;
  showIcons: boolean;
  multiSelect: boolean;
  checkable: boolean;
  disabled: boolean;
  onSelect: (node: TreeNode<T>, event: React.MouseEvent) => void;
  onExpand: (node: TreeNode<T>) => void;
  onCheck?: (node: TreeNode<T>, checked: boolean) => void;
  renderNode?: (node: TreeNode<T>, props: TreeNodeRenderProps<T>) => React.ReactNode;
  getIsSelected?: (id: string) => boolean;
  getIsExpanded?: (id: string) => boolean;
  getIsChecked?: (id: string) => boolean;
  isLastSibling?: boolean;
  parentIsLastSibling?: boolean[];
  expandIcon?: React.ReactNode;
  collapseIcon?: React.ReactNode;
  folderIcon?: React.ReactNode;
  fileIcon?: React.ReactNode;
}

// Deprecated interfaces for backward compatibility
/** @deprecated Use TreeNodeRenderProps instead */
export type EnhancedTreeNodeRenderProps<T = unknown> = TreeNodeRenderProps<T>;