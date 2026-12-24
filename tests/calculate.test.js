import { expect, it } from 'vitest'
import { calculate, isCalculation } from '../vue/calculate.js'

it('reads numbers, also with a decimal comma', () => {
  expect(['120', ' -45 ', '2,5', '.5', '−3', '1.'].map((text) => calculate(text))).toEqual([120, -45, 2.5, 0.5, -3, 1])
})

it('works out sums in the usual order', () => {
  const sums = { '120+30': 150, '2+3*4': 14, '(300-45)/2': 127.5, '2 × 45': 90, '90 ÷ 4': 22.5, '3x40': 120, '3 X 40': 120, '10--5': 15, '1/3': 0.333, '10-4-3': 3, '0.1+0.2': 0.3 }
  for (const [text, result] of Object.entries(sums)) expect(calculate(text), text).toBe(result)
  expect(calculate('1/3', { decimals: 0 })).toBe(0)
  expect(Object.is(calculate('-0'), 0)).toBe(true)
})

it('goes on from the current value when it starts with + * or /', () => {
  expect(calculate('+50', { current: 100 })).toBe(150)
  expect(calculate('*2', { current: -30 })).toBe(-60)
  expect(calculate('/4', { current: '100' })).toBe(25)
  expect(calculate('-20', { current: 100 })).toBe(-20) // a negative number
  expect(calculate('+50')).toBe(50)
  expect(calculate('+50', { current: '' })).toBe(50)
})

it('takes the units it is given', () => {
  const units = { m: 100, cm: 1 }
  expect(calculate('2m+35', { units })).toBe(235)
  expect(calculate('2 M', { units })).toBeNull()
  expect(calculate('1,5M+5cm', { units })).toBe(155)
  expect(calculate('2m+35')).toBeNull()
})

it('gives null for what is not a number or a sum', () => {
  for (const text of ['', ' ', null, undefined, 'abc', '1+', '(1+2', '1+2)', '1/0', '1 2', '5**2', '2+*3', '()', '1e5', 'constructor', '2constructor']) expect(calculate(text), String(text)).toBeNull()
})

it('knows a sum from a plain number', () => {
  expect(['120', '-5', '2,5', '1.', '', ' '].some(isCalculation)).toBe(false)
  expect(['120+30', '(2)', '+5', '3x4', '2m'].every(isCalculation)).toBe(true)
})
