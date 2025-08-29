// Components
export { RsTree, RsTree as Tree } from './Tree/RsTree'
export { TreeNode as TreeNodeComponent } from './Tree/TreeNode'
export { HighlightedText } from './Tree/RsTree'

// Icons
export {
  ChevronRightIcon,
  ChevronDownIcon,
  FolderIcon,
  FileIcon
} from './icons'

// Hooks
export { useTree } from './Tree/useTree'

// Utilities
export { cn } from './utils'

// Types - New unified type system
export type {
  TreeNode,
  RsTreeProps,
  TreeNodeRenderProps,
  FlatTreeItem,
  SearchResult,
  UseTreeOptions,
  UseTreeReturn,
  // Legacy types for backward compatibility
  TreeProps,
  TreeNodeProps,
  EnhancedTreeNodeRenderProps
} from './types'

// CSS
import './index.css'