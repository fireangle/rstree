import React from 'react'
import { ChevronRightIcon, ChevronDownIcon, FolderIcon, FileIcon } from '../icons'
import type { TreeNodeProps } from '../types'

export const TreeNode: React.FC<TreeNodeProps> = ({
  node,
  level,
  isSelected,
  isExpanded,
  isChecked = false,
  showIcons,
  multiSelect,
  checkable,
  disabled,
  onSelect,
  onExpand,
  onCheck,
  renderNode,
  getIsSelected,
  getIsExpanded,
  getIsChecked,
  isLastSibling = false,
  parentIsLastSibling = [],
  expandIcon,
  collapseIcon,
  folderIcon,
  fileIcon
}) => {
  const hasChildren = node.children && node.children.length > 0
  const nodeDisabled = disabled || node.disabled

  const handleClick = (event: React.MouseEvent) => {
    event.preventDefault()
    if (nodeDisabled) return
    onSelect(node, event)
  }

  const handleExpandClick = (event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    if (nodeDisabled) return
    onExpand(node)
  }

  const handleCheckChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    event.stopPropagation()
    if (nodeDisabled || !onCheck) return
    onCheck(node, event.target.checked)
  }

  const getNodeIcon = () => {
    if (node.icon) {
      if (React.isValidElement(node.icon)) {
        return node.icon;
      }
      
      if (typeof node.icon === 'function') {
        const IconComponent = node.icon as React.ComponentType<{ className?: string }>;
        return <IconComponent className="w-4 h-4 text-gray-500" />;
      }
      
      // Handle string icon names for Lucide React components
      if (typeof node.icon === 'string') {
        // Check if it's a lucide icon name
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
      
      // Don't render anything else to avoid React errors
      return null;
    }

    if (hasChildren) {
      return folderIcon || <FolderIcon className="w-4 h-4 text-gray-500" />;
    }

    return fileIcon || <FileIcon className="w-4 h-4 text-gray-500" />;
  }

  const getExpandIcon = () => {
    if (!hasChildren) return <div className="w-4 h-4" />

    const iconContent = isExpanded 
      ? (collapseIcon || <ChevronDownIcon className="w-4 h-4" />)
      : (expandIcon || <ChevronRightIcon className="w-4 h-4" />);

    return (
      <button
        type="button"
        onClick={handleExpandClick}
        className="flex w-4 h-4 items-center justify-center text-gray-500 hover:text-gray-700 transition-colors flex-shrink-0"
        disabled={nodeDisabled}
        aria-label={isExpanded ? 'Collapse' : 'Expand'}
      >
        {iconContent}
      </button>
    )
  }

  const defaultRender = (
    <>
      {getExpandIcon()}
      {checkable && (
        <input
          type="checkbox"
          checked={isChecked}
          onChange={handleCheckChange}
          disabled={nodeDisabled}
          className="w-4 h-4 rounded border border-gray-300 accent-blue-600"
          onClick={(e) => e.stopPropagation()}
        />
      )}
      {showIcons && getNodeIcon()}
      <span className="flex-1 text-sm select-none">{node.label}</span>
    </>
  )

  const content = renderNode ? renderNode(node, { 
    node: {
      id: node.id,
      label: node.label,
      level,
      hasChildren: Boolean(hasChildren),
      isExpanded,
      disabled: nodeDisabled,
      icon: node.icon,
      originalNode: node
    },
    isSelected, 
    isExpanded,
    isChecked,
    onToggle: () => handleExpandClick({} as React.MouseEvent), 
    onSelect: () => handleClick({} as React.MouseEvent),
    style: {},
    showTreeLines: false,
    clickToToggle: false
  }) : defaultRender

  return (
    <div className="tree-item">
      <div
        className={`relative flex items-center py-1 px-2 gap-2 rounded-md cursor-pointer transition-colors text-gray-700 ${
          isSelected ? 'bg-gray-200 text-gray-900' : 'hover:bg-gray-100'
        } ${nodeDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        style={{ 
          paddingLeft: `${level * 1.5 + 0.5}rem`
        }}
        onClick={handleClick}
        role="treeitem"
        aria-selected={isSelected}
        aria-expanded={hasChildren ? isExpanded : undefined}
        aria-disabled={nodeDisabled}
        tabIndex={nodeDisabled ? -1 : 0}
      >
        {content}
      </div>

      {hasChildren && isExpanded && (
        <div className="relative">
          {node.children!.map((child, index) => (
            <TreeNode
              key={child.id}
              node={child}
              level={level + 1}
              isSelected={getIsSelected ? getIsSelected(child.id) : false}
              isExpanded={getIsExpanded ? getIsExpanded(child.id) : false}
              isChecked={getIsChecked ? getIsChecked(child.id) : false}
              showIcons={showIcons}
              multiSelect={multiSelect}
              checkable={checkable}
              disabled={nodeDisabled || false}
              onSelect={onSelect}
              onExpand={onExpand}
              onCheck={onCheck}
              renderNode={renderNode}
              getIsSelected={getIsSelected}
              getIsExpanded={getIsExpanded}
              getIsChecked={getIsChecked}
              isLastSibling={index === node.children!.length - 1}
              parentIsLastSibling={[...parentIsLastSibling, isLastSibling]}
              expandIcon={expandIcon}
              collapseIcon={collapseIcon}
              folderIcon={folderIcon}
              fileIcon={fileIcon}
            />
          ))}
        </div>
      )}
    </div>
  )
}