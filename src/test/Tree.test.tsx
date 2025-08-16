/// <reference types="./vitest-env.d.ts" />
import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { RsTree as Tree } from '../Tree'
import type { TreeNode } from '../types'

const mockData: TreeNode[] = [
  {
    id: '1',
    label: 'Root 1',
    children: [
      { id: '1-1', label: 'Child 1-1' },
      { id: '1-2', label: 'Child 1-2' }
    ]
  },
  {
    id: '2',
    label: 'Root 2'
  }
]

describe('Tree Component', () => {
  it('renders tree nodes correctly', () => {
    render(<Tree data={mockData} />)
    
    expect(screen.getByText('Root 1')).toBeInTheDocument()
    expect(screen.getByText('Root 2')).toBeInTheDocument()
  })

  it('expands and collapses nodes', () => {
    render(<Tree data={mockData} />)
    
    const expandButton = screen.getByLabelText('Expand')
    fireEvent.click(expandButton)
    
    expect(screen.getByText('Child 1-1')).toBeInTheDocument()
    expect(screen.getByText('Child 1-2')).toBeInTheDocument()
    
    const collapseButton = screen.getByLabelText('Collapse')
    fireEvent.click(collapseButton)
    
    expect(screen.queryByText('Child 1-1')).not.toBeInTheDocument()
  })

  it('handles node selection', () => {
    const onSelect = vi.fn()
    render(<Tree data={mockData} onSelect={onSelect} />)
    
    const node = screen.getByText('Root 1')
    fireEvent.click(node)
    
    expect(onSelect).toHaveBeenCalledWith(['1'])
  })

  it('renders checkboxes when checkable is true', () => {
    render(<Tree data={mockData} checkable />)
    
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes).toHaveLength(2)
  })

  it('disables interaction when disabled', () => {
    render(<Tree data={mockData} disabled />)
    
    const nodes = screen.getAllByRole('treeitem')
    nodes.forEach(node => {
      expect(node).toHaveAttribute('aria-disabled', 'true')
    })
  })

  it('shows empty state when no data', () => {
    render(<Tree data={[]} />)
    
    expect(screen.getByText('No data to display')).toBeInTheDocument()
  })
})