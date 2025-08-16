import React, { useState, useCallback, useMemo } from 'react'
import type { UseTreeOptions, UseTreeReturn, TreeNode } from '../types'

export const useTree = <T = unknown>({
  data,
  selectedIds = [],
  expandedIds = [],
  checkedIds = [],
  multiSelect = false,
  checkable = false
}: UseTreeOptions<T>): UseTreeReturn<T> => {
  const [internalSelectedIds, setInternalSelectedIds] = useState<string[]>(selectedIds)
  const [internalExpandedIds, setInternalExpandedIds] = useState<string[]>(expandedIds)
  const [internalCheckedIds, setInternalCheckedIds] = useState<string[]>(checkedIds)

  const getAllNodeIds = useCallback((nodes: TreeNode<T>[]): string[] => {
    const ids: string[] = []
    const traverse = (nodeList: TreeNode<T>[]) => {
      nodeList.forEach(node => {
        ids.push(node.id)
        if (node.children) {
          traverse(node.children)
        }
      })
    }
    traverse(nodes)
    return ids
  }, [])

  const allNodeIds = useMemo(() => getAllNodeIds(data), [data, getAllNodeIds])

  const isSelected = useCallback((id: string) => {
    return internalSelectedIds.includes(id)
  }, [internalSelectedIds])

  const isExpanded = useCallback((id: string) => {
    return internalExpandedIds.includes(id)
  }, [internalExpandedIds])

  const isChecked = useCallback((id: string) => {
    return internalCheckedIds.includes(id)
  }, [internalCheckedIds])

  const toggleSelection = useCallback((node: TreeNode<T>, event: React.MouseEvent) => {
    if (node.disabled) return

    setInternalSelectedIds(prev => {
      if (multiSelect) {
        if (event.ctrlKey || event.metaKey) {
          return prev.includes(node.id)
            ? prev.filter(id => id !== node.id)
            : [...prev, node.id]
        } else if (event.shiftKey && prev.length > 0) {
          const lastSelectedId = prev[prev.length - 1]
          const lastIndex = allNodeIds.indexOf(lastSelectedId)
          const currentIndex = allNodeIds.indexOf(node.id)
          const start = Math.min(lastIndex, currentIndex)
          const end = Math.max(lastIndex, currentIndex)
          const rangeIds = allNodeIds.slice(start, end + 1)
          return Array.from(new Set([...prev, ...rangeIds]))
        } else {
          return [node.id]
        }
      } else {
        return prev.includes(node.id) ? [] : [node.id]
      }
    })
  }, [multiSelect, allNodeIds])

  const toggleExpansion = useCallback((node: TreeNode<T>) => {
    if (!node.children || node.disabled) return

    setInternalExpandedIds(prev => {
      return prev.includes(node.id)
        ? prev.filter(id => id !== node.id)
        : [...prev, node.id]
    })
  }, [])

  const toggleCheck = useCallback((node: TreeNode<T>, checked: boolean) => {
    if (!checkable || node.disabled) return

    setInternalCheckedIds(prev => {
      return checked
        ? [...prev, node.id]
        : prev.filter(id => id !== node.id)
    })
  }, [checkable])

  const selectAll = useCallback(() => {
    setInternalSelectedIds(allNodeIds)
  }, [allNodeIds])

  const deselectAll = useCallback(() => {
    setInternalSelectedIds([])
  }, [])

  const expandAll = useCallback(() => {
    const expandableIds = allNodeIds.filter(id => {
      const findNode = (nodes: TreeNode<T>[]): TreeNode<T> | undefined => {
        for (const node of nodes) {
          if (node.id === id) return node
          if (node.children) {
            const found = findNode(node.children)
            if (found) return found
          }
        }
      }
      const node = findNode(data)
      return node?.children && node.children.length > 0
    })
    setInternalExpandedIds(expandableIds)
  }, [allNodeIds, data])

  const collapseAll = useCallback(() => {
    setInternalExpandedIds([])
  }, [])

  return {
    selectedIds: internalSelectedIds,
    expandedIds: internalExpandedIds,
    checkedIds: internalCheckedIds,
    isSelected,
    isExpanded,
    isChecked,
    toggleSelection,
    toggleExpansion,
    toggleCheck,
    selectAll,
    deselectAll,
    expandAll,
    collapseAll
  }
}