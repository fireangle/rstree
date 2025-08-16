/// <reference types="vitest/globals" />

import '@testing-library/jest-dom'

declare global {
  namespace Vi {
    interface JestAssertion<T = unknown>
      extends jest.Matchers<void, T>,
        TestingLibraryMatchers<T, void> {}
  }
}

interface TestingLibraryMatchers<R = unknown> {
  toBeInTheDocument(): R
  toHaveAttribute(attr: string, value?: string): R
  toBeVisible(): R
  toBeDisabled(): R
  toBeEnabled(): R
  toHaveClass(...classNames: string[]): R
  toHaveTextContent(text: string | RegExp): R
  toHaveValue(value: string | string[] | number): R
  toBeChecked(): R
  toHaveFocus(): R
  toBeRequired(): R
  toBeInvalid(): R
  toBeValid(): R
  toHaveDisplayValue(value: string | RegExp | (string | RegExp)[]): R
  toHaveFormValues(expectedValues: Record<string, unknown>): R
  toHaveStyle(css: string | Record<string, unknown>): R
  toContainElement(element: HTMLElement | SVGElement | null): R
  toContainHTML(htmlText: string): R
  toHaveAccessibleDescription(expectedAccessibleDescription?: string | RegExp): R
  toHaveAccessibleName(expectedAccessibleName?: string | RegExp): R
  toHaveAccessibleErrorMessage(expectedAccessibleErrorMessage?: string | RegExp): R
  toHaveRole(expectedRole: string): R
}
